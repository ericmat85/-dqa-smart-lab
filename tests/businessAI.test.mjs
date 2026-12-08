import test from 'node:test';import {createHmac} from 'node:crypto';import assert from 'node:assert/strict';
import {createBusinessHandler,COOKIE,openSession} from '../server/business/handler.mjs';
import {createBusinessClient} from '../src/businessClient.mjs';
import {spawnSync} from 'node:child_process';
const A='a0000000-0000-0000-0000-000000000001',U='10000000-0000-0000-0000-000000000001';
const env={BUSINESS_SUPABASE_SERVICE_ROLE_KEY:'x.'+Buffer.from(JSON.stringify({role:'service_role',ref:'mmazbwzdiizabikmiily'})).toString('base64url')+'.synthetic',BUSINESS_AI_ENABLED:'true',BUSINESS_AI_GATEWAY_SECRET:'FAKE_BUSINESS_AI_TEST_SECRET_1234567890',BUSINESS_AI_BACKEND_URL:'https://dqa-e4-mock-4fbdeebf.onrender.com',BUSINESS_ENABLED:'true',BUSINESS_ORIGIN:'https://preview.test',BUSINESS_SUPABASE_URL:'https://mmazbwzdiizabikmiily.supabase.co',BUSINESS_SUPABASE_ANON_KEY:'eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({role:'anon',ref:'mmazbwzdiizabikmiily'})).toString('base64url')+'.synthetic',BUSINESS_COOKIE_KEY:Buffer.alloc(32,7).toString('base64url')};
function fixture(){const sessions=new Map(),calls=[];let failWrite=false,failRevocation=false,maintenanceError=null,mode="ok",admin=true;let requestRows=null,scheduleRows=[],preapproval=[],history=[],reviewContext=null;const operations=new Map();const fetchImpl=async(raw,options={})=>{
 const url=new URL(raw);calls.push({url,options});assert.equal(options.redirect,'error');
 const body=options.body?JSON.parse(options.body):{};const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json',...headers}});

 if(url.origin===env.BUSINESS_AI_BACKEND_URL){
  const at=options.headers['X-Business-AI-At'],raw=options.body||'';assert.equal(options.headers['X-Business-AI-Signature'],createHmac('sha256',env.BUSINESS_AI_GATEWAY_SECRET).update(`BUSINESS_AI_V1.${options.method}.${url.pathname}.${at}.${raw}`).digest('hex'));
  if(url.pathname==='/__business_ai/health')return json({data:{engines:{E1:{ready:true},E2:{ready:true},E3:{ready:true},E4:{ready:true}},model_call_performed:false}});
  if(url.pathname==='/__business_ai/settings'){if(mode==='settings-lost')throw Error('synthetic lost config response');return json({data:body.action==='READ'?{engine:body.engine,revision:0,enabled:true,key_configured:true,key_mask:'••••TEST',model_call_performed:false}:{engine:body.engine,revision:body.body.expected_revision+1,operation_id:body.body.operation_id,saved:true,model_call_performed:false}});}
  if(url.pathname==='/__business_ai/result'){const entry=operations.get(body.operation_id);return json({data:entry?.provider?{state:'SUCCEEDED',data:entry.provider}:{state:'NOT_FOUND'}});}
  assert.equal(url.pathname,'/__business_ai/generate');assert.equal(body.subject.length,64);assert.ok(!JSON.stringify(body).includes('synthetic@example.invalid'));assert.ok(!JSON.stringify(body).includes('ACCESS_TOKEN'));
  if(mode==='network')throw Error('synthetic transport loss');
  const packet={engine:body.engine,operation_id:body.operation_id,execution_mode:mode==='mock'?'MOCK':'LIVE_PROVIDER',real_ai:mode!=='mock',provider:'openai_responses',model:mode==='model-sol'?'gpt-6-sol':mode==='model-disabled'?'gpt-6.2-sol':'gpt-6-luna',provider_request_id:'req_SYNTHETIC_TRANSPORT_ONLY',provider_response_id:'resp_SYNTHETIC_TRANSPORT_ONLY',trace_id:'I-'+'a'.repeat(32),response_language:body.language,usage:{input_tokens:80,output_tokens:40},estimated_cost_usd:mode==='model-sol'?'0.00056':'0.000028',result:{engine:body.engine,summary:'合成傳輸測試，未呼叫真實模型。',findings:[],sections:[],references:['SUMMARY'],selected_candidate_id:body.engine==='E2'?'C1':''}};operations.get(body.operation_id).provider=packet;return json({data:packet});
 }
 assert.equal(url.origin,env.BUSINESS_SUPABASE_URL);
 const aiName=url.pathname.split('/').pop();
 if(aiName==='prepare_business_ai'){assert.equal(options.headers.Authorization,'Bearer ACCESS_TOKEN');assert.equal(body.p_tenant,A);const old=operations.get(body.p_operation);if(old){if(JSON.stringify(old.input)!==JSON.stringify(body.p_input))return json({message:'AI_OPERATION_CONFLICT'},400);return json({dispatch:old.state==='PREPARED',state:old.state});}operations.set(body.p_operation,{state:'PREPARED',engine:body.p_engine,input:body.p_input});return json({dispatch:true});}
 if(aiName==='claim_business_ai'){assert.notEqual(options.headers.Authorization,'Bearer ACCESS_TOKEN');const op=operations.get(body.p_operation);if(op.state!=='PREPARED')return json(false);op.state='DISPATCHED';op.source=body.p_source_data;return json(true);}
 if(aiName==='finish_business_ai'){const op=operations.get(body.p_operation);op.state=body.p_state;op.data=body.p_result;op.error_code=body.p_error;return json(true);}
 if(aiName==='business_ai_result'){const op=operations.get(body.p_operation);return json(op?{state:op.state,engine:op.engine,data:op.data,candidate_source:op.source?.candidates,error_code:op.error_code}:{state:'NOT_FOUND'});}
 if(aiName==='business_ai_overview')return json({records:[]});
 if(aiName==='preapproval_context')return json({...reviewContext,...(mode==='review-stale'&&calls.filter(x=>x.url.pathname.endsWith('/preapproval_context')).length>1?{sample_revision:99}:{})});
 if(aiName==='preapproval_snapshot')return json({preapproval_requests:preapproval});
 if(url.pathname==='/rest/v1/schedules')return json(scheduleRows);
 if(aiName==='business_ai_conversation')return json(history);
 if(aiName==='clear_business_ai_conversation')return json(true);
 if(aiName==='business_ai_schedule_candidates')return json({candidates:[{id:'C1',command:{request_id:requestID},plan:{sample_space_units:2,start_date:'2026-12-01',end_date:'2026-12-11',allocations:[{equipment_id:equipmentID}],executor_label:'合成執行人',calendar:'CONTINUOUS',hours_per_batch:250}}]});
 if(aiName==='validate_business_ai_schedule')return json({valid:true});
 if(url.pathname==='/rest/v1/requests')return json(requestRows||[{id:requestID,legacy_id:'REQ-SYNTHETIC',trial_id:trialID,product_code:'SYNTHETIC',quantity:3,specification:'250 小時',revision:6,status:'AWAITING_SCHEDULING'}]);
 if(url.pathname==='/rest/v1/trial_definitions')return json([{id:trialID,legacy_id:'TRIAL-SYNTHETIC',name:'高溫高濕',aliases:[],specification:'250 小時',duration_hours:250,revision:1}]);
 if(url.pathname==='/rest/v1/equipment')return json([{id:equipmentID,legacy_id:'EQ-001',name:'合成環境試驗箱',space_units:6,revision:1}]);
 if(['/rest/v1/reports','/rest/v1/request_signatures','/rest/v1/materials'].includes(url.pathname))return json([]);
 if(url.pathname==='/auth/v1/signup')return json({user:{id:U},session:null});
 if(url.pathname==='/auth/v1/token')return body.password==='wrong'?json({message:'Invalid login'},400):json({access_token:'ACCESS_TOKEN',refresh_token:'REFRESH_TOKEN',expires_in:3600});
 if(url.pathname==='/auth/v1/user')return options.method==='PUT'?json({id:U}):json({id:U,email:'synthetic@example.invalid',email_confirmed_at:new Date().toISOString()});
 if(url.pathname==='/auth/v1/logout')return new Response(null,{status:204});
 const rpc=url.pathname.split('/').pop();
 if(rpc==='public_account_entry_status')return json({activation_available:true});
 if(rpc==='revoke_other_own_browser_sessions')return json(2);
 if(['maintenance_overview','preview_case_cleanup','execute_case_cleanup','restore_case_cleanup','case_cleanup_result'].includes(rpc)){assert.equal(body.p_tenant,A);if(maintenanceError)return json({message:maintenanceError},400);if(failWrite&&rpc==='execute_case_cleanup')throw Error('synthetic lost acknowledgement');return json({source:'DATABASE',state:rpc==='restore_case_cleanup'?'RESTORED':'RECYCLED'});}
 if(rpc==='human_workflow_snapshot'){assert.equal(body.p_tenant,A);return json({human_reports:[],human_report_events:[],human_schedules:[],human_workflow_enabled:false});}
 if(rpc==='schedule_draft_snapshot'){assert.equal(body.p_tenant,A);return json({schedule_drafts:[],schedule_executors:[],schedule_draft_scope:'DRAFT_ONLY',formal_booking_enabled:false});}
 if(['prepare_schedule_draft','execute_schedule_draft','schedule_draft_result'].includes(rpc)){assert.equal(body.p_tenant,A);if(maintenanceError)return json({message:maintenanceError},400);if(failWrite&&rpc==='execute_schedule_draft')throw Error('synthetic lost acknowledgement');return json({state:rpc==='prepare_schedule_draft'?'PLANNED':'SAVED',id:body.p_operation,reserved:false});}
 if(rpc==='original_ui_snapshot'){assert.equal(body.p_tenant,A);return json({requests:[],members:[],trials:[]});}
 if(['access_directory_with_invitations','access_result_with_invitation','save_access_with_invitation','resolve_access_with_deletion'].includes(rpc)){assert.equal(body.p_tenant,A);if(maintenanceError)return json({message:maintenanceError},400);if(failWrite&&rpc==='save_access_with_invitation')throw Error('synthetic lost acknowledgement');return json({source:'DATABASE',state:'SAVED'});}
 if(['prepare_resource_operation','execute_resource_operation','resource_operation_result'].includes(rpc)){assert.equal(body.p_tenant,A);if(maintenanceError)return json({message:maintenanceError},400);if(failWrite&&rpc==='execute_resource_operation')throw Error('synthetic lost acknowledgement');return json({state:rpc==='prepare_resource_operation'?'PLANNED':'SAVED',id:body.p_operation});}
 if(url.pathname==='/rest/v1/resource_events'){assert.equal(url.searchParams.get('tenant_id'),'eq.'+A);return json([],200,{'content-range':'*/0'});}
 if(['prepare_request_operation','execute_request_operation','request_operation_result','request_signature_image','request_document_version'].includes(rpc)){assert.equal(body.p_tenant,A);if(maintenanceError)return json({message:maintenanceError},400);if(failWrite&&rpc==='execute_request_operation')throw Error('synthetic lost acknowledgement');return json({state:rpc==='prepare_request_operation'?'PLANNED':'SAVED',id:body.p_operation||body.p_id});}
 if(['prepare_human_operation','execute_human_operation','human_operation_result'].includes(rpc)){assert.equal(body.p_tenant,A);if(maintenanceError)return json({message:maintenanceError},400);if(failWrite&&rpc==='execute_human_operation')throw Error('synthetic lost acknowledgement');return json({state:rpc==='prepare_human_operation'?'PLANNED':'SAVED',id:body.p_operation});}
 if(rpc==='claim_pending_memberships')return json(0);
 if(rpc==='connection_context')return json({user_id:U,memberships:[{id:'member',tenant_id:A,display_name:'Synthetic',tenant_name:'Synthetic Lab',permissions:[],is_admin:admin,systems:['lms','lab','request'],pages:['settings']}]});
 if(rpc==='open_browser_session'){sessions.set(body.p_id,{tenant:body.p_tenant,hash:body.p_nonce_sha256,revoked:false});return json({id:body.p_id,expires_at:new Date(Date.now()+28800000).toISOString()});}
 if(rpc==='check_browser_session'){const s=sessions.get(body.p_id);return json(s&&!s.revoked&&s.hash===body.p_nonce_sha256?s.tenant:null);}
 if(rpc==='revoke_browser_session'){if(failRevocation)return json(false);const s=sessions.get(body.p_id);if(s)s.revoked=true;return json(!!s);}
 if(['create_request_draft','update_request_draft'].includes(rpc)){if(failWrite)throw new Error('synthetic network failure');if(body.p_data.status)return json({message:'DRAFT_FIELDS_INVALID'},400);return json({id:body.p_id,status:'DRAFT',revision:1});}
 if(url.pathname==='/rest/v1/requests'){assert.equal(url.searchParams.get('tenant_id'),'eq.'+A);return json([] ,200,{'content-range':'*/0'});}
 throw Error('Unexpected upstream '+url.pathname);
 };const handler=createBusinessHandler({env,fetchImpl});return {handler,calls,operations,setReviewContext:v=>{reviewContext=v;},setRows:rows=>{requestRows=rows;},setSchedules:rows=>{scheduleRows=rows;},setPreapproval:rows=>{preapproval=rows;},setHistory:rows=>{history=rows;},setAdmin:v=>{admin=v;},setMode:v=>{mode=v;},fetchImpl,setMaintenanceError:v=>{maintenanceError=v;},setFailWrite:v=>{failWrite=v;},setFailRevocation:v=>{failRevocation=v;}};}
async function call(handler,path,options={}){const req={url:options.url||'/api/business'+path,query:options.query,params:options.params,method:options.method||'GET',headers:{...(options.method?{'origin':env.BUSINESS_ORIGIN,'content-type':'application/json'}:{}),...(options.cookie?{cookie:options.cookie}:{}),...options.headers},body:options.body};const headers={};let result;const res={setHeader:(k,v)=>{headers[k.toLowerCase()]=v;},status(status){this.statusCode=status;return this;},json(body){result={status:this.statusCode,body,headers};return result;}};await handler(req,res);return result;}
async function login(f){const r=await call(f.handler,'/login',{method:'POST',body:{email:'synthetic@example.invalid',password:'synthetic-only'}});assert.equal(r.status,200,JSON.stringify(r.body));return r.headers['set-cookie'].split(';')[0];}

const requestID='ef000000-0000-4000-8000-000000000001',trialID='ef000000-0000-4000-8000-000000000002',equipmentID='ef000000-0000-4000-8000-000000000003';
const inputs={E1:{request_id:requestID,expected_revision:6,language:'zh-TW'},E2:{request_id:requestID,expected_revision:6,options:{sample_space_units:2},language:'zh-TW'},E3:{source_kind:'equipment',record_ids:[equipmentID],title:'合成設備報告',purpose:'實驗室設備概況',section_titles:['摘要'],language:'zh-TW'},E4:{question:'高溫高濕試驗規範是什麼',language:'zh-TW'}};
function aiBody(engine='E4'){return {engine,system:'lms',operation_id:crypto.randomUUID(),input:structuredClone(inputs[engine])};}
const providerCalls=f=>f.calls.filter(x=>x.url.pathname==='/__business_ai/generate');
test('all four engines use authenticated DB projection and signed backend, not Demo credentials',async()=>{for(const engine of ['E1','E2','E3','E4']){const f=fixture(),cookie=await login(f),b=aiBody(engine),r=await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.data.engine,engine);assert.equal(providerCalls(f).length,1);assert.equal(f.operations.get(b.operation_id).state,'SUCCEEDED');assert.ok(!f.calls.some(x=>/execute_.*operation|prepare_request_operation|execute_schedule/.test(x.url.pathname)));for(const c of f.calls.filter(x=>['requests','equipment','trial_definitions'].some(t=>x.url.pathname==='/rest/v1/'+t)))assert.equal(c.options.headers.Authorization,'Bearer ACCESS_TOKEN');}});
test('signed health and own operation lookup never invoke model',async()=>{const f=fixture(),cookie=await login(f);assert.equal((await call(f.handler,'/ai/status',{cookie})).status,200);assert.equal((await call(f.handler,'/ai/result/'+crypto.randomUUID(),{cookie})).body.data.state,'NOT_FOUND');assert.equal(providerCalls(f).length,0);});
test('missing auth, foreign origin and injected role/tenant cannot dispatch',async()=>{const f=fixture(),cookie=await login(f),b=aiBody();assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:b})).status,401);assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie,headers:{origin:'https://foreign.invalid'}})).status,403);for(const extra of [{tenant_id:'other'},{role:'admin'},{context:{}}])assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:{...b,...extra},cookie})).status,422);assert.equal(providerCalls(f).length,0);});
test('duplicate completed operation returns journal result without another model call',async()=>{const f=fixture(),cookie=await login(f),b=aiBody();for(let i=0;i<2;i++)assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie})).status,200);assert.equal(providerCalls(f).length,1);});
test('unknown delivery blocks redispatch and read-only lookup remains available',async()=>{const f=fixture(),cookie=await login(f),b=aiBody();f.setMode('network');let r=await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});assert.equal(r.body.outcome_unknown,true);assert.equal(f.operations.get(b.operation_id).state,'UNKNOWN');r=await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});assert.equal(r.status,409);assert.equal(providerCalls(f).length,1);assert.equal((await call(f.handler,'/ai/result/'+b.operation_id,{cookie})).body.data.state,'UNKNOWN');assert.equal(providerCalls(f).length,1);});
test('mock metadata never becomes a successful real provider result',async()=>{const f=fixture(),cookie=await login(f),b=aiBody();f.setMode('mock');const r=await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});assert.equal(r.status,502);assert.equal(r.body.error.code,'AI_PROVIDER_EVIDENCE_REQUIRED');assert.equal(f.operations.get(b.operation_id).state,'UNKNOWN');});
test('E4 excluded topics rejected before preparation or model call',async()=>{const f=fixture(),cookie=await login(f);for(const q of ['幫我刪除帳號與修改權限','DQA 品質問題追蹤怎麼用','今天台股買什麼']){const b=aiBody();b.input.question=q;assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie})).status,422);}assert.equal(providerCalls(f).length,0);assert.equal(f.operations.size,0);});
test('E1 stale request and E3 invisible source IDs cannot dispatch',async()=>{const f=fixture(),cookie=await login(f),b=aiBody('E1');b.input.expected_revision=1;assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie})).status,409);const c=aiBody('E3');c.input.record_ids=['foreign'];assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:c,cookie})).status,403);assert.equal(providerCalls(f).length,0);});
test('E2 candidates are validated after model recommendation and before user applies',async()=>{const f=fixture(),cookie=await login(f);const r=await call(f.handler,'/ai/generate',{method:'POST',body:aiBody('E2'),cookie});assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.data.candidates.length,1);assert.equal(r.body.data.selected_candidate_id,'C1');const n=providerCalls(f).length;assert.equal((await call(f.handler,'/ai/validate-schedule',{method:'POST',body:{command:r.body.data.candidates[0].command},cookie})).status,200);assert.equal(providerCalls(f).length,n);assert.equal(f.calls.filter(x=>x.url.pathname.endsWith('/validate_business_ai_schedule')).length,2);});
test('E4 clear uses conversation RPC without deleting business records or calling model',async()=>{const f=fixture(),cookie=await login(f);assert.equal((await call(f.handler,'/ai/clear',{method:'POST',body:{system:'lms'},cookie})).status,200);assert.equal(providerCalls(f).length,0);assert.equal(f.calls.filter(x=>x.url.pathname.endsWith('/clear_business_ai_conversation')).length,1);});
test('recovery verifies original provider evidence and does not generate again',async()=>{const f=fixture(),cookie=await login(f),b=aiBody();await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});f.operations.get(b.operation_id).state='UNKNOWN';const r=await call(f.handler,'/ai/result/'+b.operation_id,{cookie});assert.equal(r.body.data.state,'SUCCEEDED');assert.equal(providerCalls(f).length,1);});
test('unsupported interface language is rejected before model call',async()=>{const f=fixture(),cookie=await login(f),b=aiBody();b.input.language='xx';assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie})).status,422);assert.equal(providerCalls(f).length,0);});

