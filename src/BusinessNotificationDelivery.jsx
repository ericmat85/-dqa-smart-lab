import AdminSummaryGlyph, {DELIVERY_STATE_GLYPHS} from './AdminSummaryGlyph.jsx';
import {AdminSummaryGroup,AdminSummaryItem} from './AdminSummaryGroup.jsx';
import LmsSidebarIcon from './LmsSidebarIcon.jsx';
import {uiLocale} from './uiPreferences.mjs';
import {RequestText} from './RequestIdentifier.jsx';
import {useCallback,useEffect,useState} from 'react';
import {businessClient,businessErrorMessage} from './businessClient.mjs';
import {originalBusinessEnabled} from './originalBusiness.mjs';
const states={QUEUED:'等待寄送',SENDING:'寄送中',SENT:'已交郵件服務',FAILED:'寄送失敗',UNKNOWN:'結果待核對',SKIPPED:'已略過'};
const kinds={TEST:'個人測試信',REQUEST_MANAGER:'委託主管簽核',REQUEST_LMS:'實驗室審查',SCHEDULING:'待排程',REQUEST_APPROVED:'委託已核准',LAB_RECEIPT:'待確認接收',LAB_RECEIVED:'已確認接收',TRIAL_STARTED:'試驗開始',TRIAL_COMPLETED:'試驗完成',REQUEST_RETURNED:'委託退回',REQUEST_CHANGED:'委託更新',REPORT_REVIEW:'報告審查',REPORT_VIEW:'主管查閱',REPORT_RETURNED:'報告退回',REPORT_ARCHIVED:'報告封存'};
export default function BusinessNotificationDelivery(){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);const load=useCallback(async()=>{setBusy(true);setError('');try{setData((await businessClient.request('/notifications/status')).data);}catch(e){setError(businessErrorMessage(e));}finally{setBusy(false);}},[]);
 useEffect(()=>{if(!originalBusinessEnabled())return;void load();const timer=setInterval(()=>{if(document.visibilityState==='visible')void load();},15000);return()=>clearInterval(timer);},[load]);if(!originalBusinessEnabled())return null;
 return <section className="admin-surface business-email-delivery" aria-label="電子郵件寄送狀態"><header className="admin-section-top"><div><h3>電子郵件寄送狀態</h3><p>{data?.settings.service_ready&&data?.settings.service_enabled?'郵件服務已連線；依案件流程與個人通知偏好寄送。':'正在等待郵件服務連線。'}</p></div><button type="button" className="template-btn" disabled={busy} onClick={load}>重新讀取</button></header>{error&&<p role="alert">{error}</p>}<AdminSummaryGroup className="admin-stat-grid">{['QUEUED','SENT','FAILED','UNKNOWN'].map(state=><AdminSummaryItem key={state} tone={state==='SENT'?'success':state==='FAILED'?'danger':'primary'} icon={<AdminSummaryGlyph name={DELIVERY_STATE_GLYPHS[state]}/>}><span>{states[state]}</span><strong>{data?.counts?.[state]??0}</strong></AdminSummaryItem>)}</AdminSummaryGroup><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>時間</th><th>通知／委託</th><th>收件人</th><th>狀態</th></tr></thead><tbody>{data?.records?.length?data.records.map(row=><tr key={row.id}><td>{new Date(row.created_at).toLocaleString(uiLocale(),{timeZone:'Asia/Taipei'})}</td><td>{kinds[row.kind]||row.kind}<small><RequestText>{row.request_code||'個人通知'}</RequestText></small></td><td>{row.recipient}</td><td>{states[row.state]||row.state}<small>{row.code||''}</small></td></tr>):<tr><td colSpan={4}>目前沒有寄送紀錄。</td></tr>}</tbody></table></div></section>;
}
