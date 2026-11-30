import {useEffect,useRef,useState} from 'react';
import ResourceTitleIcon from './ResourceTitleIcon.jsx';
import {RESOURCE_ICON_PRESETS,RESOURCE_ICON_IMAGE_SIZE,resourceIconImageValid} from './resourceIcons.mjs';
import './ResourceIconEditor.css';

async function readIcon(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024)throw Error('請上傳 2 MB 以內的 PNG、JPG 或 WebP 圖片。');
 const url=URL.createObjectURL(file);
 try{const image=new Image();image.src=url;await image.decode();if(!image.naturalWidth||!image.naturalHeight||Math.max(image.naturalWidth,image.naturalHeight)>4096)throw Error();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=RESOURCE_ICON_IMAGE_SIZE;const scale=RESOURCE_ICON_IMAGE_SIZE/Math.max(image.naturalWidth,image.naturalHeight),width=image.naturalWidth*scale,height=image.naturalHeight*scale;
  canvas.getContext('2d').drawImage(image,(RESOURCE_ICON_IMAGE_SIZE-width)/2,(RESOURCE_ICON_IMAGE_SIZE-height)/2,width,height);const data=canvas.toDataURL('image/png');if(!resourceIconImageValid(data))throw Error();return data;
 }catch{throw Error('圖片無法讀取，請使用長寬 4096 像素以內的有效圖片。');}finally{URL.revokeObjectURL(url);}
}
export default function ResourceIconEditor({kind,value,onChange,onBusyChange,disabled=false}){
 const input=useRef(null),sequence=useRef(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>()=>{sequence.current++;onBusyChange(false);},[onBusyChange]);
 const select=iconPreset=>{sequence.current++;setError('');onChange({iconPreset,iconImage:''});};
 const upload=async event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;const current=++sequence.current;setBusy(true);onBusyChange(true);setError('');
  try{const iconImage=await readIcon(file);if(current===sequence.current)onChange({iconPreset:'upload',iconImage});}catch(e){if(current===sequence.current)setError(e.message);}finally{if(current===sequence.current){setBusy(false);onBusyChange(false);}}
 };
 return <fieldset className="resource-icon-editor" disabled={disabled||busy}><legend>標題圖示</legend>
  <div className="resource-icon-editor-heading"><span className="resource-icon-preview" aria-hidden="true"><ResourceTitleIcon row={value} kind={kind}/></span><p>選擇預設圖示或上傳圖片，儲存資料後套用。</p></div>
  <div className="resource-icon-options"><button type="button" aria-pressed={!value.iconPreset||value.iconPreset==='auto'} onClick={()=>select('auto')}><ResourceTitleIcon row={{category:value.category}} kind={kind}/><span>依分類</span></button>{RESOURCE_ICON_PRESETS[kind].map(([id,label])=><button key={id} type="button" aria-pressed={value.iconPreset===id} onClick={()=>select(id)}><ResourceTitleIcon row={{iconPreset:id}} kind={kind}/><span>{label}</span></button>)}</div>
  <div className="resource-icon-upload"><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="上傳標題圖示" hidden onChange={upload}/><button type="button" className="template-btn secondary" onClick={()=>input.current.click()}>{busy?'正在處理圖片…':'上傳圖片'}</button>{value.iconPreset==='upload'&&<button type="button" className="template-btn secondary" onClick={()=>select('auto')}>移除上傳圖片</button>}<small>PNG、JPG、WebP，最大 2 MB。</small></div>
  {error&&<p role="alert" className="resource-icon-error">{error}</p>}
 </fieldset>;
}