test('generic laboratory test-catalog question retrieves trial definitions rather than substituting requests',async()=>{const f=fixture(),cookie=await login(f),b=aiBody();b.input.question='目前有哪些試驗項目與試驗資訊？';assert.equal((await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie})).status,200);const context=JSON.parse(providerCalls(f)[0].options.body).context;assert.ok(context.records.some(r=>r.name==='高溫高濕'));assert.equal(context.counts.trials,1);assert.ok(!context.records.some(r=>r.product_code));});

test('AI scheduling receives planner U while request review omits the legacy requester U',async()=>{const f=fixture(),cookie=await login(f);let r=await call(f.handler,'/ai/generate',{method:'POST',body:aiBody('E2'),cookie});assert.equal(r.status,200);let context=JSON.parse(providerCalls(f)[0].options.body).context;assert.equal(context.sample_space_units,2);assert.equal(context.sample_space_source,'PLANNER_INPUT');r=await call(f.handler,'/ai/generate',{method:'POST',body:aiBody('E1'),cookie});assert.equal(r.status,200);context=JSON.parse(providerCalls(f)[1].options.body).context;for(const record of context.records.filter(x=>x.reference.startsWith('requests:')))assert.equal(Object.hasOwn(record,'sample_space_units'),false);});

const settingsBody=()=>({operation_id:crypto.randomUUID(),expected_revision:0,enabled:false,model:'gpt-6-luna',per_call_usd:'0.04',total_cap_usd:'0.5',max_output_tokens:256,key_action:'KEEP'});
test('all four engine configuration routes use signed, workspace-bound admin settings without model calls',async()=>{
 const f=fixture(),cookie=await login(f);
 for(const engine of ['E1','E2','E3','E4']){
  const r=await call(f.handler,'/ai/settings/'+engine,{cookie});assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.data.engine,engine);assert.equal(r.body.data.can_manage,true);
  const b=settingsBody(),saved=await call(f.handler,'/ai/settings/'+engine,{method:'POST',body:b,cookie});assert.equal(saved.status,200);assert.equal(saved.body.data.saved,true);
 }
 const settings=f.calls.filter(x=>x.url.pathname==='/__business_ai/settings');assert.equal(settings.length,8);
 for(const c of settings){const b=JSON.parse(c.options.body);assert.match(b.workspace,/^[a-f0-9]{64}$/);assert.match(b.actor,/^[a-f0-9]{64}$/);assert.ok(!c.options.body.includes('ACCESS_TOKEN'));}
 assert.equal(providerCalls(f).length,0);
});
test('current database role blocks non-admin configuration reads and writes before reaching gateway',async()=>{
 const f=fixture(),cookie=await login(f);f.setAdmin(false);
 for(const method of ['GET','POST']){const r=await call(f.handler,'/ai/settings/E1',{method,body:method==='POST'?settingsBody():undefined,cookie});assert.equal(r.status,403);assert.equal(r.body.error.code,'AI_SETTINGS_ADMIN_REQUIRED');}
 assert.equal(f.calls.filter(c=>c.url.pathname==='/__business_ai/settings').length,0);
});
test('configuration route rejects anonymous callers, foreign origins, queries and scope injection',async()=>{
 const f=fixture(),cookie=await login(f);
 assert.equal((await call(f.handler,'/ai/settings/E4')).status,401);
 assert.equal((await call(f.handler,'/ai/settings/E4',{method:'POST',body:settingsBody(),cookie,headers:{origin:'https://foreign.invalid'}})).status,403);
 assert.equal((await call(f.handler,'/ai/settings/E4?tenant=other',{cookie})).status,422);
 for(const extra of [{workspace:'other'},{actor:'fake'},{tenant_id:'other'},{endpoint:'https://evil.invalid'}])assert.equal((await call(f.handler,'/ai/settings/E4',{method:'POST',body:{...settingsBody(),...extra},cookie})).status,422);
 assert.equal(f.calls.filter(c=>c.url.pathname==='/__business_ai/settings').length,0);
});
test('lost settings receipt is uncertain and never automatically resubmitted',async()=>{
 const f=fixture(),cookie=await login(f);f.setMode('settings-lost');const r=await call(f.handler,'/ai/settings/E2',{method:'POST',body:settingsBody(),cookie});assert.equal(r.status,503);assert.equal(r.body.outcome_unknown,true);assert.equal(f.calls.filter(c=>c.url.pathname==='/__business_ai/settings').length,1);assert.equal(providerCalls(f).length,0);
});

