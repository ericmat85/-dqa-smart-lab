import {ENGLISH_UI} from './uiEnglishDictionary.mjs';
import {composeUiText} from './uiTranslationTemplates.mjs';
const english=composeUiText(ENGLISH_UI,{keepPartial:true});
export function includesLocalized(value,query){
 const source=String(value??''),needle=String(query??'').trim().toLowerCase();
 if(!needle)return true;
 const corpus=/\p{Script=Han}/u.test(source)?source+' '+english(source):source;
 return corpus.toLowerCase().includes(needle);
}
