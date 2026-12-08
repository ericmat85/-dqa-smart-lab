import {captureBrowserEvidence} from '../scripts/ci/capture-evidence.mjs';
import {test,expect} from '@playwright/test';import {readFile} from 'node:fs/promises';
import {INITIAL_ACCOUNTS} from '../src/demoAccounts.mjs';
async function seed(page){await page.addInitScript(accounts=>{if(!localStorage.getItem('report-design-seed')){localStorage.setItem('report-design-seed','1');localStorage.setItem('dqa-shared-demo-accounts-v1',JSON.stringify(accounts));localStorage.setItem('dqa-completed-flow-provisioned-v1',JSON.stringify({created:false}));localStorage.setItem('dqa-request-demo-v2','[]');localStorage.setItem('dqa-ui-preferences-v1',JSON.stringify({fontSize:'normal',language:'zh-TW',pageSize:100}));}if(!sessionStorage.getItem('dqa-lms-account-id'))sessionStorage.setItem('dqa-lms-account-id','U001');},INITIAL_ACCOUNTS);}
test.beforeEach(async({context})=>{await context.route('**/*',r=>{const u=new URL(r.request().url());return ['http:','https:'].includes(u.protocol)&&!['127.0.0.1','localhost'].includes(u.hostname)?r.abort():r.continue();});});
async function openEditor(page){await page.getByRole('button',{name:'文件範本自動化編輯器',exact:true}).click();}
async function downloadBlank(page){
 await page.getByRole('button',{name:'預覽空白委託單',exact:true}).click();
 const preview=page.getByRole('dialog',{name:'空白電子委託單｜範本預覽'});
 await expect(preview.getByRole('table',{name:'委託單',exact:true})).toBeVisible();
 const [file]=await Promise.all([page.waitForEvent('download'),preview.getByRole('button',{name:'下載目前文件',exact:true}).click()]);
 const bytes=await readFile(await file.path());expect(bytes.subarray(0,2).toString()).toBe('PK');await preview.getByRole('button',{name:'關閉空白電子委託單｜範本預覽',exact:true}).click();await expect(preview).toHaveCount(0);return bytes;
}
test('documents and archive share blank request, twenty templates, exact image preview and uploaded Excel',async({page})=>{
 test.setTimeout(90000);await seed(page);let ai=0;page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))ai++;});await page.goto('/lms/settings/documents');const center=page.getByRole('region',{name:'委託單與報告範本管理'});
 await openEditor(page);const bytes=await downloadBlank(page);
 const form=center.getByRole('form',{name:'上傳報告單範本'});await form.getByLabel('選擇 Excel 範本').setInputFiles({name:'合成委託設計.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:bytes});await form.getByLabel('範本版本',{exact:true}).fill('DESIGN-2');await form.getByLabel('確認只有合成範本資料，沒有真實客戶、機密或個人簽名').check();await form.getByRole('button',{name:'上傳範本',exact:true}).click();await expect(center.getByRole('status')).toContainText('範本已保存');
 await page.goto('/lms/archive');await page.getByRole('tab',{name:'報告範本',exact:true}).click();const archive=page.getByRole('region',{name:'委託單與報告範本管理'});await archive.getByRole('tab',{name:/^上傳版本/}).click();await expect(archive).toContainText('合成委託設計.xlsx');await expect(archive).toContainText('DESIGN-2');await expect(archive.getByRole('form',{name:'上傳報告單範本'})).toHaveCount(0);
 await archive.getByRole('tab',{name:/^試驗範本/}).click();await expect(archive.locator('table.rtb-table tbody tr.rtb-table-row')).toHaveCount(20);await archive.getByRole('button',{name:'預覽高溫高濕範本',exact:true}).click();const dialog=page.getByRole('dialog',{name:'高溫高濕｜試驗範本預覽',exact:true});await expect(dialog.getByRole('table',{name:'委託單',exact:true})).toContainText('250',{timeout:30000});await dialog.getByLabel('範本預覽工作表').selectOption({label:'結果與照片'});await expect(dialog.getByRole('table',{name:'結果與照片',exact:true})).toContainText('合成 Demo');await expect(dialog.locator('.template-preview-paper>img')).toHaveCount(4);await expect.poll(()=>dialog.locator('.template-preview-paper>img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>0))).toBe(true);
 const ratios=await dialog.locator('.template-preview-paper>img').evaluateAll(images=>images.map(img=>Math.abs(parseFloat(img.style.width)/parseFloat(img.style.height)-img.naturalWidth/img.naturalHeight)));expect(ratios.every(n=>n<.01)).toBe(true);
 await captureBrowserEvidence(page,{path:test.info().outputPath('photos-and-template.png')});await expect(dialog.getByRole('button',{name:'PDF 版面預覽',exact:true})).toHaveCount(0);await expect(dialog.locator('iframe')).toHaveCount(0);const box=await dialog.boundingBox(),viewport=page.viewportSize();expect(box.x).toBe(0);expect(box.y).toBe(0);expect(box.width).toBe(viewport.width);expect(box.height).toBe(viewport.height);await captureBrowserEvidence(page,{path:test.info().outputPath('full-window-excel-preview.png')});expect(ai).toBe(0);
});
test('read-only management role cannot upload and blank preview fits mobile',async({page})=>{
 await seed(page);await page.setViewportSize({width:390,height:844});await page.goto('/lms/settings/documents');await page.evaluate(()=>sessionStorage.setItem('dqa-lms-account-id','DEMO-LEVEL3'));await page.reload();await openEditor(page);await expect(page.getByRole('form',{name:'上傳報告單範本'})).toHaveCount(0);await page.getByRole('button',{name:'預覽空白委託單',exact:true}).click();const dialog=page.getByRole('dialog',{name:'空白電子委託單｜範本預覽'});await expect(dialog.getByRole('table',{name:'委託單',exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await captureBrowserEvidence(page,{path:test.info().outputPath('blank-mobile.png')});
});
test('Demo workspace default binding persists in IndexedDB and blocks deletion until unbound',async({page})=>{
 await seed(page);await page.goto('/lms/settings/documents');await openEditor(page);
 const list=page.getByRole('region',{name:'空白電子委託單範本列表',exact:true});
 const bytes=await downloadBlank(page),name='Demo指定版.xlsx';
 await list.getByRole('button',{name:'上傳委託單範本',exact:true}).click();
 const upload=page.getByRole('dialog',{name:'上傳空白委託單範本',exact:true});
 await upload.getByLabel('選擇空白委託單檔案').setInputFiles({name,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:bytes});
 await upload.getByRole('checkbox').check();await upload.getByRole('button',{name:'上傳並保存',exact:true}).click();await expect(upload).toHaveCount(0);
 const custom=list.getByRole('row').filter({hasText:name}),original=list.getByRole('row').filter({hasText:'空白電子委託單'}),binding=page.getByRole('dialog',{name:'綁定委託單範本',exact:true});
 await custom.getByRole('button',{name:'管理委託單綁定 '+name,exact:true}).click();
 await binding.getByRole('combobox').selectOption({label:name+' · V1'});await binding.getByRole('button',{name:'儲存預設綁定',exact:true}).click();
 const trash=custom.getByRole('button',{name:'刪除'+name,exact:true});
 await expect(custom).toContainText('目前綁定');await expect(trash).toBeDisabled();await expect(trash).toHaveAttribute('title','請先解除或改綁其他範本後再刪除');
 await page.reload();await openEditor(page);await expect(custom).toContainText('目前綁定');
 await custom.getByRole('button',{name:'管理委託單綁定 '+name,exact:true}).click();
 await expect(binding.locator('.workspace-template-current strong')).toHaveText(name);await binding.getByRole('button',{name:'預覽預設範本',exact:true}).click();
 const preview=page.getByRole('dialog',{name:'工作區預設委託單｜範本預覽',exact:true});await expect(preview.getByRole('table',{name:'委託單',exact:true})).toBeVisible();await preview.getByRole('button',{name:'關閉工作區預設委託單｜範本預覽',exact:true}).click();await expect(preview).toHaveCount(0);
 await binding.getByRole('combobox').selectOption('BLANK');await binding.getByRole('button',{name:'儲存預設綁定',exact:true}).click();await expect(original).toContainText('目前綁定');await expect(trash).toBeEnabled();
 await trash.click();await page.getByRole('dialog',{name:'刪除委託單範本'}).getByRole('button',{name:'確認刪除範本'}).click();await expect(custom).toHaveCount(0);
 await page.reload();await openEditor(page);await expect(original).toContainText('目前綁定');await expect(custom).toHaveCount(0);
});
