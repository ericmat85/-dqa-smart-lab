import {randomUUID} from 'node:crypto';
import {DATA_TEXT_FIELDS,NAME_FIELDS,offlineTranslation,validEnglishTranslation,hasChinese,nameSafeValidationSource} from '../../src/dataTranslationPolicy.mjs';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export async function refreshOfflineBusinessText({rpc,session,kind,id}){
 const context=await rpc('business_text_context',{p_tenant:session.tenant,p_kind:kind,p_id:id},session.access);
 if(!context||!Array.isArray(context.fields)||!Array.isArray(context.approved_names))throw Error('TRANSLATION_CONTEXT_UNAVAILABLE');
 if(!context.can_edit)return context;
 for(const item of context.fields){
  if(item.state==='READY'||!hasChinese(item.source))continue;
  const english=offlineTranslation({...item,approvedNames:context.approved_names});
  if(!english||!validEnglishTranslation(item.source,english,{approvedName:NAME_FIELDS.has(item.field)}))continue;
  await rpc('save_business_text',{p_tenant:session.tenant,p_kind:kind,p_id:id,p_field:item.field,
   p_source_revision:item.source_revision,p_source_hash:item.source_hash,p_expected_translation:item.translation_revision,
   p_glossary_revision:context.glossary_revision,p_english:english,p_method:NAME_FIELDS.has(item.field)?'APPROVED_NAME':'LOCAL_TERMBOOK',p_operation:randomUUID()},session.access);
 }
 return rpc('business_text_context',{p_tenant:session.tenant,p_kind:kind,p_id:id},session.access);
}
export async function businessTextAfterSave(args){
 try{const data=await refreshOfflineBusinessText(args);return {available:true,fields:data.fields};}
 catch{return {available:false,fields:[],state:'ORIGINAL'};}
}
export async function handleDataTranslations({path,req,parsed,session,rpc,bodyOf,fields,ApiError,reply,markWrite}){
 if(parsed.searchParams.size)throw new ApiError(422,'QUERY_INVALID');
 if(path==='/translations/glossary'){
  if(req.method==='GET')return reply(200,{data:await rpc('business_text_glossary',{p_tenant:session.tenant},session.access)});
  if(req.method!=='POST')throw new ApiError(405,'METHOD_DENIED');
  const body=await bodyOf(req,110000);fields(body,['expected_revision','entries']);
  if(!Number.isSafeInteger(body.expected_revision)||body.expected_revision<0||!Array.isArray(body.entries)||body.entries.length>500||body.entries.some(n=>!n||Object.keys(n).sort().join(',')!=='english,scope,source'||!['customer','brand'].includes(n.scope)||typeof n.source!=='string'||!n.source.trim()||n.source.length>200||typeof n.english!=='string'||!n.english.trim()||n.english.length>200||hasChinese(n.english)))throw new ApiError(422,'TRANSLATION_FIELDS_INVALID');
  markWrite();return reply(200,{data:await rpc('save_business_text_glossary',{p_tenant:session.tenant,p_expected:body.expected_revision,p_entries:body.entries},session.access)});
 }
 const match=path.match(/^\/translations\/(equipment|material|trial|request)\/([a-f0-9-]{36})$/);
 if(!match||!UUID.test(match[2]))throw new ApiError(404,'ROUTE_NOT_FOUND');
 const [,kind,id]=match;
 if(req.method==='GET')return reply(200,{data:await rpc('business_text_context',{p_tenant:session.tenant,p_kind:kind,p_id:id},session.access)});
 if(req.method!=='POST')throw new ApiError(405,'METHOD_DENIED');
 const body=await bodyOf(req,9000);fields(body,['action','field','source_revision','source_hash','expected_translation_revision','glossary_revision','english','operation_id']);
 if(body.action==='REFRESH'){
  if(Object.keys(body).length!==1)throw new ApiError(422,'TRANSLATION_FIELDS_INVALID');
  markWrite();return reply(200,{data:await refreshOfflineBusinessText({rpc,session,kind,id})});
 }
 if(body.action!=='SAVE'||!DATA_TEXT_FIELDS[kind].includes(body.field)||NAME_FIELDS.has(body.field)||!Number.isSafeInteger(body.source_revision)||body.source_revision<1||!Number.isSafeInteger(body.expected_translation_revision)||body.expected_translation_revision<0||!Number.isSafeInteger(body.glossary_revision)||body.glossary_revision<0||!/^[a-f0-9]{64}$/.test(body.source_hash||'')||!UUID.test(body.operation_id||''))throw new ApiError(422,'TRANSLATION_FIELDS_INVALID');
 const context=await rpc('business_text_context',{p_tenant:session.tenant,p_kind:kind,p_id:id},session.access),item=context.fields.find(f=>f.field===body.field);
 if(!context.can_edit)throw new ApiError(403,'TRANSLATION_ACCESS_DENIED');
 if(!item||item.source_hash!==body.source_hash||item.source_revision!==body.source_revision||item.translation_revision!==body.expected_translation_revision||context.glossary_revision!==body.glossary_revision)throw new ApiError(409,'TRANSLATION_SOURCE_CHANGED');
 const safeSource=nameSafeValidationSource(context,item);
 if(!validEnglishTranslation(safeSource,body.english)||context.fields.some(f=>NAME_FIELDS.has(f.field)&&f.source&&item.source.includes(f.source)&&!body.english.includes(nameSafeValidationSource(context,{source:f.source}))))throw new ApiError(422,'TRANSLATION_PROTECTED_TOKEN_CHANGED');
 markWrite();const data=await rpc('save_business_text',{p_tenant:session.tenant,p_kind:kind,p_id:id,p_field:body.field,p_source_revision:body.source_revision,p_source_hash:body.source_hash,p_expected_translation:body.expected_translation_revision,p_glossary_revision:body.glossary_revision,p_english:body.english,p_method:'MANUAL',p_operation:body.operation_id},session.access);
 return reply(200,{data});
}
