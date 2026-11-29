import {ENGLISH_UI} from './uiEnglishDictionary.mjs';
import {englishTitleCase,shortEnglishLabel} from './englishCapitalization.mjs';
const knownLabels=new Set(Object.entries(ENGLISH_UI).filter(([source,target])=>shortEnglishLabel(source,target)).map(([,target])=>target.trim()));
const labelTags=new Set(['h1','h2','h3','h4','h5','h6','button','label','legend','th','dt','summary','a']);
const labelRoles=new Set(['tab','button','menuitem','columnheader','rowheader','heading']);
export function uiLabelContext(type,props){return labelTags.has(type)||labelRoles.has(props?.role)||/(?:^|[-_\s])(?:title|heading|label|eyebrow|badge|pill|tab|nav|menu|metric|caption)(?:$|[-_\s])/.test(props?.className||'');}
export function uiEnglishCase(value,{language,source=value,label=false}={}){
 if(language!=='en'||typeof value!=='string')return value;
 return shortEnglishLabel(source,value)&&(label||knownLabels.has(value.trim()))?englishTitleCase(value):value;
}
