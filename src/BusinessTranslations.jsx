import {useEffect,useState,useRef} from 'react';
import {businessClient,businessErrorMessage} from './businessClient.mjs';
import {businessRecordId} from './businessText.mjs';
import {originalBusinessEnabled,refreshOriginalBusiness} from './originalBusiness.mjs';
import {NAME_FIELDS} from './dataTranslationPolicy.mjs';
import BusinessText from './BusinessText.jsx';
import './BusinessTranslations.css';
const labels={name:'名稱',category:'分類',notes:'備註',location:'位置',maintenancePlan:'保養說明',manufacturer:'品牌／供應商',specification:'規格說明',title:'委託標題',project:'專案名稱',customer_name:'客戶名稱'};
export function BusinessTranslationButton({kind,row}){
 const [open,setOpen]=useState(false),id=businessRecordId(kind,row);
 if(!originalBusinessEnabled()||!id)return null;
 return <><button type="button" className="template-btn secondary" onClick={()=>setOpen(true)}>資料雙語</button>{open&&<BusinessTranslationsDialog kind={kind} id={id} onClose={()=>setOpen(false)}/>}</>;
}
export function BusinessTranslationsDialog({kind,id,onClose}){
 const root=useRef(null);
 const [context,setContext]=useState(null),[field,setField]=useState('name'),[english,setEnglish]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false);
 const path='/translations/'+kind+'/'+id,item=context?.fields.find(f=>f.field===field);
 useEffect(()=>{const previous=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow='hidden';root.current?.querySelector('button')?.focus();return()=>{document.body.style.overflow=overflow;previous?.focus?.();};},[]);
 function keyboard(event){event.stopPropagation();if(event.key==='Escape'){event.preventDefault();onClose();return;}if(event.key!=='Tab')return;const controls=[...root.current.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')],first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
 async function load(){setBusy(true);setError('');try{const {data}=await businessClient.request(path);setContext(data);const selected=data.fields.find(f=>f.field===field)||data.fields.find(f=>f.source)||data.fields[0];setField(selected.field);setEnglish(selected.english||'');setUncertain(false);}catch(e){setError(businessErrorMessage(e));}finally{setBusy(false);}}
 useEffect(()=>{let active=true;businessClient.request(path).then(({data})=>{if(!active)return;setContext(data);const selected=data.fields.find(f=>f.source)||data.fields[0];setField(selected.field);setEnglish(selected.english||'');}).catch(e=>{if(active)setError(businessErrorMessage(e));});return()=>{active=false;};},[path]);
 async function save(event){event.preventDefault();if(busy||uncertain||!item)return;setBusy(true);setError('');setNotice('');try{
  await businessClient.request(path,{method:'POST',body:{action:'SAVE',field,source_revision:item.source_revision,source_hash:item.source_hash,expected_translation_revision:item.translation_revision,glossary_revision:context.glossary_revision,english,operation_id:crypto.randomUUID()}});
  await refreshOriginalBusiness({afterWrite:true});await load();setNotice('英文譯文已儲存；中文原文保留。');
 }catch(e){setUncertain(Boolean(e.outcomeUnknown));setError(businessErrorMessage(e));}finally{setBusy(false);}}
 return <div className="request-modal-backdrop business-translation-backdrop" onKeyDown={keyboard}><section ref={root} className="request-modal business-translation-dialog" role="dialog" aria-modal="true" aria-labelledby="business-translation-title"><header className="request-modal-header"><h3 id="business-translation-title">資料雙語</h3><button type="button" className="request-modal-close" aria-label="關閉資料雙語" onClick={onClose}>×</button></header><form className="request-modal-body" onSubmit={save}>
 <p className="translation-policy">站內詞庫只處理已知詞彙；其他內容保留原文，可由有權限的人補上英文。未接外部 AI。已簽核文件保持原版本。</p>
 {context&&<><label>欄位<select aria-label="欄位" className="template-select" value={field} disabled={busy} onChange={e=>{const next=context.fields.find(f=>f.field===e.target.value);setField(next.field);setEnglish(next.english||'');setError('');setNotice('');}}>{context.fields.map(f=><option key={f.field} value={f.field}>{labels[f.field]||f.field}</option>)}</select></label>
 <label>原文<textarea className="template-input translation-source" aria-label="資料原文" rows={4} readOnly translate="no" value={item?.source||''}/></label>
 <label>英文譯文<textarea className="template-input" aria-label="英文譯文" rows={4} lang="en" translate="no" value={english} readOnly={!context.can_edit||NAME_FIELDS.has(field)||uncertain} disabled={busy} maxLength={6000} onChange={e=>setEnglish(e.target.value)}/></label>
 <p className="translation-status" role="status">{NAME_FIELDS.has(field)?'客戶與品牌名稱使用管理員核准名稱表。':item?.state==='READY'?'此譯文對應目前原文版本。':'尚無可用譯文，英文介面保留原文。'}</p>
 <small>原文版本 {item?.source_revision} · 譯文版本 {item?.translation_revision}</small>
 <div className="translation-live-preview"><span>英文顯示預覽</span><BusinessText kind={kind} row={id} field={field} source={item?.source||''} language="en"/></div></>}
 {error&&<p role="alert" className="management-error">{error}</p>}{notice&&<p role="status">{notice}</p>}{uncertain&&<p role="status">儲存結果待確認，請重新讀取；不會自動重送。</p>}
 <div className="template-form-actions"><button type="button" className="template-btn secondary" disabled={busy} onClick={load}>重新讀取</button><button type="button" className="template-btn secondary" onClick={onClose}>關閉</button>{context?.can_edit&&!NAME_FIELDS.has(field)&&<button type="submit" className="template-btn" disabled={busy||uncertain||!item?.source||!english.trim()}>儲存英文譯文</button>}</div>
 </form></section></div>;
}
export function ApprovedNamesSettings(){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{if(originalBusinessEnabled())businessClient.request('/translations/glossary').then(p=>setData(p.data)).catch(e=>setError(businessErrorMessage(e)));},[]);
 if(!originalBusinessEnabled())return null;
 const update=(index,key,value)=>setData({...data,entries:data.entries.map((n,i)=>i===index?{...n,[key]:value}:n)});
 async function save(){setBusy(true);setError('');setNotice('');try{await businessClient.request('/translations/glossary',{method:'POST',body:{expected_revision:data.revision,entries:data.entries}});setData((await businessClient.request('/translations/glossary')).data);await refreshOriginalBusiness({afterWrite:true});setNotice('核准英文名稱表已儲存。');}catch(e){setError(businessErrorMessage(e));}finally{setBusy(false);}}
 return <section className="admin-interface-panel data-translation-settings" aria-label="資料雙語設定"><h3>資料雙語與核准英文名稱</h3><p>目前使用站內詞庫與人工補譯，沒有地端翻譯服務。無可靠譯文的內容保留原文；敏感內容不送外部 AI。</p><p>既有資料補譯將先分批盤點、確認核准名稱及可用翻譯服務，再預覽譯文與版本衝突；本次不批次改寫既有資料或已簽核報告。</p>
 {data?.can_edit&&<><div className="approved-name-list">{data.entries.map((entry,index)=><div className="approved-name-row" key={index}><label>種類<select value={entry.scope} disabled={busy} onChange={e=>update(index,'scope',e.target.value)}><option value="customer">客戶</option><option value="brand">品牌</option></select></label><label>原名<input translate="no" value={entry.source} maxLength={200} disabled={busy} onChange={e=>update(index,'source',e.target.value)}/></label><label>核准英文名<input translate="no" lang="en" value={entry.english} maxLength={200} disabled={busy} onChange={e=>update(index,'english',e.target.value)}/></label><button type="button" className="template-btn secondary" disabled={busy} onClick={()=>setData({...data,entries:data.entries.filter((_,i)=>i!==index)})}>移除</button></div>)}</div><div className="template-form-actions"><button type="button" className="template-btn secondary" disabled={busy||data.entries.length>=500} onClick={()=>setData({...data,entries:[...data.entries,{scope:'customer',source:'',english:''}]})}>新增核准名稱</button><button type="button" className="template-btn" disabled={busy} onClick={save}>儲存核准名稱</button></div></>}
 {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}</section>;
}
