import {SPEC_PARAMETER_TYPES} from './specificationParameters.mjs';
const minor=new Set('a an the and or nor but as at by for in of on to via with vs from into per'.split(' '));
const baseUnits=['mm','cm','m','km','nm','µm','μm','kg','g','mg','s','ms','ns','h','min','rpm','ppm','mm/min','m/s²','g/m³','kPa','MPa','kN','kHz','MHz','mV','kV','mA','µA','μA','mW','°C','°F','%RH','Hz','V','A','N','W','Ω','pH'];
let previousTypes,units;
function technicalUnits(){if(previousTypes!==SPEC_PARAMETER_TYPES){previousTypes=SPEC_PARAMETER_TYPES;units=new Set([...baseUnits,...SPEC_PARAMETER_TYPES.flatMap(row=>row.units)]);}return units;}
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const word=/[\p{L}][\p{L}\p{M}\p{N}'’]*(?:[-/._][\p{L}\p{M}\p{N}'’]+)*/gu;
// Presentation only: do not rewrite stored translations, identifiers or files.
export function englishTitleCase(value,{protectedTerms=[]}={}){
 if(typeof value!=='string'||/\p{Script=Han}/u.test(value))return value;
 if(/\.(?:xlsx?|csv|pdf|json|xml|png|jpe?g|webp|svg|docx?|pptx?|mjs|jsx?|sql)\s*$/i.test(value))return value;
 const protectedRanges=[];
 const filenamePrefix=value.match(/^[^|｜\n]+?\.(?:xlsx?|csv|pdf|json|xml|png|jpe?g|webp|svg|docx?|pptx?)(?=[|｜])/i);if(filenamePrefix)protectedRanges.push([0,filenamePrefix[0].length]);
 for(const match of value.matchAll(/https?:\/\/\S+|www\.\S+|[\w.+-]+@[\w.-]+\.[A-Za-z]+|\b[\w.-]+\.(?:xlsx?|csv|pdf|json|xml|png|jpe?g|webp|svg|docx?|pptx?|mjs|jsx?|sql)\b/gi))protectedRanges.push([match.index,match.index+match[0].length]);
 for(const term of protectedTerms.filter(v=>typeof v==='string'&&v))for(const match of value.matchAll(new RegExp('(?<![\\p{L}\\p{N}])'+escape(term)+'(?![\\p{L}\\p{N}])','gu')))protectedRanges.push([match.index,match.index+term.length]);
 const matches=[...value.matchAll(word)],knownUnits=technicalUnits();
 return value.replace(word,(token,offset)=>{
  if(protectedRanges.some(([start,end])=>offset<end&&offset+token.length>start)||knownUnits.has(token)||/\d|_|\./.test(token)||/^(?:REQ|EQ|MAT|TRIAL|SKU|SN|LOT|PART|PRJ)-/i.test(token))return token;
  const index=matches.findIndex(m=>m.index===offset),first=index===0,last=index===matches.length-1;
  const parts=token.split('-');
  return parts.map((part,partIndex)=>{
   if(knownUnits.has(part)||part===part.toUpperCase()||/[A-Z].*[A-Z]|[a-z].*[A-Z]/.test(part))return part;
   if(minor.has(part.toLowerCase())&&!(first&&partIndex===0)&&!(last&&partIndex===parts.length-1))return part.toLowerCase();
   return part[0].toLocaleUpperCase('en-US')+part.slice(1);
  }).join('-');
 });
}
export function shortEnglishLabel(source,target=source){
 return typeof target==='string'&&/[A-Za-z]/.test(target)&&!/[\p{Script=Han}\n]/u.test(target)&&!/[.!?。！？；]$/.test(target.trim().replace(/…$|\.{3}$/,''))&&target.split(/\s+/).length<=14&&String(source).length<=100&&!/[。！？；\n]/.test(source);
}
export const BUSINESS_NOUN_FIELDS=new Set(['name','category','title','project','location']);
export function businessNounCase(value,field,{language='en',protectedTerms=[]}={}){
 return language==='en'&&BUSINESS_NOUN_FIELDS.has(field)?englishTitleCase(value,{protectedTerms}):value;
}
