import test from 'node:test';import assert from 'node:assert/strict';
import {businessClient} from '../src/businessClient.mjs';
import {configureOriginalBusiness,businessIdentity,refreshOriginalBusiness,loadOriginalDraft,saveOriginalDraft,clearOriginalIdentity,appStorage} from '../src/originalBusiness.mjs';
const identity={user:{id:'user-synthetic',email:'synthetic@example.invalid'},member:{id:'member-synthetic',display_name:'合成委託者',permissions:['requests.draft'],systems:['request']}};
const row={id:'request-synthetic',legacy_id:'REQ-RACE',owner_member_id:identity.member.id,status:'DRAFT',revision:1,form_details:{},draft_signature_data:'signature-synthetic'};
const snapshot={members:[{id:identity.member.id,display_name:'合成委託者',enabled:true}],requests:[row],trials:[]},storage={getItem:()=>null};
const defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
for(const kind of ['load','save'])test('same-account background refresh does not revoke an in-flight draft '+kind,async()=>{
 configureOriginalBusiness({identity:structuredClone(identity),snapshot,storage});const pending=defer(),original=businessClient.request;
 businessClient.request=async(path)=>path==='/me'?structuredClone(identity):path==='/snapshot'?{data:structuredClone(snapshot)}:pending.promise;
 try{const action=kind==='load'?loadOriginalDraft(row.legacy_id):saveOriginalDraft({id:row.id,existingId:row.legacy_id,form:{productCode:'SYNTHETIC',purpose:['合成'],testItems:[],quantity:'1'},signature:'signature-synthetic'});await refreshOriginalBusiness();pending.resolve({data:kind==='load'?[row]:{...row,revision:2}});const result=await action;assert.equal(result.id,row.legacy_id);assert.equal(businessIdentity().user.id,identity.user.id);assert.equal(result.draftSignature,'signature-synthetic');}finally{businessClient.request=original;clearOriginalIdentity();}
});
for(const kind of ['load','save'])test('logout still discards a late draft '+kind+' response',async()=>{
 configureOriginalBusiness({identity:structuredClone(identity),snapshot,storage});const pending=defer(),original=businessClient.request;businessClient.request=()=>pending.promise;
 try{const action=kind==='load'?loadOriginalDraft(row.legacy_id):saveOriginalDraft({id:row.id,existingId:row.legacy_id,form:{productCode:'SYNTHETIC',purpose:['合成'],testItems:[],quantity:'1'}});clearOriginalIdentity();pending.resolve({data:kind==='load'?[row]:row});await assert.rejects(action,e=>e.code==='SESSION_REVOKED');assert.equal(businessIdentity(),null);assert.deepEqual(JSON.parse(appStorage().getItem('dqa-request-demo-v2')),[]);}finally{businessClient.request=original;}
});
test('a background snapshot started before a saved draft cannot overwrite its acknowledged revision',async()=>{
 configureOriginalBusiness({identity:structuredClone(identity),snapshot,storage});const pending=defer(),original=businessClient.request;let snapshotStarted;const entered=new Promise(resolve=>snapshotStarted=resolve);
 businessClient.request=async(path)=>{if(path==='/me')return structuredClone(identity);if(path==='/snapshot'){snapshotStarted();return pending.promise;}return {data:{...row,revision:2,product_code:'ACKNOWLEDGED'}};};
 try{const background=refreshOriginalBusiness();await entered;await saveOriginalDraft({id:row.id,existingId:row.legacy_id,form:{productCode:'ACKNOWLEDGED',purpose:['合成'],testItems:[],quantity:'1'}});pending.resolve({data:structuredClone(snapshot)});await background;const saved=JSON.parse(appStorage().getItem('dqa-request-demo-v2')).find(r=>r.id===row.legacy_id);assert.equal(saved.sourceRevision,2);assert.equal(saved.productCode,'ACKNOWLEDGED');}finally{businessClient.request=original;clearOriginalIdentity();}
});

