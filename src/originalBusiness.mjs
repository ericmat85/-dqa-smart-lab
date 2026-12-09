import {configureParameterCatalog,emitParameterCatalog} from './specificationParameters.mjs';
import {compoundProtocol} from './compoundSchedule.mjs';
import {projectCommand,saveProject} from './projectRequests.mjs';
import {humanReportIndex} from './humanBusinessProjection.mjs';
import {scheduleDraftRows} from './sharedScheduleDrafts.mjs';
// The existing UI reads a synchronous, in-memory projection of authenticated server data.
// Native business storage is preserved; mutations must use explicit server commands.
import {businessClient,businessErrorMessage} from './businessClient.mjs';
let enabled=false,me=null,identityEpoch=0,projectionVersion=0,native,raw={},cache=new Map(),loading=null,signatureDetails=new Map(),detailLoads=new Map();
const listeners=new Set();
const core=/^dqa[-_](?:request|lms|schedule|lab|equipment|material|borrow|cancelled|trial|report|signature|shared-demo|admin|role|custom-role|builtin-role|case-reset|lifecycle)/;
const preference=/^dqa-(?:ui-preferences-v\d+|theme(?:-|$)|remember(?:ed)?(?:-|$)|management-preferences-v\d+)/;
const collections={electronic:'dqa-request-demo-v2',reviews:'dqa-lms-reviews-v1',schedules:'dqa-schedules-demo-v1',equipment:'dqa-equipment-demo-v1',materials:'dqa-materials-demo-v1',borrows:'dqa-borrow-requests-v1',labOperations:'dqa-lab-operations-v1',labWorkItems:'dqa_lab_demo_requests_v1',labAudit:'dqa_lab_demo_audit_v1',accounts:'dqa-shared-demo-accounts-v1'};
const currentSystem=()=>typeof location==='undefined'?'lms':location.pathname.split('/')[1];
export const originalBusinessEnabled=()=>enabled;
export const originalTrialDetails=id=>structuredClone((raw.trials||[]).find(t=>t.id===id)?.editor_details||{});
export const originalTrialConditions=id=>structuredClone((raw.trials||[]).find(t=>t.id===id)?.editor_details?.conditions||[]);
export const equipmentActivityData=()=>structuredClone(raw.equipment_activity||null);
export const businessIdentity=()=>me;
export const businessSessionVersion=()=>identityEpoch;
export const humanWorkflowEnabled=()=>raw.human_workflow_enabled===true;
export const originalHumanSource=id=>{const request=(raw.requests||[]).find(r=>r.legacy_id===id);return structuredClone({request,preapproval:(raw.preapproval_requests||[]).find(r=>r.request_id===request?.id),schedule:(raw.schedules||[]).find(s=>s.request_id===request?.id&&!['DRAFT','CANCELLED'].includes(s.status)),draft:(raw.schedule_drafts||[]).find(d=>d.request_id===request?.id),report:(raw.human_reports||[]).find(r=>r.request_id===request?.id)});};
export const originalReportIndex=()=>JSON.parse(cache.get('dqa-business-report-index')||'[]');
export const requestWorkflowEnabled=()=>raw.request_workflow_enabled===true;
export const resourceReference=(kind,id)=>structuredClone((raw[({trial:'trials',equipment:'equipment',material:'materials'})[kind]]||[]).find(r=>r.legacy_id===id)||null);
export const scheduleDraftReferences=()=>structuredClone({equipment:(raw.equipment||[]).map(({id,legacy_id,revision})=>({id,legacy_id,revision})),executors:raw.schedule_executors||[]});
export const resourceCan=permission=>me?.member.is_admin===true||me?.member.permissions?.includes(permission)===true;
export function originalBusinessAccount(system=currentSystem()){
 if(!me)return null;
 const own=(raw.members||[]).find(r=>r.id===me.member.id),dept=(raw.departments||[]).find(r=>r.id===own?.department_id);
 const role=system==='request'?((me.member.is_admin||me.member.permissions?.includes('requests.review_manager'))?'委託者主管':'委託者'):me.member.is_admin?'系統管理員':me.member.role_name;
 return {id:me.member.id,name:me.member.display_name,email:me.user.email,role,department:dept?.name||'',supervisorId:me.member.is_admin?me.member.id:own?.supervisor_member_id||'',status:'啟用中',businessIdentity:true,businessAdmin:me.member.is_admin,businessPermissions:me.member.permissions,businessSystems:me.member.is_admin?[...new Set([...(me.member.systems||['lms','lab','request']),'lms','request'])]:me.member.systems||['lms','lab','request'],businessPages:me.member.pages,businessReviewLevel:me.member.review_level||0,lastLogin:'已登入'};
}
function accounts(){const system=currentSystem(),members=[...(raw.members||[]).map(m=>({...m,...(raw.request_supervisors||[]).find(s=>s.id===m.id)})),...(raw.request_supervisors||[]).filter(s=>!(raw.members||[]).some(m=>m.id===s.id))];for(const e of raw.schedule_executors||[]){if(!members.some(m=>m.id===e.id))members.push({...e,enabled:true});}return members.map(m=>{const executor=(raw.schedule_executors||[]).some(e=>e.id===m.id);if(m.id===me?.member.id)return {...originalBusinessAccount(system),businessCanExecuteLab:executor};const role=(raw.roles||[]).find(r=>r.id===m.role_id);const manager=m.has_request_manager||role?.is_tenant_admin||role?.permissions?.includes('requests.review_manager');return {id:m.id,name:m.display_name,email:m.login_email||'',supervisorId:m.supervisor_member_id||'',role:system==='request'&&manager?'委託者主管':role?.name||(executor?'實驗室執行人':'檢視者'),department:(raw.departments||[]).find(d=>d.id===m.department_id)?.name||'',status:m.enabled?'啟用中':'已停用',businessIdentity:true,businessCanReviewManager:!!manager,businessCanExecuteLab:executor};});}

