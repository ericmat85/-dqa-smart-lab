import BusinessText from './BusinessText.jsx';
import {businessRecordId} from './businessText.mjs';
import {uiLocale} from './uiPreferences.mjs';
import {RequestText} from './RequestIdentifier.jsx';
import {useId} from 'react';
import WorkspaceDiagonalArrow from './WorkspaceDiagonalArrow.jsx';
import {PaginatedTable} from './Pagination.jsx';
import './LiveLab.css';

import {STATUS_COLORS} from './labColors.mjs';


function DataCell({row,column}){
 const field=column.key,kind=['equipment','material'].find(k=>businessRecordId(k,row));
 if(kind&&['name','notes','category','location','manufacturer'].includes(field))return <BusinessText kind={kind} row={row} field={field}/>;
 const requestRef={...row,id:row.requestId||row.id};
 if(['title','test','notes','remarks','project'].includes(field)&&businessRecordId('request',requestRef))return <BusinessText kind="request" row={requestRef} field={['test','title'].includes(field)?'title':field==='remarks'?'notes':field} source={String(row[field]??'')}/>;
 if(['model','serial','unit','sampleCode','productCode'].includes(field))return <span translate="no">{row[field]??'—'}</span>;
 return <RequestText>{row[field]??'—'}</RequestText>;
}

export function LabRecordTable({columns,rows,onSelect,selectColumn,resetKey=''}) {
  return <div className="live-table-wrap"><PaginatedTable className="live-record-table" resetKey={resetKey}><thead><tr>{columns.map(column=><th key={column.key}>{column.label}</th>)}</tr></thead><tbody>{rows.length?rows.map((row,index)=><tr key={row.id||index}>{columns.map((column,columnIndex)=><td key={column.key}>{onSelect&&(selectColumn?column.key===selectColumn:columnIndex===0)?<button type="button" className="live-data-link" onClick={()=>onSelect(row)}><DataCell row={row} column={column}/></button>:column.key==='status'?<span className="live-status" style={{'--status-color':STATUS_COLORS[row[column.key]]||'#8d91ac'}}>{row[column.key]||'—'}</span>:<DataCell row={row} column={column}/>}</td>)}</tr>):<tr><td colSpan={columns.length}><div className="live-empty">目前範圍沒有資料</div></td></tr>}</tbody></PaginatedTable></div>;
}
export function MetricCard({label,value,detail,icon,color='blue',onClick}) {
  const detailId=useId();
  const content=<><span className={`live-metric-icon ${color}`} aria-hidden="true">{icon}</span><span className="live-metric-copy"><span>{label}</span><strong>{value}</strong><small id={detailId} className="workspace-metric-detail">{detail}</small></span>{onClick&&<span className="live-metric-arrow workspace-shortcut-arrow" aria-hidden="true"><WorkspaceDiagonalArrow/></span>}</>;
  return onClick?<button type="button" className={`live-metric live-metric-${color} workspace-shortcut`} aria-describedby={detailId} onClick={onClick}>{content}</button>:<div className={`live-metric live-metric-${color}`}>{content}</div>;
}
export function SourceNotes({snapshot,children}) {
  return <details className="live-source-notes"><summary>資料來源與計算方式 <span>讀取於 {new Date(snapshot.observedAt).toLocaleString(uiLocale(),{timeZone:'Asia/Taipei',hour12:false})}</span></summary>{children}<ul><li>清單與統計讀取同一組本機工作資料；頁面變更與跨分頁操作會同步更新。</li><li>本週為台灣時間週一至週日；排程狀態依已儲存日程計算。</li><li>設備稼動率＝系統管理區間內的試驗排程時數／設備日曆總時數，重疊時段不重複計算；屬排程估算，非實測開機時數。排程占用率＝去除重疊後的預約時數／該分類設備本週日曆總時數。</li><li>「審查完成」與「試驗已完成」分別來自委託審查與排程資料，不互相混算。</li></ul><div className="live-source-tags">{snapshot.sources.map(source=><span key={source.id}>{source.label}：{source.origin} · {source.count} 筆</span>)}</div></details>;
}
