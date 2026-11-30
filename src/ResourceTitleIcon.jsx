import './ResourceIconEditor.css';
import {useState} from 'react';
import ResourceCategoryIcon from './ResourceCategoryIcon.jsx';
import {RESOURCE_ICON_PRESETS,resourceIconImageValid} from './resourceIcons.mjs';

export default function ResourceTitleIcon({row,kind}){
 const [failed,setFailed]=useState('');
 const image=row.iconPreset==='upload'&&row.iconImage!==failed&&resourceIconImageValid(row.iconImage);
 if(image)return <img className="resource-title-image" src={row.iconImage} alt="" onError={()=>setFailed(row.iconImage)}/>;
 const preset=RESOURCE_ICON_PRESETS[kind]?.some(([id])=>id===row.iconPreset)?row.iconPreset:undefined;
 return <ResourceCategoryIcon name={row.category} kind={kind==='material'?'物料':'設備'} icon={preset}/>;
}
