import {test,expect} from '@playwright/test';
import {workspaceFixture} from './fixtures/workspace-design.mjs';
import {fixture as reviewFixture} from './fixtures/preapproval-review-ui.mjs';
import {PEOPLE} from './fixtures/preapproval-workflow.mjs';
import {translateText} from '../src/i18n.mjs';
test.setTimeout(300000);
const t=value=>translateText(value,'en'),id=n=>'ad000000-0000-4000-8000-'+String(n).padStart(12,'0');
const role={id:id(50),name:'Workspace administrator',enabled:true,is_tenant_admin:true,revision:1,permissions:[],systems:['lms','lab','request'],pages:['dashboard','requests','schedule','equipment','maintenance','finance','reports','archive','settings']};
const member={id:id(1),display_name:'Experience administrator',name:'Experience administrator',email:'experience@example.invalid',login_email:'experience@example.invalid',role_id:role.id,enabled:true,activation:'ACTIVE',revision:1};
async function setup(page,snapshotPatch={}){
 const state=await workspaceFixture(page,{snapshotPatch:{members:[member],roles:[role],requests:[],equipment:[{id:id(2),legacy_id:'EQ-014',name:'Ingress protection chamber',category:'防護試驗',space_units:6,daily_hours:24,operational_status:'IDLE',revision:1}],materials:[],schedule_executors:[{id:id(60),role_id:id(51),display_name:'Demo engineer',enabled:true}],...snapshotPatch}});
 await page.route('**/api/business/me',route=>route.fulfill({json:{user:{id:id(1),email:member.email},member:{...member,is_admin:true,systems:role.systems,pages:role.pages,permissions:['requests.draft','requests.review_manager','lab.execute','finance.read','finance.write']}}}));
 await page.route('**/api/business/access**',route=>{if(new URL(route.request().url()).searchParams.has('section'))return route.fallback();return route.fulfill({json:{data:{members:[member],roles:[role],departments:[]}}});});
 await page.route('**/api/business/specification-parameters/context',route=>route.fulfill({json:{data:{rows:[{id:'TEMPERATURE',label:'溫度',units:['°C'],revision:1,usage:{trials:0,equipment:0,plans:0}}],can_manage:true}}}));
 return state;
}
async function untranslated(page){return page.evaluate(()=>{
 const found=new Set(),walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){const node=walker.currentNode,p=node.parentElement;if(!p||p.closest('script,style,textarea,svg defs')||!p.getClientRects().length||getComputedStyle(p).visibility==='hidden')continue;const value=node.textContent.trim();if(/\p{Script=Han}/u.test(value))found.add(value);}
 for(const el of document.querySelectorAll('[aria-label],[placeholder],[title]'))if(el.getClientRects().length)for(const attr of ['aria-label','placeholder','title']){const value=el.getAttribute(attr)||'';if(/\p{Script=Han}/u.test(value))found.add(attr+': '+value);}
 return [...found];
});}
async function audit(page,url){await expect(page.locator('h1,h2,h3').first()).toBeVisible({timeout:45000});await expect(page.locator('html')).toHaveAttribute('lang','en');await expect.poll(()=>untranslated(page),{message:'Untranslated interface text on '+url,timeout:2000}).toEqual([]);}
async function expand(page){await page.locator('details').evaluateAll(nodes=>nodes.forEach(node=>{node.open=true;}));}

test('public home, all logins and recovery screens open in English with experience defaults',async({page})=>{
 await page.route('**/api/**',async route=>{const p=new URL(route.request().url()).pathname;
  if(p.endsWith('/config'))return route.fulfill({json:{activation_available:false,public_demo_login:{email:'experience@example.invalid',password:'Synthetic-experience12'}}});
  return route.fulfill({status:401,json:{error:{code:'AUTHENTICATION_REQUIRED'}}});
 });
 for(const url of ['/','/lms/login','/request/login','/lab/login','/validation/login','/account/forgot-password','/account/reset-password#error=access_denied&error_code=otp_expired']){await page.goto(url);await audit(page,url);if(['/lms/login','/request/login','/lab/login'].includes(url)){await expect(page.getByLabel('Sign-in account (email)',{exact:true})).toHaveValue('experience@example.invalid');await expect(page.getByLabel('Password',{exact:true})).toHaveValue('Synthetic-experience12');}}
});

test('all laboratory management operation pages have English interface text',async({page},info)=>{
 const s=await setup(page);
 for(const path of ['dashboard','requests','schedule','equipment','materials','finance','archive','reports']){await page.goto('/lms/'+path);await expect(page.locator('.sidebar')).toBeVisible();await expand(page);await audit(page,path);}
 await page.screenshot({path:info.outputPath('english-report-page.png'),fullPage:true});expect(s.errors).toEqual([]);expect(s.writes).toEqual([]);
});

