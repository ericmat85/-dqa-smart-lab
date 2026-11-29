import {originalBusinessEnabled,logoutOriginalBusiness} from './originalBusiness.mjs';
import {closePreviewAISession} from './previewAssistant.mjs';
export const IDLE_TIMEOUT_MS=30*60*1000;
export const SESSION_KEYS={lms:'dqa-lms-account-id',request:'dqa-request-account-id',lab:'dqa-lab-account-id'};
const activityKey=system=>`dqa-session-activity-v1:${system}`;
const noticeKey=system=>`dqa-session-expired-v1:${system}`;
const notify=()=>{if(typeof window!=='undefined')window.dispatchEvent(new Event('dqa:session-change'));};
export function startSession(system,accountId,storage=globalThis.sessionStorage,now=Date.now()){
 if(!SESSION_KEYS[system])throw Error('不支援的登入系統');
 const previousAccount=storage.getItem(SESSION_KEYS[system]);if(!originalBusinessEnabled()&&previousAccount&&previousAccount!==accountId)closePreviewAISession(system);
 writeSession(system,accountId,storage,now);notify();
}
function writeSession(system,accountId,storage,now){
 const keys=[SESSION_KEYS[system],activityKey(system),noticeKey(system)],previous=keys.map(key=>[key,storage.getItem(key)]);
 try{storage.setItem(activityKey(system),JSON.stringify({accountId,lastActivity:now}));storage.setItem(SESSION_KEYS[system],accountId);storage.removeItem(noticeKey(system));}
 catch(error){for(const [key,value] of previous){try{if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{/* The caller reports the storage failure. */}}throw error;}
}
// A native cookie can authenticate a portal without passing its login form.
// Attach only server-authorized portals and inherit, rather than renew, the idle deadline.
export function synchronizeConnectedSessions(account,storage=globalThis.sessionStorage,now=Date.now()){
 if(!account?.businessIdentity||!account.id||!Array.isArray(account.businessSystems))return [];
 const clocks=Object.keys(SESSION_KEYS).flatMap(system=>{try{const value=JSON.parse(storage.getItem(activityKey(system))||'null');return storage.getItem(SESSION_KEYS[system])===account.id&&value?.accountId===account.id&&Number.isFinite(value.lastActivity)?[value.lastActivity]:[];}catch{return [];}});
 const inherited=clocks.length?Math.max(...clocks):now,attached=[];
 for(const system of account.businessSystems){if(!SESSION_KEYS[system]||storage.getItem(SESSION_KEYS[system])===account.id)continue;writeSession(system,account.id,storage,inherited);attached.push(system);}
 return attached;
}
function removeSession(system,storage){
 const revocation=originalBusinessEnabled()?Promise.resolve():closePreviewAISession(system);
 storage.removeItem(SESSION_KEYS[system]);storage.removeItem(activityKey(system));
 if(system==='request'){storage.removeItem('dqa-request-role');storage.removeItem('dqa-request-user');}
 return revocation;
}
export function endSession(system,storage=globalThis.sessionStorage){const revocation=removeSession(system,storage);storage.removeItem(noticeKey(system));notify();return revocation;}
export function expireIdleSessions(storage=globalThis.sessionStorage,now=Date.now(),sharedClock=originalBusinessEnabled()){
 const latest=new Map();if(sharedClock)for(const [system,key]of Object.entries(SESSION_KEYS)){const accountId=storage.getItem(key);try{const a=JSON.parse(storage.getItem(activityKey(system))||'null');if(accountId&&a?.accountId===accountId&&Number.isFinite(a.lastActivity))latest.set(accountId,Math.max(latest.get(accountId)??-Infinity,a.lastActivity));}catch{/* Corrupt individual records still fail closed below. */}}
 const expired=[];
 for(const [system,key]of Object.entries(SESSION_KEYS)){
  const accountId=storage.getItem(key);if(!accountId){storage.removeItem(activityKey(system));continue;}
  const raw=storage.getItem(activityKey(system));let activity;
  try{activity=raw?JSON.parse(raw):null;}catch{activity={};}
  // Existing sessions created before this feature receive their first activity timestamp once.
  if(!raw||activity?.accountId&&activity.accountId!==accountId){storage.setItem(activityKey(system),JSON.stringify({accountId,lastActivity:now}));continue;}
  if(!Number.isFinite(activity?.lastActivity)||now-(sharedClock?Math.max(activity.lastActivity,latest.get(accountId)??-Infinity):activity.lastActivity)>=IDLE_TIMEOUT_MS){removeSession(system,storage);storage.setItem(noticeKey(system),'1');expired.push(system);}
 }
 if(originalBusinessEnabled()&&expired.length){logoutOriginalBusiness().catch(()=>{});for(const key of Object.values(SESSION_KEYS))storage.removeItem(key);}
 return expired;
}
export function recordSessionActivity(systems,storage=globalThis.sessionStorage,now=Date.now(),sharedClock=originalBusinessEnabled()){
 const activeAccounts=new Set(systems.map(s=>storage.getItem(SESSION_KEYS[s])).filter(Boolean));
 const targets=sharedClock?Object.keys(SESSION_KEYS).filter(s=>activeAccounts.has(storage.getItem(SESSION_KEYS[s]))):systems;
 for(const system of targets){const accountId=storage.getItem(SESSION_KEYS[system]);if(accountId)storage.setItem(activityKey(system),JSON.stringify({accountId,lastActivity:now}));}
}
export function pendingSessionNotices(storage=globalThis.sessionStorage){return Object.keys(SESSION_KEYS).filter(system=>storage.getItem(noticeKey(system)));}
export function dismissSessionNotices(systems,storage=globalThis.sessionStorage){for(const system of systems)storage.removeItem(noticeKey(system));}
