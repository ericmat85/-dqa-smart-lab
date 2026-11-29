import {readUiPreferences} from './uiPreferences.mjs';
import {DATA_TEXT_FIELDS,NAME_FIELDS,offlineTranslation} from './dataTranslationPolicy.mjs';
import {englishTitleCase,businessNounCase} from './englishCapitalization.mjs';
let records=new Map(),references=new Map(),trialNames=new Map();
const key=(kind,id,field)=>[kind,id,field].join(':');
export function configureBusinessTexts(packet={},raw={}){
 records=new Map();references=new Map();trialNames=new Map();
 for(const kind of Object.keys(DATA_TEXT_FIELDS))for(const row of raw[({equipment:'equipment',material:'materials',trial:'trials',request:'requests'})[kind]]||[]){
  references.set(kind+':'+row.id,row.id);if(row.legacy_id)references.set(kind+':'+row.legacy_id,row.id);
  if(kind==='trial'){trialNames.set(row.name,{id:row.id,name:row.name});}
 }
 for(const row of packet.fields||[])if(DATA_TEXT_FIELDS[row.kind]?.includes(row.field)&&references.has(row.kind+':'+row.id)&&typeof row.source==='string')records.set(key(row.kind,row.id,row.field),Object.freeze({...row}));
}
export function businessRecordId(kind,row){return references.get(kind+':'+(typeof row==='string'?row:row?.databaseId||row?.id))||references.get(kind+':'+row?.id)||'';}
export function businessSource(kind,row,field){
 if(typeof row==='string')return row;
 if(kind==='request'){
  if(field==='title')return Array.isArray(row?.testItems)?row.testItems.join('、'):row?.title||row?.test||'';
  if(field==='customer_name')return row?.customer||row?.customerName||'';
  if(field==='notes')return row?.notes||row?.remarks||'';
 }
 return String(row?.[field]??'');
}
export function businessText(kind,row,field,options={}){
 const source=options.source??businessSource(kind,row,field),language=options.language??readUiPreferences().language;
 if(language!=='en')return source;
 const item=records.get(key(kind,businessRecordId(kind,row),field));
 if(item?.state==='READY'&&item.source===source&&item.english)return item.english;
 // Known lab terms are safe without a model. Never guess a business name.
 if(NAME_FIELDS.has(field))return source;
 return offlineTranslation({field,source})||source;
}
export function businessSearchText(kind,row){
 return (DATA_TEXT_FIELDS[kind]||[]).flatMap(field=>[businessSource(kind,row,field),businessText(kind,row,field,{language:'en'})]).join(' ');
}
export function businessDisplayText(kind,row,field,options={}){
 const language=options.language??readUiPreferences().language,value=businessText(kind,row,field,{...options,language});
 return businessNounCase(value,field,{language,protectedTerms:[row?.id,row?.model,row?.serial,row?.serialNumber,row?.productCode,businessText(kind,row,kind==='request'?'customer_name':'manufacturer',{language})]});
}
export function trialDisplayName(name,language=readUiPreferences().language){
 if(language!=='en')return name;
 const row=trialNames.get(name),value=row?businessText('trial',row,'name',{language}):offlineTranslation({field:'name',source:name})||name;return englishTitleCase(value);
}
