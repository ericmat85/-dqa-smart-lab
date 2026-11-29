const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export function validLoanCommand(c){
 if(!c||typeof c!=='object'||Array.isArray(c)||!['BORROW','RETURN'].includes(c.action)||!['equipment','material'].includes(c.kind)||!UUID.test(c.resource_id||'')||!Number.isSafeInteger(c.expected_revision)||c.expected_revision<1||typeof c.reason!=='string'||!c.reason.trim()||c.reason.length>1000||typeof c.signature_data!=='string'||c.signature_data.length>1400000||!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(c.signature_data)||c.signer_confirmed!==true)return false;
 const base=['action','kind','resource_id','expected_revision','reason','signature_data','signer_confirmed'];
 const extra=c.action==='BORROW'?['borrower_id','supervisor_id','supervisor_confirmed','quantity','return_date']:['borrow_id','borrow_revision'];
 if(Object.keys(c).some(k=>![...base,...extra].includes(k))||[...base,...extra].some(k=>!Object.hasOwn(c,k)))return false;
 if(c.action==='RETURN')return UUID.test(c.borrow_id||'')&&Number.isSafeInteger(c.borrow_revision)&&c.borrow_revision>0;
 return UUID.test(c.borrower_id||'')&&UUID.test(c.supervisor_id||'')&&c.supervisor_confirmed===true&&typeof c.quantity==='number'&&Number.isFinite(c.quantity)&&c.quantity>0&&c.quantity<=999999999&&/^\d+(?:\.\d{1,6})?$/.test(String(c.quantity))&&(c.kind!=='equipment'||c.quantity===1)&&typeof c.return_date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(c.return_date);
}
export async function handleResourceLoans({path,req,parsed,session,rpc,bodyOf,fields,ApiError,reply,markWrite}){
 if(path==='/loans/context'&&req.method==='GET'){
  if([...parsed.searchParams.keys()].some(k=>!['kind','resource_id'].includes(k))||parsed.searchParams.getAll('kind').length!==1||parsed.searchParams.getAll('resource_id').length!==1||!['equipment','material'].includes(parsed.searchParams.get('kind'))||!UUID.test(parsed.searchParams.get('resource_id')||''))throw new ApiError(422,'LOAN_FIELDS_INVALID');
  return reply(200,{data:await rpc('resource_loan_context',{p_tenant:session.tenant,p_kind:parsed.searchParams.get('kind'),p_resource:parsed.searchParams.get('resource_id')},session.access)});
 }
 if(parsed.searchParams.size)throw new ApiError(422,'QUERY_INVALID');
 const read=path.match(/^\/loans\/(result|signature)\/([a-f0-9-]{36})$/);
 if(req.method==='GET'&&read&&UUID.test(read[2])){const data=await rpc(read[1]==='result'?'resource_loan_result':'resource_loan_signature',{p_tenant:session.tenant,[read[1]==='result'?'p_operation':'p_id']:read[2]},session.access);if(!data)throw new ApiError(404,'LOAN_ACCESS_DENIED');return reply(200,{data});}
 if(req.method!=='POST'||!['/loans/prepare','/loans/execute'].includes(path))throw new ApiError(405,'METHOD_DENIED');
 const b=await bodyOf(req,1550000);fields(b,['operation_id','command']);if(!UUID.test(b.operation_id||'')||!validLoanCommand(b.command))throw new ApiError(422,'LOAN_FIELDS_INVALID');
 markWrite();return reply(200,{data:await rpc(path.endsWith('/prepare')?'prepare_resource_loan':'execute_resource_loan',{p_tenant:session.tenant,p_operation:b.operation_id,p_command:b.command},session.access)});
}