test('BFF accepts compatible selected models and refuses disabled profiles in provider evidence',async()=>{
 for(const [mode,status] of [['model-sol',200],['model-disabled',502]]){const f=fixture(),cookie=await login(f);f.setMode(mode);const r=await call(f.handler,'/ai/generate',{method:'POST',body:aiBody(),cookie});assert.equal(r.status,status,JSON.stringify(r.body));if(status===200)assert.equal(r.body.data.model,'gpt-6-sol');else assert.equal(r.body.error.code,'AI_PROVIDER_EVIDENCE_REQUIRED');assert.equal(providerCalls(f).length,1);}
});

test('bulk E4 and E3 keep all 22 authorized sources in a compact signed model packet',async()=>{
 for(const engine of ['E4','E3']){
  const f=fixture(),cookie=await login(f),rows=Array.from({length:22},(_,i)=>({id:'ef000000-0000-4000-8000-'+String(i+10).padStart(12,'0'),legacy_id:'REQ-'+String(i).padStart(32,'0'),execution_kind:'REAL',product_code:'VCU-A01',quantity:3,requested_date:'2026-12-08',status:'AWAITING_REQUEST_MANAGER',revision:2}));f.setRows(rows);
  if(engine==='E4')f.setHistory([{question:'舊問題',reply:'歷史建議'.repeat(1000)},{question:'前次問題',reply:'歷史建議'.repeat(1000)}]);
  const b=aiBody(engine);b.input=engine==='E4'?{question:'目前委託狀態有幾筆？',language:'zh-TW'}:{source_kind:'requests',record_ids:rows.map(r=>r.legacy_id),title:'試驗進度追蹤',purpose:'整理狀態與待辦',section_titles:['狀態','待辦'],language:'zh-TW'};
  const result=await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});assert.equal(result.status,200,JSON.stringify(result.body));const packet=JSON.parse(providerCalls(f)[0].options.body),context=packet.context;
  assert.equal(context.record_count,22);assert.equal(context.record_tables.reduce((n,t)=>n+t.rows.length,0),22);assert.equal(context.references.length,23);assert.equal(result.body.data.source.record_count,22);assert.ok(Buffer.byteLength(JSON.stringify(context))<4200);assert.equal(f.operations.get(b.operation_id).source.record_count,22);
  const budget=spawnSync('python',['-X','utf8','tests/business_ai_packet_probe.py'],{cwd:new URL('../',import.meta.url),env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'},input:JSON.stringify(packet),encoding:'utf8',timeout:20000});
  assert.equal(budget.status,0,budget.stderr);assert.match(budget.stdout,/ACTUAL_BACKEND_INPUT_BOUND_ACCEPTED/);
 }
});

