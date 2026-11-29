import {test,expect} from '@playwright/test';
import {state,install,id} from './fixtures/batch-schedule-list.mjs';
import {translateText} from '../src/i18n.mjs';
const t=value=>translateText(value,'en');
async function setup(page,{admin=true}={}){
 const s=state();
 s.requests=Array.from({length:3},(_,i)=>({...s.request,id:id(200+i),legacy_id:'REQ-'+('ABBC1CAE21F9687F5643100E953AD0F'+i).padEnd(32,'0'),product_code:'D38'}));
 await install(page,s,{admin});await page.goto('/lms/schedule');
 await expect(page.locator('.schedule-table tbody tr')).toHaveCount(3);return s;
}
async function dimensions(table){return table.evaluate(el=>{
 const rect=e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,right:r.right};};
 return {header:rect(el.querySelector('thead')),columns:[...el.querySelectorAll('thead th')].map(rect),rows:[...el.querySelectorAll('tbody tr')].map(rect),actions:[...el.querySelectorAll('.schedule-edit-btn')].map(rect),width:el.clientWidth,available:el.parentElement.clientWidth,viewport:innerWidth,pageOverflow:document.documentElement.scrollWidth>innerWidth};
});}
function compactTable(m,{selection=true,desktop=true}={}){
 expect(m.header.height).toBeLessThanOrEqual(52);
 expect(m.columns.at(-1).width).toBeGreaterThanOrEqual(60);
 if(selection)expect(m.columns[0].width).toBeLessThanOrEqual(44);
 if(desktop){expect(m.width).toBeLessThanOrEqual(m.available+1);expect(m.actions.every(a=>a.right<=m.viewport)).toBe(true);}
 expect(m.actions.every(a=>a.width>=36&&a.height>=36)).toBe(true);
 expect(m.pageOverflow).toBe(false);
}
test('English batch table keeps its controls visible without a tall header at desktop widths',async({page},info)=>{
 const s=await setup(page),table=page.locator('.schedule-table');
 for(const width of [1920,1440,1280]){
  await page.setViewportSize({width,height:1080});compactTable(await dimensions(table));
  await expect(table.getByRole('button',{name:s.requests[0].legacy_id,exact:true})).toBeVisible();
  const metrics=await dimensions(table);expect(metrics.rows.every(r=>r.height<=90)).toBe(true);
  if(width===1920){expect(metrics.rows.every(r=>r.height<=60)).toBe(true);await page.screenshot({path:info.outputPath('compact-scheduling-desktop.png'),fullPage:true});}
 }
 const checks=table.locator('tbody input[type=checkbox]');await checks.first().check();
 await expect(table.locator('thead input[type=checkbox]')).toHaveJSProperty('indeterminate',true);
 await table.locator('thead input[type=checkbox]').check();await expect(page.locator('.schedule-batch-selection-bar')).toContainText(t('已選取 3 筆'));
 await expect(page.locator('.schedule-heading-actions').getByRole('button',{name:new RegExp('^'+t('自動化排程'))})).toBeEnabled();
 for(const [tab,group] of [['people','.schedule-person-header'],['equipment','.equipment-schedule-header']]){
  await page.locator('#schedule-view-tab-'+tab).click();await page.locator(group).first().click();
  const grouped=page.locator('.schedule-table').first();await expect(grouped.locator('tbody tr').first()).toBeVisible();compactTable(await dimensions(grouped));await expect(grouped.locator('tbody input[type=checkbox]').first()).toBeChecked();
 }
 await page.locator('#schedule-view-tab-all').click();await page.locator('.schedule-batch-selection-bar button').click();
 await expect(checks.first()).not.toBeChecked();await table.locator('.schedule-edit-btn').first().click();await expect(page.getByRole('dialog')).toBeVisible();
 expect(s.errors).toEqual([]);expect(s.writes).toEqual([]);
});
test('read-only nine-column schedules retain the action column and explain missing sample IDs',async({page})=>{
 const s=await setup(page,{admin:false});await page.setViewportSize({width:1440,height:900});
 const table=page.locator('.schedule-table');await expect(table.locator('thead th')).toHaveCount(9);compactTable(await dimensions(table),{selection:false});
 await expect(table.locator('input[type=checkbox]')).toHaveCount(0);await expect(table.locator('.schedule-edit-btn').first()).toBeDisabled();
 await expect(table.locator('.schedule-unassigned-sample').first()).toHaveAttribute('title',t('尚未在一階簽核編號'));
 expect(s.errors).toEqual([]);expect(s.writes).toEqual([]);
});
test('narrow screens contain horizontal scrolling while keeping the last action reachable',async({page},info)=>{
 await page.setViewportSize({width:375,height:812});const s=await setup(page),table=page.locator('.schedule-table');
 const metrics=await dimensions(table);compactTable(metrics,{desktop:false});expect(metrics.width).toBeGreaterThan(metrics.available);
 await table.locator('tbody tr').first().scrollIntoViewIfNeeded();const scroll=page.locator('.schedule-table-scroll');await scroll.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
 await expect(table.locator('.schedule-edit-btn').first()).toBeInViewport();await page.screenshot({path:info.outputPath('compact-scheduling-contained-scroll.png'),fullPage:true});
 expect(s.errors).toEqual([]);expect(s.writes).toEqual([]);
});
