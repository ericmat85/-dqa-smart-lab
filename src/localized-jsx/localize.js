import {translateText,currentUiLanguage} from '../i18n.mjs';
import {uiEnglishCase,uiLabelContext} from '../uiCapitalization.mjs';
import {cloneElement,isValidElement} from 'react';
const uiText=(value,label)=>uiEnglishCase(translateText(value),{language:currentUiLanguage(),source:value,label});
function nestedLabel(value){
 if(!isValidElement(value)||typeof value.type!=='string'||value.props.translate==='no'||value.props['data-business-text']||['input','select','textarea','code','pre','svg'].includes(value.type))return value;
 const next=children(value.props.children,true),source=typeof value.props.children==='string'?value.props.children:'';
 return cloneElement(value,{children:next,...(source&&uiText(source,true)!==source&&!value.props['data-i18n-source']?{'data-i18n-source':source}:{})});
}
function children(value,label=false){
 if(Array.isArray(value)){
  if(value.every(child=>typeof child==='string'||typeof child==='number')){const joined=value.join(''),translated=uiText(joined,label);if(translated!==joined)return [translated];}
  return value.map(child=>typeof child==='string'?uiText(child,label):label?nestedLabel(child):child);
 }
 return typeof value==='string'?uiText(value,label):label?nestedLabel(value):value;
}
export function localizeProps(type,props){
 if(type===Symbol.for('react.fragment')&&props&&'children'in props)return {...props,children:children(props.children)};
 if(typeof type!=='string'||!props)return props;
 const businessValue=props.translate==='no'||props['data-business-text'];
 const label=uiLabelContext(type,props);
 const next={...props};
 // Option labels can change language; their submitted values must stay unchanged.
 if(type==='option'&&props.value===undefined){if(typeof props.children==='string'||typeof props.children==='number')next.value=props.children;else if(Array.isArray(props.children)&&props.children.every(child=>typeof child==='string'||typeof child==='number'))next.value=props.children.join('');}
 for(const key of ['aria-label','title','placeholder','alt'])if(typeof next[key]==='string'&&!(businessValue&&key==='title')){next[key]=uiText(next[key],true);if(next[key]!==props[key])next['data-i18n-'+key]=props[key];}
 if('children'in next&&!businessValue){next.children=children(next.children,label);const source=Array.isArray(props.children)?props.children.filter(child=>typeof child==='string'||typeof child==='number').join(''):typeof props.children==='string'?props.children:'';if(source&&uiText(source,label)!==source)next['data-i18n-source']=source;}
 if(props.style?.fontSize!==undefined){const size=props.style.fontSize;if(typeof size==='number'||/^\d+(\.\d+)?px$/.test(size))next.style={...props.style,fontSize:`calc(${typeof size==='number'?size+'px':size} * var(--ui-font-scale,1))`};}
 return next;
}
