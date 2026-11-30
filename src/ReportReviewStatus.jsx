import LmsSidebarIcon from './LmsSidebarIcon.jsx';
import {passedDemoReview} from './demoReportPreparation.mjs';
import './ReportReviewStatus.css';

export default function ReportReviewStatus({check,error='',busy=false}){
 const passed=passedDemoReview(check),state=busy?'checking':passed&&!error?'passed':check||error?'attention':'idle';
 const label=busy?'檢查中…':passed&&!error?'通過（Demo 規則驗證）':check||error?'尚未通過':'尚未檢查';
 const findings=check?.checks.filter(row=>!row.ok)||[];
 return <section className={`report-review-status report-review-card is-${state}`} role="status" aria-live="polite" aria-busy={busy}>
  <div className="report-review-card-heading">
   <span className="report-review-card-icon" aria-hidden="true"><LmsSidebarIcon name="ai"/></span>
   <strong>AI 審查</strong>
   <span className="report-review-state"><i aria-hidden="true"/>{label}</span>
  </div>
  <div className="report-review-card-body">
   {busy?<p>正在核對委託、試驗與報告欄位…</p>:error?<p>{error}</p>:findings.length?<ul>{findings.map((row,index)=><li key={index}><strong>{row.label}</strong><span>{row.detail}</span></li>)}</ul>:<p>{passed?'委託、試驗與報告欄位檢查通過。':check?'請核對報告檢查結果後重新上傳。':'上傳 Excel 報告後，核對委託、試驗與報告欄位。'}</p>}
  </div>
 </section>;
}
