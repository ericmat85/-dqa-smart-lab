const KEY='dqa-bootstrap-recovery-v1',PARAM='_app_reload',WINDOW_MS=300000;
export function isBootstrapAssetError(error){return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Failed to load module script/i.test(String(error?.message||''));}
export function canRetryBootstrapRead(error){return error?.requestMethod==='GET'&&!error?.outcomeUnknown&&([502,503,504].includes(error.status)||['CONNECTION_FAILED','REQUEST_TIMEOUT'].includes(error.code));}
export async function initializeWithReadRecovery(initialize,{wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 try{return await initialize();}catch(error){if(!canRetryBootstrapRead(error))throw error;await wait(750);return initialize();}
}
export function freshBootstrapUrl(href,now=Date.now()){const url=new URL(href);url.searchParams.set(PARAM,String(now));return url.href;}
export function recoverBootstrapAssets(error,{storage,location=globalThis.location,now=Date.now()}={}){
 if(!isBootstrapAssetError(error))return false;
 try{storage=storage??globalThis.sessionStorage;const previous=Number(storage.getItem(KEY));if(previous>0&&now-previous<WINDOW_MS)return false;storage.setItem(KEY,String(now));if(storage.getItem(KEY)!==String(now))return false;}catch{return false;}
 location.replace(freshBootstrapUrl(location.href,now));return true;
}
export function completeBootstrapRecovery({storage,location=globalThis.location,history=globalThis.history}={}){
 try{(storage??globalThis.sessionStorage).removeItem(KEY);}catch{/* Storage may be blocked. */}
 try{const url=new URL(location.href);if(url.searchParams.has(PARAM)){url.searchParams.delete(PARAM);history.replaceState(history.state,'',url.href);}}catch{/* Keep the loaded page usable if history updates are restricted. */}
}
export function renderBootstrapError(error,{document=globalThis.document,location=globalThis.location,english=false,signIn=false}={}){
 const root=document.getElementById('root');if(!root)return;
 const node=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
 const card=node('main');card.setAttribute('role','alert');card.style.cssText='box-sizing:border-box;max-width:620px;margin:12vh auto;padding:32px;border:1px solid #dce5f0;border-radius:12px;background:#fff;color:#172b4d;font:16px/1.6 system-ui,sans-serif;box-shadow:0 12px 40px #12274c12';
 card.append(node('h1',english?'Unable to open the application':'目前無法開啟系統'));
 card.append(node('p',english?'A connection or application file could not be loaded. Your password and saved records have not been changed.':'連線或程式檔案暫時無法載入；你的密碼及已儲存資料沒有變更。'));
 const code=/^[A-Z0-9_]{1,64}$/.test(error?.code||'')?error.code:isBootstrapAssetError(error)?'APP_VERSION_UNAVAILABLE':'STARTUP_FAILED';
 const detail=node('p',(english?'Error code: ':'錯誤代碼：')+code);detail.style.cssText='font:13px/1.6 monospace;color:#53657f;overflow-wrap:anywhere';card.append(detail);
 const retry=node('button',english?'Try again':'重新載入');retry.type='button';retry.style.cssText='border:0;border-radius:7px;background:#0866e8;color:#fff;padding:12px 20px;font:inherit;cursor:pointer';retry.addEventListener('click',()=>{retry.disabled=true;location.replace(freshBootstrapUrl(location.href));});card.append(retry);
 if(signIn){const login=node('button',english?'Sign in again':'重新登入');login.type='button';login.style.cssText='margin-left:12px;border:1px solid #cbd7e6;border-radius:7px;background:#fff;color:#172b4d;padding:11px 20px;font:inherit;cursor:pointer';login.addEventListener('click',async()=>{login.disabled=true;retry.disabled=true;try{await fetch('/api/business/logout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)});}catch{/* Never automatically repeat a logout. */}const system=/^\/(request|lab)(?:\/|$)/.exec(location.pathname)?.[1]||'lms';location.replace(freshBootstrapUrl(new URL('/'+system+'/login',location.href).href));});card.append(login);}
 card.append(node('p',english?'Try again to load the current version. You do not need to reset your password.':'重新載入會取得目前版本，不需要重設密碼。'));
 root.replaceChildren(card);retry.focus();
}
