import {mockExternalFonts} from './fixtures/offline-fonts.mjs';
import {resetVisibleListFilters,revealListSearch} from './list-filter-controls.mjs';
import {captureBrowserEvidence} from '../scripts/ci/capture-evidence.mjs';
import {test,expect} from '@playwright/test';
import {INITIAL_ACCOUNTS} from '../src/demoAccounts.mjs';
import {DEMO_EQUIPMENT} from '../src/demoEquipment.mjs';

async function seed(page,theme){
 await mockExternalFonts(page);
await page.addInitScript(({accounts,equipment,theme})=>{
 localStorage.setItem('dqa-shared-demo-accounts-v1',JSON.stringify(accounts));localStorage.setItem('dqa-global-theme',theme);localStorage.setItem('dqa-completed-flow-provisioned-v1',JSON.stringify({created:false}));localStorage.setItem('dqa-equipment-demo-v1',JSON.stringify(equipment));
 for(const key of ['dqa-request-demo-v2','dqa-lms-reviews-v1','dqa_lab_demo_requests_v1','dqa-lab-operations-v1'])localStorage.setItem(key,'[]');
 localStorage.setItem('dqa-schedules-demo-v1',JSON.stringify(Array.from({length:25},(_,i)=>({id:`REPORT-DOMAIN-${i}`,requestId:`REQ-REPORT-${i}`,title:'低溫試驗',equipmentId:equipment[0].id,eq:equipment[0].name,owner:'陳工程師',ownerId:'U003',time:'2099-11-07',end:'2099-11-08',status:'已排程'}))));sessionStorage.setItem('dqa-lms-account-id','U001');
 },{accounts:INITIAL_ACCOUNTS,equipment:DEMO_EQUIPMENT,theme});}
for(const width of [1920,1366,390])for(const theme of ['light','dark'])test(`laboratory reports ${width} ${theme}: no domain tiles, live tabs and collapsible filters`,async({page})=>{
 await page.setViewportSize({width,height:width===1920?1080:width===390?844:768});await seed(page,theme);await page.goto('/lms/dashboard');if(width===390)await page.getByRole('button',{name:'切換側邊欄',exact:true}).click();await page.locator('.sidebar').getByRole('button',{name:'報表分析',exact:true}).click();
 const data=()=>page.evaluate(()=>Object.fromEntries(['dqa-request-demo-v2','dqa-lms-reviews-v1','dqa-schedules-demo-v1','dqa-equipment-demo-v1'].map(key=>[key,localStorage.getItem(key)])));const before=await data();
 await expect(page.getByRole('group',{name:'報表領域'})).toHaveCount(0);await page.getByRole('button',{name:/^搜尋與篩選/}).click();
 await expect(page.getByRole('heading',{name:'實驗室報表',exact:true})).toBeVisible();
 const tabs=page.getByRole('tablist',{name:'報表分類'});await expect(tabs.getByRole('tab')).toHaveCount(6);await expect(tabs.getByRole('tab',{name:'試驗執行統計',exact:true})).toContainText('25 筆');await expect(tabs.getByRole('tab',{name:'設備概況',exact:true})).toContainText(`${DEMO_EQUIPMENT.length} 台`);await expect(page.locator('.lab-report-scope')).toContainText('顯示 25／25 筆');await expect(page.locator('.live-record-table tbody tr')).toHaveCount(20);
 await page.mouse.move(0,0);await captureBrowserEvidence(page,{path:test.info().outputPath(`laboratory-reports-${width}-${theme}.png`)});
 const search=page.getByRole('searchbox',{name:'搜尋報表'});await revealListSearch(page);await search.fill('REQ-REPORT-24');await expect(page.locator('.live-record-table tbody tr')).toHaveCount(1);await expect(search).toHaveValue('REQ-REPORT-24');await expect(tabs.getByRole('tab',{name:'試驗執行統計',exact:true})).toContainText('25 筆');await resetVisibleListFilters(page);
 await tabs.getByRole('tab',{name:'試驗執行統計',exact:true}).focus();await page.keyboard.press('ArrowRight');await expect(tabs.getByRole('tab',{name:'異常與延遲追蹤',exact:true})).toHaveAttribute('aria-selected','true');await tabs.getByRole('tab',{name:'試驗結果明細',exact:true}).click();await expect(page.locator('.lab-report-category-description')).toHaveCount(0);await tabs.getByRole('tab',{name:'設備概況',exact:true}).click();await expect(tabs.getByRole('tab',{name:'設備概況',exact:true})).toHaveAttribute('aria-selected','true');await expect(page.locator('.live-record-table thead')).toContainText('設備編號');await expect(page.getByLabel('日期範圍',{exact:true})).toHaveCount(0);
 await tabs.getByRole('tab',{name:'物料庫存',exact:true}).click();await expect(page.locator('.live-record-table thead')).toContainText('可用數量');await tabs.getByRole('tab',{name:'委託收件與排程',exact:true}).click();await expect(page.locator('.live-record-table thead')).toContainText('審查狀態');
 await tabs.getByRole('tab',{name:'試驗執行統計',exact:true}).click();await page.getByRole('combobox',{name:'狀態',exact:true}).selectOption('已排程');await expect(page.locator('.lab-report-scope')).toContainText('顯示 25／25 筆');await page.getByLabel('日期範圍',{exact:true}).selectOption('custom');await page.getByLabel('範圍開始',{exact:true}).fill('2099-12-01');await page.getByLabel('範圍結束',{exact:true}).fill('2099-11-01');await expect(page.getByRole('alert')).toContainText('開始日期不可晚於結束日期');await page.locator('.management-export-menu>summary').click();await expect(page.getByRole('button',{name:/Excel 活頁簿/})).toBeDisabled();await page.locator('.management-export-menu>summary').click();await resetVisibleListFilters(page);
 expect(await data()).toEqual(before);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await page.pageErrors()).toEqual([]);
});

