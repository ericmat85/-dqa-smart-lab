// Keep every selected value and citation while avoiding repeated JSON field names.
export function compactAIContext(context){
 const clean=JSON.parse(JSON.stringify(context));
 if(!Array.isArray(clean.records)||clean.records.length<4)return shareFirstReviewText(clean);
 const tables=[];
 for(const record of clean.records){
  const columns=Object.keys(record).sort(),schema=JSON.stringify(columns),last=tables.at(-1);
  if(last&&JSON.stringify(last.columns)===schema)last.rows.push(columns.map(k=>record[k]));
  else tables.push({columns,rows:[columns.map(k=>record[k])]});
 }
 const candidate={...clean,records_format:'columnar-v1',record_count:clean.records.length,record_tables:tables};delete candidate.records;
 return shareFirstReviewText(Buffer.byteLength(JSON.stringify(candidate))<Buffer.byteLength(JSON.stringify(clean))?candidate:clean);
}

export function conciseAIQuestion(engine,question){
 const guide=engine==='E1'?'Follow the JSON schema. Summary at most 12 words; at most three findings of 12 words each. Empty sections and selected_candidate_id. Cite only supplied reference IDs. Total narrative under 60 words.':engine==='E3'
  ?'Follow the JSON schema. Use one short summary and one short sentence per section; keep the narrative under 180 words. Retain citations and missing evidence. Shorten long headings.'
  :'Follow the JSON schema. Use one short summary and at most three one-sentence priority findings, under 180 words total. Retain citations and necessary limitations.';
 return question.length+guide.length+2<=4000?question+'\n\n'+guide:question;
}

// Prior generated replies are interpretation hints, not current source evidence.
// Keep complete turns only and disclose omissions instead of cutting any text.
export function boundedAIHistory(history,maxBytes=512){
 if(!Array.isArray(history)||!history.length)return {};
 const kept=[];
 for(const turn of history){
  if(Buffer.byteLength(JSON.stringify([...kept,turn]))>maxBytes)break;
  kept.push(turn);
 }
 return {history_for_interpretation_only:kept,history_turns_omitted:history.length-kept.length,history_policy:'COMPLETE_RECENT_TURNS_ONLY; CURRENT_RECORDS_NOT_TRUNCATED'};
}

export const AI_SYSTEM_GUIDE='AI gives advice/drafts only. Humans submit, sign, approve and save plans. Reservations use whole days; actual test hours are separate. U is required. Equipment endpoint configuration is not proof of hardware connection. Data is shared; display preferences may be browser-local.';
export const AI_METHOD_GUIDE='Catalog reference: humidity 250H continuous; vibration 20H/unit, one unit at a time, weekdays. Other conditions follow the catalog and approved case protocol.';

// Advice needs the reviewed dates/resources/conditions. Concurrency tokens remain
// enforced against the complete database plan before and after generation.
export function firstReviewPlanContext(plan){
 const internal=new Set(['start_ms','end_ms','document_id','sample_code','flow_version','date_basis','trial_revision','executor_revision','sample_revision','equipment_revisions','reserve_from','reserve_until','execution_ends_at','nominal_execution_ends_at']);
 const project=value=>Array.isArray(value)?value.map(project):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([key])=>!internal.has(key)).map(([key,v])=>[key,project(v)])):value;
 return {coverage:'REVIEW_FACTS; concurrency tokens and duplicate clock representations verified server-side',...project(plan)};
}

// Lossless text sharing for request/plan/report reviews. Citations and source
// facts remain complete; no truncation, summarization or budget-limit changes.
export function shareFirstReviewText(context){
 if((!context.first_review&&!context.signature_metadata)||context.shared_text||context.context_text_format)return context;
 const strings=[];let collision=false;
 function visit(value){if(typeof value==='string')strings.push(value);else if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object'){if('$text'in value||'$join'in value)collision=true;Object.values(value).forEach(visit);}}
 visit(context);if(collision)return context;
 const candidates=[...new Set(strings)].filter(s=>s.length>=24&&strings.filter(v=>v.includes(s)).length>1).sort((a,b)=>b.length-a.length);
 if(!candidates.length)return context;
 const pool=[],indices=new Map();
 function encodeString(value){for(const text of candidates){const at=value.indexOf(text);if(at<0)continue;let index=indices.get(text);if(index===undefined){index=pool.length;indices.set(text,index);pool.push(text);}const ref={$text:index};return value===text?ref:{$join:[...(at?[value.slice(0,at)]:[]),ref,...(at+text.length<value.length?[value.slice(at+text.length)]:[])]};}return value;}
 function encode(value){if(typeof value==='string')return encodeString(value);if(Array.isArray(value))return value.map(encode);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,encode(v)]));return value;}
 const packed={...encode(context),context_text_format:'shared-text-v1: {$text:i} means shared_text[i]; {$join:[...]} concatenates literal strings and text references.',shared_text:pool};
 return Buffer.byteLength(JSON.stringify(packed))<Buffer.byteLength(JSON.stringify(context))?packed:context;
}
