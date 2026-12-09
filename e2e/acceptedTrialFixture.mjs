// Set up an existing, accepted future reservation using the Lab's normal receipt checks.
export async function seedAcceptedTrial(page,daysUntilStart=1){
 const id=await page.evaluate(async days=>{
  const {createCompletedDemoFlow}=await import('/src/completedDemoFlow.mjs');
  const {createDemoApprovalSignature}=await import('/src/demoApprovalSignature.mjs');
  const {updateRequestExecution}=await import('/src/requestExecution.mjs');
  const {mergeLabSchedules}=await import('/src/labScheduleBridge.mjs');
  const {confirmLabReceipt}=await import('/src/labReceipts.mjs');
  const {commitLifecycleTransaction}=await import('/src/scheduleLifecycle.mjs');
  const actorId=sessionStorage.getItem('dqa-lab-account-id')||'U003';
  const now=Date.now(),day=86400000;
  const {id}=createCompletedDemoFlow({viewerId:actorId,signature:createDemoApprovalSignature('DEMO fixture'),now,newExample:true,halfway:true});
  const read=key=>JSON.parse(localStorage.getItem(key)||'[]');
  const time=new Date(now+days*day).toISOString(),end=new Date(now+(days+1)*day).toISOString();
  const schedules=read('dqa-schedules-demo-v1').map(row=>row.requestId===id?{...row,time,end,status:'已排程',demoAccelerator:false}:row);
  const schedule=schedules.find(row=>row.requestId===id);
  const existingLab=read('dqa_lab_demo_requests_v1');
  const [pending]=mergeLabSchedules(existingLab.filter(row=>row.id===id),[schedule],now);
  const lab=existingLab.map(row=>row.id===id?{...pending,demoAccelerator:false}:row);
  const equipment=read('dqa-equipment-demo-v1').map(row=>row.id===schedule.equipmentId?{...row,status:'待機中',currentRequest:'',estimatedEnd:''}:row);
  commitLifecycleTransaction(localStorage,{schedules:JSON.stringify(schedules),labRequests:JSON.stringify(lab),equipment:JSON.stringify(equipment)});
  confirmLabReceipt({requestId:id,actorId,now,expected:{scheduleId:schedule.id,reservationId:schedule.reservationId,time,end}},localStorage);
  const requests=updateRequestExecution(read('dqa-request-demo-v2'),schedules,read('dqa_lab_demo_requests_v1'),now);
  commitLifecycleTransaction(localStorage,{requests:JSON.stringify(requests)});
  return id;
 },daysUntilStart);
 await page.reload();
 return id;
}
