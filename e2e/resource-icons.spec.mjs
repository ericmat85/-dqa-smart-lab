import {test,expect} from '@playwright/test';
import {setup} from './fixtures/resource-icons.mjs';

async function open(page,kind){
 await page.goto(kind==='equipment'?'/lms/equipment':'/lms/maintenance');
 if(kind==='equipment')await page.getByRole('button',{name:/^待機中/}).click();
 await page.getByRole('button',{name:kind==='equipment'?'EQ-SYNTHETIC':'MAT-SYNTHETIC',exact:true}).click();
 return page.locator('.eq-profile');
}
async function edit(page,kind){const view=await open(page,kind);await view.getByRole('button',{name:kind==='equipment'?'編輯設備資料':'編輯物料資料',exact:true}).click();return page.getByRole('dialog',{name:kind==='equipment'?'編輯設備資料':'編輯物料資料',exact:true});}
async function save(page,kind){const dialog=page.getByRole('dialog');if(kind==='material')await dialog.getByLabel('物料異動原因',{exact:true}).fill('合成圖示變更');await dialog.getByRole('button',{name:kind==='equipment'?'儲存設備資料':'儲存物料資料',exact:true}).click();await expect(page.locator('.resource-icon-editor')).toHaveCount(0);}
for(const kind of ['equipment','material']){
 test(`${kind} presets save and remain visible after reload`,async({page})=>{
  const s=await setup(page),dialog=await edit(page,kind),preset=kind==='equipment'?'電性':'電子零件',id=kind==='equipment'?'electrical':'chip';
  const choice=dialog.locator('.resource-icon-options').getByRole('button',{name:preset,exact:true});await choice.focus();await page.keyboard.press('Enter');await expect(choice).toHaveAttribute('aria-pressed','true');
  await save(page,kind);
  await expect(page.locator('.eq-profile-icon [data-category-icon]')).toHaveAttribute('data-category-icon',id);
  const view=await open(page,kind);await expect(view.locator('.eq-profile-icon [data-category-icon]')).toHaveAttribute('data-category-icon',id);
  expect(s.writes).toHaveLength(1);expect(s.writes[0].command.data.display_details).toMatchObject({iconPreset:id,iconImage:''});expect(s.errors).toEqual([]);
 });
 test(`${kind} upload normalizes to a thumbnail, survives reload and can be removed`,async({page})=>{
  const s=await setup(page),dialog=await edit(page,kind);const png=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=80;const c=canvas.getContext('2d');c.fillStyle='#0866e8';c.fillRect(0,0,80,80);return canvas.toDataURL('image/png').split(',')[1];});
  await dialog.locator('.resource-icon-editor input[type=file]').setInputFiles({name:'synthetic-icon.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await expect(dialog.locator('.resource-icon-preview img')).toBeVisible();await save(page,kind);
  let view=await open(page,kind);const image=view.locator('.eq-profile-icon img');await expect(image).toBeVisible();await expect(image).toHaveJSProperty('naturalWidth',64);
  await view.getByRole('button',{name:kind==='equipment'?'編輯設備資料':'編輯物料資料',exact:true}).click();const editor=page.locator('.resource-icon-editor');await editor.getByRole('button',{name:'移除上傳圖片',exact:true}).click();await save(page,kind);
  view=await open(page,kind);await expect(view.locator('.eq-profile-icon img')).toHaveCount(0);expect(s.writes.at(-1).command.data.display_details).toMatchObject({iconPreset:'auto',iconImage:''});expect(s.errors).toEqual([]);
 });
}
test('invalid upload leaves the selected icon and record unchanged',async({page})=>{
 const s=await setup(page),dialog=await edit(page,'material');await dialog.locator('.resource-icon-editor input[type=file]').setInputFiles({name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});
 await expect(dialog.locator('.resource-icon-editor [role=alert]')).toContainText('PNG');await expect(dialog.locator('.resource-icon-preview img')).toHaveCount(0);expect(s.writes).toEqual([]);expect(s.errors).toEqual([]);
});
test('read-only users can see title icons but cannot edit them',async({page})=>{
 const s=await setup(page,{admin:false,permissions:['equipment.read','materials.read']});for(const kind of ['equipment','material']){const view=await open(page,kind);await expect(view.getByRole('button',{name:kind==='equipment'?'編輯設備資料':'編輯物料資料',exact:true})).toHaveCount(0);await expect(page.locator('.resource-icon-editor')).toHaveCount(0);}expect(s.writes).toEqual([]);expect(s.errors).toEqual([]);
});
