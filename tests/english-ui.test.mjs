import test from 'node:test';
import assert from 'node:assert/strict';
import {readUiPreferences,saveUiPreferences,UI_PREFERENCES_KEY} from '../src/uiPreferences.mjs';
import {translateText,ENGLISH_UI} from '../src/i18n.mjs';
import {ENGLISH_UI_ADDITIONS,ENGLISH_UI_TEMPLATES} from '../src/i18n.en.mjs';
import {compileUiTemplates,matchUiTemplate} from '../src/uiTranslationTemplates.mjs';
import {getTestReference,testOptions} from '../src/trialCatalogData.mjs';
import {BUSINESS_MODEL_CATALOG} from '../src/businessModelCatalog.mjs';
import {includesLocalized} from '../src/localizedSearch.mjs';
const options={defaultLanguage:'en',languagePolicy:'public-english-v1'};
function storage(value){let raw=JSON.stringify(value);return {getItem:()=>raw,setItem:(_key,v)=>{raw=v;}};}
test('public English policy replaces legacy language defaults and preserves font and page size',()=>{
 const store=storage({language:'zh-TW',fontSize:'large',pageSize:50});
 assert.deepEqual(readUiPreferences(store,options),{language:'en',fontSize:'large',pageSize:50});
 saveUiPreferences({fontSize:'small'},store,options);assert.equal(JSON.parse(store.getItem(UI_PREFERENCES_KEY)).languagePolicy,options.languagePolicy);
 saveUiPreferences({language:'zh-TW'},store,options);assert.equal(readUiPreferences(store,options).language,'zh-TW');
 saveUiPreferences({language:'en'},store,options);assert.equal(readUiPreferences(store,options).language,'en');
});
test('invalid or unavailable browser preferences still open in the configured English language',()=>{
 for(const store of [{getItem:()=>null},{getItem:()=>'{broken'},{getItem:()=>{throw Error('unavailable');}}])assert.equal(readUiPreferences(store,options).language,'en');
});
test('the full interface catalog has English targets and preserves dynamic argument slots',()=>{
 assert.ok(Object.keys(ENGLISH_UI).length>6000);
 for(const [source,target]of Object.entries(ENGLISH_UI_ADDITIONS)){assert.ok(target.trim(),source);assert.doesNotMatch(target,/\p{Script=Han}/u,source);}
 for(const [source,target]of ENGLISH_UI_TEMPLATES){assert.deepEqual([...source.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort(),[...target.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort(),source);assert.doesNotMatch(target,/\p{Script=Han}/u,source);}
});
test('dynamic approval, sample identifiers and refreshed status messages display in English',()=>{
 assert.equal(translateText('樣品 3 編號','en'),'Sample 3 ID');
 assert.equal(translateText('已儲存 3 組編號','en'),'Saved 3 sample IDs');
 assert.equal(translateText('第 2 版','en'),'Version 2');
 assert.match(translateText('已於 2026/11/28 16:08:15（台灣時間）重新讀取本機資料。','en'),/Data refreshed at 2026\/11\/28 16:08:15/);
 assert.equal(translateText('王小明','en'),'王小明');
 assert.equal(translateText('客戶自訂資料 ABC-1','zh-TW'),'客戶自訂資料 ABC-1');
});
test('dynamic label matching can reorder arguments without replacing record identifiers',()=>{
 const rows=compileUiTemplates([['編號 {0}，共 {1} 筆','{1} records for {0}']]);
 assert.equal(matchUiTemplate('編號 REQ-TEST-1，共 3 筆',rows,value=>value),'3 records for REQ-TEST-1');
});
test('English search matches visible catalog labels alongside original names and identifiers',()=>{
 const row={id:'REQ-ABC-1',name:'高溫試驗',operator:'王小明',status:'待機中'},before=JSON.stringify(row),text=Object.values(row).join(' ');
 for(const query of ['temperature','Standby','高溫','王小明','REQ-ABC-1'])assert.equal(includesLocalized(text,query),true,query);
 assert.equal(includesLocalized(text,'unrelated'),false);assert.equal(JSON.stringify(row),before);
});

test('generated reference paragraphs, equipment and test conditions display fully in English',()=>{
 for(const name of testOptions){const row=getTestReference(name);for(const value of [row.equipment,row.conditions,row.duration,row.calendar,row.summary,row.specification,row.acceptance])assert.doesNotMatch(translateText(value,'en'),/\p{Script=Han}/u,name+': '+value);}
});

test('model contract reasons and engine enable explanations display in English',()=>{
 for(const row of BUSINESS_MODEL_CATALOG.models)assert.doesNotMatch(translateText(row.reason,'en'),/\p{Script=Han}/u);
 for(const engine of ['E1','E2','E3','E4'])assert.equal(translateText(`關閉後停止新的 ${engine} 模型請求，既有結果保留。`,'en'),`Disabling ${engine} stops new model requests and keeps existing results.`);
});