const nativeStorage=()=>native||globalThis.localStorage;
const blocked=()=>{throw Object.assign(Error('此操作尚未開放共用後端寫入；原資料未變更。'),{code:'RULE_NOT_APPROVED'});};
const facade={
 getItem(key){if(key===collections.accounts)return JSON.stringify(accounts());if(cache.has(key))return cache.get(key);if(core.test(key)&&!preference.test(key))return key.includes('migration')?'1':null;return nativeStorage()?.getItem(key)??null;},
 setItem(key,value){if(core.test(key)&&!preference.test(key)){if(facade.getItem(key)===String(value))return;blocked();}return nativeStorage()?.setItem(key,value);},
 removeItem(key){if(core.test(key)&&!preference.test(key))blocked();return nativeStorage()?.removeItem(key);},
 clear:blocked,
 key(index){return [...new Set([...cache.keys(),...Array.from({length:nativeStorage()?.length||0},(_,i)=>nativeStorage().key(i)).filter(k=>!core.test(k)||preference.test(k))])][index]??null;},
 get length(){return new Set([...cache.keys(),...Array.from({length:nativeStorage()?.length||0},(_,i)=>nativeStorage().key(i)).filter(k=>!core.test(k)||preference.test(k))]).size;},
};
export function appStorage(){return enabled?facade:globalThis.localStorage;}
function emit(){listeners.forEach(fn=>fn());if(typeof window!=='undefined')for(const name of ['dqa:request-updated','dqa:review-updated','dqa:schedules-updated','dqa:equipment-updated','dqa:roles-updated','dqa:trial-catalog-updated','dqa:business-change','dqa:management-preferences'])window.dispatchEvent(new Event(name));}
export function subscribeOriginalBusiness(fn){listeners.add(fn);return()=>listeners.delete(fn);}
function matchingDraftDetails(row){
 if(row?.revision==null)return null;
 const cached=signatureDetails.get(row.id);
 return cached?.revision===row.revision?cached:null;
}
function requestRow(r){
 const preapproval=(raw.preapproval_requests||[]).find(p=>p.request_id===r.id);
 const details=r.form_details||{},owner=(raw.members||[]).find(m=>m.id===r.owner_member_id),dept=(raw.departments||[]).find(d=>d.id===owner?.department_id),trial=(raw.trials||[]).find(t=>t.id===r.trial_id),full=matchingDraftDetails(r);
 const recordedPlan=(raw.schedules||[]).find(s=>s.request_id===r.id&&!['CANCELLED','DRAFT'].includes(s.status))?.plan;
 const equipmentMode=recordedPlan?(recordedPlan.equipment_mode||(recordedPlan.outsourced?'OUTSOURCED':'REQUIRED')):details.priority==='委外'||trial?.test_type==='OUTSOURCED'||trial?.profile_code==='EMC'?'OUTSOURCED':trial?.profile_code==='DROP'?'NONE':'REQUIRED';
 const versions=(raw.workflow_versions||[]).filter(v=>v.request_id===r.id).sort((a,b)=>b.version-a.version),document=versions.find(v=>v.id===r.request_document_version_id);
 const records=(raw.workflow_events||[]).filter(e=>e.request_id===r.id&&e.request_document_version_id).sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(e=>{const image=(raw.workflow_signatures||[]).find(v=>v.approval_event_id===e.id),doc=versions.find(v=>v.id===e.request_document_version_id);return {id:e.id,stage:({REQUESTER:'委託送出',REQUEST_MANAGER:'直屬主管簽核',LMS_1:1,LMS_2:2,LAB_PREPARE:'試驗前準備填寫',LAB_RECEIVE:'執行者接收確認',LAB_COMPLETE:'試驗完成確認'})[e.stage]||e.stage,actor:e.actor_label||(raw.members||[]).find(m=>m.id===e.actor_member_id)?.display_name||'',actorId:e.actor_member_id,decision:({SUBMIT:'送出',APPROVE:'核准',RETURN:'退回'})[e.decision]||e.decision,comment:e.comment||'',at:e.created_at,signatureId:image?.id,signatureSha256:image?.signature_sha256,documentVersion:doc?.version,documentSha256:doc?.document_sha256,documentVersionId:doc?.id};});
 const trialSnapshot=r.trial_snapshot??full?.trial_snapshot;
 const currentRecords=records.filter(e=>e.documentVersionId===r.request_document_version_id),submission=currentRecords.find(e=>e.stage==='委託送出'),manager=currentRecords.find(e=>e.stage==='直屬主管簽核');
 const status=({DRAFT:'草稿',AWAITING_REQUEST_MANAGER:'待主管簽核',AWAITING_LMS_REVIEW:'待審查',AWAITING_SCHEDULING:'待排程',AWAITING_LAB_RECEIPT:'待確認',RUNNING:'執行中',COMPLETED:'已完成',AWAITING_REPORT_REVIEW:'待審核',AWAITING_VIEW_CONFIRMATION:'待查閱',CLOSED:'已結案',RETURNED:'退件',CANCELLED:'取消'})[r.status]||r.status;
 return {...details,preapprovalWorkflow:preapproval?.flow_version==='PREAPPROVAL_V2',preflightWorkflow:preapproval?.preflight_required===true,sampleCode:preapproval?.sample_code||'',preparationReady:preapproval?.preparation_ready===true,hasPreparation:preapproval?.has_preparation===true,equipmentMode,outsourced:equipmentMode==='OUTSOURCED',projectGroupId:r.project_group_id||null,projectItemIndex:r.project_item_index||null,projectCode:r.project_group_id?'PRJ-'+r.project_group_id.replaceAll('-','').toUpperCase():'',executionKind:r.execution_kind||'REAL',id:r.legacy_id,databaseId:r.id,trialDatabaseId:r.trial_id,savedTrialVersion:trialSnapshot?.version||'',sourceRevision:r.revision,businessDatabase:true,databaseStatus:r.status,ownerId:r.owner_member_id,requester:owner?.display_name||records.find(e=>e.stage==='委託送出')?.actor||'',department:dept?.name||'',product:details.product??r.product_code??'',productCode:r.product_code||'',customer:r.customer_name||'',quantity:r.quantity===null?'':String(r.quantity),dueDate:r.requested_date||'',sampleSpaceUnits:r.sample_space_units??'',purpose:Array.isArray(details.purpose)?details.purpose:r.purpose?[r.purpose]:[],testItems:Array.isArray(details.testItems)&&details.testItems.length?details.testItems:trial?[trial.name]:[],specification:r.specification||'',judgementCriteria:r.acceptance||'',draftSignature:full?.draft_signature_data||'',status,createdAt:r.created_at||'',updatedAt:r.updated_at||'',supervisorId:r.supervisor_member_id||'',signatureRecords:records,history:records.map(e=>[e.at,e.actor,e.stage,e.decision,e.comment].join(' ')),requesterSignatureAt:submission?.at||'',supervisorSignatureAt:manager?.at||'',approvalDate:manager?.at||'',approvalNote:(r.status==='RETURNED'?currentRecords.filter(e=>e.decision==='退回').at(-1)?.comment:manager?.comment)||'',approver:manager?.actor||'',reviewLevel:r.request_review_level||0,documentVersionId:document?.id,documentVersion:document?.version,documentSha256:document?.document_sha256,documentVersions:versions};
}

