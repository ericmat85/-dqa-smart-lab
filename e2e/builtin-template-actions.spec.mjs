import {test,expect} from '@playwright/test';
import {workspaceFixture} from './fixtures/workspace-design.mjs';
import {defaultTrialCatalog} from '../src/trialCatalogStore.mjs';
const id=n=>'ad000000-0000-4000-8000-'+String(n).padStart(12,'0');
const trials=defaultTrialCatalog().map((t,i)=>({id:id(100+i),legacy_id:t.id,name:t.name,aliases:t.aliases,file_id:i===0?id(500):null,revision:i===0?1:0}));
async function fixture(page,{readonly=false,lost=false,stale=false,dark=false}={}){
 const effects=await workspaceFixture(page,{dark}),state={hidden:[],writes:[],results:new Map(),lost,files:[{id:id(500),trial_id:trials[0].id,name:'已綁定的原稿.xlsx',version:'V1',sha256:'a'.repeat(64),byteLength:32}],stale};
 await page.route('**/api/business/trial-templates**',async route=>{const req=route.request(),p=new URL(req.url()).pathname.replace('/api/business/trial-templates',''),b=req.postDataJSON(),send=data=>route.fulfill({json:{data}});if(p==='')return send({trials,files:state.files,can_manage:!readonly,hidden_builtin_template_ids:state.hidden});if(p.startsWith('/result/'))return send(state.results.get(p.split('/').at(-1)));if(p==='/delete-builtin'){state.writes.push(b);if(readonly)return route.fulfill({status:403,json:{error:{code:'TRIAL_TEMPLATE_ADMIN_REQUIRED'}}});if(state.stale)return route.fulfill({status:409,json:{error:{code:'TRIAL_TEMPLATE_REVISION_CONFLICT'}}});expect(b.expected_revision).toBe(1);const t=trials.find(t=>t.id===b.trial_id);expect(t).toBeTruthy();state.hidden.push(t.legacy_id);const result={id:b.operation_id,state:'SAVED',action:'DELETE_BUILTIN',trial_id:t.id,deleted:true};state.results.set(b.operation_id,result);if(state.lost){state.lost=false;return route.abort('failed');}return send(result);}return route.fulfill({status:404});});return {state,effects};
}
async function mountLegacyLibrary(page){
 await page.evaluate(async()=>{
  const [{default:React},{default:ReactDOM},{default:Library},{useTrialTemplateBindings},business]=await Promise.all([
   import('/node_modules/.vite/deps/react.js'),import('/node_modules/.vite/deps/react-dom_client.js'),
   import('/src/TrialTemplateLibrary.jsx'),import('/src/TrialTemplateBinding.jsx'),import('/src/originalBusiness.mjs'),
  ]);
  await business.initializeOriginalBusiness();
  const account=business.originalBusinessAccount('lms');
  function BoundLibrary(){
   const bindings=useTrialTemplateBindings(account);
   return React.createElement(Library,{actorId:account.id,system:'lms',manage:business.resourceCan('catalog.manage'),bindings});
  }
  ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(BoundLibrary));
 });
 const list=page.getByRole('main',{name:'內建參考範本元件測試'});
 await expect(list.getByRole('button',{name:'預覽'+trials[1].name+'範本',exact:true})).toBeVisible();
 return list;
}
async function library(page){
 await page.goto('/lms/settings/documents');
 const documents=page.locator('#admin-module-panel');
 await expect(documents.getByRole('heading',{name:'文件與報告設定',exact:true})).toBeVisible();
 await expect(documents.locator('.document-builtin-templates')).toHaveCount(0);
 await expect(documents.getByRole('button',{name:/刪除.*內建範本/,includeHidden:true})).toHaveCount(0);
 await page.goto('/e2e/fixtures/legacy-trial-library.html');
 return mountLegacyLibrary(page);
}
const deleteButton=page=>page.getByRole('button',{name:'刪除'+trials[0].name+'內建範本',exact:true});
test('delete one generated reference after confirmation, persist across systems and keep uploaded bindings',async({page},info)=>{const {state,effects}=await fixture(page);let list=await library(page);await deleteButton(list).click();let dialog=page.getByRole('dialog',{name:'刪除內建試驗參考範本',exact:true});await dialog.getByRole('button',{name:'取消',exact:true}).click();expect(state.writes).toHaveLength(0);await deleteButton(list).click();dialog=page.getByRole('dialog',{name:'刪除內建試驗參考範本',exact:true});await expect(dialog).toContainText('既有綁定與已送簽文件保留');await dialog.screenshot({path:info.outputPath('builtin-reference-delete-confirm.png')});await dialog.getByRole('button',{name:'確認刪除',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(deleteButton(list)).toHaveCount(0);await expect(list.getByRole('button',{name:'預覽'+trials[1].name+'範本',exact:true})).toBeVisible();expect(state.writes).toHaveLength(1);expect(state.files).toHaveLength(1);expect(trials[0].file_id).toBe(id(500));await page.reload();list=await mountLegacyLibrary(page);await expect(deleteButton(list)).toHaveCount(0);await page.screenshot({path:info.outputPath('builtin-reference-deleted.png'),fullPage:true});for(const path of ['/lms/archive','/request/archive','/lab/dashboard']){await page.goto(path);if(path==='/lab/dashboard'){if(info.project.use.isMobile)await page.getByRole('button',{name:'切換功能選單',exact:true}).click();await page.locator('.lab-sidebar').getByRole('button',{name:'資料庫',exact:true}).click();}await page.getByRole('tab',{name:'報告範本',exact:true}).click();const browser=page.locator('.report-template-browser');await browser.getByRole('tab',{name:/^全部範本/}).click();await expect(browser.getByRole('button',{name:'預覽'+trials[1].name+'範本',exact:true})).toBeVisible();await expect(browser.getByRole('heading',{name:trials[0].name,exact:true})).toHaveCount(0);await browser.getByRole('tab',{name:/^上傳版本/}).click();await expect(browser.getByRole('heading',{name:'已綁定的原稿.xlsx',exact:true})).toBeVisible();}expect(effects.errors).toEqual([]);expect(effects.writes).toEqual([]);});
test('an uncertain deletion is recovered without a second delete request',async({page})=>{const {state,effects}=await fixture(page,{lost:true});const list=await library(page);await deleteButton(list).click();const d=page.getByRole('dialog',{name:'刪除內建試驗參考範本',exact:true});await d.getByRole('button',{name:'確認刪除',exact:true}).click();await expect(d.getByRole('button',{name:'查詢操作結果',exact:true})).toBeVisible();expect(state.writes).toHaveLength(1);await d.getByRole('button',{name:'查詢操作結果',exact:true}).click();await expect(d).toHaveCount(0);await expect(deleteButton(list)).toHaveCount(0);expect(state.writes).toHaveLength(1);expect(effects.errors).toEqual([]);});
test('read-only catalog permissions hide delete actions',async({page})=>{const {state}=await fixture(page,{readonly:true});const list=await library(page);await expect(list.getByRole('button',{name:/刪除.*內建範本/})).toHaveCount(0);await expect(list.getByRole('button',{name:'預覽'+trials[0].name+'範本',exact:true})).toBeVisible();expect(state.writes).toHaveLength(0);});
test('a stale revision preserves the reference and shows the server rejection',async({page})=>{const {state}=await fixture(page,{stale:true});const list=await library(page);await deleteButton(list).click();const d=page.getByRole('dialog',{name:'刪除內建試驗參考範本',exact:true});await d.getByRole('button',{name:'確認刪除',exact:true}).click();await expect(d.getByRole('alert')).toContainText('已被更新');await d.getByRole('button',{name:'取消',exact:true}).click();await expect(deleteButton(list)).toBeVisible();expect(state.hidden).toEqual([]);expect(state.writes).toHaveLength(1);});
test('archive and review controls use a single centered close icon and matching compact toolbar heights',async({page},info)=>{
 const code='REQ-CONTROL-001',pending='REQ-CONTROL-002',q={id:id(11),legacy_id:code,owner_member_id:id(1),supervisor_member_id:id(1),status:'CLOSED',request_document_version_id:id(20),revision:1,product_code:'A08',quantity:2,form_details:{testItems:['高溫高濕']},created_at:'2026-11-24T00:00:00Z'},q2={...q,id:id(12),legacy_id:pending,status:'AWAITING_LMS_REVIEW',request_document_version_id:id(21)};
 const effects=await workspaceFixture(page,{dark:info.project.name.includes('dark'),snapshotPatch:{requests:[q,q2],workflow_versions:[{id:id(20),request_id:q.id,version:1,document_sha256:'a'.repeat(64)},{id:id(21),request_id:q2.id,version:1,document_sha256:'b'.repeat(64)}],human_reports:[{id:id(40),request_id:q.id,current_version_id:id(41),version_number:1,status:'ARCHIVED',revision:2,submitter_id:id(1),file_id:id(42),file_name:'SYNTHETIC.xlsx',file_sha256:'a'.repeat(64),confirmed_at:'2026-11-24T00:19:00Z',archived_artifact_version_id:id(44)}]}});
 for(const path of ['/lms/archive','/lms/requests']){
  await page.goto(path);
  await page.getByRole('button',{name:path.endsWith('archive')?code:pending,exact:true}).first().click();
  const dialog=page.getByRole('dialog').filter({has:page.locator('.unified-request-information')}).last(),preview=dialog.getByRole('button',{name:'查閱委託單',exact:true}),status=dialog.locator('.request-information-status');
  await expect(preview).toBeVisible();
  await expect(status).toBeVisible();
  // The review dialog translates during entry. Compare both controls in one frame.
  const [a,b]=await preview.evaluate(button=>{
    const badge=button.closest('.request-information-toolbar').querySelector('.request-information-status');
    return [button.getBoundingClientRect().toJSON(),badge.getBoundingClientRect().toJSON()];
  });
  expect(a.width).toBeCloseTo(32,0);
  expect(a.height).toBeCloseTo(32,0);
  expect(b.height).toBeCloseTo(32,0);
  expect(Math.abs(a.y+a.height/2-b.y-b.height/2)).toBeLessThanOrEqual(1);
  const close=dialog.getByRole('button',{name:path.endsWith('archive')?'關閉委託單資訊':'關閉視窗',exact:true});
  await expect(close.locator('svg')).toHaveCount(1);
  await expect(close.locator('svg')).toBeVisible();
  expect((await close.textContent()).trim()).toBe('');
  const [c,s]=await close.evaluate(button=>[
    button.getBoundingClientRect().toJSON(),button.querySelector('svg').getBoundingClientRect().toJSON(),
  ]);
  expect(Math.abs(c.x+c.width/2-s.x-s.width/2)).toBeLessThanOrEqual(1);
  expect(Math.abs(c.y+c.height/2-s.y-s.height/2)).toBeLessThanOrEqual(1);
  await dialog.screenshot({path:info.outputPath(path.endsWith('archive')?'archive-controls.png':'review-controls.png')});
  await close.click();
  await expect(dialog).toHaveCount(0);
 }
 await page.goto('/lms/settings/accounts');
 await page.getByRole('tab',{name:/角色與權限/}).click();
 await page.getByRole('button',{name:'建立新角色',exact:true}).click();
 const role=page.getByRole('dialog',{name:'建立角色',exact:true}),exit=role.locator(':scope>header>button');
 await expect(exit.locator('svg')).toHaveCount(1);
 const geometry=await exit.evaluate(b=>{const r=b.getBoundingClientRect(),s=b.querySelector('svg').getBoundingClientRect();return {x:Math.abs(r.x+r.width/2-s.x-s.width/2),y:Math.abs(r.y+r.height/2-s.y-s.height/2),before:getComputedStyle(b,'::before').content,after:getComputedStyle(b,'::after').content};});
 expect(geometry.x).toBeLessThanOrEqual(1);
 expect(geometry.y).toBeLessThanOrEqual(1);
 expect(['none','normal']).toContain(geometry.before);
 expect(['none','normal']).toContain(geometry.after);
 await exit.click();
 await expect(role).toHaveCount(0);
 expect(effects.errors).toEqual([]);
 expect(effects.writes).toEqual([]);
});
