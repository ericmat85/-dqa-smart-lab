import {captureBrowserEvidence} from '../scripts/ci/capture-evidence.mjs';
import {test,expect} from '@playwright/test';
import {INITIAL_ACCOUNTS} from '../src/demoAccounts.mjs';
for(const theme of ['light','dark'])test(`supervisor PDF layout preview ${theme} does not generate or archive files`,async({page})=>{
 await page.setViewportSize({width:theme==='dark'?390:1366,height:900});
 await page.addInitScript(({accounts,theme})=>{if(!localStorage.getItem('preview-initialized')){localStorage.setItem('preview-initialized','yes');localStorage.setItem('dqa-shared-demo-accounts-v1',JSON.stringify(accounts));localStorage.setItem('dqa-global-theme',theme);localStorage.setItem('dqa-completed-flow-provisioned-v1',JSON.stringify({created:false}));localStorage.setItem('dqa-request-demo-v2',JSON.stringify([{id:'PREVIEW-DEMO',status:'待查閱',ownerId:'DEMO-REQUESTER',supervisorId:'DEMO-SUPERVISOR',requester:'測試委託者',productCode:'DEMO-PRODUCT',testItems:['測試項目'],signatureRecords:[]} ]));}sessionStorage.setItem('dqa-request-account-id','DEMO-SUPERVISOR');sessionStorage.setItem('dqa-request-role','supervisor');},{accounts:INITIAL_ACCOUNTS,theme});
 await page.goto('/request/reviews');
 await page.evaluate(async()=>{const {excelModule}=await import('/src/reportWorkbook.mjs'),{saveReport}=await import('/src/reportStore.mjs');const Excel=await excelModule(),book=new Excel.Workbook(),sheet=book.addWorksheet('已簽核報告');sheet.getCell('A1').value='DEMO 測試結果 PASS';await saveReport({requestId:'PREVIEW-DEMO',revision:'preview-r1',stage:'view',status:'待查閱',fileName:'DEMO.xlsx',signedExcel:await book.xlsx.writeBuffer(),history:[],approvals:[]});});
 await page.reload();await page.getByRole('tab',{name:/查閱/}).click();await page.getByRole('button',{name:'PREVIEW-DEMO',exact:true}).click();
 const state=()=>page.evaluate(async()=>{const {getReport}=await import('/src/reportStore.mjs');const report=await getReport('PREVIEW-DEMO');return {cases:localStorage.getItem('dqa-request-demo-v2'),stage:report.stage,revision:report.revision,pdf:report.pdf,pdfName:report.pdfName,confirmedAt:report.confirmedAt,archivedAt:report.archivedAt,bytes:Array.from(new Uint8Array(report.signedExcel))};});
 const returnButton=page.getByRole('button',{name:'退回報告補正',exact:true});await expect(returnButton).toHaveCSS('background-color','rgb(220, 38, 38)');await expect(returnButton).toHaveCSS('color','rgb(255, 255, 255)');
 await returnButton.click();await expect(page.getByRole('button',{name:'確認退回報告',exact:true})).toHaveCSS('background-color','rgb(220, 38, 38)');await returnButton.click();
 await expect(page.locator('.request-information-history>.report-case-panel')).toHaveCSS('border-left-width','0px');
 const controls=page.locator('.report-case-panel>.report-actions>button');const heights=await controls.evaluateAll(buttons=>buttons.map(b=>({height:b.getBoundingClientRect().height,align:getComputedStyle(b).alignItems})));expect(heights).toHaveLength(3);for(const value of heights){expect(value.height).toBe(32);expect(value.align).toBe('center');}
 const before=await state(),downloads=[];page.on('download',download=>downloads.push(download));
 await expect(page.getByRole('button',{name:'確認查閱並封存',exact:true})).toBeVisible();await page.getByRole('button',{name:'預覽 PDF',exact:true}).click();
 const preview=page.getByRole('region',{name:'PDF 版面預覽',exact:true});await expect(preview).toBeVisible();await expect(preview).toHaveCSS('border-left-width','0px');await expect(preview).toHaveCSS('border-top-width','1px');await expect(preview.locator('.workbook-view').first()).toHaveCSS('border-radius','8px');await expect(preview).toContainText('此處不產生或儲存 PDF，不提供下載');await expect(preview.getByRole('cell',{name:'DEMO-PRODUCT',exact:true})).toBeVisible();await expect(preview.getByRole('cell',{name:'DEMO 測試結果 PASS',exact:true})).toBeVisible();
 await expect(preview.getByRole('button',{name:/下載/})).toHaveCount(0);await expect(page.getByRole('button',{name:'下載結案 PDF（委託單＋報告）',exact:true})).toHaveCount(0);
 expect(await state()).toEqual(before);expect(downloads).toHaveLength(0);
 await captureBrowserEvidence(preview,{path:test.info().outputPath(`prearchive-${theme}.png`)});
 await page.getByRole('button',{name:'收合 PDF 預覽',exact:true}).click();await expect(preview).toHaveCount(0);expect(await state()).toEqual(before);expect(await page.pageErrors()).toEqual([]);
});
