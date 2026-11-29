import {useEffect,useId,useRef} from 'react';
import ActionIcon from './ActionIcon.jsx';
import LmsHeaderActionLabel from './LmsHeaderActionLabel.jsx';
export default function ReportExportMenu({count,exporting,canExport,canDraft,onExport,onDraft}){
 const menu=useRef(null),id=useId();
 useEffect(()=>{
  const outside=event=>{if(menu.current?.open&&!menu.current.contains(event.target))menu.current.open=false;};
  const keyboard=event=>{if(event.key==='Escape'&&menu.current?.open){event.preventDefault();menu.current.open=false;menu.current.querySelector('summary').focus();}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',keyboard);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',keyboard);};
 },[]);
 const choose=action=>{menu.current.open=false;action();};
 return <details ref={menu} className="management-export-menu"><summary className="management-primary" aria-controls={id}><LmsHeaderActionLabel icon="report-export">{exporting?'正在產生檔案…':'匯出報表'}</LmsHeaderActionLabel><svg className="report-export-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></summary>
  <div id={id} className="management-export-options" role="group" aria-label="匯出報表格式"><p>匯出目前篩選結果 · {count} 筆</p>
   {[['pdf','PDF 文件','適合閱讀、列印與分享'],['xlsx','Excel 活頁簿','適合資料整理、篩選與後續分析']].map(([type,label,description])=><button type="button" className="management-export-option" key={type} disabled={!canExport} onClick={()=>choose(()=>onExport(type))}><span className={'management-export-format format-'+type} translate="no" aria-hidden="true">{type.toUpperCase()}</span><span className="management-export-copy"><strong>{label}</strong><small>{description}</small></span><ActionIcon name="download"/></button>)}
   <button type="button" className="management-export-option management-export-ai" disabled={!canDraft} onClick={()=>choose(onDraft)}><span className="management-export-format" aria-hidden="true"><ActionIcon name="sparkles"/></span><span className="management-export-copy"><strong>AI 客製報告／特殊報告草稿</strong><small>指定名稱、需求與章節，預覽後匯出 Excel／PDF</small></span><svg className="management-export-forward" viewBox="0 0 20 20" aria-hidden="true"><path d="m7 5 5 5-5 5"/></svg></button>
  </div></details>;
}
