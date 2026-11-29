import {readUiPreferences} from './uiPreferences.mjs';
import {useEffect,useRef,useState} from 'react';
import {tourReturnPath} from './tourReturn.mjs';
import TourChatGuide from './TourChatGuide.jsx';
import CompanyBrandLogo from './CompanyBrandLogo.jsx';
import EnterpriseBotIcon from './EnterpriseBotIcon.jsx';
import LoadingFlask from './LoadingFlask.jsx';
import TourIcon from './TourIcon.jsx';
import useSystemTheme from './useSystemTheme.js';
import {GUIDED_STEPS,guidedStepDone,GUIDED_CASE} from './guidedTourSteps.mjs';
import {TOUR_CHAPTERS,tourProgress} from './tourJourney.mjs';
import {tourDatabaseName} from './guidedTourStorage.mjs';
import './ProductTour.css';

export default function ProductTour({navigate}){
 const [returnPath]=useState(()=>tourReturnPath(new URLSearchParams(location.search).get('return')));
 const {dark,toggleTheme}=useSystemTheme();
 const frame=useRef(null),continueButton=useRef(null),tourRoot=useRef(null),cache=useRef(null),indexRef=useRef(0),themeRef=useRef('light'),mapDialog=useRef(null),mapOpener=useRef(null),heading=useRef(null);
 const [token,setToken]=useState(()=>`dqa-guided-tour-${crypto.randomUUID()}`),[index,setIndex]=useState(0),[state,setState]=useState(null),[ready,setReady]=useState(false),[error,setError]=useState(''),[hint,setHint]=useState(''),[completed,setCompleted]=useState(false),[welcoming,setWelcoming]=useState(true),[coachOpen,setCoachOpen]=useState(true),[fullscreen,setFullscreen]=useState(false),[target,setTarget]=useState(null),[mapOpen,setMapOpen]=useState(false),[frameRevision,setFrameRevision]=useState(0);
 const step=GUIDED_STEPS[index],done=guidedStepDone(index,state),progress=tourProgress(index,done,completed),chapter=TOUR_CHAPTERS[progress.chapter];
 function leave(){if(document.fullscreenElement===tourRoot.current)document.exitFullscreen().catch(()=>{});navigate(returnPath);}
 function command(type,extra={}){frame.current?.contentWindow?.postMessage({token,type,...extra},location.origin);}
 function openMap(event){mapOpener.current=event.currentTarget;setMapOpen(true);}
 function begin(){setWelcoming(false);setCoachOpen(window.innerWidth>=1080);}
 function focusCurrent(){if(window.innerWidth<1080)setCoachOpen(false);requestAnimationFrame(()=>command('focus-target'));}
 function reloadWorkspace(){setError('');setReady(false);setTarget(null);setFrameRevision(value=>value+1);}
 useEffect(()=>{const update=()=>setFullscreen(document.fullscreenElement===tourRoot.current);document.addEventListener('fullscreenchange',update);return()=>document.removeEventListener('fullscreenchange',update);},[]);
 useEffect(()=>{themeRef.current=dark?'dark':'light';},[dark]);
 useEffect(()=>{const dialog=mapDialog.current;if(mapOpen&&!dialog.open)dialog.showModal();else if(!mapOpen&&dialog.open)dialog.close();},[mapOpen]);
 useEffect(()=>{heading.current?.focus({preventScroll:true});},[welcoming,completed,index]);
 useEffect(()=>{if(welcoming||ready||error)return;const timer=setTimeout(()=>setError('練習工作區回應較慢，請重試載入。'),30000);return()=>clearTimeout(timer);},[welcoming,ready,error,token,frameRevision,index]);
 async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(tourRoot.current?.requestFullscreen){await tourRoot.current.requestFullscreen();setCoachOpen(false);}}catch{setHint('瀏覽器無法開啟全螢幕，可使用專注操作模式。');setCoachOpen(false);}}
 useEffect(()=>{
  function receive(event){
   const message=event.data;if(event.origin!==location.origin||event.source!==frame.current?.contentWindow||message?.source!=='dqa-guided-workspace'||message.token!==token)return;
   if(message.type==='ready'){frame.current.contentWindow.postMessage({token,type:'init',data:cache.current,index:indexRef.current,theme:themeRef.current,language:readUiPreferences().language},location.origin);setError('');}
   if(message.type==='snapshot'){cache.current=message.data;if(message.state.index===indexRef.current){setState(message.state);setReady(true);setError('');}}
   if(message.type==='target'&&message.index===indexRef.current)setTarget(message.target);
   if(message.type==='hint')setHint(message.message);
   if(message.type==='error'){setError(message.message);setReady(false);}
  }
  window.addEventListener('message',receive);
  return()=>{window.removeEventListener('message',receive);const db=tourDatabaseName(token);if(db)indexedDB.deleteDatabase(db);};
 },[token]);
 useEffect(()=>{if(ready)frame.current?.contentWindow?.postMessage({token,type:'theme',theme:dark?'dark':'light'},location.origin);},[dark,ready,token]);
 function next(){
  if(welcoming||!done||!ready||indexRef.current!==index)return;
  setHint('');if(index===GUIDED_STEPS.length-1){setCompleted(true);return;}
  const nextIndex=index+1;indexRef.current=nextIndex;setIndex(nextIndex);setTarget(null);setReady(false);setState(null);command('navigate',{index:nextIndex});
 }
 function restart(){cache.current=null;indexRef.current=0;setIndex(0);setTarget(null);setCoachOpen(true);setReady(false);setState(null);setCompleted(false);setWelcoming(true);setError('');setHint('');setFrameRevision(0);setToken(`dqa-guided-tour-${crypto.randomUUID()}`);}
 return <div ref={tourRoot} className={`product-tour interactive-tour tour-journey ${!coachOpen?'tour-workspace-expanded':''} ${dark?'tour-dark':''}`}>
  <header className="tour-header"><div className="tour-header-brand"><CompanyBrandLogo whiteText/><span>AI 流程導覽</span></div><span className="tour-environment"><span/>練習環境</span><div className="tour-header-actions">
   <button type="button" onClick={openMap} aria-haspopup="dialog" aria-controls="tour-journey-map" aria-expanded={mapOpen}><TourIcon name="map"/><span>流程總覽</span></button>
   {!welcoming&&!completed&&<><button type="button" onClick={()=>setCoachOpen(value=>!value)} aria-expanded={coachOpen} aria-controls="tour-practice-guide"><TourIcon name="focus"/><span>{coachOpen?'專注操作':'顯示指引'}</span></button><button type="button" onClick={toggleFullscreen}><TourIcon name="expand"/><span>{fullscreen?'退出全螢幕':'全螢幕'}</span></button></>}
   <button type="button" onClick={toggleTheme} aria-label="切換深色或淺色模式">{dark?'淺色模式':'深色模式'}</button><button type="button" onClick={leave} className="tour-exit"><TourIcon name="close"/><span>離開導覽</span></button>
  </div></header>
  {welcoming&&<main className="tour-welcome"><section className="tour-welcome-copy"><span className="tour-eyebrow"><EnterpriseBotIcon/>互動式導覽</span><h1 ref={heading} tabIndex={-1}>從需求簽核，到報告封存。</h1><p className="tour-welcome-description">使用準備好的練習委託，親自操作簽核、排程與報告。每個環節都有清楚指引，帶你走完完整的實驗室流程。</p><div className="tour-welcome-facts"><span><TourIcon name="clock"/>約 8–12 分鐘</span><span>3 個工作入口</span><span>9 階流程</span></div>
   <div className="tour-welcome-actions"><button type="button" className="tour-primary" onClick={begin}>開始實作<TourIcon/></button><button type="button" className="tour-text-button" onClick={openMap} aria-haspopup="dialog" aria-controls="tour-journey-map" aria-expanded={mapOpen}>查看完整流程<TourIcon name="map"/></button></div>
   <div className="tour-practice-note"><TourIcon name="check"/><div><strong>放心練習，從操作中了解系統。</strong><p>導覽使用專屬練習資料，不會變更你的正式案件。</p></div></div>
  </section><section className="tour-welcome-roadmap" aria-label="導覽旅程"><div className="tour-roadmap-heading"><span>一筆委託，四段旅程</span><small>從主管簽核開始體驗</small></div><ol>{TOUR_CHAPTERS.map((item,i)=><li key={item.id}><span className="tour-chapter-icon"><TourIcon name={item.icon}/></span><div><span className="tour-roadmap-number">0{i+1}</span><h2>{item.label}</h2><p>{item.summary}</p></div></li>)}</ol><footer><span className="tour-case-dot"/><span>練習案件</span><strong>{GUIDED_CASE}</strong></footer></section></main>}
  {!welcoming&&<main className="tour-session" hidden={completed}>
   <nav className="tour-chapter-strip" aria-label="導覽旅程進度"><ol>{TOUR_CHAPTERS.map((item,i)=><li key={item.id} aria-current={i===progress.chapter?'step':undefined} data-state={i<progress.chapter?'done':i===progress.chapter?'current':'upcoming'}><span>{i<progress.chapter?<TourIcon name="check"/>:String(i+1).padStart(2,'0')}</span><strong>{item.label}</strong></li>)}</ol><div className="tour-overall-progress"><span>{progress.finished} / {progress.total}</span><div role="progressbar" aria-label="實作導覽進度" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.finished}><span style={{width:`${progress.finished/progress.total*100}%`}}/></div></div></nav>
   <div className="interactive-tour-layout"><section className="tour-live-workspace" aria-label="實際系統操作區"><div className="tour-live-bar"><span className="tour-live-system"><span/>{step.system==='request'?'電子委託系統':step.system==='lms'?'實驗室管理系統':'COLONG 實驗室'}</span><span className="tour-live-role">{step.role}</span>{!coachOpen&&<button type="button" className="tour-collapsed-next" disabled={!ready||!done} onClick={next}>{step.next}<TourIcon/></button>}</div><iframe key={`${token}:${frameRevision}`} name={token} ref={frame} src="/" title="九階導覽實際系統畫面" sandbox="allow-scripts allow-same-origin allow-downloads allow-modals"/>
    {!ready&&<div className="tour-frame-state" role={error?'alert':'status'}>{error?<><span className="tour-frame-error-icon">!</span><h2>暫時無法開啟練習工作區</h2><p>{error}</p><button type="button" className="tour-primary" onClick={reloadWorkspace}>重新載入此步驟</button></>:<><LoadingFlask/><h2>正在準備練習工作區</h2><p>稍候即可開始目前環節。</p></>}</div>}
   </section><aside id="tour-practice-guide" className="tour-coach" aria-label="AI操作指引" hidden={!coachOpen}><TourChatGuide key={`${token}:${index}`} step={step} index={index} target={target} done={done} ready={ready} hint={hint} error={error} onNext={next} onRetry={reloadWorkspace} headingRef={heading} onReturn={()=>command('navigate',{index})} onFocus={focusCurrent} onHide={()=>setCoachOpen(false)} continueButton={continueButton}/></aside></div>
   <footer className="tour-session-caption"><span><TourIcon name={chapter.icon}/>{chapter.label}</span><span>依藍色外框操作，完成後再繼續。</span></footer>
  </main>}
  {completed&&<main className="tour-completion"><span className="tour-completion-seal"><TourIcon name="check"/></span><span className="tour-eyebrow">導覽已完成</span><h1 ref={heading} tabIndex={-1}>一筆委託，完整走到結案。</h1><p>你已親自完成九階流程，從需求簽核、設備安排到報告封存。</p><div className="tour-completion-outcomes">{TOUR_CHAPTERS.map(item=><div key={item.id}><TourIcon name="check"/><span>{item.outcome}</span></div>)}</div><div className="tour-completion-case"><span>練習案件</span><strong>{GUIDED_CASE}</strong><span>11 / 11</span></div><div className="tour-completion-actions"><button type="button" className="tour-primary" onClick={leave}>返回原頁面<TourIcon/></button><button type="button" onClick={restart}><TourIcon name="restart"/>重新體驗</button><button type="button" className="tour-text-button" onClick={()=>{setCompleted(false);setCoachOpen(true);}}>查看結案文件</button></div></main>}
  <dialog id="tour-journey-map" ref={mapDialog} className="tour-roadmap-modal" aria-labelledby="tour-roadmap-title" onCancel={()=>setMapOpen(false)} onClose={()=>{setMapOpen(false);mapOpener.current?.focus();}}><header><div><span className="tour-eyebrow">導覽旅程</span><h2 id="tour-roadmap-title">一筆委託，四段旅程</h2></div><button type="button" className="tour-icon-button" aria-label="關閉流程總覽" onClick={()=>setMapOpen(false)}><TourIcon name="close"/></button></header><p>完成目前操作後，才會開啟下一個節點。</p><div className="tour-roadmap-detail">{TOUR_CHAPTERS.map((item,i)=><section key={item.id}><h3><TourIcon name={item.icon}/><span>0{i+1}</span>{item.label}</h3><ol>{item.steps.map(checkpoint=><li key={checkpoint} data-state={completed||checkpoint<index||checkpoint===index&&done?'done':!welcoming&&checkpoint===index?'current':'upcoming'}><span>{completed||checkpoint<index||checkpoint===index&&done?<TourIcon name="check"/>:String(checkpoint+1).padStart(2,'0')}</span><div><strong>{GUIDED_STEPS[checkpoint].title}</strong><small>{GUIDED_STEPS[checkpoint].role}</small></div>{!welcoming&&checkpoint===index&&!completed&&<em>目前</em>}</li>)}</ol></section>)}</div><footer>{!welcoming&&<button type="button" onClick={()=>{setMapOpen(false);restart();}}><TourIcon name="restart"/>重新開始</button>}<button type="button" className="tour-primary" onClick={()=>setMapOpen(false)}>{welcoming?'了解，準備開始':'返回目前步驟'}<TourIcon name="back"/></button></footer></dialog>
 </div>;
}
