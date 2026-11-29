import {SPEC_PARAMETER_EVENT} from './specificationParameters.mjs';
import {useEffect,useState,useRef} from 'react';
import {originalBusinessEnabled,refreshOriginalBusiness} from './originalBusiness.mjs';
import {readTrialCatalog,TRIAL_CATALOG_EVENT,TRIAL_CATALOG_KEY} from './trialCatalogStore.mjs';
export default function useTrialCatalog(){
 const [,refresh]=useState(0),[loading,setLoading]=useState(false),[reloadError,setReloadError]=useState(''),pending=useRef(false);
 async function reload(){if(pending.current)return;pending.current=true;setLoading(true);setReloadError('');try{if(originalBusinessEnabled())await refreshOriginalBusiness();refresh(v=>v+1);}catch{setReloadError('試驗目錄無法讀取；原資料未覆寫，請檢查試驗與設備參數。');}finally{pending.current=false;setLoading(false);}}
 useEffect(()=>{const update=()=>refresh(v=>v+1),storage=e=>{if(e.key===TRIAL_CATALOG_KEY||e.key===null)update();};window.addEventListener(TRIAL_CATALOG_EVENT,update);window.addEventListener(SPEC_PARAMETER_EVENT,update);window.addEventListener('storage',storage);return()=>{window.removeEventListener(TRIAL_CATALOG_EVENT,update);window.removeEventListener(SPEC_PARAMETER_EVENT,update);window.removeEventListener('storage',storage);};},[]);
 try{return {...readTrialCatalog(),error:reloadError||null,reload,loading};}catch(error){return {rows:[],revision:null,error:reloadError||error.message,reload,loading};}
}
