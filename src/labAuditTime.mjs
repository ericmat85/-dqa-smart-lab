// Read authoritative instants first; retain legacy display strings without guessing their time zone.
export function labAuditTime(event={}){
 const values=[event.at,event.createdAt,event.created_at,event.time];
 for(const value of values){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(value))continue;
  const instant=new Date(value);if(!Number.isFinite(instant.getTime()))continue;
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(instant);
  const p=key=>parts.find(part=>part.type===key).value;
  return `${p('year')}/${p('month')}/${p('day')} ${p('hour')}:${p('minute')}:${p('second')}`;
 }
 const legacy=event.time;
 return typeof legacy==='string'&&/^\d{1,4}[/-]\d{1,2}[/-]\d{1,4}[,\s]+(?:上午|下午|AM|PM)?\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM))?$/i.test(legacy.trim())?legacy:'未提供時間';
}
