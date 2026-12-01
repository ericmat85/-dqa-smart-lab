import './AdminSummaryGlyph.css';
import './AccountOverviewStats.css';
import {AdminSummaryGroup,AdminSummaryItem} from './AdminSummaryGroup.jsx';
export default function AccountOverviewStats({total,enabled,disabled}){
 const rows=[{label:'帳號總數',value:total,tone:'total',path:<><circle cx="9" cy="8" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/></>},{label:'啟用中',value:enabled,tone:'enabled',path:<><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>},{label:'停用帳號',value:disabled,tone:'disabled',path:<><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></>}];
 return <AdminSummaryGroup as="section" className="account-summary account-overview-stats" aria-label="帳號狀態摘要">{rows.map(r=><AdminSummaryItem as="div" className={'account-summary-card account-metric-'+r.tone} key={r.tone} tone={r.tone==='enabled'?'success':r.tone==='disabled'?'danger':'primary'} icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{r.path}</svg>} iconClassName="account-metric-icon"><span className="account-metric-label">{r.label}</span><strong aria-label={r.label+' '+r.value}>{r.value}</strong></AdminSummaryItem>)}</AdminSummaryGroup>;
}
