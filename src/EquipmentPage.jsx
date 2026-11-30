import ResourceIconEditor from './ResourceIconEditor.jsx';
import ResourceLoanFields from './ResourceLoanFields.jsx';
import {canRecordLoan,emptyLoanForm,loanCommand,loanFormReady,LOAN_STATUSES} from './resourceLoanCommands.mjs';
import BusinessText from './BusinessText.jsx';
import {businessSearchText,businessDisplayText} from './businessText.mjs';
import {includesLocalized} from './localizedSearch.mjs';
import EquipmentCapabilityFields from './EquipmentCapabilityFields.jsx';
import {validateEquipmentCapabilities} from './equipmentCapabilities.mjs';
import {IconAction} from './ActionIcon.jsx';
import ResourceDeleteDialog from './ResourceDeleteDialog.jsx';
import useResourceMutation from './useResourceMutation.js';
import ResourceOperationNotice from './ResourceOperationNotice.jsx';
import {resourceCommand,equipmentPayload,EQUIPMENT_STATES} from './resourceCommands.mjs';
import {originalBusinessEnabled,resourceCan,businessIdentity,appStorage,equipmentActivityData} from './originalBusiness.mjs';
import LmsHeaderActionLabel from './LmsHeaderActionLabel.jsx';
import {equipmentSpaceUnits,requireEquipmentSpaceUnits} from './equipmentSpace.mjs';
import CatalogSearchToolbar from './CatalogSearchToolbar.jsx';
import InventorySummaryIcon from './InventorySummaryIcon.jsx';
import LmsSidebarIcon from './LmsSidebarIcon.jsx';
import HelpTip from './HelpTip.jsx';
import {returnBorrowEquipment} from './borrowApprovals.mjs';
import {PaginatedTable} from './Pagination.jsx';
import CategoryViews from './CategoryViews.jsx';
import EquipmentInfoModal from './EquipmentInfoModal.jsx';
import { changeEquipmentStatus } from './equipmentStatus.mjs';
import { useEffect, useState } from 'react';
import { DEMO_EQUIPMENT } from './demoEquipment.mjs';
import useDemoPersistence from './useDemoPersistence.js';
import './EquipmentPage.css';

const KEY = 'dqa-equipment-demo-v1';
const statuses = ['使用中','待機中','維護中','校驗中','暫停中','借用'];
function readEquipment() {
  try {
    const stored=JSON.parse(appStorage().getItem(KEY) || 'null');
    return Array.isArray(stored) && stored.every(row => row?.id && row?.name) ? stored : DEMO_EQUIPMENT;
  } catch { return DEMO_EQUIPMENT; }
}

