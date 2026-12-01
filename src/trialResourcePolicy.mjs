import {isManualTrialProfile} from './trialTypes.mjs';
import {findTrialDefinition} from './trialCatalogStore.mjs';
// Display policy only. The native planner independently resolves the catalog policy.
export function trialResourceMode(row={}) {
 if(row.outsourced===true||row.priority==='委外')return 'OUTSOURCED';
 if(['NONE','OUTSOURCED','REQUIRED'].includes(row.equipmentMode))return row.equipmentMode;
 let trial;try{trial=findTrialDefinition(row.title||row.testItems?.[0]);}catch{}
 if(trial?.trialType==='OUTSOURCED'||trial?.profileId==='EMC')return 'OUTSOURCED';
 return isManualTrialProfile(trial?.profileId)?'NONE':'REQUIRED';
}
export const resourceFreeTrial=row=>trialResourceMode(row)!=='REQUIRED';
export const trialResourceLabel=row=>trialResourceMode(row)==='NONE'?'人工操作，不需要設備':'委外設備';
