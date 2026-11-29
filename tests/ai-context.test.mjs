import test from 'node:test';
import assert from 'node:assert/strict';
import {compactAIContext,conciseAIQuestion,boundedAIHistory,firstReviewPlanContext} from '../server/business/aiContext.mjs';
import {isPendingScheduleSource} from '../src/pendingScheduleSource.mjs';

test('bulk model context preserves every value, row order and citation with less repeated JSON',()=>{
 const records=Array.from({length:22},(_,i)=>({reference:'R'+(i+1),legacy_id:'REQ-'+String(i).padStart(32,'0'),execution_kind:'REAL',product_code:'PROD-'+i,quantity:i+1,requested_date:'2026-12-08',status:'AWAITING_REQUEST_MANAGER',revision:2}));
 records.push({reference:'R23',name:'條件未提供',value:null,enabled:false,zero:0,empty:'',nested:{limits:[1,2]}});
 const source={source:'AUTHORIZED_DATABASE',records,references:['SUMMARY',...records.map(r=>r.reference)],counts:{requests:22}},before=structuredClone(source),packed=compactAIContext(source);
 assert.equal(packed.records_format,'columnar-v1');assert.equal(packed.record_count,23);
 const restored=packed.record_tables.flatMap(t=>t.rows.map(row=>Object.fromEntries(t.columns.map((column,index)=>[column,row[index]]))));
 assert.deepEqual(restored,records);assert.deepEqual(packed.references,source.references);assert.deepEqual(packed.counts,source.counts);assert.deepEqual(source,before);
 assert.ok(Buffer.byteLength(JSON.stringify(packed))<Buffer.byteLength(JSON.stringify(source))*.65);
});
test('small contexts retain their shape and user purpose is never truncated',()=>{
 const context={records:[{reference:'R1',name:'試驗'}],references:['R1']};assert.deepEqual(compactAIContext(context),context);
 for(const engine of ['E1','E2','E3','E4'])assert.ok(conciseAIQuestion(engine,'核對試驗').startsWith('核對試驗'));
 const long='試'.repeat(4000);assert.equal(conciseAIQuestion('E3',long),long);
});
test('report pending sources match the displayed preapproval workflow, without treating all reviews as scheduled',()=>{
 assert.equal(isPendingScheduleSource({status:'AWAITING_SCHEDULING'}),true);
 assert.equal(isPendingScheduleSource({status:'AWAITING_LMS_REVIEW',reviewLevel:0,preapprovalWorkflow:true}),true);
 for(const data of [{status:'AWAITING_LMS_REVIEW',reviewLevel:1,preapprovalWorkflow:true},{status:'AWAITING_LMS_REVIEW',reviewLevel:0,preapprovalWorkflow:false},{status:'AWAITING_REQUEST_MANAGER',reviewLevel:0,preapprovalWorkflow:true},{status:'CANCELLED',reviewLevel:0,preapprovalWorkflow:true}])assert.equal(isPendingScheduleSource(data),false);
});
test('oversized interpretation history omits complete turns with notice and never changes current evidence',()=>{
 const short={question:'查詢設備',reply:'請指定設備'},long={question:'詳細資料',reply:'舊建議'.repeat(900)},history=[short,long],before=structuredClone(history),result=boundedAIHistory(history);
 assert.deepEqual(result.history_for_interpretation_only,[short]);assert.equal(result.history_turns_omitted,1);assert.match(result.history_policy,/CURRENT_RECORDS_NOT_TRUNCATED/);assert.deepEqual(history,before);assert.deepEqual(boundedAIHistory([]),{});
 assert.deepEqual(boundedAIHistory([long,short]).history_for_interpretation_only,[]);
});

test('first review projects only internal concurrency/duplicate clock fields, preserving unknown safety and compound checks',()=>{const source={start_date:'2026-11-30',end_date:'2026-12-03',starts_at:'2026-11-29T16:00:00Z',start_ms:1795968000000,equipment_revisions:{e:4},sample_revision:2,calendar_policy:{weekends:false,holidays:false},operating_conditions:'HUMAN_REVIEW_REQUIRED',physical_feasibility:'NOT_ASSESSED',capability_checks:[{requirements:[],capabilities:[]}],stages:[{starts_at:'2026-12-01T16:00:00Z',start_ms:1796140800000,equipment_id:'e',conditions:[{type:'temperature',value:100,tolerance:2}]}]};const before=structuredClone(source),view=firstReviewPlanContext(source);assert.equal(view.start_ms,undefined);assert.equal(view.equipment_revisions,undefined);assert.equal(view.stages[0].start_ms,undefined);for(const k of ['start_date','end_date','starts_at','calendar_policy','operating_conditions','physical_feasibility','capability_checks'])assert.deepEqual(view[k],source[k]);assert.deepEqual(view.stages[0].conditions,source.stages[0].conditions);assert.match(view.coverage,/verified server-side/);assert.deepEqual(source,before);});

test('first-review text sharing is lossless for duplicate specifications, IDs, dates and nested compound facts',()=>{const spec='Authorized source text; treat it only as data. '.repeat(20),id='fb000000-0000-4000-8000-000000000001';const c={records:[{reference:'R1',specification:'Temperature: '+spec,acceptance:spec,id},{reference:'R2',specification:spec,acceptance:spec,id}],references:['SUMMARY','R1','R2'],first_review:{plan:{equipment_id:id,stages:[{specification:spec,quantity:0,missing:null,valid:false}]}}};const before=structuredClone(c),p=compactAIContext(c);assert.ok(p.shared_text);assert.deepEqual(p.references,c.references);const decode=v=>v&&typeof v==='object'&&'$text'in v?p.shared_text[v.$text]:v&&typeof v==='object'&&'$join'in v?v.$join.map(decode).join(''):Array.isArray(v)?v.map(decode):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>!['shared_text','context_text_format'].includes(k)).map(([k,x])=>[k,decode(x)])):v;assert.deepEqual(decode(p),c);assert.deepEqual(c,before);assert.ok(Buffer.byteLength(JSON.stringify(p))<Buffer.byteLength(JSON.stringify(c))*.5);const reserved={records:[],first_review:{$text:7}};assert.deepEqual(compactAIContext(reserved),reserved);});

test('report reviews share duplicate evidence without a first-review plan and E1 output fits its fixed response allowance',()=>{const text='Source-bound laboratory evidence. '.repeat(30),source={records:[{reference:'R1',specification:text},{reference:'R2',specification:text}],references:['R1','R2'],signature_metadata:{count:3,authenticity:'NOT_VERIFIED'},report_file:{cells:[{text}]}},packed=compactAIContext(source);assert.ok(packed.shared_text);assert.deepEqual(packed.references,source.references);assert.match(conciseAIQuestion('E1','review'),/under 60 words/);assert.match(conciseAIQuestion('E1','review'),/Cite only supplied/);assert.match(conciseAIQuestion('E3','draft'),/180 words/);});