export default function EquipmentPage({ currentUser, readOnly=false, system='lms', statusContent=null }) {
  const connected=originalBusinessEnabled(),operation=useResourceMutation();readOnly=readOnly||(connected&&!resourceCan('equipment.manage'));
  const loanOperation=useResourceMutation({endpoint:'/loans',storagePrefix:'dqa-resource-loan-pending-v1'});
  const canLoan=connected&&canRecordLoan(businessIdentity(),'equipment'),locked=operation.locked||loanOperation.locked,busy=operation.busy||loanOperation.busy;
  const [loanForm,setLoanForm]=useState(emptyLoanForm),[loanContext,setLoanContext]=useState(null);
  const [equipment,setEquipment] = useState(readEquipment);
  const [status,setStatus] = useState('使用中');
  const [search,setSearch] = useState('');
  const [selectedId,setSelectedId] = useState(null);
  const [form,setForm] = useState(null);
  const [formError,setFormError] = useState('');
  const [statusForm,setStatusForm] = useState(null);
  const [deleteRow,setDeleteRow]=useState(null);
  const [statusError,setStatusError] = useState('');
  const [notice,setNotice] = useState('');
  const statusEquipment=equipment.find(row=>row.id===statusForm?.id);
  const isLoan=LOAN_STATUSES.includes(statusForm?.status);
  const defaultStatus=row=>(connected&&row?.status==='使用中')||['維護中','校驗中','借用'].includes(row?.status)?'待機中':'維護中';
  const openStatusChange=(row)=>{if(readOnly&&!canLoan||locked)return;operation.resetMessages();loanOperation.resetMessages();setLoanForm(emptyLoanForm());setLoanContext(null);setSelectedId(null);setForm(null);setStatusError('');setStatusForm({id:row?.id || '',sourceRevision:row?.sourceRevision,expectedBorrowId:row?.activeBorrowId,status:row?.status==='借用'?'歸還':readOnly?'借用':defaultStatus(row),reason:''});};
  const submitStatusChange=async event=>{
    event.preventDefault();if(readOnly&&!isLoan)return;
    try {
      if(isLoan){if(await loanOperation.submit(loanCommand('equipment',statusEquipment,statusForm.status,loanForm,statusForm.reason,loanContext),statusForm.status==='借用'?'設備借用及借用者簽名已儲存。':'設備歸還及借用者簽名已儲存。'))setStatusForm(null);return;}
      if(connected){if(await operation.submit(resourceCommand('equipment','status',statusForm.id,{status:EQUIPMENT_STATES[statusForm.status],reason:statusForm.reason},{expectedRevision:statusForm.sourceRevision}),'設備狀態已儲存。'))setStatusForm(null);return;}
      const raw=appStorage().getItem(KEY);
      const current=raw ? JSON.parse(raw) : equipment;
      if (!Array.isArray(current)) throw Error('設備資料無法讀取，請重新載入後再試。');
      setEquipment(current);
      const borrowed=current.find(m=>m.id===statusForm.id)?.status==='借用';
      if(borrowed&&statusForm.status!=='待機中')throw Error('借用設備請先確認歸還。');
      const next=borrowed?returnBorrowEquipment({equipmentId:statusForm.id,expectedBorrowId:statusForm.expectedBorrowId,actorId:currentUser?.id,comment:statusForm.reason}):changeEquipmentStatus(current,{...statusForm,expectedStatus:statusEquipment?.status,actor:currentUser?.name,actorId:currentUser?.id});
      try {if(!borrowed)appStorage().setItem(KEY,JSON.stringify(next));}
      catch {throw Error('無法儲存設備狀態，請確認瀏覽器空間或權限後再試。');}
      setEquipment(next);
      setNotice((next.find(row=>row.id===statusForm.id)?.name || statusForm.id)+' 已變更為'+statusForm.status+(statusForm.status==='待機中'?'，完成紀錄已儲存。':'，已記錄開始時間。'));
      setStatusForm(null);
    } catch(error) {setStatusError(error.message || '狀態變更失敗，請重試。');}
  };
  const storage=useDemoPersistence(KEY,equipment,!readOnly);
  useEffect(()=>{
    const refresh=()=>setEquipment(readEquipment());
    const storage=event=>{if(event.key===KEY||event.key===null)refresh();};
    window.addEventListener('dqa:equipment-updated',refresh);window.addEventListener('storage',storage);
    return()=>{window.removeEventListener('dqa:equipment-updated',refresh);window.removeEventListener('storage',storage);};
  },[]);

  const selected=equipment.find(row=>row.id===selectedId);
  const visible=equipment.filter(row => (status==='全部' || row.status===status) && includesLocalized([row.id,row.name,row.category,row.model,row.serial,row.location,row.owner,row.status,businessSearchText('equipment',row)].join(' '),search.trim()));
  useEffect(() => {
    if (!selectedId && !form && !statusForm) return;
    const escape=event=>{if(event.key==='Escape'&&!operation.busy){setSelectedId(null);setForm(null);setStatusForm(null);}};
    document.addEventListener('keydown',escape);
    return ()=>document.removeEventListener('keydown',escape);
  },[selectedId,form,statusForm,operation.busy]);
  const openEditor = row => {if(readOnly||operation.locked)return;operation.resetMessages();setFormError('');setSelectedId(null);setForm(row ? {...row,capabilities:row.capabilities||[],spaceUnits:equipmentSpaceUnits(row)??''} : {id:'',name:'',category:'溫度試驗',model:'',serial:'',location:'',owner:'',status:'待機中',specification:'',capabilities:[],spaceUnits:'',dailyHours:24,utilization:0,records:[]});};
  const [iconBusy,setIconBusy]=useState(false);
  const save=async event=>{
    event.preventDefault();if(readOnly||iconBusy)return;
    if (![form.id,form.name,form.location,form.owner].every(value=>String(value||'').trim())) {setFormError('請填寫設備編號、名稱、位置及負責人。');return;}
    const id=form.id.trim();
    let latest;
    try { const raw=appStorage().getItem(KEY); latest=raw ? JSON.parse(raw) : equipment; if(!Array.isArray(latest)) throw Error('invalid'); } catch {setFormError('無法讀取設備資料，請重新載入後再試。');return;}
    const current=latest.find(row=>row.id===form.editingId);
    if(form.editingId && !current){setFormError('設備資料已更新，請重新開啟編輯。');return;}
    if (!form.editingId && latest.some(row=>row.id===id)) {setFormError('設備編號已存在，請使用獨立編號。');return;}
    let spaceUnits,capabilities;try{spaceUnits=requireEquipmentSpaceUnits(form.spaceUnits);capabilities=validateEquipmentCapabilities(form.capabilities||[]);}catch(error){setFormError(error.message);return;}
    const next={...current,...form,capabilities,activeService:current?.activeService || null,currentRequest:current?.currentRequest || '',activeBorrowId:current?.activeBorrowId||null,borrower:current?.borrower||'',borrowReturnDate:current?.borrowReturnDate||'',status:form.editingId ? current.status : '待機中',records:current?.records || form.records,id,name:form.name.trim(),spaceUnits,capacity:spaceUnits,usableVolumeLitres:current?.usableVolumeLitres??null,dailyHours:Number(form.dailyHours)};
    if (!Number.isFinite(next.dailyHours) || next.dailyHours<=0 || next.dailyHours>24) {setFormError('每日可用時數需大於 0 且不超過 24。');return;}
    if(connected){if(await operation.submit(resourceCommand('equipment','save',form.editingId,equipmentPayload({...form,capabilities}),{expectedRevision:form.sourceRevision||0}),'設備資料已儲存至資料庫。')){setForm(null);setSelectedId(id);}return;}
    delete next.editingId;
    const updated=form.editingId ? latest.map(row=>row.id===form.editingId ? next : row) : [...latest,next];
    try {appStorage().setItem(KEY,JSON.stringify(updated));} catch {setFormError('無法儲存設備資料，請確認瀏覽器空間或權限後再試。');return;}
    setEquipment(updated);
    setForm(null);setSelectedId(id);
  };
  const renderTable=items=>(<div className="template-table-wrap"><PaginatedTable resetKey={`${search}:${status}`} className="template-table"><thead><tr>{['設備編號','設備名稱／型號','分類','位置','負責人','狀態',...(system==='lms'?[`使用率／${equipmentActivityData()?.configuration?.usageDays||equipment.find(r=>r.actualUsage)?.actualUsage.days||30}天`]:[]),'下次校驗','操作'].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{items.map(row=><tr key={row.id}><td><button type="button" className="request-id-link" onClick={()=>setSelectedId(row.id)}>{row.id}</button></td><td><strong><BusinessText kind="equipment" row={row} field="name"/></strong><small className="equipment-model" translate="no">{row.model}</small></td><td><BusinessText kind="equipment" row={row} field="category"/></td><td><BusinessText kind="equipment" row={row} field="location"/></td><td>{row.owner}</td><td><span className={`equipment-status equipment-status-${statuses.indexOf(row.status)}`}>{row.status}</span></td>{system==='lms'&&<td><div className="equipment-usage-cell" title={row.actualUsage?`實際試驗占用 ${(row.actualUsage.occupied_seconds/3600).toFixed(1)} 小時／${row.actualUsage.days*24} 小時`:'尚無可用的實際試驗統計'}><strong>{row.actualUsage?`${row.actualUsage.rate}%`:'—'}</strong>{row.actualUsage&&<meter min="0" max="100" value={row.actualUsage.rate} aria-label={row.name+'實際使用率'}/>}</div></td>}<td>{row.nextCalibration || '—'}</td><td>{system==='lms'?<div className="resource-row-actions"><IconAction icon="equipment-info" label="設備資訊" onClick={()=>setSelectedId(row.id)}/>{!readOnly&&connected&&<IconAction icon="delete" label="刪除此設備" danger disabled={locked} onClick={()=>{operation.resetMessages();setDeleteRow(row);}}/>}</div>:<button type="button" className="template-btn secondary" onClick={()=>setSelectedId(row.id)}>設備資訊</button>}</td></tr>)}</tbody></PaginatedTable>{!items.length && <div className="template-empty">沒有符合條件的設備</div>}</div>);
  return <section className="panel generic-page equipment-page"><div className="template-page">
    <header className="template-heading"><div><div className="help-title-row"><h2><LmsSidebarIcon name="equipment"/>{readOnly?'設備狀態':'設備管理'}</h2><HelpTip>設備台帳、規格與校驗保養資訊</HelpTip></div></div>{(!readOnly||canLoan)&&<div className="equipment-header-actions">{!readOnly&&<button type="button" className="template-btn" onClick={()=>openEditor(null)}><LmsHeaderActionLabel icon="equipment-add">＋ 新增設備</LmsHeaderActionLabel></button>}<button type="button" className="template-btn secondary" onClick={openStatusChange}><LmsHeaderActionLabel icon="status-change">＋ 狀態變更</LmsHeaderActionLabel></button></div>}</header>
    {statusContent}
    {!form&&!statusForm&&<><ResourceOperationNotice operation={operation}/><ResourceOperationNotice operation={loanOperation}/></>}
    {notice && <div role="status" className="template-notice">{notice}</div>}
    {storage.error && <div role="alert" className="template-notice">{storage.error}<button type="button" onClick={storage.retry}>重試儲存</button></div>}
    <div className="equipment-counts summary-tiles">{statuses.map(value=><button type="button" key={value} className={`summary-tile ${status===value?'active':''}`} aria-pressed={status===value} onClick={()=>setStatus(current=>current===value?'全部':value)}><InventorySummaryIcon kind="equipment" status={value}/><span>{value}</span><strong>{equipment.filter(row=>row.status===value).length}</strong></button>)}</div>
    <CategoryViews filterKey={`${search}:${status}`} rows={equipment} visibleRows={visible} renderTable={renderTable} kind="設備" toolbar={<CatalogSearchToolbar kind="設備" value={search} onChange={setSearch} onClear={()=>{setSearch('');setStatus('全部');}}/>}/>
  </div>
  {deleteRow&&<ResourceDeleteDialog kind="equipment" row={deleteRow} operation={operation} onClose={()=>setDeleteRow(null)}/>}
  {selected && <EquipmentInfoModal key={selected.id} equipment={selected} onClose={()=>setSelectedId(null)} onEdit={readOnly?undefined:()=>openEditor({...selected,editingId:selected.id})} onStatusChange={readOnly&&!canLoan?undefined:()=>openStatusChange(selected)} />}
  {form && <div className="request-modal-backdrop"><section className="request-modal equipment-modal" role="dialog" aria-modal="true" aria-labelledby="equipment-edit-title"><header className="request-modal-header"><h3 id="equipment-edit-title">{form.editingId?'編輯設備資料':'新增設備'}</h3><button type="button" className="request-modal-close" aria-label="關閉編輯" disabled={busy} onClick={()=>setForm(null)}>×</button></header><form className="request-modal-body" onSubmit={save}><div className="equipment-form-grid">{[['設備編號','id'],['設備名稱','name'],['型號','model'],['設備序號','serial'],['位置','location'],['負責人','owner'],['製造商','manufacturer']].map(([label,key])=><label key={key}><span>{label}{['id','name','location','owner'].includes(key)&&<span className="required-mark" aria-hidden="true"> *</span>}</span><input disabled={locked} className="template-input" value={form[key] || ''} required={['id','name','location','owner'].includes(key)} readOnly={key==='id' && Boolean(form.editingId)} onChange={event=>setForm({...form,[key]:event.target.value})}/></label>)}<label>分類<input disabled={locked} className="template-input" value={form.category} onChange={event=>setForm({...form,category:event.target.value})}/></label><label>狀態<input disabled={locked} className="template-input" readOnly value={form.editingId ? form.status : "待機中"}/><small>請使用「狀態變更」調整設備狀態；新設備預設待機中。</small></label>{[['可用空間 U','spaceUnits',1,100000],['每日可用時數','dailyHours',0.5,24]].map(([label,key,min,max])=><label key={key}>{label}{key==='spaceUnits'&&<span className="required-mark" aria-hidden="true"> *</span>}<input disabled={locked} aria-label={label} aria-required="true" type="number" className="template-input" value={form[key]} min={min} max={max} step={key==='dailyHours'?0.5:1} required onChange={event=>setForm({...form,[key]:event.target.value})}/></label>)}<p className="equipment-space-note">U 為樣品占用的空間單位，不等同公升；每件樣品所需 U 於排程時設定。</p>{[['下次校驗','nextCalibration'],['下次保養','nextMaintenance']].map(([label,key])=><label key={key}>{label}<input disabled={locked} type="date" className="template-input" value={form[key] || ''} onChange={event=>setForm({...form,[key]:event.target.value})}/></label>)}</div><ResourceIconEditor kind="equipment" value={form} onChange={icon=>setForm(current=>({...current,...icon}))} onBusyChange={setIconBusy} disabled={locked}/><EquipmentCapabilityFields value={form.capabilities} onChange={capabilities=>setForm({...form,capabilities})} disabled={locked}/>{[['規格補充說明／來源','specification'],['保養檢查重點','maintenancePlan'],['操作注意事項／備註','notes']].map(([label,key])=><label className="equipment-text-field" key={key}>{label}<textarea aria-label={key==='specification'?'技術規格':undefined} disabled={locked} rows={3} className="template-input" value={form[key] || ''} onChange={event=>setForm({...form,[key]:event.target.value})}/></label>)}<ResourceOperationNotice operation={operation} onSaved={()=>setForm(null)}/>{formError && <p role="alert">{formError}</p>}<div className="template-form-actions"><button type="button" className="template-btn secondary" disabled={busy} onClick={()=>setForm(null)}>取消</button><button type="submit" disabled={locked||iconBusy} className="template-btn">儲存設備資料</button></div></form></section></div>}
  {statusForm && <div className="request-modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)setStatusForm(null);}}><section className="request-modal equipment-status-modal" role="dialog" aria-modal="true" aria-labelledby="equipment-status-title">
    <header className="request-modal-header"><div><div className="help-title-row"><h3 id="equipment-status-title">設備狀態變更</h3><HelpTip>開始維護／校驗、完成後恢復待機，或解除無占用的使用狀態</HelpTip></div></div><button type="button" className="request-modal-close" aria-label="關閉狀態變更" disabled={busy} onClick={()=>setStatusForm(null)}>×</button></header>
    <form className="request-modal-body" onSubmit={submitStatusChange}>
      <p className="template-info" role={connected&&statusEquipment?.status==='使用中'?'note':undefined}>{connected&&statusEquipment?.status==='使用中'?'解除使用狀態前，系統會檢查排程與借用；仍有占用時，請先完成或取消原流程。變更原因、操作者及時間將保留紀錄。':'可選擇全部設備。開始維護或校驗時記錄起始時間，結束時請填寫處理結果，系統將保存完整紀錄。'}</p>
      <label className="equipment-text-field"><span>選擇設備 <span className="required-mark" aria-hidden="true">*</span></span><select disabled={locked} className="template-select" required value={statusForm.id} onChange={event=>{setStatusError('');const row=equipment.find(item=>item.id===event.target.value);setStatusForm({...statusForm,id:event.target.value,sourceRevision:row?.sourceRevision,expectedBorrowId:row?.activeBorrowId,status:row?.status==='借用'?'歸還':readOnly?'借用':defaultStatus(row)});setLoanForm(emptyLoanForm());setLoanContext(null);}}><option value="">請選擇設備（{equipment.length} 台）</option>{equipment.map(row=><option key={row.id} value={row.id}>{row.id} · {businessDisplayText('equipment',row,'name')} · 【{row.status}】 · {row.location}</option>)}</select></label>
      {!equipment.length && <p role="status">目前沒有設備可供變更。</p>}
      {statusEquipment && <div className="equipment-transition-summary"><strong>{statusEquipment.name}</strong><p>負責人：{statusEquipment.owner} · 目前狀態：{statusEquipment.status}</p></div>}
      <label className="equipment-text-field"><span>變更為 <span className="required-mark" aria-hidden="true">*</span></span><select disabled={locked} className="template-select" value={statusForm.status} onChange={event=>{if(statusForm.status!==event.target.value){setStatusForm({...statusForm,status:event.target.value});setLoanForm(emptyLoanForm());setLoanContext(null);}}}>{(statusEquipment?.status==='借用'?['歸還']:[...(!readOnly?(connected&&statusEquipment?.status==='使用中'?['待機中']:['待機中','維護中','校驗中']):[]),...(canLoan?['借用']:[])]).filter(value=>value!==statusEquipment?.status).map(value=><option key={value} value={value} disabled={statusEquipment?.status==='使用中' && value==='校驗中'}>{value}{statusEquipment?.status==='使用中' && value==='校驗中' ? '（使用中不可校驗）' : ''}</option>)}</select></label>
      {isLoan&&<ResourceLoanFields key={statusForm.id+statusForm.status} kind="equipment" row={statusEquipment} mode={statusForm.status} value={loanForm} onChange={setLoanForm} onContext={setLoanContext} disabled={locked}><label className="equipment-text-field"><span>{isLoan?(statusForm.status==='借用'?'借用用途':'歸還狀況／確認結果'):statusEquipment?.status==='維護中' || statusEquipment?.status==='校驗中' ? '完成處理結果／變更原因' : '變更原因'} <span className="required-mark" aria-hidden="true">*</span></span><textarea disabled={locked} className="template-input" rows={3} required value={statusForm.reason} onChange={event=>{setStatusForm({...statusForm,reason:event.target.value});if(isLoan)setLoanForm(v=>({...v,signature_data:'',signer_confirmed:false}));}} placeholder="例如：定期保養、異常檢查或年度校驗"/></label></ResourceLoanFields>}
      {!isLoan&&<label className="equipment-text-field"><span>{isLoan?(statusForm.status==='借用'?'借用用途':'歸還狀況／確認結果'):statusEquipment?.status==='維護中' || statusEquipment?.status==='校驗中' ? '完成處理結果／變更原因' : '變更原因'} <span className="required-mark" aria-hidden="true">*</span></span><textarea disabled={locked} className="template-input" rows={3} required value={statusForm.reason} onChange={event=>{setStatusForm({...statusForm,reason:event.target.value});if(isLoan)setLoanForm(v=>({...v,signature_data:'',signer_confirmed:false}));}} placeholder="例如：定期保養、異常檢查或年度校驗"/></label>}
      <p className="equipment-result-count">操作者：{currentUser?.name || '未登入'} · 確認後自動記錄時間</p>
      <ResourceOperationNotice operation={operation} onSaved={()=>setStatusForm(null)}/><ResourceOperationNotice operation={loanOperation} onSaved={()=>setStatusForm(null)}/>{statusError && <p role="alert" className="equipment-status-error">{statusError}</p>}
      <div className="template-form-actions"><button type="button" className="template-btn secondary" disabled={busy} onClick={()=>setStatusForm(null)}>取消</button><button type="submit" className="template-btn" disabled={locked||!statusEquipment||(!isLoan&&statusEquipment.status===statusForm.status)||!statusForm.reason.trim()||!currentUser?.id||(isLoan&&!loanFormReady('equipment',statusForm.status,loanForm,loanContext))}>確認變更</button></div>
    </form>
  </section></div>}
  </section>;
}
