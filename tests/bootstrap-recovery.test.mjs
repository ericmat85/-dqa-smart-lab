import test from 'node:test';import assert from 'node:assert/strict';
import {createBusinessClient} from '../src/businessClient.mjs';
import {initializeWithReadRecovery,recoverBootstrapAssets,completeBootstrapRecovery,freshBootstrapUrl} from '../src/bootstrapRecovery.mjs';
function memory(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
test('one transient startup GET can recover, without retrying a login or refresh POST',async()=>{
 let reads=0,waits=0;const client=createBusinessClient(async()=>({status:++reads===1?503:200,ok:reads>1,json:async()=>reads===1?{error:{code:'UPSTREAM_UNAVAILABLE'}}:{authenticated:true}}));
 assert.deepEqual(await initializeWithReadRecovery(()=>client.request('/me'),{wait:async()=>{waits++;}}),{authenticated:true});assert.equal(reads,2);assert.equal(waits,1);
 const calls=[];const refreshing=createBusinessClient(async(path)=>{calls.push(path);return {ok:false,status:path.endsWith('/me')?401:503,json:async()=>({error:{code:path.endsWith('/me')?'SESSION_REFRESH_REQUIRED':'UPSTREAM_UNAVAILABLE'}})};});
 await assert.rejects(initializeWithReadRecovery(()=>refreshing.request('/me'),{wait:()=>assert.fail('POST must not be retried')}),e=>e.requestMethod==='POST'&&e.requestPath==='/refresh');assert.deepEqual(calls,['/api/business/me','/api/business/refresh']);
});
test('persistent startup failures are bounded and uncertain writes are never replayed',async()=>{
 let reads=0;await assert.rejects(initializeWithReadRecovery(async()=>{reads++;throw {requestMethod:'GET',status:503};},{wait:async()=>{}}));assert.equal(reads,2);
 for(const error of [{requestMethod:'POST',status:503},{requestMethod:'GET',status:503,outcomeUnknown:true},{requestMethod:'GET',status:403},{requestMethod:'GET',status:401}]){let calls=0;await assert.rejects(initializeWithReadRecovery(async()=>{calls++;throw error;},{wait:()=>assert.fail()}));assert.equal(calls,1);}
});
test('stale modules get one fresh document request and preserve the original route, filter and fragment',()=>{
 const storage=memory(),urls=[],location={href:'https://lab.example/lms/dashboard?filter=urgent#details',replace:url=>urls.push(url)};const error=Error('Failed to fetch dynamically imported module: https://lab.example/assets/old.js');
 assert.equal(recoverBootstrapAssets(error,{storage,location,now:1000}),true);assert.equal(recoverBootstrapAssets(error,{storage,location,now:2000}),false);assert.equal(urls.length,1);const url=new URL(urls[0]);assert.equal(url.searchParams.get('filter'),'urgent');assert.equal(url.hash,'#details');assert.equal(url.pathname,'/lms/dashboard');assert.equal(url.searchParams.get('_app_reload'),'1000');
 assert.equal(recoverBootstrapAssets(Error('UPSTREAM_UNAVAILABLE'),{storage,location,now:3000}),false);
});
test('blocked session storage cannot cause a reload loop and successful startup cleans up only its marker',()=>{
 const blocked={getItem(){throw Error('blocked');}},location={href:'https://lab.example/request/login?x=1&_app_reload=2#type=recovery',replace:()=>assert.fail()};assert.equal(recoverBootstrapAssets(Error('Unable to preload CSS'),{storage:blocked,location}),false);
 const storage=memory();storage.setItem('user-preference','keep');let replaced;completeBootstrapRecovery({storage,location,history:{state:{keep:true},replaceState:(state,_title,url)=>{replaced={state,url};}}});assert.equal(storage.getItem('user-preference'),'keep');assert.equal(replaced.url,'https://lab.example/request/login?x=1#type=recovery');assert.deepEqual(replaced.state,{keep:true});assert.match(freshBootstrapUrl(location.href),/x=1/);
});

test('an outer read timeout during token refresh cannot trigger another refresh',async()=>{
 const calls=[];let deliver;const client=createBusinessClient(async path=>{calls.push(path);return path.endsWith('/me')?{ok:false,status:401,json:async()=>({error:{code:'SESSION_REFRESH_REQUIRED'}})}:new Promise(resolve=>{deliver=resolve;});},{readTimeoutMs:15,writeTimeoutMs:500});
 await assert.rejects(initializeWithReadRecovery(()=>client.request('/me'),{wait:()=>assert.fail()}),e=>e.requestMethod==='POST'&&e.requestPath==='/refresh');assert.deepEqual(calls,['/api/business/me','/api/business/refresh']);deliver({ok:false,status:503,json:async()=>({error:{code:'UPSTREAM_UNAVAILABLE'}})});await new Promise(resolve=>setImmediate(resolve));
});
