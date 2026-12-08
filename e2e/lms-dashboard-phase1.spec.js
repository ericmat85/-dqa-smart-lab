import {captureBrowserEvidence} from '../scripts/ci/capture-evidence.mjs';
import {test,expect} from '@playwright/test';
import {INITIAL_ACCOUNTS} from '../src/demoAccounts.mjs';
const captureBefore=process.env.LMS_DASHBOARD_BEFORE==='1';
async function seed(page,theme){await page.addInitScript(({accounts,theme})=>{localStorage.setItem('dqa-shared-demo-accounts-v1',JSON.stringify(accounts));localStorage.setItem('dqa-global-theme',theme);localStorage.setItem('dqa-completed-flow-provisioned-v1',JSON.stringify({created:false}));sessionStorage.setItem('dqa-lms-account-id','U001');for(const key of ['dqa-request-demo-v2','dqa-lab-operations-v1','dqa-borrow-requests-v1','dqa_lab_demo_requests_v1'])localStorage.setItem(key,'[]');localStorage.setItem('dqa-lms-reviews-v1',JSON.stringify(Array.from({length:12},(_,i)=>({id:`PHASE1-${String(i).padStart(2,'0')}`,title:'高溫儲存試驗',productCode:`VCU-${i}`,department:'研發部',applicant:'示範工程師',priority:'高',submitted:'2026-11-02',status:'待審查',history:[],approval:0}))));localStorage.setItem('dqa-schedules-demo-v1',JSON.stringify([{id:'P1-PENDING',requestId:'PHASE1-PENDING',title:'低溫試驗',quantity:1,status:'未排程'},{id:'P1-SCHEDULED',requestId:'PHASE1-SCHEDULED',title:'低溫試驗',quantity:1,status:'已排程',time:'2099-01-01',end:'2099-01-02'}]));},{accounts:INITIAL_ACCOUNTS,theme});}
const business=page=>page.evaluate(()=>Object.fromEntries(['dqa-shared-demo-accounts-v1','dqa-lms-reviews-v1','dqa-request-demo-v2','dqa-schedules-demo-v1','dqa-borrow-requests-v1','dqa-equipment-demo-v1'].map(k=>[k,localStorage.getItem(k)])));
for(const [width,height]of [[1920,1080],[1600,900],[1366,768]])for(const theme of ['light','dark'])test(`Dashboard Phase 1 ${width} ${theme}`,async({page})=>{
 await page.setViewportSize({width,height});await seed(page,theme);await page.goto('/lms/dashboard');const dashboard=page.locator('.live-dashboard');await expect(dashboard).toBeVisible();await page.mouse.move(0,0);await captureBrowserEvidence(page,{path:test.info().outputPath(`${captureBefore?'before':'after'}-${width}-${theme}.png`)});if(captureBefore)return;
 const before=await business(page);await expect(page.locator('.dashboard-topbar')).toHaveCSS('height','48px');await expect(page.locator('.sidebar')).toHaveCSS('width','232px');await expect(page.locator('.colong-sidebar-brand .company-brand-logo')).toHaveCSS('width','180px');await expect(dashboard.locator('.live-metric')).toHaveCount(5);for(const card of await dashboard.locator('.live-metric').all()){const box=await card.boundingBox();expect(box.height).toBeGreaterThanOrEqual(68);expect(box.height).toBeLessThanOrEqual(80);await expect(card).toHaveCSS('padding','10px 12px');}await expect(dashboard.locator('.live-legend>button')).toHaveCount(8);await expect(dashboard.locator('.live-composition')).toContainText('2');await expect(dashboard.locator('.live-dashboard-tables .live-panel')).toHaveCount(2);await expect(dashboard.locator('.live-record-table').first().locator('th')).toHaveText(['委託編號','試驗項目','優先度','審查狀態','委託部門']);
 const launcher=page.getByRole('button',{name:'展開AI智能助理',exact:true});
 await expect(launcher).toHaveCSS('width','48px');
 const content=page.locator('.dashboard-content');
 // The dashboard fills its content box. The launcher is fixed to the viewport.
 const inset=await dashboard.evaluate(el=>{
  const parent=el.closest('.dashboard-content'),frame=parent.getBoundingClientRect(),box=el.getBoundingClientRect(),style=getComputedStyle(parent);
  const left=frame.left+parent.clientLeft;
  return {left:box.left-left-parseFloat(style.paddingLeft),right:left+parent.clientWidth-parseFloat(style.paddingRight)-box.right};
 });
 expect(Math.abs(inset.left)).toBeLessThanOrEqual(1);
 expect(Math.abs(inset.right)).toBeLessThanOrEqual(1);
 const rail=await launcher.boundingBox();
 expect(Math.abs(width-rail.x-rail.width-16)).toBeLessThanOrEqual(1);
 await content.evaluate(el=>{el.scrollTop=el.scrollHeight;});
 await expect(launcher).toBeInViewport();
 const afterScroll=await launcher.boundingBox();
 expect(Math.abs(afterScroll.x-rail.x)).toBeLessThanOrEqual(1);
 expect(Math.abs(afterScroll.y-rail.y)).toBeLessThanOrEqual(1);
 expect(await launcher.evaluate(el=>{const b=el.getBoundingClientRect();return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));})).toBe(true);
 await content.evaluate(el=>{el.scrollTop=0;});
 const plot=await dashboard.locator('.live-dashboard-charts>.live-panel').first().boundingBox();for(const label of await dashboard.locator('.live-bar-label').all()){const box=await label.boundingBox();expect(box.y+box.height).toBeLessThanOrEqual(plot.y+plot.height);}await launcher.click();await expect(page.getByRole('complementary',{name:'AI智能助理'})).toBeVisible();await page.locator('.intelligent-panel').getByRole('button',{name:'收合AI智能助理',exact:true}).click();await expect(launcher).toBeFocused();
 const segment=dashboard.locator('.interactive-status-donut circle[role=button]').first();await segment.focus();await expect(dashboard.locator('.live-legend>button.is-active')).toHaveCount(1);await segment.press('Enter');await expect(page.getByRole('heading',{name:'試驗排程管理',exact:true})).toBeVisible();await page.locator('.sidebar').getByRole('button',{name:'儀錶板',exact:true}).click();await page.locator('.live-bar-column').first().click();await expect(page.getByRole('dialog',{name:/本週排程占用/})).toBeVisible();await page.getByRole('button',{name:'關閉設備分類',exact:true}).click();await dashboard.locator('.live-dashboard-tables').getByRole('button',{name:'PHASE1-00',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');if(await page.getByRole('dialog').count())await page.getByRole('dialog').getByRole('button',{name:/關閉/}).first().click();expect(await business(page)).toEqual(before);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await page.pageErrors()).toEqual([]);
});