function project(){
 configureParameterCatalog(raw.specification_parameters);emitParameterCatalog();
 cache=new Map();for(const key of Object.values(collections))cache.set(key,'[]');
 const archive=me?.member.is_admin&&raw.legacy_import?.metadata?.mode==='READ_ONLY_ARCHIVE'?raw.legacy_import:{};
 const archived=row=>({...row,readOnly:true,sourceKind:'LEGACY_BROWSER_ARCHIVE',sourceBatchId:archive.metadata?.batch_id});
 const merge=(current,legacy)=>{const ids=new Set(current.map(r=>r.id));return [...current,...(legacy||[]).filter(r=>!ids.has(r.id)).map(archived)];};
 const details=id=>(archive.equipment_details||[]).find(r=>r.id===id)||{};
 const statusLabels={IDLE:'待機中',MAINTENANCE:'維護中',CALIBRATION:'校驗中',AVAILABLE:'可用',IN_USE:'使用中',OUT_OF_STOCK:'缺料',RETIRED:'停用'};
 const events=(kind,id)=>(raw.resource_events||[]).filter(e=>e.kind===kind&&e.resource_id===id).map(e=>({id:e.id,date:e.created_at,type:({SAVE:'資料儲存',STATUS:'狀態變更',STOCK:'庫存異動',DELETE:'刪除台帳'})[e.action],actor:e.actor_label,actorId:e.actor_member_id,result:e.detail?.after_status?`${statusLabels[e.detail.before_status]||e.detail.before_status} → ${statusLabels[e.detail.after_status]||e.detail.after_status}`:e.detail?.total_delta!==undefined?`總量異動 ${e.detail.total_delta}／可用異動 ${e.detail.available_delta} ${e.detail.unit}`:'資料已儲存',detail:e.reason,startedAt:e.detail?.started_at,endedAt:e.detail?.finished_at,durationMs:e.detail?.elapsed_minutes==null?null:Number(e.detail.elapsed_minutes)*60000}));
 const rows=(raw.requests||[]).map(requestRow);cache.set(collections.electronic,JSON.stringify(rows));
 const reviews=rows.map(r=>({...r,source:'electronic-request',title:r.testItems.join('、'),productCode:r.productCode,customerName:r.customer,requestedDate:r.dueDate,applicant:r.requester,submitted:r.createdAt,intentions:r.purpose,judgment:r.judgementCriteria,remarks:r.notes||'',status:r.status==='退件'?'退回':r.status,approval:r.reviewLevel,participantIds:[r.ownerId],approvalRecords:r.signatureRecords.filter(e=>e.documentVersionId===r.documentVersionId&&typeof e.stage==='number').map(e=>({...e,level:e.stage}))}));cache.set(collections.reviews,JSON.stringify(merge(reviews,(archive.reviews||[]).map(r=>({...r,source:'legacy-browser-import'})))));
 const equipment=(raw.equipment||[]).map(r=>({capabilities:(raw.equipment_capabilities||[]).find(c=>c.equipment_id===r.id)?.capabilities||[],actualUsage:raw.equipment_activity?.available?(raw.equipment_activity.rows||[]).find(u=>u.id===r.id)||null:null, ...Object.fromEntries(['manufacturer','purchasedAt','lastCalibration','lastMaintenance','maintenancePlan','notes','records','currentRequest','usableVolumeLitres'].filter(k=>Object.hasOwn(details(r.legacy_id),k)).map(k=>[k,details(r.legacy_id)[k]])),...r.display_details,id:r.legacy_id,databaseId:r.id,sourceRevision:r.revision,name:r.name,category:r.category,model:r.model||'',serial:r.serial_number||'',serialNumber:r.serial_number||'',location:r.display_details?.location??((raw.sites||[]).find(s=>s.id===r.site_id)?.name||''),owner:r.display_details?.owner??((raw.members||[]).find(m=>m.id===r.owner_member_id)?.display_name||details(r.legacy_id).owner||''),records:[...events('equipment',r.id),...(details(r.legacy_id).records||[])],historyLimited:raw.resource_events_limited,activeService:r.service_started_at?{status:statusLabels[r.operational_status],startedAt:r.service_started_at,actor:(raw.resource_events||[]).find(e=>e.resource_id===r.id&&e.action==='STATUS')?.actor_label||'',reason:(raw.resource_events||[]).find(e=>e.resource_id===r.id&&e.action==='STATUS')?.reason||''}:null,capacity:r.space_units,spaceUnits:r.space_units,dailyHours:Number(r.daily_hours),status:({IDLE:'待機中',IN_USE:'使用中',MAINTENANCE:'維護中',CALIBRATION:'校驗中',ON_LOAN:'借用中',PAUSED:'暫停中',RETIRED:'停用'})[r.operational_status]||r.operational_status,spec:r.specification||'',specification:r.specification||'',nextCalibration:r.next_calibration||'',nextMaintenance:r.next_maintenance||''}));cache.set(collections.equipment,JSON.stringify(equipment));
 cache.set(collections.materials,JSON.stringify((raw.materials||[]).map(r=>({...r.display_details,id:r.legacy_id,databaseId:r.id,sourceRevision:r.revision,name:r.name,category:r.category,unit:r.unit,quantity:Number(r.total_quantity),available:Number(r.available_quantity),minStock:Number(r.min_stock),status:statusLabels[r.status]||r.status,location:r.display_details?.location??((raw.sites||[]).find(s=>s.id===r.site_id)?.name||''),owner:r.display_details?.owner??((raw.members||[]).find(m=>m.id===r.owner_member_id)?.display_name||''),records:events('material',r.id),historyLimited:raw.resource_events_limited,activeBorrowIds:(raw.borrows||[]).filter(b=>b.material_id===r.id&&['REQUESTED','APPROVED'].includes(b.status)).map(b=>b.id)}))));
 const historyResource=(kind,id)=>(raw.equipment_activity?.resource_refs||[]).find(row=>row.kind===kind&&row.id===id);
 const ref=(kind,id)=>(raw[kind]||[]).find(row=>row.id===id)?.legacy_id||historyResource(kind,id)?.legacy_id||'';
 const member=id=>(raw.members||[]).find(row=>row.id===id)?.display_name||'';
 raw.schedules=(raw.schedules||[]).map(r=>({...r,...(raw.human_schedules||[]).find(s=>s.id===r.id)}));
 const schedules=(raw.schedules||[]).map(r=>{const request=rows.find(q=>q.databaseId===r.request_id),realAllocations=(raw.allocations||[]).filter(a=>a.schedule_id===r.id),allocations=r.execution_kind==='VIRTUAL'?(r.plan?.allocations||[]).map(a=>({...a,sample_quantity:a.quantity,allocated_units:a.space_units})):realAllocations;return {...request,pendingCancellation:(raw.operations||[]).find(o=>o.request_id===r.request_id&&o.action==='CANCEL'&&o.status==='PENDING_APPROVAL')||null,businessDatabase:true,sourceRevision:r.revision,scheduleRevision:r.revision,virtualPercent:r.virtual_percent||0,virtualAt:r.virtual_at,receivedAt:r.received_at,startedAt:r.started_at,completedAt:r.completed_at,plan:r.plan,durationHours:r.plan?.hours_per_batch??request?.durationHours,schedulingUnit:r.plan?.scheduling_unit,schedulingDays:r.plan?.scheduling_days,calendarDays:r.plan?.calendar_days,plannedExecutionEnd:r.plan?.execution_ends_at,reservationStart:r.reserve_from||r.plan?.reserve_from,reservationEnd:r.reserve_until||r.plan?.reserve_until,sampleCode:r.sample_code,ownerId:r.executor_member_id,title:request?.testItems.join('、')||'',eq:r.plan?.equipment_mode==='NONE'?'人工操作，不需要設備':r.plan?.outsourced?'委外設備':equipment.find(e=>e.databaseId===allocations[0]?.equipment_id)?.name||historyResource('equipment',allocations[0]?.equipment_id)?.name||'',id:r.legacy_id,databaseId:r.id,reservationId:r.id,requestId:request?.id||'',test:request?.testItems.join('、')||'',project:request?.productCode||'',quantity:request?.quantity||'',owner:member(r.executor_member_id),executorId:r.executor_member_id,time:r.starts_at||'',end:r.ends_at||'',equipmentId:ref('equipment',allocations[0]?.equipment_id),equipment:equipment.find(e=>e.databaseId===allocations[0]?.equipment_id)?.name||historyResource('equipment',allocations[0]?.equipment_id)?.name||'',equipmentIds:allocations.map(a=>ref('equipment',a.equipment_id)),sampleSpaceUnits:r.plan?.sample_space_units??request?.sampleSpaceUnits??'',equipmentAllocations:allocations.map(a=>({equipmentId:ref('equipment',a.equipment_id),sampleQuantity:a.sample_quantity,spaceUnits:a.allocated_units})),preparationMinutes:r.preparation_minutes,cleanupMinutes:r.cleanup_minutes,awaitingScheduleApproval:r.status==='PENDING_APPROVAL',status:({DRAFT:'未排程',PENDING_APPROVAL:'已排程',AWAITING_RECEIPT:'已排程',BOOKED:'已排程',RUNNING:'試驗中',COMPLETED:'已完成',CANCELLED:'取消',PAUSED:'暫停中'})[r.status]||r.status};});
 cache.set(collections.schedules,JSON.stringify(merge([...schedules,...scheduleDraftRows(raw,rows,equipment)],archive.schedules)));
 cache.set('dqa-business-report-index',JSON.stringify(humanReportIndex(raw,rows)));
 cache.set(collections.labWorkItems,JSON.stringify(schedules.filter(s=>!s.awaitingScheduleApproval).map(s=>{const q=rows.find(r=>r.id===s.requestId),record=originalReportIndex().find(r=>r.requestId===s.requestId);return {...q,pendingOperationId:s.pendingCancellation?.id||'',id:s.requestId,businessDatabase:true,scheduleId:s.id,reservationId:s.databaseId,acceptedAt:s.receivedAt,executorId:s.executorId,sourceRevision:q?.sourceRevision,scheduleRevision:s.sourceRevision,project:q?.productCode,test:s.title,equipment:s.eq,sampleCode:s.sampleCode,status:record?.stage==='returned'?'已完成':({AWAITING_LAB_RECEIPT:s.receivedAt?'已排程':'待確認',RUNNING:'試驗中',COMPLETED:'已完成',AWAITING_REPORT_REVIEW:'待審核',AWAITING_VIEW_CONFIRMATION:'待查閱',CLOSED:'已結案'})[q?.databaseStatus]||q?.status,scheduledStart:s.time,scheduledEnd:s.end,hours:s.plan?.hours_per_batch,reportInfo:record};})));
 cache.set(collections.borrows,JSON.stringify((raw.borrows||[]).map(b=>({id:b.legacy_id,databaseId:b.id,actorId:b.borrower_member_id,requester:member(b.borrower_member_id),resourceType:b.equipment_id?'equipment':'material',equipmentId:ref('equipment',b.equipment_id),materialId:ref('materials',b.material_id),quantity:b.quantity,purpose:b.purpose,borrowDate:b.starts_at,returnDate:b.due_at,status:({DRAFT:'草稿',REQUESTED:'待核准',APPROVED:'已核准',REJECTED:'退件',RETURNED:'已歸還',CANCELLED:'取消'})[b.status]||b.status}))));
 const operations=(raw.operations||[]).map(o=>({id:o.id,requestId:ref('requests',o.request_id),actorId:o.actor_member_id,actor:member(o.actor_member_id),action:o.action,reason:o.reason,status:o.status,createdAt:o.created_at}));
 cache.set(collections.labOperations,JSON.stringify(operations));cache.set(collections.labAudit,JSON.stringify(merge(operations,archive.labAudit)));

 const trials=(raw.trials||[]).filter(t=>t.enabled).map(t=>({id:/^TRIAL-(?:\d{3}|[a-f0-9]{32})$/.test(t.legacy_id)?t.legacy_id:'TRIAL-'+t.id.replaceAll('-',''),name:t.name,aliases:t.aliases||[],profileId:t.profile_code||'UNVERIFIED',...(t.editor_details?{definitionDetails:t.editor_details}:{}),...(t.test_type?{trialType:t.test_type}:{}),...(t.calendar_policy?{calendarPolicy:t.calendar_policy}:{}),specification:t.specification,acceptance:t.acceptance,equipment:t.equipment_reference,version:t.specification_version,durationHours:Number(t.duration_hours),builtin:t.source_kind==='SYNTHETIC',synthetic:t.source_kind==='SYNTHETIC'}));cache.set('dqa-trial-catalog-v1',JSON.stringify({version:1,revision:Math.max(0,...(raw.trials||[]).map(r=>r.revision||0)),rows:trials}));cache.set('dqa-cancelled-requests-v1','{}');
 cache.set('dqa-admin-operations-v1',JSON.stringify({version:1,revision:0,quality:[],qualifications:[],events:[]}));
}
export function configureOriginalBusiness({identity=null,snapshot={},storage=globalThis.localStorage}={}){identityEpoch++;enabled=true;me=identity;native=storage;raw=structuredClone(snapshot);signatureDetails.clear();project();}
export async function refreshOriginalBusiness({afterWrite=false,background=false}={}){
 // A pre-write background read must finish before requesting the acknowledged state.
 if(afterWrite&&loading?.identity===me)await loading.promise.catch(()=>{});
 if(!enabled||!me)return;
 if(loading?.identity===me)return loading.promise;
 const identity=me,version=projectionVersion,task={identity};task.promise=businessClient.request('/me',{background}).then(current=>{if(me!==identity)return;return businessClient.request('/snapshot',{background}).then(packet=>{if(me!==identity||projectionVersion!==version)return;me=current;raw=packet.data;project();emit();});}).catch(error=>{if(me===identity&&error.status===401)clearOriginalIdentity();throw error;}).finally(()=>{if(loading===task)loading=null;});loading=task;return task.promise;
}
export async function initializeOriginalBusiness(){configureOriginalBusiness();try{me=await businessClient.request('/me');await refreshOriginalBusiness();}catch(error){if(error.status!==401)throw error;clearOriginalIdentity();}}
export async function loginOriginalBusiness(email,password){identityEpoch++;await businessClient.request('/login',{method:'POST',body:{email,password}});me=await businessClient.request('/me');await refreshOriginalBusiness();emit();if(!(me.member.is_admin&&['lms','request'].includes(currentSystem()))&&!me.member.systems?.includes(currentSystem())&&me.member.systems)throw Object.assign(Error('SYSTEM_ACCESS_DENIED'),{code:'SYSTEM_ACCESS_DENIED'});return originalBusinessAccount();}
export function clearOriginalIdentity(){identityEpoch++;me=null;raw={};signatureDetails.clear();detailLoads.clear();project();emit();}
export async function logoutOriginalBusiness(){const result=businessClient.request('/logout',{method:'POST',body:{}});clearOriginalIdentity();return result;}
export function startOriginalBusinessSync(){if(!enabled)return()=>{};let stopped=false;const update=()=>{if(stopped||!me||globalThis.document?.visibilityState==='hidden')return;refreshOriginalBusiness({background:true}).catch(error=>{if(error.status===401)clearOriginalIdentity();});};const timer=setInterval(update,15000);globalThis.addEventListener?.('focus',update);return()=>{stopped=true;clearInterval(timer);globalThis.removeEventListener?.('focus',update);};}

