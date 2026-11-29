import {test,expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import {workspaceFixture} from './fixtures/workspace-design.mjs';
import {sourceFields,offlineTranslation} from '../src/dataTranslationPolicy.mjs';
const id=n=>'bc000000-0000-4000-8000-'+String(n).padStart(12,'0');
async function setup(page,{reader=false}={}){
 const equipment=[],materials=[],requests=[],business_text={fields:[]},state={equipment,materials,requests,business_text,writes:[],contexts:[],stale:false};
 const fixture=await workspaceFixture(page,{snapshotPatch:{equipment,materials,requests,business_text,...(reader?{members:[{id:id(9),display_name:'Synthetic reader',enabled:true,role_id:id(90)}],roles:[{id:id(90),name:'Reader',enabled:true,is_tenant_admin:false,permissions:['equipment.read','materials.read','catalog.read'],systems:['lms','lab','request'],pages:['dashboard','equipment','maintenance','settings']}]}:{})}});
 if(reader)await page.route('**/api/business/me',route=>route.fulfill({json:{user:{id:id(9),email:'reader@example.invalid'},member:{id:id(9),display_name:'Synthetic reader',is_admin:false,role_name:'Reader',permissions:['equipment.read','materials.read','catalog.read'],systems:['lms','lab','request'],pages:['dashboard','equipment','maintenance','settings']}}}));
 function row(kind,record){return ({equipment,material:materials,request:requests})[kind]?.find(r=>r.id===record);}
 function rebuild(kind,r){
  for(const [field,source] of Object.entries(sourceFields(kind,r))){
   const old=business_text.fields.find(t=>t.kind===kind&&t.id===r.id&&t.field===field);if(old?.source===source)continue;
   const english=offlineTranslation({field,source});const next={kind,id:r.id,field,source,source_revision:r.revision,source_hash:createHash('sha256').update(source).digest('hex'),translation_revision:(old?.translation_revision||0)+1,english,state:english?'READY':'ORIGINAL'};
   if(old)Object.assign(old,next);else business_text.fields.push(next);
  }
 }
 await page.route('**/api/business/resources/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname,b=request.postDataJSON();
  if(!/\/(prepare|execute)$/.test(path))return route.fallback();
  if(reader)return route.fulfill({status:403,json:{error:{code:'RESOURCE_WRITE_DENIED'}}});
  if(path.endsWith('/prepare'))return route.fulfill({json:{data:{id:b.operation_id,state:'PLANNED'}}});
  const c=b.command,rows=c.kind==='equipment'?equipment:materials,old=rows.find(r=>r.id===c.id),r={...old,...c.data,id:c.id,revision:(old?.revision||0)+1,operational_status:'IDLE',status:'AVAILABLE'};if(old)Object.assign(old,r);else rows.push(r);rebuild(c.kind,r);state.writes.push(b);return route.fulfill({json:{data:{state:'SAVED',id:b.operation_id}}});
 });
 await page.route('**/api/business/translations/**',async route=>{
  const q=route.request(),path=new URL(q.url()).pathname,[,kind,record]=path.match(/translations\/(equipment|material|request)\/(.*)$/)||[];
  if(!kind)return route.fulfill({json:{data:{can_edit:!reader,entries:[],revision:0}}});
  const r=row(kind,record),fields=business_text.fields.filter(t=>t.kind===kind&&t.id===record);
  if(!r)return route.fulfill({status:403,json:{error:{code:'TRANSLATION_ACCESS_DENIED'}}});
  if(q.method()==='GET')return route.fulfill({json:{data:{kind,id:record,can_edit:!reader,fields,glossary_revision:0,approved_names:[]}}});
  const body=q.postDataJSON(),f=fields.find(t=>t.field===body.field);state.contexts.push(body);
  if(reader)return route.fulfill({status:403,json:{error:{code:'TRANSLATION_ACCESS_DENIED'}}});
  if(state.stale||f.source_revision!==body.source_revision||f.translation_revision!==body.expected_translation_revision)return route.fulfill({status:409,json:{error:{code:'TRANSLATION_SOURCE_CHANGED'}}});
  Object.assign(f,{english:body.english,translation_revision:f.translation_revision+1,state:'READY'});return route.fulfill({json:{data:{state:'SAVED'}}});
 });
 state.fixture=fixture;state.rebuild=rebuild;return state;
}
async function language(page,value){await page.evaluate(async language=>{const {saveUiPreferences}=await import('/src/uiPreferences.mjs');saveUiPreferences({language});},value);}
// The public per-record translation shortcut was removed. Exercise the retained
// version/permission editor in an isolated test harness, without adding a UI entry.
async function translationHarness(page,record){
 await expect(page.getByRole('button',{name:'Data Translations',exact:true})).toHaveCount(0);
 await page.evaluate(async record=>{const D=await import('/node_modules/.vite/deps/react-dom_client.js'),R=await import('/node_modules/.vite/deps/react.js'),{BusinessTranslationsDialog}=await import('/src/BusinessTranslations.jsx'),host=document.createElement('div');document.body.append(host);const root=(D.createRoot||D.default.createRoot)(host);root.render((R.createElement||R.default.createElement)(BusinessTranslationsDialog,{kind:'equipment',id:record,onClose:()=>{root.unmount();host.remove();}}));},record);
}
async function addEquipment(page){
 await page.goto('/lms/equipment');await language(page,'zh-TW');await page.getByRole('button',{name:/新增設備/}).click();const d=page.getByRole('dialog',{name:'新增設備',exact:true});
 await d.getByLabel(/^設備編號/).fill('EQ-BILINGUAL');await d.getByLabel(/^設備名稱/).fill('恆溫恆濕機 BILINGUAL');await d.getByLabel(/^型號/).fill('SKU-71');await d.getByLabel(/^位置/).fill('合成位置');await d.getByLabel(/^負責人/).fill('Synthetic owner');await d.getByLabel('可用空間 U',{exact:true}).fill('2');await d.getByLabel('操作注意事項／備註').fill('客戶待補說明');await d.getByRole('button',{name:'儲存設備資料',exact:true}).click();await expect(d).toHaveCount(0);await expect(page.getByRole('heading',{name:'恆溫恆濕機 BILINGUAL',exact:true})).toBeVisible();
}
test('Chinese creation, reload, English list search, detail notes and source edit use one durable record',async({page},info)=>{
 const s=await setup(page);await addEquipment(page);await language(page,'en');await expect(page.getByRole('heading',{name:'Temperature and Humidity Chamber BILINGUAL',exact:true})).toBeVisible();await expect(page.getByText('SKU-71',{exact:true}).first()).toBeVisible();
 await translationHarness(page,s.equipment[0].id);let d=page.getByRole('dialog',{name:'Data Translations',exact:true});await d.getByLabel('Field',{exact:true}).selectOption('notes');await expect(d.getByLabel('Original Data Text',{exact:true})).toHaveValue('客戶待補說明');await d.getByLabel('English Translation',{exact:true}).fill('Synthetic customer note awaiting confirmation');await d.getByRole('button',{name:'Save English Translation',exact:true}).click();await expect(d.getByText('English translation saved. The Chinese original is retained.',{exact:true})).toBeVisible();await d.getByRole('button',{name:'Close',exact:true}).click();
 await expect(page.getByText('Synthetic customer note awaiting confirmation',{exact:true})).toBeVisible();await page.reload();await expect(page.getByRole('heading',{name:'Equipment',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Standby 1',exact:true}).click();await page.getByRole('button',{name:'Search Equipment',exact:true}).click();const search=page.getByRole('searchbox',{name:'Search Equipment',exact:true});await search.fill('Synthetic customer note');await expect(page.getByText('Temperature and Humidity Chamber BILINGUAL',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Equipment Details',exact:true}).click();await expect(page.getByText('Synthetic customer note awaiting confirmation',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Edit Equipment',exact:true}).click();d=page.getByRole('dialog',{name:'Edit Equipment',exact:true});await expect(d.getByLabel(/^Equipment Name/)).toHaveValue('恆溫恆濕機 BILINGUAL');await d.getByLabel(/^Equipment Name/).fill('高溫爐 BILINGUAL');await d.getByLabel(/Action Notes.*Remarks/i).fill('新版待確認備註');await d.getByRole('button',{name:'Save Equipment',exact:true}).click();await expect(page.getByRole('heading',{name:'High-Temperature Oven BILINGUAL',exact:true})).toBeVisible();await expect(page.getByText('新版待確認備註',{exact:true})).toBeVisible();await expect(page.getByText('Synthetic customer note awaiting confirmation',{exact:true})).toHaveCount(0);
 expect(s.equipment).toHaveLength(1);expect(s.equipment[0].legacy_id).toBe('EQ-BILINGUAL');expect(s.equipment[0].model).toBe('SKU-71');expect(s.equipment[0].name).toBe('高溫爐 BILINGUAL');expect(s.fixture.errors).toEqual([]);await page.screenshot({path:info.outputPath('bilingual-equipment.png')});
});
test('an older English editor receives a conflict and never overwrites the newer version',async({page})=>{
 const s=await setup(page);await addEquipment(page);await language(page,'en');await translationHarness(page,s.equipment[0].id);const d=page.getByRole('dialog',{name:'Data Translations',exact:true});await d.getByLabel('Field',{exact:true}).selectOption('notes');await d.getByLabel('English Translation',{exact:true}).fill('Older pending note');s.stale=true;await d.getByRole('button',{name:'Save English Translation',exact:true}).click();await expect(d.getByRole('alert')).toContainText('newer version will be preserved');expect(s.business_text.fields.find(f=>f.field==='notes').english).toBe(null);expect(s.contexts).toHaveLength(1);
});
test('readers see English but have no translation save control',async({page})=>{
 const s=await setup(page,{reader:true}),r={id:id(4),legacy_id:'EQ-BILINGUAL',name:'恆溫恆濕機 BILINGUAL',category:'溫度試驗',space_units:2,daily_hours:24,operational_status:'IDLE',revision:1,display_details:{notes:'合成備註'}};s.equipment.push(r);s.rebuild('equipment',r);await page.goto('/lms/equipment');await page.getByRole('button',{name:'Standby 1',exact:true}).click();await page.getByRole('button',{name:'Equipment Details',exact:true}).click();await expect(page.getByRole('heading',{name:'Temperature and Humidity Chamber BILINGUAL',exact:true})).toBeVisible();await translationHarness(page,s.equipment[0].id);const d=page.getByRole('dialog',{name:'Data Translations',exact:true});await expect(d.getByLabel('English Translation',{exact:true})).toHaveAttribute('readonly','');await expect(d.getByRole('button',{name:'Save English Translation',exact:true})).toHaveCount(0);expect(s.contexts).toHaveLength(0);expect(s.writes).toHaveLength(0);
});
test('Chinese material entered in English UI keeps its part number and unit after reload',async({page})=>{
 const s=await setup(page);await page.goto('/lms/maintenance');await page.getByRole('button',{name:/Add Material/}).click();const d=page.getByRole('dialog',{name:'Add Material',exact:true});await d.getByLabel(/^Material ID/).fill('MAT-BILINGUAL');await d.getByLabel(/^Material Name/).fill('測試治具');await d.getByLabel(/^Location/).fill('合成位置');await d.getByLabel(/^Owner/).fill('Synthetic owner');await d.getByLabel('Material Transaction Reason',{exact:true}).fill('Synthetic initial inventory');await d.getByRole('button',{name:'Save Material',exact:true}).click();await expect(page.getByRole('heading',{name:'Test Fixture',exact:true})).toBeVisible();await page.reload();await expect(page.getByText('Test Fixture',{exact:true})).toBeVisible();expect(s.materials).toHaveLength(1);expect(s.materials[0].name).toBe('測試治具');expect(s.materials[0].unit).toBe('件');expect(s.materials[0].legacy_id).toBe('MAT-BILINGUAL');
});
test('custom request titles and notes use persisted English in both list search and details',async({page})=>{
 const s=await setup(page),r={id:id(8),legacy_id:'REQ-BILINGUAL',owner_member_id:'ad000000-0000-4000-8000-000000000001',status:'DRAFT',revision:1,product_code:'PART-71',customer_name:'合成客戶',quantity:1,form_details:{testItems:['自訂耐久驗證'],notes:'待補測試備註'},created_at:'2026-11-29T00:00:00Z'};s.requests.push(r);s.rebuild('request',r);for(const field of s.business_text.fields){if(field.field==='title')Object.assign(field,{english:'Custom endurance validation',state:'READY'});if(field.field==='notes')Object.assign(field,{english:'Synthetic test note to confirm',state:'READY'});}
 await page.goto('/request/requests');await expect(page.getByText('Custom Endurance Validation',{exact:true})).toBeVisible();await page.locator('.rq-filter-disclosure > summary').click();await page.getByRole('searchbox').fill('Custom endurance');await expect(page.getByRole('button',{name:'REQ-BILINGUAL',exact:true})).toBeVisible();await page.getByRole('button',{name:'REQ-BILINGUAL',exact:true}).click();await expect(page.getByText('Synthetic test note to confirm',{exact:true})).toBeVisible();await expect(page.getByText('PART-71',{exact:true}).first()).toBeVisible();await language(page,'zh-TW');await expect(page.getByText('待補測試備註',{exact:true})).toBeVisible();expect(s.requests[0].form_details.notes).toBe('待補測試備註');
});
