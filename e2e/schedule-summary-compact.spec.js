import {captureBrowserEvidence} from '../scripts/ci/capture-evidence.mjs';
import {test,expect} from '@playwright/test';
import {INITIAL_ACCOUNTS} from '../src/demoAccounts.mjs';
for(const width of [1920,1366,390])for(const theme of ['light','dark'])test(`schedule summaries ${width} ${theme}: compact cards and blue dashboard`,async({page})=>{
 await page.setViewportSize({width,height:width===1920?1080:width===390?844:768});await page.addInitScript(({accounts,theme})=>{localStorage.setItem('dqa-shared-demo-accounts-v1',JSON.stringify(accounts));localStorage.setItem('dqa-global-theme',theme);localStorage.setItem('dqa-completed-flow-provisioned-v1',JSON.stringify({created:false}));for(const key of ['dqa-request-demo-v2','dqa-lms-reviews-v1','dqa_lab_demo_requests_v1','dqa-lab-operations-v1'])localStorage.setItem(key,'[]');localStorage.setItem('dqa-schedules-demo-v1',JSON.stringify([{id:'SCHEDULE-PENDING',requestId:'REQ-PENDING',title:'待排程試驗',status:'未排程'},{id:'SCHEDULE-CONFLICT',requestId:'REQ-CONFLICT',title:'衝突試驗',status:'有衝突',scheduleIssue:'設備時段衝突'},{id:'SCHEDULE-PLANNED',requestId:'REQ-PLANNED',title:'已排程試驗',status:'已排程',time:'2099-11-01',end:'2099-11-02'}]));sessionStorage.setItem('dqa-lms-account-id','U001');},{accounts:INITIAL_ACCOUNTS,theme});await page.goto('/lms/dashboard');
 const text=theme==='dark'?'rgb(241, 245, 249)':'rgb(15, 23, 42)',blue=theme==='dark'?'rgb(133, 189, 255)':'rgb(8, 102, 232)';
 const metrics=page.locator('.live-metric-grid>.live-metric');await expect(metrics).toHaveCount(5);for(const metric of await metrics.all()){await expect(metric.locator('.live-metric-icon')).toHaveCSS('color',blue);await expect(metric.locator('.live-metric-copy>span')).toHaveCSS('color',text);await expect(metric.locator('.live-metric-copy>strong')).toHaveCSS('color',text);await metric.focus();await expect(metric.locator('.workspace-metric-detail')).toBeVisible();await expect(metric.locator('.workspace-metric-detail')).toHaveCSS('color',text);}
 await page.locator('.dashboard-topbar .workspace-menu-toggle').focus();await page.mouse.move(0,0);await captureBrowserEvidence(page,{path:test.info().outputPath(`dashboard-blue-${width}-${theme}.png`)});
 if(width===390)await page.getByRole('button',{name:'切換側邊欄',exact:true}).click();await page.locator('.sidebar').getByRole('button',{name:'排程管理',exact:true}).click();const cards=page.locator('.schedule-kpis>:is(.summary-tile,.equipment-activity-kpi)');await expect(cards).toHaveCount(5);expect(new Set(await cards.locator('.workspace-summary-icon svg path').evaluateAll(es=>es.map(e=>e.getAttribute('d')))).size).toBe(5);
 const mobile=width<=900;
 if(mobile){
  const grid=page.locator('.schedule-kpis');await expect(grid).toHaveCSS('gap','10px');
  const last=cards.last();await expect(last).toHaveCSS('grid-column','1 / -1');
  expect(Math.abs((await last.boundingBox()).width-(await grid.boundingBox()).width)).toBeLessThanOrEqual(1);
 }
 for(const card of await cards.all()){
  if(mobile){
   await expect(card).toHaveCSS('min-height','60px');await expect(card).toHaveCSS('padding','8px 10px');
   expect((await card.boundingBox()).height).toBeGreaterThanOrEqual(60);
   expect(await card.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
  }else{
   expect((await card.boundingBox()).height).toBe(68);await expect(card).toHaveCSS('padding','10px 12px');
  }
  await expect(card.locator('.workspace-summary-icon svg')).toHaveCSS('width','20px');await expect(card.locator('.workspace-shortcut-arrow,.rq-kpi-arrow')).toHaveCount(0);}
 const activity=page.locator('.equipment-activity-kpi'),period=activity.locator('.schedule-activity-period');await page.locator('.schedule-kpi-button').last().focus();await page.keyboard.press('Tab');await expect(activity).toBeFocused();await expect(period).toBeVisible();await expect(period).toContainText('統計 14 天');await expect(period).toContainText(/\d{4}-\d{2}-\d{2}/);await page.locator('.dashboard-topbar .workspace-menu-toggle').focus();await page.mouse.move(0,0);await expect(period).not.toBeVisible();await captureBrowserEvidence(page,{path:test.info().outputPath(`schedule-compact-${width}-${theme}.png`)});
 for(const card of await page.locator('.schedule-kpi-button').all()){const selected=await card.getAttribute('aria-pressed')==='true';if(!selected)await card.click();await expect(card).toHaveAttribute('aria-pressed','true');await card.click();await expect(card).toHaveAttribute('aria-pressed','false');}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await page.pageErrors()).toEqual([]);
});