export function hasOriginalDraftDetails(id){const row=(raw.requests||[]).find(r=>r.legacy_id===id);return Boolean(matchingDraftDetails(row));}
async function fetchOriginalDraft(id){const epoch=identityEpoch;const row=(raw.requests||[]).find(r=>r.legacy_id===id);if(!row)throw Error('委託草稿不存在或沒有權限。');const result=await businessClient.request('/data/requests/'+row.id);if(!result.data.length)throw Error('委託草稿不存在或沒有權限。');if(!me||identityEpoch!==epoch)throw Object.assign(Error('SESSION_REVOKED'),{code:'SESSION_REVOKED'});const full=result.data[0];projectionVersion++;signatureDetails.set(full.id,full);raw.requests=raw.requests.map(r=>r.id===full.id?full:r);project();emit();return requestRow(full);}
export function loadOriginalDraft(id){if(!detailLoads.has(id))detailLoads.set(id,fetchOriginalDraft(id).finally(()=>detailLoads.delete(id)));return detailLoads.get(id);}
function originalTrialForSelection(source, selectedName) {
 if (!source || !selectedName) return null;
 const trial=(raw.trials||[]).find(item=>item.id===source.trial_id);
 if (!trial) return null;
 const names=[trial.name,...(trial.aliases||[]),source.form_details?.testItems?.[0],source.trial_snapshot?.name];
 return names.includes(selectedName) ? trial : null;
}
export function draftTrialReview(form) {
 const source=(raw.requests||[]).find(request=>request.id===form.databaseId);
 const trial=originalTrialForSelection(source,form.testItems?.[0]);
 const stages=[];
 const savedStages=Array.isArray(form.compoundStages)?form.compoundStages:[];
 for (const [index,stage] of savedStages.entries()) {
  const current=(raw.trials||[]).find(item=>item.id===stage.trial_id && item.enabled);
  if (current && (stage.trial_revision!==current.revision || stage.name!==current.name || stage.profile_id!==current.profile_code)) {
   stages.push({stage,index,current});
  }
 }
 return {trial:trial?.enabled && form.savedTrialVersion!==trial.specification_version ? trial : null,stages};
}
export async function saveOriginalDraft({id,form,signature='',existingId=null,expectedRevision}){
 const source=existingId?(raw.requests||[]).find(r=>r.legacy_id===existingId):null;if(existingId&&!source)throw Error('委託草稿不存在或沒有權限。');
 const keepTrial=originalTrialForSelection(source,form.testItems?.[0]);
 const trial=keepTrial||(raw.trials||[]).find(t=>t.enabled&&[t.name,...(t.aliases||[])].includes(form.testItems?.[0]));
 const details=Object.fromEntries(['product','productType','project','customerPartNo','priority','testItems','purpose','purposeOther','sampleSource','sampleSourceOther','sourceInHouseContent','sourceOverseasContent','sourceCustomerContent','sourceSupplierContent','sourceCompetitorContent','productVersion','pcbaVersion','softwareVersion','manufactureDate','sampleDescription','judgementRequired','notes','compoundStages','compoundVersion'].filter(k=>(!k.endsWith('Content')&&!['compoundStages','compoundVersion'].includes(k))||Object.hasOwn(form,k)).map(k=>[k,form[k]??(['testItems','purpose','sampleSource'].includes(k)?[]:'')]));
 if(Array.isArray(form.compoundStages)&&form.compoundMode)details.compoundMode=form.compoundMode;
 if(Array.isArray(form.compoundStages)&&form.compoundLabel)details.compoundLabel=form.compoundLabel;
 if(Array.isArray(form.compoundStages)&&(!source||JSON.stringify(form.compoundStages)!==JSON.stringify(source.form_details?.compoundStages))){
  if(draftTrialReview(form).stages.length)throw Object.assign(Error('COMPOUND_CATALOG_CHANGED'),{code:'COMPOUND_CATALOG_CHANGED'});
  details.compoundStages=compoundProtocol(form.compoundStages.map(r=>({...r,quantity:form.quantity,durationHours:r.duration_minutes/60,judgementCriteria:r.acceptance})),raw.trials);
 }
 const data={trial_id:trial?.id||null,product_code:form.productCode||form.product||'',customer_name:form.customer||'',purpose:(form.purpose||[]).join('、'),quantity:String(form.quantity??'').trim()===''?null:Number(form.quantity),requested_date:form.dueDate||null,specification:form.specification||'',acceptance:form.judgementCriteria||'',form_details:details,draft_signature_data:signature};
 if(keepTrial){
  if(form.reviewedTrial?.id===trial.id)data.reviewed_trial_version=form.reviewedTrial.version;
  else delete data.trial_id;
 }
 const epoch=identityEpoch;
 const result=await businessClient.request('/data/requests'+(source?'/'+source.id:''),{method:source?'PATCH':'POST',body:source?{expected_revision:expectedRevision??source.revision,data}:{id,data,execution_kind:form.executionKind==='VIRTUAL'?'VIRTUAL':'REAL'}});
 if(!me||identityEpoch!==epoch)throw Object.assign(Error('SESSION_REVOKED'),{code:'SESSION_REVOKED'});projectionVersion++;signatureDetails.set(result.data.id,result.data);raw.requests=[...(raw.requests||[]).filter(r=>r.id!==result.data.id),result.data];project();emit();return requestRow(result.data);
}
export const originalBusinessError=businessErrorMessage;

export async function saveOriginalProject(form,signature,submit){const epoch=identityEpoch,identity=me;if(!identity)throw Error('SESSION_REVOKED');const result=await saveProject(projectCommand(form,signature,submit,raw.trials||[]),{scope:(identity.tenant?.id||identity.member.tenant_id||'workspace')+':'+identity.member.id,stillCurrent:()=>identity===me&&epoch===identityEpoch});try{await refreshOriginalBusiness({afterWrite:true});}catch{return {...result,refresh_failed:true};}return result;}
