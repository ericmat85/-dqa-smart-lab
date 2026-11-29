// Business values have their own translation lifecycle. Never reuse menu text
// composition for identifiers, quantities, units or signed document contents.
export const DATA_TEXT_FIELDS=Object.freeze({
 equipment:['name','category','notes','location','maintenancePlan','manufacturer'],
 material:['name','category','notes','location','specification','manufacturer'],
 trial:['name'],request:['title','notes','project','customer_name'],
});
export const NAME_FIELDS=new Set(['manufacturer','customer_name']);
export const hasChinese=value=>/\p{Script=Han}/u.test(String(value??''));
export function sourceFields(kind,row={}){
 const d=kind==='request'?row.form_details||{}:row.display_details||{};
 if(kind==='trial')return {name:row.name||''};
 if(kind==='request')return {title:Array.isArray(d.testItems)?d.testItems.join('、'):'',notes:d.notes||'',project:d.project||'',customer_name:row.customer_name||''};
 return Object.fromEntries((DATA_TEXT_FIELDS[kind]||[]).map(field=>[field,row[field]??d[field]??'']));
}
// These are lab vocabulary, not a general-purpose model. Unknown free text must
// remain original; no partial word replacement or invented customer/brand names.
export const LAB_TERMBOOK=Object.freeze({
 '高溫試驗':'High-temperature test','低溫試驗':'Low-temperature test',
 '高溫高濕放置試驗':'High-temperature high-humidity storage test','溫度循環':'Temperature cycling',
 '熱衝擊':'Thermal shock','振動試驗':'Vibration test','機械衝擊試驗':'Mechanical shock test',
 '鹽霧試驗':'Salt spray test','日照試驗':'Weathering test','溫濕度試驗':'Temperature and humidity test',
 '防塵試驗':'Dust test','拉力試驗':'Tensile test','量測觀察':'Measurement and observation',
 'IPX6K 防水試驗':'IPX6K water ingress test','ESD 靜電':'ESD electrostatic discharge','EMC 電磁相容':'EMC electromagnetic compatibility',
 '操作前確認安全防護。':'Check the safety guards before operation.',
 '跌落試驗':'Drop test','插拔試驗':'Insertion and withdrawal test','電壓變動試驗':'Voltage variation test',
 '高溫運作試驗':'High-temperature operating test','一般性能試驗':'General performance test',
 '複合式環境試驗':'Combined environmental test','環境試驗箱':'Environmental chamber',
 '恆溫恆濕機':'Temperature and humidity chamber','高溫爐':'High-temperature oven',
 '振動試驗機':'Vibration test machine','拉力試驗機':'Tensile test machine',
 '可程式直流電源試驗台':'Programmable DC power test bench','耗材':'Consumables',
 '工具':'Tools','治具':'Fixtures','測試治具':'Test fixture','溫度試驗':'Temperature test',
 '機械試驗':'Mechanical test','電性試驗':'Electrical test','環境試驗':'Environmental test',
});
export function offlineTranslation({field,source,approvedNames=[]}){
 if(typeof source!=='string'||!source)return null;
 if(NAME_FIELDS.has(field))return approvedNames.find(n=>n.scope===(field==='customer_name'?'customer':'brand')&&n.source===source)?.english||null;
 if(!hasChinese(source))return source;
 if(LAB_TERMBOOK[source])return LAB_TERMBOOK[source];
 // Only a complete, known name with a separate equipment suffix is composable.
 const suffix=source.match(/^(.*?)(\s+(?:#[A-Za-z0-9-]+|[A-Za-z0-9-]+))$/);
 if(field==='name'&&suffix&&LAB_TERMBOOK[suffix[1]])return LAB_TERMBOOK[suffix[1]]+suffix[2];
 if(field==='title'){
  const parts=source.split('、');
  if(parts.length>1&&parts.every(part=>LAB_TERMBOOK[part]||!hasChinese(part)))return parts.map(part=>LAB_TERMBOOK[part]||part).join('、');
 }
 return null;
}
export function numericTokens(text){return String(text).match(/[+-]?\d+(?:\.\d+)?/g)||[];}
export function protectedTokens(text){return String(text).match(/#[A-Za-z]+-\d+|[A-Za-z][A-Za-z0-9_.:/+%-]*|[°µμΩ%]+[A-Za-z0-9/]*/g)||[];}
export function numericUnitTokens(text){return String(text).match(/[-+]?\d+(?:\.\d+)?(?:\s*(?:±|\+\/-|[~～–])\s*[-+]?\d+(?:\.\d+)?)?\s*(?:°[CF]|℃|%RH|[A-Za-zµμΩ%][A-Za-z0-9_.:/+%²³^-]*|小時|分鐘|秒|公斤|公分|公尺|件)/g)||[];}
export function nameSafeValidationSource(context,item){
 let source=item.source;
 for(const name of context.fields.filter(f=>NAME_FIELDS.has(f.field)&&f.source)){
  if(!source.includes(name.source))continue;
  const scope=name.field==='customer_name'?'customer':'brand',approved=context.approved_names.find(n=>n.scope===scope&&n.source===name.source);
  if(approved)source=source.replaceAll(name.source,approved.english);
 }
 return source;
}
export function validEnglishTranslation(source,english,{approvedName=false}={}){
 if(typeof english!=='string'||!english.trim()||english.length>6000||/[<>]/.test(english)||[...english].some(c=>c.charCodeAt(0)<32&&!['\n','\r','\t'].includes(c)))return false;
 if(approvedName)return !hasChinese(english);
 if(JSON.stringify(numericTokens(source))!==JSON.stringify(numericTokens(english)))return false;
 const englishTokens=protectedTokens(english);let position=0;
 for(const token of protectedTokens(source)){
  const at=englishTokens.indexOf(token,position);if(at<0)return false;position=at+1;
 }
 for(const token of numericUnitTokens(source))if(!english.includes(token))return false;
 return true;
}
