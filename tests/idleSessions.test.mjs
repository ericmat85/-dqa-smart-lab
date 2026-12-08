import test from 'node:test';
import assert from 'node:assert/strict';
import {IDLE_TIMEOUT_MS,SESSION_KEYS,startSession,endSession,expireIdleSessions,recordSessionActivity,pendingSessionNotices,dismissSessionNotices,synchronizeConnectedSessions} from '../src/idleSessions.mjs';
function store(){const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};}
test('each system expires after 30 minutes and trusted activity keeps only the active session alive',()=>{
 const storage=store();startSession('lms','A',storage,100);startSession('request','B',storage,100);startSession('lab','C',storage,100);
 assert.deepEqual(expireIdleSessions(storage,100+IDLE_TIMEOUT_MS-1),[]);recordSessionActivity(['request'],storage,100+IDLE_TIMEOUT_MS-1);
 assert.deepEqual(expireIdleSessions(storage,100+IDLE_TIMEOUT_MS),['lms','lab']);assert.equal(storage.getItem(SESSION_KEYS.request),'B');
 assert.deepEqual(expireIdleSessions(storage,100+2*IDLE_TIMEOUT_MS-1),['request']);assert.deepEqual(pendingSessionNotices(storage),['lms','request','lab']);
});
test('navigation and remount do not refresh an existing deadline; legacy sessions initialize once',()=>{
 const storage=store();storage.setItem(SESSION_KEYS.lms,'A');assert.deepEqual(expireIdleSessions(storage,100),[]);assert.deepEqual(expireIdleSessions(storage,500),[]);assert.deepEqual(expireIdleSessions(storage,100+IDLE_TIMEOUT_MS),['lms']);
});
test('expiration clears authentication but preserves remembered accounts; login and acknowledgement clear notices',()=>{
 const storage=store();storage.setItem('dqa-remembered-login-v1:request-requester','a@example.com');startSession('request','A',storage,100);storage.setItem('dqa-request-role','requester');storage.setItem('dqa-request-user','A');
 expireIdleSessions(storage,100+IDLE_TIMEOUT_MS);assert.equal(storage.getItem('dqa-request-role'),null);assert.equal(storage.getItem('dqa-request-user'),null);assert.equal(storage.getItem('dqa-remembered-login-v1:request-requester'),'a@example.com');
 dismissSessionNotices(['request'],storage);assert.equal(storage.getItem(SESSION_KEYS.request),null);assert.deepEqual(pendingSessionNotices(storage),[]);startSession('request','A',storage,200+IDLE_TIMEOUT_MS);assert.deepEqual(pendingSessionNotices(storage),[]);endSession('request',storage);assert.equal(storage.getItem(SESSION_KEYS.request),null);
});
test('invalid stored timestamps expire instead of silently renewing authentication',()=>{
 const storage=store();startSession('lab','A',storage,100);storage.setItem('dqa-session-activity-v1:lab','invalid');assert.deepEqual(expireIdleSessions(storage,200),['lab']);
});


test('failed session writes do not leave partial authentication behind',()=>{
 const storage=store(),original=storage.setItem;let fail=true;storage.setItem=(key,value)=>{if(key===SESSION_KEYS.lms&&fail){fail=false;throw Error('quota');}original(key,value);};
 assert.throws(()=>startSession('lms','A',storage,100),/quota/);assert.equal(storage.getItem(SESSION_KEYS.lms),null);assert.equal(storage.getItem('dqa-session-activity-v1:lms'),null);
});

test('connected portals share activity for the same account while retaining the 30-minute idle boundary',()=>{const storage=store();for(const system of Object.keys(SESSION_KEYS))startSession(system,'SAME',storage,100);recordSessionActivity(['lab'],storage,100+IDLE_TIMEOUT_MS-1,true);assert.deepEqual(expireIdleSessions(storage,100+IDLE_TIMEOUT_MS,true),[]);for(const key of Object.values(SESSION_KEYS))assert.equal(storage.getItem(key),'SAME');assert.deepEqual(expireIdleSessions(storage,100+2*IDLE_TIMEOUT_MS-1,true),['lms','request','lab']);});
test('already-open connected portals use the latest same-account clock and never refresh another identity',()=>{const storage=store();startSession('request','SAME',storage,100);startSession('lab','SAME',storage,100+IDLE_TIMEOUT_MS-1);assert.deepEqual(expireIdleSessions(storage,100+IDLE_TIMEOUT_MS,true),[]);startSession('lms','OTHER',storage,100);recordSessionActivity(['lab'],storage,100+IDLE_TIMEOUT_MS,true);assert.deepEqual(expireIdleSessions(storage,100+IDLE_TIMEOUT_MS,true),['lms']);assert.equal(storage.getItem(SESSION_KEYS.lab),'SAME');});
test('cookie-authenticated portals inherit the existing deadline and trusted activity from a newly entered portal keeps the account alive',()=>{
 const storage=store(),account={id:'A',businessIdentity:true,businessSystems:['lab','lms','request']};startSession('lab','A',storage,100);
 assert.deepEqual(synchronizeConnectedSessions(account,storage,500),['lms','request']);assert.deepEqual(synchronizeConnectedSessions(account,storage,900),[]);
 assert.equal(JSON.parse(storage.getItem('dqa-session-activity-v1:request')).lastActivity,100);recordSessionActivity(['request'],storage,100+IDLE_TIMEOUT_MS-1,true);assert.deepEqual(expireIdleSessions(storage,100+IDLE_TIMEOUT_MS,true),[]);
 assert.deepEqual(expireIdleSessions(storage,100+2*IDLE_TIMEOUT_MS-1,true),['lms','request','lab']);
});
test('opening another authorized portal does not renew a fully idle session',()=>{const storage=store();startSession('lab','A',storage,100);synchronizeConnectedSessions({id:'A',businessIdentity:true,businessSystems:['lab','request']},storage,100+IDLE_TIMEOUT_MS);assert.deepEqual(expireIdleSessions(storage,100+IDLE_TIMEOUT_MS,true),['request','lab']);});
test('native clock synchronization uses only authorized portals and preserves invalid existing clocks for expiration',()=>{
 const storage=store();assert.deepEqual(synchronizeConnectedSessions({id:'A',businessSystems:['lms']},storage,100),[]);assert.deepEqual(synchronizeConnectedSessions({id:'A',businessIdentity:true,businessSystems:['request','invalid']},storage,100),['request']);assert.equal(storage.getItem(SESSION_KEYS.lms),null);storage.setItem('dqa-session-activity-v1:request','invalid');synchronizeConnectedSessions({id:'A',businessIdentity:true,businessSystems:['request']},storage,500);assert.deepEqual(expireIdleSessions(storage,500,true),['request']);
});