test('E3 resolves visible preapproval pending rows and versioned real schedules without substituting foreign sources',async()=>{
 const f=fixture(),cookie=await login(f),pending={id:requestID,legacy_id:'REQ-PENDING',status:'AWAITING_LMS_REVIEW',request_review_level:0,revision:3},scheduled={id:equipmentID,legacy_id:'SCH-REQ-ACTUAL-V1',request_id:trialID,status:'BOOKED',revision:2};
 f.setRows([pending]);f.setSchedules([scheduled]);f.setPreapproval([{request_id:requestID,flow_version:'PREAPPROVAL_V2'}]);
 const b=aiBody('E3');b.input={source_kind:'schedules',record_ids:[scheduled.legacy_id,'SCH-'+pending.legacy_id],title:'排程交班',purpose:'整理目前來源',section_titles:[],language:'zh-TW'};
 const result=await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});assert.equal(result.status,200,JSON.stringify(result.body));const context=JSON.parse(providerCalls(f)[0].options.body).context;
 assert.equal(context.records.length,2);assert.equal(context.includes_awaiting_scheduling,false);assert.equal(context.includes_preapproval_pending,true);assert.equal(context.pending_sources_are_not_booked,true);assert.equal(context.records.find(r=>r.legacy_id===pending.legacy_id).status,'AWAITING_LMS_REVIEW');
 for(const change of ['missing-preapproval','foreign','active-schedule']){
  const next=aiBody('E3');next.input={...b.input,record_ids:['SCH-'+pending.legacy_id]};
  f.setPreapproval(change==='missing-preapproval'?[]:[{request_id:requestID,flow_version:'PREAPPROVAL_V2'}]);f.setSchedules(change==='active-schedule'?[{...scheduled,request_id:requestID}]:[]);if(change==='foreign')next.input.record_ids=['SCH-REQ-FOREIGN'];
  const denied=await call(f.handler,'/ai/generate',{method:'POST',body:next,cookie});assert.equal(denied.status,403);assert.equal(denied.body.error.code,'AI_REPORT_SOURCE_MISMATCH');
 }
 assert.equal(providerCalls(f).length,1);
});

