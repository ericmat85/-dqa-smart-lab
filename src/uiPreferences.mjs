import {appStorage} from './originalBusiness.mjs';
export const UI_PREFERENCES_KEY='dqa-ui-preferences-v1';
export const DEFAULT_UI_LANGUAGE=import.meta.env?.VITE_DEFAULT_UI_LANGUAGE==='en'?'en':'zh-TW';
const DEFAULT_LANGUAGE_POLICY=DEFAULT_UI_LANGUAGE==='en'?'public-english-v1':'';
export const DEFAULT_UI_PREFERENCES={fontSize:'normal',language:DEFAULT_UI_LANGUAGE,pageSize:20};
export function readUiPreferences(storage=appStorage(),{defaultLanguage=DEFAULT_UI_LANGUAGE,languagePolicy=DEFAULT_LANGUAGE_POLICY}={}){
 try{const value=JSON.parse(storage?.getItem(UI_PREFERENCES_KEY)||'{}'),savedLanguage=['en','zh-TW'].includes(value.language)&&(!languagePolicy||value.languagePolicy===languagePolicy);return {fontSize:['small','normal','large'].includes(value.fontSize)?value.fontSize:'normal',language:savedLanguage?value.language:defaultLanguage,pageSize:[10,20,50,100].includes(Number(value.pageSize))?Number(value.pageSize):20};}catch{return {...DEFAULT_UI_PREFERENCES,language:defaultLanguage};}
}
export function saveUiPreferences(patch,storage=appStorage(),options={}){
 const {languagePolicy=DEFAULT_LANGUAGE_POLICY}=options;
 const merged={...readUiPreferences(storage,options),...patch,...(languagePolicy?{languagePolicy}:{})};
 const next=readUiPreferences({getItem:()=>JSON.stringify(merged)},options);storage.setItem(UI_PREFERENCES_KEY,JSON.stringify({...next,...(languagePolicy?{languagePolicy}:{})}));
 if(typeof window!=='undefined'&&storage===appStorage())window.dispatchEvent(new Event('dqa:ui-preferences'));
 return next;
}
export const uiLocale=()=>readUiPreferences().language==='en'?'en-US':'zh-TW';