test('every administration tab and E1–E4 settings use English labels and messages',async({page},info)=>{
 const s=await setup(page);
 for(const path of ['','/accounts','/qualifications','/organization','/workflow','/parameters','/quality','/documents','/backup','/interface','/notifications','/security','/monitoring','/ai','/ai/E1','/ai/E2','/ai/E3','/ai/E4']){await page.goto('/lms/settings'+path);await expect(page.getByRole('tablist').first()).toBeVisible();await expand(page);await audit(page,path);}
 await page.screenshot({path:info.outputPath('english-e4-settings.png'),fullPage:true});expect(s.errors).toEqual([]);expect(s.writes).toEqual([]);
});

test('requester and laboratory navigation, forms and lists use the same English preference',async({page})=>{
 const s=await setup(page);
 for(const path of ['/request/dashboard','/request/new','/request/requests','/request/reviews','/request/history','/request/notifications','/request/archive','/lab/dashboard','/lab/requests','/lab/equipment','/lab/materials','/lab/archive','/lab/history']){await page.goto(path);await audit(page,path);}
 expect(s.errors).toEqual([]);expect(s.writes).toEqual([]);
});

test('changing language preserves entered request values and submitted option values',async({page})=>{
 const s=await setup(page);await page.goto('/request/new');const product=page.getByLabel(new RegExp('^'+t('產品代碼')));await product.fill('DUT-EN-1');
 const select=page.getByLabel(t('委託類型'),{exact:true}),values=await select.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));await select.selectOption('專案');
 await page.evaluate(()=>{localStorage.setItem('dqa-ui-preferences-v1',JSON.stringify({fontSize:'normal',language:'zh-TW',pageSize:20,languagePolicy:'public-english-v1'}));window.dispatchEvent(new Event('dqa:ui-preferences'));});
 await expect(page.locator('html')).toHaveAttribute('lang','zh-Hant');await expect(page.getByLabel(/^產品代碼/)).toHaveValue('DUT-EN-1');await expect(page.getByLabel('委託類型',{exact:true})).toHaveValue('專案');
 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('dqa-ui-preferences-v1'));p.language='en';localStorage.setItem('dqa-ui-preferences-v1',JSON.stringify(p));window.dispatchEvent(new Event('dqa:ui-preferences'));});
 await expect(page.getByLabel(new RegExp('^'+t('產品代碼')))).toHaveValue('DUT-EN-1');expect(await page.getByLabel(t('委託類型'),{exact:true}).locator('option').evaluateAll(nodes=>nodes.map(n=>n.value))).toEqual(values);await expect(page.getByLabel(t('委託類型'),{exact:true})).toHaveValue('專案');expect(s.writes).toEqual([]);
});

