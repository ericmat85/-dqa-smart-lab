import test from 'node:test';
import assert from 'node:assert/strict';
import {configureBusinessTexts,businessText,businessSearchText,trialDisplayName} from '../src/businessText.mjs';
import {offlineTranslation,validEnglishTranslation} from '../src/dataTranslationPolicy.mjs';
import {handleDataTranslations,businessTextAfterSave} from '../server/business/dataTranslations.mjs';
const id='ec000000-0000-4000-8000-000000000071';
const item={kind:'equipment',id,field:'notes',source:'合成檢查備註',english:'Synthetic inspection note',source_revision:1,source_hash:'a'.repeat(64),translation_revision:1,state:'READY'};
test('English is record-scoped and original data is never replaced',()=>{
 const row={id:'EQ-BILINGUAL',databaseId:id,name:'自訂設備',notes:item.source,model:'SKU-71'};
 configureBusinessTexts({fields:[item]},{equipment:[{id,legacy_id:row.id}]});
 assert.equal(businessText('equipment',row,'notes',{language:'en'}),item.english);
 assert.equal(businessText('equipment',row,'notes',{language:'zh-TW'}),item.source);
 assert.ok(businessSearchText('equipment',row).includes(item.english));assert.equal(row.notes,item.source);assert.equal(row.model,'SKU-71');
 assert.equal(businessText('equipment',{...row,databaseId:'no-such-id',id:'EQ-OTHER'},'notes',{language:'en'}),item.source);
});
test('a changed original and an identity switch cannot display cached old English',()=>{
 const row={id:'EQ-BILINGUAL',databaseId:id,notes:'新版備註'};
 configureBusinessTexts({fields:[item]},{equipment:[{id,legacy_id:row.id}]});assert.equal(businessText('equipment',row,'notes',{language:'en'}),'新版備註');
 configureBusinessTexts({},{});assert.equal(businessText('equipment',{...row,notes:item.source},'notes',{language:'en'}),item.source);
});
test('known offline terminology is exact; arbitrary notes and names stay original',()=>{
 assert.equal(offlineTranslation({field:'name',source:'恆溫恆濕機 BILINGUAL'}),'Temperature and humidity chamber BILINGUAL');
 assert.equal(offlineTranslation({field:'notes',source:'客戶私密故障資訊'}),null);
 assert.equal(offlineTranslation({field:'manufacturer',source:'合成品牌'}),null);
 assert.equal(offlineTranslation({field:'manufacturer',source:'合成品牌',approvedNames:[{scope:'brand',source:'合成品牌',english:'Approved Synthetic Brand'}]}),'Approved Synthetic Brand');
 assert.equal(trialDisplayName('高溫試驗','zh-TW'),'高溫試驗');
});
test('identifier, numeric value, unit and specification tokens cannot change',()=>{
 const source='100 °C，樣品 #RT-2，IEC 60068-2-2。';
 assert.equal(validEnglishTranslation(source,'100 °C, sample #RT-2, IEC 60068-2-2.'),true);
 for(const value of ['95 °C, sample #RT-2, IEC 60068-2-2.','100 °F, sample #RT-2, IEC 60068-2-2.','100 °C, sample #ST-2, IEC 60068-2-2.','100 °C, sample #RT-2, IEC 60068-2-3.'])assert.equal(validEnglishTranslation(source,value),false);
});
function route(body,overrides={}){
 const calls=[],context={can_edit:true,fields:[{...item,state:'ORIGINAL',english:null,translation_revision:0}],glossary_revision:0,approved_names:[]};
 const args={path:'/translations/equipment/'+id,req:{method:'POST'},parsed:{searchParams:new URLSearchParams()},session:{tenant:id,access:'SYNTHETIC'},rpc:async(name,params)=>{calls.push({name,params});if(name==='business_text_context')return context;return {state:'SAVED'};},bodyOf:async()=>body,fields:(value,allowed)=>{if(Object.keys(value).some(k=>!allowed.includes(k)))throw Object.assign(Error('UNKNOWN_FIELDS'),{code:'UNKNOWN_FIELDS'});},ApiError:class extends Error{constructor(status,code){super(code);this.status=status;}},reply:(status,packet)=>({status,...packet}),markWrite:()=>{},...overrides};return {args,calls,context};
}
const save=()=>({action:'SAVE',field:'notes',source_revision:1,source_hash:item.source_hash,expected_translation_revision:0,glossary_revision:0,english:item.english,operation_id:'ec000000-0000-4000-8000-000000000072'});
test('manual English traverses a native versioned operation with no model dispatcher',async()=>{
 const s=route(save()),result=await handleDataTranslations(s.args);assert.equal(result.status,200);assert.equal(s.calls.at(-1).name,'save_business_text');assert.equal(s.calls.at(-1).params.p_source_hash,item.source_hash);assert.equal(s.calls.at(-1).params.p_method,'MANUAL');assert.equal(s.calls.length,2);
});
test('stale source, stale translation and unauthorized edits stop before native save',async()=>{
 for(const patch of [{source_revision:2},{source_hash:'b'.repeat(64)},{expected_translation_revision:2},{glossary_revision:1}]){
  const s=route({...save(),...patch});await assert.rejects(handleDataTranslations(s.args),/TRANSLATION_SOURCE_CHANGED/);assert.equal(s.calls.length,1);
 }
 const s=route(save());s.context.can_edit=false;await assert.rejects(handleDataTranslations(s.args),/TRANSLATION_ACCESS_DENIED/);assert.equal(s.calls.length,1);
});
test('an unavailable translation path cannot turn a successful source save into a reported failure',async()=>{
 const result=await businessTextAfterSave({rpc:async()=>{throw Error('Unavailable');},session:{},kind:'equipment',id});assert.deepEqual(result,{available:false,fields:[],state:'ORIGINAL'});
});
test('customer names cannot be supplied through the manual field endpoint',async()=>{
 const s=route({...save(),field:'manufacturer'});await assert.rejects(handleDataTranslations(s.args),/TRANSLATION_FIELDS_INVALID/);assert.equal(s.calls.length,0);
});