test('first-stage E1 sees current plan, all sample IDs and unsaved answers, without signature images',async()=>{const f=fixture(),cookie=await login(f),b=aiBody('E1');b.input.first_review={expected_plan_revision:2,sample_revision:1,review_fields:{allowed:'yes',sampleCode:'#RT-1、#DA-2、#BC-3'}};f.setReviewContext({document_id:trialID,can_plan:true,sample_numbers_valid:true,request_revision:6,sample_revision:1,quantity:3,sample_numbers:['#RT-1','#DA-2','#BC-3'],draft:{revision:2,plan:{executor_label:'Synthetic executor'}}});const r=await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});assert.equal(r.status,200,JSON.stringify(r.body));const sent=JSON.parse(providerCalls(f)[0].options.body).context;assert.equal(sent.first_review.quantity,3);assert.deepEqual(sent.first_review.sample_numbers,['#RT-1','#DA-2','#BC-3']);assert.equal(sent.first_review.review_fields.allowed,'yes');assert.equal(sent.first_review.signature_authenticity,'NOT_VERIFIED');assert.equal(f.calls.filter(x=>x.url.pathname.endsWith('/preapproval_context')).length,2);});
test('E1 rejects stale plan before dispatch and rechecks sample revision after provider response',async()=>{for(const staleAfter of [false,true]){const f=fixture(),cookie=await login(f),b=aiBody('E1');b.input.first_review={expected_plan_revision:2,sample_revision:1,review_fields:{allowed:'yes'}};f.setReviewContext({document_id:trialID,can_plan:true,sample_numbers_valid:true,request_revision:6,sample_revision:1,quantity:3,sample_numbers:['#RT-1','#DA-2','#BC-3'],draft:{revision:staleAfter?2:3,plan:{}}});if(staleAfter)f.setMode('review-stale');const r=await call(f.handler,'/ai/generate',{method:'POST',body:b,cookie});assert.equal(r.status,409,JSON.stringify(r.body));assert.equal(r.body.error.code,'AI_SOURCE_CHANGED');assert.equal(providerCalls(f).length,staleAfter?1:0);}});
