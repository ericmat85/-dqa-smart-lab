import {useEffect,useMemo,useState} from 'react';
import {businessClient,businessErrorMessage} from './businessClient.mjs';
import {uiLocale} from './uiPreferences.mjs';
import {taipeiInput} from './compoundSchedule.mjs';
import {resourceFreeTrial} from './trialResourcePolicy.mjs';
import './ResourceCalendar.css';

const DAY=86400000;
function shiftMonth(month,step){
  const date=new Date(month+'-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth()+step);
  return date.toISOString().slice(0,7);
}
function overlaps(entry,from,to){
  return Date.parse(entry.begins)<to && from<Date.parse(entry.ends);
}
function validCalendarEntry(entry){
  return entry && ['booking','fault'].includes(entry.kind) &&
    Date.parse(entry.begins)<Date.parse(entry.ends) &&
    (entry.stages==null||Array.isArray(entry.stages));
}

function useResourceMonth(requestId,kind,resourceId,month,refresh){
  const lookup=useMemo(()=>requestId&&resourceId?{
    request_id:requestId,kind,resource_id:resourceId,month:month+'-01'
  }:null,[requestId,kind,resourceId,month]);
  const [response,setResponse]=useState(null);
  useEffect(()=>{
    if(!lookup)return;
    const controller=new AbortController();
    businessClient.request('/planning/calendar',{method:'POST',body:lookup,signal:controller.signal})
      .then(({data})=>{
        if(!Array.isArray(data)||!data.every(validCalendarEntry))throw Error();
        if(!controller.signal.aborted)setResponse({lookup,refresh,entries:data});
      }).catch(error=>{
        if(!controller.signal.aborted)setResponse({lookup,refresh,error:businessErrorMessage(error)});
      });
    return ()=>controller.abort();
  },[lookup,refresh]);
  return response?.lookup===lookup&&response?.refresh===refresh?response:null;
}

export default function ResourceCalendar({editing,form,equipment,accounts,planningPreview}){
  const en=uiLocale()==='en-US',t=(zh,english)=>en?english:zh;
  const free=resourceFreeTrial(editing),virtual=editing.executionKind==='VIRTUAL';
  const [tab,setTab]=useState(free?'person':'equipment'),kind=free?'person':tab;
  const [preferred,setPreferred]=useState(''),[refresh,setRefresh]=useState(0);
  const machines=new Set([form.equipmentId,...(form.equipmentIds||[]),...(form.compound?.stageEquipmentIds||[])]);
  const resources=kind==='equipment'?equipment.filter(m=>machines.has(m.id)).map(m=>({id:m.databaseId,name:m.name})):accounts.filter(a=>a.id===form.ownerId);
  const resource=resources.find(r=>r.id===preferred)||resources[0];
  const [openedOn]=useState(()=>taipeiInput(new Date().toISOString()).slice(0,10));
  const anchor=form.compound?.startLocal?.slice(0,10)||form.time||openedOn;
  const [selection,setSelection]=useState({anchor,date:anchor});
  if(selection.anchor!==anchor)setSelection({anchor,date:anchor});
  const date=selection.date,month=date.slice(0,7);
  const setDate=date=>setSelection({anchor,date});
  const result=useResourceMonth(editing.requestDatabaseId,kind,resource?.id,month,refresh);
  const entries=result?.entries;
  const first=new Date(month+'-01T00:00:00Z'),offset=(first.getUTCDay()+6)%7;
  const days=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  const plan=planningPreview?.ready?planningPreview.plan:null;
  const start=plan?.reserve_from||((form.time||form.compound?.startLocal?.slice(0,10))+'T00:00:00+08:00');
  // A rejected preview has no calculated end. Highlight only the selected start day.
  const end=plan?.reserve_until?Date.parse(plan.reserve_until):
    !editing.compoundStages?.length&&form.end?Date.parse(form.end+'T00:00:00+08:00')+DAY:Date.parse(start)+DAY;
  const dayStart=Date.parse(date+'T00:00:00+08:00');
  const clock=new Intl.DateTimeFormat(uiLocale(),{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Taipei',hourCycle:'h23'});
  const selected=entries?.filter(e=>overlaps(e,dayStart,dayStart+DAY))||[];
  const pieces=(plan?.segments||[]).filter(s=>s.label&&(kind==='person'||s.equipment_id===resource?.id)&&Date.parse(s.starts_at)<dayStart+DAY&&dayStart<Date.parse(s.ends_at));
  return <aside className="reservation-calendar" aria-label={t('排程日曆','Schedule calendar')}>
    <header><h4>{t('排程日曆','Schedule calendar')}</h4><small>{t('台北時間','Taipei time')}</small></header>
    <div className="reservation-tabs">{[['equipment',t('設備','Equipment')],['person',t('人員','Personnel')]].map(([id,label])=>
      <button type="button" key={id} disabled={id==='equipment'&&free} aria-pressed={kind===id} onClick={()=>setTab(id)}>{label}</button>)}</div>
    {resources.length>1?<select aria-label={t('查看設備','View equipment')} value={resource.id} onChange={e=>setPreferred(e.target.value)}>{resources.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>:<p className="reservation-name">{resource?.name||(kind==='person'?t('請先選擇執行人','Select an operator'):t('請先選擇設備','Select equipment'))}</p>}
    <nav aria-label={t('日曆月份','Calendar month')}><button type="button" aria-label={t('上個月','Previous month')} onClick={()=>setDate(shiftMonth(month,-1)+'-01')}>‹</button>
      <strong>{first.toLocaleDateString(uiLocale(),{year:'numeric',month:'long',timeZone:'UTC'})}</strong>
      <button type="button" aria-label={t('下個月','Next month')} onClick={()=>setDate(shiftMonth(month,1)+'-01')}>›</button></nav>
    <div className="reservation-grid">
      {(en?['M','T','W','T','F','S','S']:Array.from('一二三四五六日')).map((w,i)=><small key={i}>{w}</small>)}
      {Array.from({length:offset},(_,i)=><span key={'pad'+i}/>)}
      {Array.from({length:days},(_,i)=>{
        const iso=month+'-'+String(i+1).padStart(2,'0'),from=Date.parse(iso+'T00:00:00+08:00');
        const proposed=Date.parse(start)<from+DAY&&from<end;
        const busy=entries?.some(e=>overlaps(e,from,from+DAY));
        const conflict=proposed&&!virtual&&entries?.some(e=>overlaps(e,Math.max(from,Date.parse(start)),Math.min(from+DAY,end)));
        const state=conflict?'conflict':busy?'busy':proposed?'proposed':'';
        const label=state==='conflict'?t('時段重疊','Overlap'):state==='busy'?t('已占用','Occupied'):state==='proposed'?t('本次時段','Proposed'):'';
        return <button type="button" key={iso} className={'day '+state} aria-label={[iso,label].filter(Boolean).join(' ')} aria-pressed={date===iso} onClick={()=>setDate(iso)}>{i+1}</button>;
      })}
    </div>
    <div className="reservation-legend"><span>{t('本次時段','Proposed')}</span><span>{t('已占用','Occupied')}</span><span>{t('時段重疊','Overlap')}</span></div>
    {planningPreview?.code==='PLANNING_RESOURCE_CONFLICT'&&<p className="reservation-conflict-note">{t('排程核對發現資源衝突，請查看各設備與執行人的占用時段。','The planner found a conflict. Check each device and the operator’s bookings.')}</p>}
    {!plan&&!form.end&&Number.isFinite(end)&&<small>{t('完成日待排程核對，目前標示所選起日。','Only the selected start day is highlighted until the planner calculates the end date.')}</small>}
    {virtual&&<small>{t('虛擬試驗不占用實體資源。','Simulations do not reserve resources.')}</small>}
    {editing.compoundStages?.length>0&&<small>{t('月曆依實際保留區間標示占用，包括階段之間仍保留的時段。','Occupancy includes time held between stages.')}</small>}
    {resource&&<section className="reservation-agenda" aria-live="polite"><header><strong>{date}</strong><button type="button" onClick={()=>setRefresh(n=>n+1)}>{t('重新整理','Refresh')}</button></header>
      {result?.error?<p role="alert">{result.error}</p>:!entries?<p>{t('正在讀取預約…','Loading bookings…')}</p>:<>
        {!selected.length&&<p>{t('當日沒有已登記的占用。','No recorded occupancy on this day.')}</p>}
        {selected.map((e,i)=><article key={i}><strong>{e.kind==='fault'?t('設備故障','Equipment fault'):e.reference||t('已保留時段','Reserved')}</strong>
          <small>{Date.parse(e.begins)<=dayStart&&Date.parse(e.ends)>=dayStart+DAY?t('全天','All day'):
            clock.format(Math.max(dayStart,Date.parse(e.begins)))+' – '+(Date.parse(e.ends)>=dayStart+DAY?'24:00':clock.format(Date.parse(e.ends)))}</small>
          {e.project&&<small>{e.project} · #{e.item}</small>}
          {e.stages?.filter(s=>Date.parse(s.start)<dayStart+DAY&&dayStart<Date.parse(s.end)).map((s,j)=><small key={j}>{s.label}</small>)}
        </article>)}
        {pieces.map((s,i)=><small key={i}>{t('本次階段','Proposed stage')} · {s.label}</small>)}
      </>}
    </section>}
  </aside>;
}
