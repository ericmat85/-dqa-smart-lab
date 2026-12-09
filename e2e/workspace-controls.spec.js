import {captureBrowserEvidence} from '../scripts/ci/capture-evidence.mjs';
import {test,expect} from '@playwright/test';
import {INITIAL_ACCOUNTS} from '../src/demoAccounts.mjs';
const systems=[['request','.rq-topbar','.rq-sidebar','.rq-workspace-heading'],['lms','.dashboard-topbar','.sidebar','.lms-dashboard-heading'],['lab','.lab-global-header','.lab-sidebar','.lab-workspace-heading']];
async function seed(page,theme){await page.addInitScript(({accounts,theme})=>{localStorage.setItem('dqa-shared-demo-accounts-v1',JSON.stringify(accounts));localStorage.setItem('dqa-global-theme',theme);localStorage.setItem('dqa-completed-flow-provisioned-v1',JSON.stringify({created:false}));sessionStorage.setItem('dqa-lms-account-id','U001');sessionStorage.setItem('dqa-request-account-id','DEMO-REQUESTER');sessionStorage.setItem('dqa-request-role','requester');sessionStorage.setItem('dqa-lab-account-id','U003');for(const key of ['dqa-request-demo-v2','dqa_lab_demo_requests_v1','dqa-lab-operations-v1'])localStorage.setItem(key,'[]');localStorage.setItem('dqa-schedules-demo-v1',JSON.stringify([{id:'UI-CONFLICT',requestId:'UI-CONFLICT-CASE',title:'衝突示範',quantity:1,status:'有衝突',scheduleIssue:'示範衝突'},{id:'UI-PENDING',requestId:'UI-PENDING-CASE',title:'待排程示範',status:'未排程'}]));},{accounts:INITIAL_ACCOUNTS,theme});}
for(const width of [1920,1600,1366])for(const theme of ['light','dark'])test(`workspace controls ${width} ${theme}: alignment, collapse, arrows and conflicts`,async({page})=>{
 await page.setViewportSize({width,height:width===1920?1080:width===1600?900:768});await seed(page,theme);const geometry={};for(const [system,header,side,title]of systems){await page.goto(`/${system}/dashboard`);const menu=page.locator(`${header} .workspace-menu-toggle`);await expect(menu).toBeVisible();await expect(menu).toHaveAttribute('aria-expanded','true');const sidebar=await page.locator(side).boundingBox(),button=await menu.boundingBox();expect(Math.abs(button.x-sidebar.x-sidebar.width-12)).toBeLessThanOrEqual(1);await expect(page.locator(header)).toHaveCSS('height','48px');const logo=page.locator(`${side} .company-brand-logo`);const brand=await logo.boundingBox();const first=await page.locator(system==='lms'?'.sidebar-nav .nav-item':system==='request'?'.rq-sidebar>.rq-nav':'.lab-sidebar>button').first().boundingBox();geometry[system]={title:(await page.locator(title).boundingBox()).y,logoX:brand.x,logoY:brand.y,navY:first.y,navHeight:first.height};await captureBrowserEvidence(page,{path:test.info().outputPath(`${system}-${width}-${theme}.png`)});await menu.click();await expect(menu).toHaveAttribute('aria-expanded','false');await expect(page.locator(side)).not.toBeVisible();expect((await menu.boundingBox()).x).toBe(12);await menu.focus();await page.keyboard.press('Enter');await expect(page.locator(side)).toBeVisible();await expect(menu).toHaveAttribute('aria-expanded','true');
 if(system==='request'||system==='lms'){const cards=page.locator(system==='request'?'.rq-kpis>.workspace-shortcut':'.live-metric-grid>.workspace-shortcut');await expect(cards).toHaveCount(5);for(const card of await cards.all()){expect((await card.boundingBox()).height).toBeLessThanOrEqual(80);const arrow=card.locator(system==='request'?'.rq-kpi-arrow':'.workspace-shortcut-arrow');await expect(arrow.locator('path')).toHaveAttribute('d','M6 6l12 12M8 18h10V8');await expect(arrow).toHaveCSS('color',theme==='dark'?'rgb(133, 189, 255)':'rgb(8, 102, 232)');}if(system==='lms'){const conflict=cards.filter({has:page.locator('.live-metric-copy>span',{hasText:'排程衝突'})});await expect(conflict.locator('strong')).toHaveText('1');await conflict.focus();await expect(conflict.locator('.workspace-metric-detail')).toBeVisible();await conflict.click();await expect(page.locator('.schedule-kpi-button[aria-pressed=true]')).toContainText('排程衝突');}}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await page.pageErrors()).toEqual([]);}
 expect(Math.abs(geometry.request.title-geometry.lms.title)).toBeLessThanOrEqual(1);for(const key of ['logoX','logoY','navY','navHeight'])expect(Math.abs(geometry.request[key]-geometry.lms[key]),key).toBeLessThanOrEqual(1);
});
test('mobile menus retain navigation in all three systems',async({page})=>{await page.setViewportSize({width:390,height:844});await seed(page,'dark');for(const [system,header,side]of systems){await page.goto(`/${system}/dashboard`);const menu=page.locator(`${header} .workspace-menu-toggle`);await expect(menu).toHaveAttribute('aria-expanded','false');await menu.click();await expect(menu).toHaveAttribute('aria-expanded','true');await expect(page.locator(side)).toBeVisible();await page.locator(side).getByRole('button',{name:system==='request'?'通知中心':system==='lms'?'設備管理':'操作歷程',exact:true}).click();await expect(menu).toHaveAttribute('aria-expanded','false');if(system==='lms')await expect.poll(async()=>{const box=await page.locator(side).boundingBox();return box.x+box.width;}).toBeLessThanOrEqual(0);else await expect(page.locator(side)).not.toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}});

