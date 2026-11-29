import {useEffect,useState} from 'react';
import {translateText} from './i18n.mjs';
import EnterpriseBotIcon from './EnterpriseBotIcon.jsx';
import TourIcon from './TourIcon.jsx';
import {tourCommand} from './tourJourney.mjs';
export default function TourChatGuide({step,index,target,done,ready,hint,error,onNext,onRetry,headingRef,onReturn,onFocus,onHide,continueButton}){
 const [copied,setCopied]=useState(false),[copyError,setCopyError]=useState(false);
 const instruction=target?.instruction||step.instructions[0],command=tourCommand(instruction);
 useEffect(()=>{if(!copied)return;const timer=setTimeout(()=>setCopied(false),2200);return()=>clearTimeout(timer);},[copied]);
 async function copy(){try{await navigator.clipboard.writeText(command);setCopied(true);setCopyError(false);}catch{setCopyError(true);}}
 return <><header className="tour-coach-heading"><span className="tour-coach-bot"><EnterpriseBotIcon/></span><div><strong>AI 操作指引</strong><small>陪你完成每個環節</small></div><button type="button" className="tour-icon-button" aria-label="隱藏操作指引" onClick={onHide}><TourIcon name="close"/></button></header>
 <div className="tour-coach-body"><div className="tour-coach-kicker"><span>目前節點</span><span>{String(index+1).padStart(2,'0')} / 11</span></div><h2 ref={headingRef} tabIndex={-1}>{step.title}</h2><span className="tour-role-chip">{step.role}</span>
 {error?<div className="tour-feedback tour-feedback-error" role="alert"><strong>暫時無法開啟練習工作區</strong><p>{error}</p><button type="button" onClick={onRetry}>重新載入此步驟</button></div>:!ready?<div className="tour-feedback" role="status">正在準備這一步的操作畫面…</div>:done?<div className="tour-feedback tour-feedback-success" role="status"><TourIcon name="check"/><div><strong>這一步已完成</strong><p>確認完成後，繼續下一個環節。</p></div></div>:<section className="tour-current-action" aria-label="目前操作"><div className="tour-section-label"><span className="tour-action-dot"/>現在要做</div><p className="tour-context-instruction" aria-live="polite">{translateText(instruction)}</p><button type="button" className="tour-locate" onClick={onFocus}><TourIcon name="focus"/>定位操作位置</button></section>}
 {command&&!done&&ready&&<div className="tour-command-card"><div><span>助理指令</span><button type="button" onClick={copy}><TourIcon name={copied?'check':'copy'}/>{copied?'已複製':'複製指令'}</button></div><code>{command}</code><small role={copyError?'status':undefined}>{copyError?'請選取指令後複製。':'將指令貼入工作區的 AI 助理，再按送出。'}</small></div>}
 {hint&&<p className="tour-inline-notice" role="status">{hint}</p>}
 <details className="tour-step-context" open><summary>這一步的目的</summary><p>{target?.overview||step.overview}</p></details>
 <details className="tour-step-checklist"><summary>本步驟操作清單</summary><ol>{step.instructions.map((text,i)=><li key={text}><span>{i+1}</span><p>{text}</p></li>)}</ol></details>
 </div><footer className="tour-coach-footer"><button ref={continueButton} className="tour-primary tour-continue" type="button" disabled={!ready||!done||Boolean(error)} onClick={onNext}><span>{step.next}</span><TourIcon/></button>{!done&&<small>完成目前操作後，即可繼續。</small>}<button type="button" className="tour-text-button" disabled={!ready} onClick={onReturn}><TourIcon name="back"/>返回此環節畫面</button></footer></>;
}
