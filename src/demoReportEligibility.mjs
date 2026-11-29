import {isVirtualRequest} from './requestExecutionKind.mjs';

export function canGenerateDemoReport(member,executorId){
 return !!(member?.id&&member.systems?.includes('lab')&&member.pages?.includes('requests')&&(member.is_admin||member.permissions?.includes('reports.submit'))&&(member.is_admin||executorId===member.id));
}
export function demoReportChoices(rows,member){
 return (rows||[]).filter(row=>row.businessDatabase&&row.status==='已完成').map(row=>({row,reason:!isVirtualRequest(row)?'REAL_REQUEST':!canGenerateDemoReport(member,row.executorId)?'ACCESS_DENIED':null}));
}
