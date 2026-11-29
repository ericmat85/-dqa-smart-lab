
import {initializeWithReadRecovery,recoverBootstrapAssets,completeBootstrapRecovery,renderBootstrapError} from './bootstrapRecovery.mjs'
import {beginPageLoading} from './pageLoading.mjs'
import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './UnifiedTypography.css'
import './DarkTheme.css'
import './SystemTabs.css'
import './ControlAlignment.css'
import './SummaryTiles.css'
import './UnifiedButtons.css'
import './ApprovedWorkspaceDesign.css'
import './WorkspaceLayoutPolish.css'
import './WorkspaceRefresh.css'
import './WorkspaceRefinements.css'
import './ArchiveWorkspace.css'
import './SearchStandards.css'
import './AdminUiStandards.css'
import './ScreenRefinements.css'
import './MobileRequestInformation.css'
import './MobileAdminPolish.css'
import './UiRhythm.css'

const finishBootstrap=beginPageLoading();
document.documentElement.lang=import.meta.env.VITE_DEFAULT_UI_LANGUAGE==='en'?'en':'zh-Hant';
function BootReady({children}){useEffect(()=>{finishBootstrap();completeBootstrapRecovery();},[]);return children;}
let root;
function mount(Component,key='app'){
 if(!root)root=createRoot(document.getElementById('root'));
 root.render(<StrictMode><BootReady><Component key={key}/></BootReady></StrictMode>);
 return root;
}
function bootError(error){
 finishBootstrap();
 if(window.parent===window&&recoverBootstrapAssets(error))return;
 console.error('Application bootstrap failed',error);
 renderBootstrapError(error,{english:import.meta.env.VITE_DEFAULT_UI_LANGUAGE==='en',signIn:window.parent===window&&import.meta.env.VITE_ORIGINAL_BUSINESS==='true'});
 if(window.parent!==window)window.parent.postMessage({source:'dqa-guided-workspace',token:window.name,type:'error',message:error.message},location.origin);
}
if(window.parent!==window&&/^dqa-guided-tour-[a-f0-9-]+$/.test(window.name)){
 import('./guidedTourRuntime.mjs').then(({startGuidedWorkspace})=>startGuidedWorkspace(mount)).catch(bootError);
}else{
 const ready=import.meta.env.VITE_ORIGINAL_BUSINESS==='true'?import('./originalBusiness.mjs').then(m=>initializeWithReadRecovery(()=>m.initializeOriginalBusiness())):Promise.resolve();
 ready.then(()=>import('./PreferenceRoot.jsx')).then(({default:Component})=>mount(Component)).catch(bootError);
}
