import {useState} from 'react';
import CompanyBrandLogo from './CompanyBrandLogo.jsx';
import './EnterpriseLogin.css';
const COPYRIGHT_YEAR=new Date().getFullYear();
const details={
 lms:{name:'實驗室管理',description:'整合試驗・排程・設備・報告\n打造智慧實驗室',features:['流程標準化','設備高效利用','AI 智慧應用','數據可追溯'],icon:'lab'},
 lab:{name:'科隆實驗室',subtitle:'實驗室操作管理',description:'試驗執行・設備管理・排程監控\n報告處理・數據追溯',features:['試驗執行','設備排程','狀態監控','報告管理'],icon:'lab'},
 request:{name:'電子委託單',description:'委託申請・簽核流程・進度追蹤\n文件管理・試驗報告',features:['委託申請','簽核流程','進度追蹤','文件管理'],icon:'document'},
 validation:{name:'設計品質管理',description:'文件控管・品質審查・異常管理\n稽核追溯・法規管理',features:['文件管理','品質審查','異常管理','稽核追溯'],icon:'shield'},
};
export function LoginSystemIcon({kind='lab',...props}){
 const paths={'lms-entry':'M4 4h16v16H4zM4 10h16M10 4v16M14 4v16M4 14h16',lab:'M9 3h6M10 3v7L4 20h16l-6-10V3M7 15h10M10 18h.01M13 12h.01',document:'M14 3H5v18h14V8l-5-5v5h5M8 12h8M8 16h5',shield:'M12 3 3 7v5c0 5 9 9 9 9s9-4 9-9V7l-9-4ZM8 12l3 3 5-6',chart:'M4 20h16M7 16v-5M12 16V5M17 16V8',clock:'M12 8v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',database:'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',chip:'M8 3v3M16 3v3M8 18v3M16 18v3M3 8h3M18 8h3M3 16h3M18 16h3M6 6h12v12H6zM10 10h4v4h-4z',folder:'M3 7h7l2 2h9v11H3V5h7l2 2',flow:'M12 3v5M5 14v-4h14v4M3 14h4v6H3zM10 14h4v6h-4zM17 14h4v6h-4zM10 3h4v4h-4z',sun:'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',moon:'M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5',help:'M7 3.5h10a4 4 0 0 1 4 4v6.8a4 4 0 0 1-4 4h-5.6L6 21v-3a4 4 0 0 1-3-3.9V7.5a4 4 0 0 1 4-4z M9.7 8.5a2.4 2.4 0 0 1 4.7.5c0 1.8-2.4 2-2.4 3.6 M12 15.2h.01'};
 return <svg {...props} data-system-icon={kind} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={kind==='lms-entry'?'1.5':'1.6'} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]||paths.document}/></svg>;
}
export default function EnterpriseLoginLayout({system,dark,onToggle,children}){
 const [help,setHelp]=useState(false);const info=details[system]||details.lms;
 return <div className={`enterprise-login ${dark?'enterprise-dark':'enterprise-light'}`}>
  <header className="enterprise-login-header"><CompanyBrandLogo dark={dark}/><nav aria-label="登入頁工具"><button type="button" className="enterprise-theme" onClick={onToggle} aria-label={dark?'切換淺色模式':'切換深色模式'} title={dark?'切換淺色模式':'切換深色模式'}><LoginSystemIcon kind={dark?'moon':'sun'}/></button><span className="enterprise-header-divider"/><button type="button" className="enterprise-help" aria-expanded={help} aria-controls="enterprise-login-help" onClick={()=>setHelp(!help)}><LoginSystemIcon kind="help"/>說明</button></nav></header>
  {help&&<aside id="enterprise-login-help" className="enterprise-help-panel"><strong>登入說明</strong><p>請使用系統管理員提供的帳號與密碼登入。忘記密碼時，請使用登入表單的密碼協助功能。</p><button type="button" onClick={()=>setHelp(false)}>關閉</button></aside>}
  <div className="enterprise-login-body"><section className="enterprise-story" aria-label="系統介紹"><span className="enterprise-story-sash" aria-hidden="true"/><div className="enterprise-platform-heading"><span className="enterprise-platform-icon"><LoginSystemIcon kind="lab"/></span><div className="enterprise-product"><strong>DQA Smart Lab</strong><span>實驗室數位化管理平台</span></div></div><div className="enterprise-system"><div className="enterprise-blue-rule"/><p className="enterprise-description">{info.description.split('\n').map(line=><span key={line}>{line}</span>)}</p></div><div className="enterprise-features">{info.features.map((label,i)=><div key={label}><LoginSystemIcon kind={(system==='lms'?['document','chart','chip','database']:[info.icon,'flow','chart','folder'])[i]}/><span>{label}</span></div>)}</div><small className="enterprise-copyright">© {COPYRIGHT_YEAR} COLONG IE TECHNOLOGY CO., LTD. <span>DQA Smart Lab</span></small></section>
  <main className="enterprise-login-panel"><div className="enterprise-panel-content"><span className="enterprise-panel-icon"><LoginSystemIcon kind={system==='lms'?'lms-entry':info.icon}/></span>{children}</div></main></div>
 </div>;
}
