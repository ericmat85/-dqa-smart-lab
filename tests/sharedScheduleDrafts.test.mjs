import test from 'node:test';import assert from 'node:assert/strict';
import {scheduleDraftRows,scheduleDraftCommand,prepareSharedDraftForm} from '../src/sharedScheduleDrafts.mjs';
import {configureOriginalBusiness,appStorage} from '../src/originalBusiness.mjs';
const id=n=>'fb000000-0000-4000-8000-'+String(n).padStart(12,'0');
const r={id:'REQ-SYNTHETIC',databaseId:id(1),sourceRevision:7,databaseStatus:'AWAITING_SCHEDULING',documentVersionId:id(4),testItems:['高溫高濕'],purpose:['合成'],sampleSpaceUnits:1,quantity:'3',specification:'試驗時間：250 小時。'};
const equipment=[{id:'EQ-SYNTHETIC',databaseId:id(2),spaceUnits:6}];
const snapshot={schedule_executors:[{id:id(3),display_name:'合成執行人',revision:1}]};
const refs={equipment:[{id:id(2),legacy_id:'EQ-SYNTHETIC',revision:2}],executors:snapshot.schedule_executors};
const form={equipmentId:'EQ-SYNTHETIC',equipmentIds:[],equipmentCount:1,ownerId:id(3),sampleSpaceUnits:1,sampleCode:'SMP-SYNTHETIC',time:'2027-01-01',end:'2027-01-11',note:''};
test('only approved waiting requests enter planning, with draft status',()=>{const rows=scheduleDraftRows(snapshot,[r,{...r,id:'DRAFT',databaseStatus:'DRAFT'}],equipment);assert.equal(rows.length,1);assert.equal(rows[0].status,'未排程');assert.equal(rows[0].draftRevision,0);assert.equal(rows[0].time,'');});
test('saved drafts remain unreserved and carry their revisions',()=>{const draft={id:id(5),request_id:id(1),request_revision:7,document_version_id:id(4),revision:2,plan:{sample_space_units:2,executor_id:id(3),allocations:[{equipment_id:id(2),quantity:3}],start_date:form.time,end_date:form.end,hours_per_batch:250,sample_code:form.sampleCode}};const row=scheduleDraftRows({...snapshot,schedule_drafts:[draft]},[r],equipment)[0];assert.equal(row.status,'未排程');assert.equal(row.owner,'合成執行人');assert.equal(row.eq,'未提供的設備');assert.equal(row.draftRevision,2);assert.equal(row.staleSharedDraft,false);assert.equal(row.sampleSpaceUnits,2);});
test('a stale request document is marked for review, never silently rebound',()=>{const row=scheduleDraftRows({...snapshot,schedule_drafts:[{request_id:id(1),request_revision:6,document_version_id:id(4),plan:{}}]},[r],equipment)[0];assert.equal(row.staleSharedDraft,true);});
test('formal schedules prevent a duplicate pending planning row',()=>{assert.equal(scheduleDraftRows({...snapshot,schedules:[{request_id:id(1),status:'BOOKED'}]},[r],equipment).length,0);});
test('command captures request, draft and resource revisions without trusting labels',()=>{const editing=scheduleDraftRows(snapshot,[r],equipment)[0],c=scheduleDraftCommand(editing,form,refs);assert.equal(c.expected_request_revision,7);assert.equal(c.expected_draft_revision,0);assert.equal(c.data.equipment_revisions[id(2)],2);assert.equal(c.data.executor_revision,1);assert.equal(c.data.executor_id,id(3));assert.equal('status' in c,false);assert.equal(c.data.sample_space_units,1);});
test('planner enters sample space independently of signed request values',()=>{const c=scheduleDraftCommand(scheduleDraftRows(snapshot,[{...r,sampleSpaceUnits:''}],equipment)[0],{...form,sampleSpaceUnits:2},refs);assert.equal(c.data.sample_space_units,2);for(const value of ['',0,-1,1.5,100001])assert.throws(()=>scheduleDraftCommand(scheduleDraftRows(snapshot,[r],equipment)[0],{...form,sampleSpaceUnits:value},refs),/每件樣品使用空間/);});
test('missing resources do not fall back to demo accounts',()=>{assert.throws(()=>scheduleDraftCommand(scheduleDraftRows(snapshot,[r],equipment)[0],form,{...refs,executors:[]}),/重新開啟/);});
test('selection count must match the displayed device count',()=>{assert.throws(()=>scheduleDraftCommand(scheduleDraftRows(snapshot,[r],equipment)[0],{...form,equipmentCount:2},refs),/台數不符/);});
test('continuous humidity uses exactly 250 hours across weekends',()=>{const out=prepareSharedDraftForm({editing:{...r,title:'高溫高濕'},form:{...form,end:''},equipment,updateEnd:true});assert.equal(out.end,'2027-01-11');assert.equal(out.durationHours,250);});
test('vibration starts on Friday and three samples end Tuesday',()=>{const out=prepareSharedDraftForm({editing:{...r,title:'振動試驗',specification:'每顆20小時'},form:{...form,end:''},equipment,updateEnd:true});assert.equal(out.end,'2027-01-05');});
test('unverified trial type never receives invented rules',()=>{assert.throws(()=>prepareSharedDraftForm({editing:{...r,title:'未登錄型態'},form,equipment}),/尚無可核對/);});
test('serial planning respects each machine daily hours rather than the profile maximum',()=>{
 const out=prepareSharedDraftForm({editing:{...r,title:'IPX6 防水',specification:'試驗時間：1 小時。'},form:{...form,end:''},equipment:[{...equipment[0],spaceUnits:2,dailyHours:1}],updateEnd:true});assert.equal(out.end,'2027-01-04');
 const larger=prepareSharedDraftForm({editing:{...r,title:'IPX6 防水',specification:'試驗時間：1 小時。'},form:{...form,sampleSpaceUnits:2,end:''},equipment:[{...equipment[0],spaceUnits:2,dailyHours:1}],updateEnd:true});assert.equal(larger.end,'2027-01-05');
});