for(const theme of ['light','dark'])test(`page title icons match sidebar icons in all systems ${theme}`,async({page})=>{
 await page.setViewportSize({width:1366,height:768});await seed(page,theme);
 for(const [system]of systems){
  await page.goto(`/${system}/dashboard`);await captureBrowserEvidence(page,{path:test.info().outputPath(`${system}-title-${theme}.png`)});
  const navigation=page.locator(system==='lms'?'.sidebar-nav .nav-item':system==='request'?'.rq-sidebar>.rq-nav:not(.workspace-sidebar-home)':'.lab-sidebar>button:not(.workspace-sidebar-home)');
  const count=await navigation.count();
  for(let index=0;index<count;index++){
   const button=navigation.nth(index),label=(await button.innerText()).trim(),expectedPath=await button.locator('svg path').getAttribute('d');await button.click();
   const heading=page.locator(system==='lms'?'.lms-dashboard-heading h1,.template-heading h2,.account-page-heading h2':system==='request'?'.rq-workspace-heading h1,.rq-editor-page .rq-form-header h2':'.lab-workspace-heading h1,.lab-catalog-workspace .template-heading h2').first();
   await expect(heading.locator(':scope > svg path'),`${system} ${label}`).toHaveAttribute('d',expectedPath);await expect(heading.locator(':scope > svg')).toHaveAttribute('aria-hidden','true');
   expect(await heading.evaluate(el=>getComputedStyle(el,'::before').content)).toMatch(/^(none|normal)$/);
   if(label==='申請借用'){await page.getByRole('button',{name:'＋申請借用',exact:true}).click();await expect(page.getByRole('dialog').getByRole('heading',{name:'申請借用',exact:true}).locator('svg path')).toHaveAttribute('d',expectedPath);await page.getByRole('button',{name:'關閉借用申請',exact:true}).click();}
  }
  expect(await page.pageErrors()).toEqual([]);
 }
});

