import {isCalendarDate,getRequestDate as loanToday} from './requestDate.mjs';
export {loanToday};
export const LOAN_STATUSES=['借用','歸還'];
export const emptyLoanForm=()=>({borrower_id:'',supervisor_id:'',supervisor_confirmed:false,return_date:'',quantity:'1',signature_data:'',signer_confirmed:false,borrow_id:''});
export function canRecordLoan(identity,kind){const m=identity?.member;if(!m)return false;return m.is_admin===true||(m.systems||[]).some(s=>s==='lms'||s==='lab')&&(m.review_level===1||(m.permissions||[]).includes(kind==='material'?'materials.manage':'equipment.manage')||(m.permissions||[]).includes('lab.execute'));}
export function loanCommand(kind,row,mode,form,reason,context){
 if(!row?.databaseId||!context?.can_manage)throw Error('目前無法辦理借用或歸還，請重新讀取。');
 const base={action:mode==='借用'?'BORROW':'RETURN',kind,resource_id:row.databaseId,expected_revision:context.resource.revision,reason:reason.trim(),signature_data:form.signature_data,signer_confirmed:form.signer_confirmed};
 if(mode==='借用')return {...base,borrower_id:form.borrower_id,supervisor_id:form.supervisor_id,supervisor_confirmed:form.supervisor_confirmed,return_date:form.return_date,quantity:kind==='equipment'?1:Number(form.quantity)};
 const loan=context.loans.find(l=>l.id===form.borrow_id&&['APPROVED','ON_LOAN'].includes(l.status));if(!loan)throw Error('請選擇尚未歸還的借用紀錄。');return {...base,borrow_id:loan.id,borrow_revision:loan.revision};
}
export function loanFormReady(kind,mode,form,context){
 if(!context?.can_manage||!form.signature_data||!form.signer_confirmed)return false;
 if(mode==='歸還')return context.loans.some(l=>l.id===form.borrow_id&&['APPROVED','ON_LOAN'].includes(l.status));
 return !!form.borrower_id&&!!form.supervisor_id&&form.supervisor_confirmed&&isCalendarDate(form.return_date)&&form.return_date>=loanToday()&&(kind==='equipment'?context.resource.status==='IDLE':context.resource.status==='AVAILABLE'&&Number(form.quantity)>0&&Number(form.quantity)<=context.resource.available);
}