test('formal projection keeps nominal hours separate from whole-day scheduling data',()=>{
 const request={id:r.databaseId,legacy_id:r.id,status:'AWAITING_LAB_RECEIPT',revision:7,quantity:2,form_details:{testItems:['IPX6 防水'],purpose:[]}};
 configureOriginalBusiness({identity:{user:{id:id(8)},member:{id:id(9),display_name:'合成',is_admin:true}},snapshot:{requests:[request],schedules:[{id:id(7),legacy_id:'SCH-SYNTHETIC',request_id:r.databaseId,status:'AWAITING_RECEIPT',revision:1,starts_at:'2027-01-01T00:00:00+08:00',ends_at:'2027-01-02T00:00:00+08:00',plan:{hours_per_batch:1,scheduling_unit:'DAY',scheduling_days:1,calendar_days:1,execution_ends_at:'2027-01-01T01:00:00+08:00',reserve_until:'2027-01-02T00:00:00+08:00'}}]},storage:{getItem:()=>null}});
 const row=JSON.parse(appStorage().getItem('dqa-schedules-demo-v1'))[0];assert.equal(row.durationHours,1);assert.equal(row.schedulingDays,1);assert.equal(row.schedulingUnit,'DAY');assert.equal(row.plannedExecutionEnd,'2027-01-01T01:00:00+08:00');assert.equal(row.reservationEnd,'2027-01-02T00:00:00+08:00');
});
test('shared projection exposes approved requests without storing native demo data',()=>{const storage={getItem:()=>null,setItem:()=>{throw Error('native mutation');}};configureOriginalBusiness({identity:{user:{id:id(8)},member:{id:id(9),display_name:'合成',is_admin:true,systems:['lms'],pages:['schedule']}},snapshot:{...snapshot,requests:[{id:r.databaseId,legacy_id:r.id,status:r.databaseStatus,revision:7,request_document_version_id:id(4),quantity:3,sample_space_units:1,form_details:{testItems:r.testItems,purpose:r.purpose}}]},storage});const rows=JSON.parse(appStorage().getItem('dqa-schedules-demo-v1'));assert.equal(rows[0].status,'未排程');assert.equal(rows[0].requestId,r.id);});

test('custom catalog scheduling keeps signed hours for simulations and supplier bookings',()=>{
 const editing={businessDatabase:true,title:'一般性能試驗',specification:'試驗時間：72 小時。',equipmentMode:'REQUIRED'};
 const form={equipmentId:'EQ-SIM',equipmentIds:['EQ-SIM'],equipmentCount:1,sampleSpaceUnits:2};
 const preview=(patch)=>prepareSharedDraftForm({editing:{...editing,...patch},form,equipment:[]});
 assert.equal(preview({executionKind:'VIRTUAL'}).durationHours,72);
 assert.equal(preview({executionKind:'VIRTUAL'}).equipmentId,'EQ-SIM');
 assert.deepEqual(preview({executionKind:'REAL',priority:'委外'}),{...form,durationHours:72,equipmentId:'',equipmentIds:[],equipmentCount:0,sampleSpaceUnits:1});
 assert.throws(()=>preview({executionKind:'REAL'}),/尚無可核對的排程規則/);
 assert.throws(()=>preview({executionKind:'VIRTUAL',specification:'工時待核定'}),/已簽核委託的試驗工時/);
});
