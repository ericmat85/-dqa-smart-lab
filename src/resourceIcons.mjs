export const RESOURCE_ICON_PRESETS={
 equipment:[['cabinet','試驗設備'],['temperature-humidity','溫濕度'],['temperature','溫度'],['mechanical','振動與機械'],['electrical','電性'],['measurement','量測'],['protection','防護'],['weather','耐候']],
 material:[['consumables','耗材'],['tools','工具'],['fixtures','治具'],['instruments','儀器'],['inspection','完檢'],['chip','電子零件'],['reel','線材'],['protection','防護用品']],
};
export const RESOURCE_ICON_IMAGE_SIZE=64;
export const RESOURCE_ICON_MAX_DATA_URL=24000;
export function resourceIconImageValid(value){
 if(typeof value!=='string'||value.length>RESOURCE_ICON_MAX_DATA_URL||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return false;
 try{const data=Uint8Array.from(atob(value.slice(22)),c=>c.charCodeAt(0)),view=new DataView(data.buffer);
  return data.length>=68&&[137,80,78,71,13,10,26,10].every((n,i)=>data[i]===n)&&String.fromCharCode(...data.slice(12,16))==='IHDR'&&view.getUint32(16)===64&&view.getUint32(20)===64&&String.fromCharCode(...data.slice(-8,-4))==='IEND';
 }catch{return false;}
}
export function resourceIconFields(form,kind){
 if(!Object.hasOwn(form,'iconPreset')&&!Object.hasOwn(form,'iconImage'))return {};
 const iconPreset=form.iconPreset||'auto',iconImage=form.iconImage||'';
 if(!['auto','upload',...RESOURCE_ICON_PRESETS[kind].map(([id])=>id)].includes(iconPreset)||(iconPreset==='upload'?!resourceIconImageValid(iconImage):iconImage!==''))throw Error('請重新選擇有效的標題圖示。');
 return {iconPreset,iconImage};
}
