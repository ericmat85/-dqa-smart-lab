const placeholder=/\{(\d+)\}/g;
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function compileUiTemplates(rows){
 return rows.map(([source,target])=>{
  const indices=[];let pattern='',start=0;
  for(const match of source.matchAll(placeholder)){pattern+=escape(source.slice(start,match.index))+'([\\s\\S]*?)';indices.push(match[1]);start=match.index+match[0].length;}
  pattern+=escape(source.slice(start));
  return {pattern:new RegExp('^'+pattern+'$','u'),indices,target,weight:source.replace(placeholder,'').length};
 }).sort((a,b)=>b.weight-a.weight);
}
export function matchUiTemplate(value,templates,translate){
 for(const entry of templates){const match=value.match(entry.pattern);if(!match)continue;
  const values=Object.fromEntries(entry.indices.map((key,i)=>[key,match[i+1]]));
  return entry.target.replace(placeholder,(_all,index)=>translate(values[index]??''));
 }
 return null;
}
export function composeUiText(dictionary,{keepPartial=false}={}){
 const byFirst=new Map();
 for(const [key,text] of Object.entries(dictionary)){
  if((key.match(/\p{Script=Han}/gu)||[]).length<2)continue;
  const first=key[0];if(!byFirst.has(first))byFirst.set(first,[]);byFirst.get(first).push([key,text]);
 }
 for(const rows of byFirst.values())rows.sort((a,b)=>b[0].length-a[0].length);
 return text=>{
  const chunks=[];let index=0,changed=false;
  while(index<text.length){const entry=byFirst.get(text[index])?.find(([key])=>text.startsWith(key,index));
   if(entry){chunks.push(entry[1]);index+=entry[0].length;changed=true;}else chunks.push(text[index++]);
  }
  if(!changed)return text;
  let result='';for(const chunk of chunks){if(/[A-Za-z0-9]$/.test(result)&&/^[A-Za-z0-9]/.test(chunk)&&chunk.length>1)result+=' ';result+=chunk;}
  // Unknown proper names and user-authored text stay intact, rather than partially translated.
  return !keepPartial&&/\p{Script=Han}/u.test(result)?text:result;
 };
}
