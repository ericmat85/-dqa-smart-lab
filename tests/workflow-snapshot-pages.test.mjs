import test from 'node:test';
import assert from 'node:assert/strict';
import {createBusinessClient} from '../src/businessClient.mjs';
import {completeWorkflowSnapshot} from '../src/workflowSnapshotPages.mjs';

const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const pages=[1,3].map(n=>({first:id(n),count:2,digest:'a'.repeat(32)}));
const data={requests:[],workflow_pages:{workflow_events:pages}};
const response=(value,status=200)=>new Response(JSON.stringify(value),{status});

test('workspace refresh discards stale pages and reloads the whole manifest once',async()=>{
 let heads=0,reads=0;
 const client=createBusinessClient(async(url,options)=>{
  if(url.endsWith('/snapshot')){
   assert.equal(options.headers['X-DQA-Snapshot-Pages'],'1');
   heads++;
   return response({scope:'same-account',data});
  }
  reads++;
  if(reads===2)return response({error:{code:'REVISION_CONFLICT'}},409);
  const n=reads===4?3:1;
  return response({scope:'same-account',data:[{id:id(n),generation:heads},{id:id(n+1),generation:heads}]});
 });
 const snapshot=await client.request('/snapshot');
 assert.equal(heads,2);
 assert.deepEqual(snapshot.data.workflow_events,[1,2,3,4].map(n=>({id:id(n),generation:2})));
 assert.equal(snapshot.data.workflow_pages,undefined);
});

test('a changed session cannot contribute rows to another workspace snapshot',async()=>{
 const client=createBusinessClient(async url=>url.endsWith('/snapshot')
  ?response({scope:'a',data}):response({scope:'b',data:[]}));
 await assert.rejects(client.request('/snapshot'),{code:'SESSION_REVOKED'});
});

test('missing, unordered or overlapping rows fail before publication',async()=>{
 for(const rows of [[],[{id:id(1)},{id:id(1)}],[{id:id(2)},{id:id(1)}]]){
  await assert.rejects(completeWorkflowSnapshot(data,async()=>rows),/UPSTREAM_RESPONSE_INVALID/);
 }
 assert.equal(data.workflow_events,undefined);
});
