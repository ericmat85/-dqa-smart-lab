import {GUIDED_STEPS} from './guidedTourSteps.mjs';
export const TOUR_CHAPTERS=[
 {id:'review',label:'需求簽核',summary:'確認需求，完成各階主管審查。',outcome:'委託需求已確認',icon:'request',steps:[0,1,2]},
 {id:'plan',label:'資源安排',summary:'選擇設備、執行人與試驗日期。',outcome:'設備與人員已安排',icon:'calendar',steps:[3]},
 {id:'execute',label:'試驗與報告',summary:'接收試驗，查看設備並提交報告。',outcome:'試驗與報告已完成',icon:'flask',steps:[4,5,6]},
 {id:'archive',label:'審核封存',summary:'完成報告複核、查閱與文件封存。',outcome:'報告與結案文件已封存',icon:'archive',steps:[7,8,9,10]},
];
export const tourChapterIndex=index=>Math.max(0,TOUR_CHAPTERS.findIndex(chapter=>chapter.steps.includes(index)));
export function tourProgress(index,done,completed=false){return {total:GUIDED_STEPS.length,finished:completed?GUIDED_STEPS.length:Math.max(0,Math.min(GUIDED_STEPS.length,index+(done?1:0))),chapter:tourChapterIndex(index)};}
export function tourCommand(instruction){return String(instruction||'').match(/\/(?:demo fill in manager|create a demo report|demo accelerator)(?![a-z])/i)?.[0]||'';}