test('routine sync reads are background-only while explicit refreshes remain foreground',async()=>{
 const original=businessClient.request,calls=[];
 businessClient.request=async(path,options)=>{calls.push({path,options});return path==='/me'?structuredClone(identity):{data:structuredClone(snapshot)};};
 try{configureOriginalBusiness({identity:structuredClone(identity),snapshot,storage});await refreshOriginalBusiness({background:true});assert.deepEqual(calls.map(c=>c.options.background),[true,true]);calls.length=0;await refreshOriginalBusiness();assert.deepEqual(calls.map(c=>c.options.background),[false,false]);}finally{businessClient.request=original;clearOriginalIdentity();}
});

for(const submit of [false,true])test('23-item project '+(submit?'submission':'draft')+' survives same-account sync between prepare and execute',async()=>{
 const {saveOriginalProject}=await import('../src/originalBusiness.mjs');
 const trial={id:'ac000000-0000-4000-8000-000000000001',name:'Synthetic trial',enabled:true};
 const snap={...snapshot,trials:[trial]},values=new Map(),sessionStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const original=businessClient.request,old=globalThis.sessionStorage;globalThis.sessionStorage=sessionStorage;
 configureOriginalBusiness({identity:structuredClone(identity),snapshot:snap,storage});let executes=0;
 businessClient.request=async(path,options)=>{
  if(path==='/me')return structuredClone(identity);
  if(path==='/snapshot')return {data:structuredClone(snap)};
  if(path.endsWith('/prepare')){await refreshOriginalBusiness({background:true});return {data:{id:options.body.operation_id,state:'PLANNED'}};}
  if(path.endsWith('/execute')){executes++;return {data:{id:options.body.operation_id,state:'SAVED',count:23,request_ids:Array.from({length:23},(_,i)=>`ae000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`)}};}
  throw Error('Unexpected request');
 };
 const form={priority:'專案',projectName:'Synthetic sync regression',projectItems:Array.from({length:23},()=>({name:trial.name,quantity:'1',specification:'Synthetic method',judgementRequired:'需作判定',judgementCriteria:'Synthetic criterion'})),purpose:['新產品'],dueDate:'2027-01-08'};
 try{const result=await saveOriginalProject(form,'synthetic signature',submit);assert.equal(result.count,23);assert.equal(executes,1);assert.equal(values.size,0);}finally{businessClient.request=original;globalThis.sessionStorage=old;clearOriginalIdentity();}
});

for(const change of ['logout','account','tenant'])test('project still rejects a late prepare after '+change,async()=>{
 const {saveOriginalProject}=await import('../src/originalBusiness.mjs');const trial={id:'ac000000-0000-4000-8000-000000000001',name:'Test',enabled:true},snap={...snapshot,trials:[trial]};
 const original=businessClient.request,old=globalThis.sessionStorage;globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};let executes=0;
 configureOriginalBusiness({identity:structuredClone(identity),snapshot:snap,storage});
 businessClient.request=async(path,options)=>{if(path==='/me')return {...structuredClone(identity),...(change==='account'?{user:{id:'other'}}:{member:{...identity.member,tenant_id:'other'}})};if(path==='/snapshot')return {data:snap};if(path.endsWith('prepare')){if(change==='logout')clearOriginalIdentity();else await refreshOriginalBusiness({background:true});return {data:{id:options.body.operation_id,state:'PLANNED'}};}if(path.endsWith('execute'))executes++;throw Error('Unexpected call');};
 try{await assert.rejects(saveOriginalProject({projectName:'Synthetic',projectItems:[{name:'Test',quantity:'1',specification:'S',judgementRequired:'需作判定',judgementCriteria:'A'}]},'',false),e=>e.code==='SESSION_REVOKED');assert.equal(executes,0);}finally{businessClient.request=original;globalThis.sessionStorage=old;clearOriginalIdentity();}
});
