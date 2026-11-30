import {test,expect} from '@playwright/test';
import {workspaceFixture} from './fixtures/workspace-design.mjs';

test('laboratory history displays database operation times after reload without changing the records',async({page,isMobile})=>{
 const operations=[
  {id:'audit-time-1',action:'START',created_at:'2026-11-29T18:03:04Z'},
  {id:'audit-time-2',action:'COMPLETE',created_at:'2026-11-30T02:04:05+08:00'},
  {id:'audit-time-legacy',action:'PREPARE'},
 ].map(row=>({...row,request_id:'ad000000-0000-4000-8000-000000000011',actor_member_id:'ad000000-0000-4000-8000-000000000001',reason:'合成操作紀錄',status:'APPROVED'}));
 const before=structuredClone(operations),effects=await workspaceFixture(page,{snapshotPatch:{operations}});
 for(let visit=0;visit<2;visit++){
  await page.goto('/lab/dashboard');if(isMobile)await page.getByRole('button',{name:'切換功能選單',exact:true}).click();await page.locator('.lab-sidebar').getByRole('button',{name:'操作歷程',exact:true}).click();
  const times=page.locator('.lab-audit-panel tbody tr td:first-child');
  await expect(times).toHaveText(['2026/11/30 02:03:04','2026/11/30 02:04:05','未提供時間']);
  await expect(page.locator('.scheduling-calendar-panel')).toHaveCount(0);
 }
 expect(operations).toEqual(before);expect(effects.errors).toEqual([]);expect(effects.writes).toEqual([]);
});
