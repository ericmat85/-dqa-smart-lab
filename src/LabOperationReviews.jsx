import {uiLocale} from './uiPreferences.mjs';
import HelpTip from './HelpTip.jsx';
import {ReportReviewDialog} from './ReportUi.jsx';
import {decideBorrowRequest,borrowApprovalOperation} from './borrowApprovals.mjs';
import {useEffect,useRef,useState} from 'react';
import useLabSnapshot,{refreshLabSnapshot} from './useLabSnapshot.js';
import {canApproveOperationalRequest} from './demoPermissions.mjs';
import {decideLabOperation} from './labOperations.mjs';
import './LabOperationReviews.css';
function ReviewDialog({operation,currentUser,onClose}){
 const dialog=useRef(null);const [error,setError]=useState('');const snapshot=useLabSnapshot();const loanMachine=snapshot.equipment.find(m=>m.id===operation.equipmentId);const loanMaterial=snapshot.materials.find(m=>m.id===operation.materialId);
 useEffect(()=>{const element=dialog.current,before=document.activeElement;element.showModal();return()=>{element.close();before?.focus();};},[]);
 const allowed=operation.status==='待審核'&&canApproveOperationalRequest(currentUser,operation.actorId);
 function approveRequest(){try{(operation.action==='borrow'?decideBorrowRequest:decideLabOperation)({id:operation.id,actorId:currentUser.id,approve:true});refreshLabSnapshot();for(const event of ['dqa:request-updated','dqa:schedules-updated','dqa:equipment-updated'])window.dispatchEvent(new Event(event));onClose();}catch(err){setError(err.message);}}
 return <dialog ref={dialog} className="lab-operation-dialog" onCancel={onClose}><header><div><small>LMS · 第一階主管核准</small><h3>{operation.action==='borrow'?(operation.resourceType==='material'?'物料借用':'設備借用'):operation.action==='cancel'?'取消':'中斷'}申請核准｜{operation.requestId}</h3></div><button type="button" aria-label="關閉審核" onClick={onClose}>×</button></header><div className="lab-operation-dialog-body"><dl><div><dt>申請人</dt><dd>{operation.actor}</dd></div><div><dt>申請時間</dt><dd>{new Date(operation.at).toLocaleString(uiLocale(),{timeZone:'Asia/Taipei',hour12:false})}</dd></div><div><dt>申請原因</dt><dd>{operation.reason}</dd></div><div><dt>狀態</dt><dd>{operation.status==='待審核'?'待核准':operation.status==='已退回排程'?'待排程':operation.status}</dd></div></dl>{operation.action==='borrow'&&<dl><div><dt>{operation.resourceType==='material'?'借用物料':'借用設備'}</dt><dd>{operation.resourceType==='material'?`${operation.materialId} · ${loanMaterial?.name||operation.material} · ${operation.quantity} ${operation.unit||''}（目前可用 ${loanMaterial?.available??'—'}）`:`${loanMachine?`${loanMachine.id} · ${loanMachine.name} · ${loanMachine.status}`:operation.equipment} · ${operation.quantity} 台`}</dd></div><div><dt>借用期間</dt><dd>{operation.borrowDate} 至 {operation.returnDate}</dd></div><div><dt>備註</dt><dd>{operation.notes||'—'}</dd></div></dl>}{operation.signature&&<div><small>申請簽名</small><img className="lab-operation-signature" src={operation.signature} alt="申請人簽名"/></div>}{!['待審核','已退回排程'].includes(operation.status)&&<div className="template-info">審核人：{operation.reviewer} · {operation.reviewedAt}{operation.reviewComment&&<p>{operation.reviewComment}</p>}{operation.reviewSignature&&<img className="lab-operation-signature" src={operation.reviewSignature} alt="主管簽名"/>}</div>}{operation.status==='已退回排程'&&<p>已直接退回 LMS 待排程，保留原委託審查結果。</p>}{allowed?null:operation.status==='待審核'&&<HelpTip>僅未參與申請的一階主管或系統管理員可核准。</HelpTip>}{error&&<p role="alert" className="lab-operation-error">{error}</p>}</div><footer><button className="template-btn secondary" onClick={onClose}>關閉</button>{allowed&&<><button className="template-btn" onClick={approveRequest}>{operation.action==='cancel'?'核准並退回待排程':'確認核准'}</button></>}</footer></dialog>;
}
export default function LabOperationApproval({operationId,currentUser,onClose}){
 const snapshot=useLabSnapshot();const operation=operationId?.startsWith('borrow:')?snapshot.borrows.filter(row=>row.id===operationId.slice(7)).map(borrowApprovalOperation)[0]:snapshot.labOperations.find(row=>row.id===operationId);
 if(operationId?.startsWith('report:'))return <ReportReviewDialog requestId={operationId.slice(7)} currentUser={currentUser} onClose={onClose}/>;
 return operation?<ReviewDialog key={operation.id} operation={operation} currentUser={currentUser} onClose={onClose}/>:null;
}
