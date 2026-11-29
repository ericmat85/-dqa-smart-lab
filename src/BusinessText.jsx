import useUiPreferences from './useUiPreferences.js';
import {businessSource,businessText,businessDisplayText} from './businessText.mjs';
export default function BusinessText({kind,row,field,source,language:preferredLanguage}){
 const ui=useUiPreferences(),language=preferredLanguage||ui.language,original=source??businessSource(kind,row,field),translated=businessText(kind,row,field,{source:original,language});
 const display=businessDisplayText(kind,row,field,{source:original,language});
 return <span translate="no" data-business-text="true" data-translation-state={translated===original?'original':'translated'} title={display!==original?original:undefined}>{display}</span>;
}