test('weekly categories separate execution anomalies from unregistered test verdicts',async({page})=>{
 await seed(page,'light');await page.goto('/lms/reports');
 await page.evaluate(()=>{const key='dqa-schedules-demo-v1',rows=JSON.parse(localStorage.getItem(key));rows[0]={...rows[0],status:'已完成',time:'2020-01-01',end:'2020-01-02'};rows[1]={...rows[1],status:'有衝突',scheduleIssue:'設備排程重疊'};localStorage.setItem(key,JSON.stringify(rows));localStorage.setItem('dqa_lab_demo_requests_v1',JSON.stringify([{id:rows[0].requestId,scheduleId:rows[0].id,status:'已完成',scheduledStart:rows[0].time,scheduledEnd:rows[0].end,receiptConfirmedAt:'2020-01-01T00:00:00+08:00'}]));window.dispatchEvent(new Event('dqa:schedules-updated'));});
 await page.getByRole('tab',{name:'異常與延遲追蹤',exact:true}).click();await expect(page.locator('.live-record-table tbody')).toContainText('設備排程重疊');await expect(page.locator('.live-record-table tbody')).not.toContainText('REQ-REPORT-0');
 await page.getByRole('tab',{name:'試驗結果明細',exact:true}).click();await expect(page.locator('.live-record-table tbody')).toContainText('REQ-REPORT-0');await expect(page.locator('.live-record-table tbody')).toContainText('未登錄');await expect(page.locator('.live-record-table tbody')).not.toContainText('REQ-REPORT-1');
 await page.locator('.management-export-menu>summary').click();const download=page.waitForEvent('download');await page.getByRole('button',{name:/Excel 活頁簿/}).click();expect((await download).suggestedFilename()).toContain('試驗結果明細');
 expect(await page.pageErrors()).toEqual([]);
});