for(const width of [1920,1366,390])for(const theme of ['light','dark'])test(`summary refinement ${width} ${theme}: frames, icons, assistant and sun`,async({page})=>{
 await page.setViewportSize({width,height:width===1920?1080:width===390?844:768});await seed(page,theme);await page.goto('/lms/dashboard');
 const openMenu=async()=>{if(width===390)await page.getByRole('button',{name:'切換側邊欄',exact:true}).click();};
 const metric=page.locator('.live-metric').filter({has:page.locator('.live-metric-copy>span',{hasText:'設備稼動率'})});await openMenu();const equipmentPath=await page.locator('.sidebar').getByRole('button',{name:'設備管理',exact:true}).locator('svg path').getAttribute('d');if(width===390)await page.locator('.sidebar').getByRole('button',{name:'儀錶板',exact:true}).click();await expect(metric.locator('.live-metric-icon path')).toHaveAttribute('d',equipmentPath);
 for(const icon of await page.locator('.live-metric-icon svg').all()){await expect(icon).toHaveCSS('width','20px');await expect(icon).toHaveCSS('height','20px');}
 if(theme==='light')await expect(page.locator('.dashboard-topbar [data-system-icon=sun]')).toHaveCSS('color','rgb(217, 145, 0)');
 await page.getByRole('button',{name:'展開AI智能助理',exact:true}).click();await expect(page.locator('.intelligent-panel>header')).toHaveCSS('background-color','rgb(8, 102, 232)');await expect(page.locator('.intelligent-panel-title')).toHaveCSS('color','rgb(255, 255, 255)');if(width===1366)await captureBrowserEvidence(page,{path:test.info().outputPath(`assistant-${theme}.png`)});await page.locator('.intelligent-panel').getByRole('button',{name:'收合AI智能助理',exact:true}).click();
 for(const label of ['試驗委託','排程管理','設備管理','物料管理','資料庫','報表分析','帳號管理','系統管理']){
  await openMenu();const nav=page.locator('.sidebar').getByRole('button',{name:label,exact:true});if(!await nav.count()){if(width===390)await page.locator('.sidebar').getByRole('button',{name:'儀錶板',exact:true}).click();continue;}await nav.click();
  for(const frame of await page.locator('.dashboard-content>.panel>.template-page,.template-page>.schedule-views,.dashboard-content .template-toolbar,.dashboard-content .schedule-search-wrap').all())await expect(frame).toHaveCSS('border-top-width','0px');
  for(const card of await page.locator('.summary-tiles>.summary-tile,.account-summary-card').all()){await expect(card.locator('.workspace-summary-icon svg')).toHaveCSS('width','20px');expect((await card.boundingBox()).height).toBeLessThanOrEqual(84);expect(await card.evaluate(el=>getComputedStyle(el,'::after').content)).toMatch(/^(none|normal)$/);await expect(card.locator('.workspace-shortcut-arrow,.rq-kpi-arrow')).toHaveCount(0);}
  if(width===1366&&['試驗委託','排程管理','設備管理','物料管理'].includes(label))await captureBrowserEvidence(page,{path:test.info().outputPath(`${label}-${theme}.png`)});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.goto('/lab/dashboard');
 const labCards=page.locator('.lab-dashboard-stats>.lab-stat-card');
 await expect(labCards).toHaveCount(5);
 await expect(labCards.locator(':scope > div > span')).toHaveText(['待確認','已排程','試驗中','已完成','已逾期']);
 if(width===390)await expect(labCards.last()).toHaveCSS('grid-column','1 / -1');
 for(const [index,card] of (await labCards.all()).entries()){
  await expect(card).toBeVisible();
  if(width===390){
   // The last card spans the row with a smaller minimum. Measure all five rendered heights.
   await expect(card).toHaveCSS('min-height',index===4?'48px':'60px');
   expect(await card.evaluate(element=>element.offsetHeight)).toBe(60);
  }else{
   expect((await card.boundingBox()).height).toBe(68);
  }
  await expect(card.locator('.lab-stat-icon svg')).toHaveCSS('width','20px');
  await expect(card.locator('.lab-stat-icon')).toHaveCSS('color',theme==='dark'?'rgb(133, 189, 255)':'rgb(8, 102, 232)');
 }
 if(width===1366)await captureBrowserEvidence(page,{path:test.info().outputPath(`lab-summary-${theme}.png`)});
 for(const system of ['request','lab']){await page.goto(`/${system}/dashboard`);if(theme==='light')await expect(page.locator('.theme-toggle [data-system-icon=sun]')).toHaveCSS('color','rgb(217, 145, 0)');}
 await page.goto('/');if(theme==='light'&&await page.locator('[data-theme-symbol=sun]').count())await expect(page.locator('[data-theme-symbol=sun]')).toHaveCSS('color','rgb(217, 145, 0)');expect(await page.pageErrors()).toEqual([]);
});