test('AI task defaults and the actual client request language follow English',async({page})=>{
 const s=await setup(page),calls=[];
 await page.route('**/api/business/ai/generate',async route=>{const b=route.request().postDataJSON();calls.push(b);return route.fulfill({json:{data:{engine:'E4',operation_id:b.operation_id,real_ai:true,execution_mode:'LIVE_PROVIDER',provider:'openai_responses',provider_request_id:'req_SYNTHETIC_ENGLISH',provider_response_id:'resp_SYNTHETIC_ENGLISH',trace_id:'I-'+'a'.repeat(32),model:'gpt-6-luna',usage:{input_tokens:20,output_tokens:20},estimated_cost_usd:'0.001',result:{summary:'Review the authorized schedule data before arranging a handover.',findings:[],sections:[],references:[]}}}});});
 await page.goto('/lms/settings/ai/E4');await page.locator('.lab-ai-workbench>summary').click();const question=page.getByLabel(t('實驗室任務問題'),{exact:true});await expect(question).toBeVisible();expect(await question.inputValue()).not.toMatch(/\p{Script=Han}/u);
 await question.fill('Summarize laboratory schedule handover checks.');await page.getByRole('button',{name:t('產生作業建議'),exact:true}).click();await expect.poll(()=>calls.length).toBe(1);expect(calls[0].input.language).toBe('en');await expect(page.getByText('Review the authorized schedule data before arranging a handover.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:t('展開AI智能助理'),exact:true}).click();await page.getByLabel(t('輸入問題'),{exact:true}).fill('/demo accelerator');await page.getByRole('button',{name:t('送出問題'),exact:true}).click();const reply=page.locator('.intelligent-reply').last();await expect(reply).toContainText('Enter');await expect(reply).toHaveAttribute('aria-busy','true');for(let i=0;i<8;i++){expect(await reply.innerText()).not.toMatch(/\p{Script=Han}/u);await page.waitForTimeout(100);}await page.getByRole('button',{name:t('收合AI智能助理'),exact:true}).last().click();expect(calls).toHaveLength(1);expect(s.writes).toEqual([]);expect(s.errors).toEqual([]);
});

test('English first-review scheduling retains raw equipment, dates and sample ID validation',async({page})=>{
 const s=await reviewFixture(page,{admin:true});await page.goto('/lms/requests');await page.getByRole('button',{name:'REQ-SYNTHETIC-1',exact:true}).click();await page.getByRole('button',{name:t('編輯排程'),exact:true}).click();
 const dialog=page.getByRole('dialog',{name:t('編輯試驗排程｜REQ-SYNTHETIC-1'),exact:true});await expect(dialog).toBeVisible();
 await dialog.getByLabel(t('設備選擇'),{exact:true}).selectOption('EQ-SYNTHETIC');await dialog.getByLabel(/space.*sample|sample.*space/i).fill('1');await dialog.getByLabel(new RegExp('^'+t('執行人'))).selectOption(PEOPLE.owner.id);await dialog.getByLabel(new RegExp('^'+t('開始日期'))).fill('2027-01-01');await dialog.getByRole('button',{name:t('儲存排程'),exact:true}).click();await expect(dialog).toHaveCount(0);expect(s.planWrites).toHaveLength(1);
 for(const [i,value]of ['RR-2','ST-3','ST-3'].entries())await page.getByLabel(`Sample ${i+1} ID`,{exact:true}).fill(value);await page.getByRole('button',{name:t('儲存樣品編號'),exact:true}).click();expect(s.numberWrites).toHaveLength(0);const alert=page.getByRole('alert').last();await expect(alert).toBeVisible();expect(await alert.innerText()).not.toMatch(/\p{Script=Han}/u);
 for(const [i,value]of ['RT-1','DA-2','BC-3'].entries())await page.getByLabel(`Sample ${i+1} ID`,{exact:true}).fill(value);await page.getByRole('button',{name:t('儲存樣品編號'),exact:true}).click();await expect.poll(()=>s.numberWrites.length).toBe(1);expect(s.numberWrites[0].sample_numbers.map(v=>v.replace(/^#/,''))).toEqual(['RT-1','DA-2','BC-3']);expect(s.errors).toEqual([]);
});

 test('English equipment search finds displayed test names while keeping native source values',async({page})=>{
 const equipment=[{id:id(2),legacy_id:'EQ-THERMAL',name:'高溫試驗',category:'溫度試驗',space_units:6,daily_hours:24,operational_status:'IDLE',revision:1},{id:id(3),legacy_id:'EQ-WATER',name:'防水試驗',category:'防護試驗',space_units:6,daily_hours:24,operational_status:'IDLE',revision:1}];
 const original=JSON.stringify(equipment),s=await setup(page,{equipment});await page.goto('/lms/equipment');const root=page.locator('.equipment-page');await root.getByRole('button',{name:/^In use 0$/}).click();await root.locator('.catalog-search-toggle').click();await root.locator('input[type=search]').fill('temperature');await expect(root.locator('tbody tr')).toHaveCount(1);await expect(root.locator('tbody')).toContainText('EQ-THERMAL');expect(JSON.stringify(equipment)).toBe(original);expect(s.writes).toEqual([]);expect(s.errors).toEqual([]);
 });
 test('the isolated guided workspace inherits English and still identifies its first action',async({page})=>{
 await setup(page);await page.goto('/tour');await page.getByRole('button',{name:t('開始實作'),exact:true}).click();const work=page.frameLocator('iframe');await expect(work.locator('html')).toHaveAttribute('lang','en',{timeout:60000});await expect(work.getByRole('button',{name:t('簽核'),exact:true})).toBeVisible({timeout:60000});await expect(work.locator('.guided-target')).toBeVisible();await expect(page.locator('html')).toHaveAttribute('lang','en');await expect.poll(()=>untranslated(page)).toEqual([]);
 await page.evaluate(()=>{localStorage.setItem('dqa-ui-preferences-v1',JSON.stringify({fontSize:'normal',language:'zh-TW',languagePolicy:'public-english-v1',pageSize:20}));window.dispatchEvent(new Event('dqa:ui-preferences'));});await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','zh-Hant');await page.getByRole('button',{name:'開始實作',exact:true}).click();await expect(work.locator('html')).toHaveAttribute('lang','zh-Hant');await expect(work.getByRole('button',{name:'簽核',exact:true})).toBeVisible();await expect(work.locator('.guided-target')).toBeVisible();
 });
