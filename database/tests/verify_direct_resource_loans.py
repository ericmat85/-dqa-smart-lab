"""Signed handovers, stock integrity and authorization on synthetic local PostgreSQL only."""
import argparse,json,subprocess,unittest,concurrent.futures,datetime,uuid
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--state',required=True);p.add_argument('--result',required=True);a=p.parse_args();s=json.loads(Path(a.state).read_text());assert s['network']=='none' and not s['published_ports'] and s['container'].startswith('dqa-business-local-')
cmd=['docker','--host=unix:///var/run/docker.sock','exec','-i',s['container'],'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U',s['owner'],'-d',s['database']]
T='a0000000-0000-0000-0000-000000000001';TB='b0000000-0000-0000-0000-000000000001';U='10000000-0000-0000-0000-000000000001';M1='a2000000-0000-0000-0000-000000000001';M2='a2000000-0000-0000-0000-000000000002';M3='a2000000-0000-0000-0000-000000000003';EQ='a4000000-0000-0000-0000-000000000001';MAT='a5000000-0000-0000-0000-000000000001';OP='dd720000-0000-4000-8000-000000000001';OP2='dd720000-0000-4000-8000-000000000002';OP3='dd720000-0000-4000-8000-000000000003'
SIG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aCKsAAAAASUVORK5CYII='
DUE=(datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).date()+datetime.timedelta(days=1)).isoformat()
def lit(v):return "'"+json.dumps(v,ensure_ascii=False).replace("'","''")+"'::jsonb"
def auth(u=U):return f"SET LOCAL request.jwt.claim.sub='{u}';SET LOCAL ROLE authenticated;"
def borrow(kind='equipment',**kw):
 c={'action':'BORROW','kind':kind,'resource_id':EQ if kind=='equipment' else MAT,'expected_revision':1,'reason':'Synthetic signed handover','signature_data':SIG,'signer_confirmed':True,'borrower_id':M2,'supervisor_id':M1,'supervisor_confirmed':True,'quantity':1 if kind=='equipment' else 2,'return_date':DUE};c.update(kw);return c

def returned(kind='equipment',**kw):
 c={'action':'RETURN','kind':kind,'resource_id':EQ if kind=='equipment' else MAT,'expected_revision':2,'reason':'Synthetic intact return','signature_data':SIG,'signer_confirmed':True,'borrow_id':OP,'borrow_revision':1};c.update(kw);return c

def save(c,op=OP,t=T):return f"SELECT dqa_business.prepare_resource_loan('{t}','{op}',{lit(c)});SELECT dqa_business.execute_resource_loan('{t}','{op}',{lit(c)});"
def run(sql,commit=False):return subprocess.run(cmd,input='BEGIN;'+sql+('COMMIT;' if commit else 'ROLLBACK;'),text=True,capture_output=True)
class Tests(unittest.TestCase):
 def ok(self,sql,expected):
  r=run(sql);self.assertEqual(r.returncode,0,r.stderr);self.assertEqual(r.stdout.strip().splitlines()[-1],expected)
 def deny(self,sql,code):
  r=run(sql);self.assertNotEqual(r.returncode,0);self.assertIn(code,r.stderr)
 def test_equipment_handover_and_signed_return(self):self.ok(auth()+save(borrow())+save(returned(),OP2)+f"RESET ROLE;SELECT (SELECT operational_status FROM dqa_business.equipment WHERE id='{EQ}'),(SELECT status FROM dqa_business.borrows WHERE id='{OP}'),count(*),count(DISTINCT phase) FROM dqa_business.resource_loan_events WHERE borrow_id='{OP}';",'IDLE|RETURNED|2|2')
 def test_material_changes_only_available_stock_with_two_ledger_entries(self):self.ok(auth()+save(borrow('material'))+save(returned('material'),OP2)+f"RESET ROLE;SELECT (SELECT total_quantity FROM dqa_business.materials WHERE id='{MAT}'),(SELECT available_quantity FROM dqa_business.materials WHERE id='{MAT}'),count(*),sum(available_delta) FROM dqa_business.material_transactions WHERE borrow_id='{OP}';",'5.000000|5.000000|2|0.000000')
 def test_existing_activity_timeline_records_both_handovers_once(self):self.ok(auth()+save(borrow())+save(returned(),OP2)+save(returned(),OP2)+f"RESET ROLE;SELECT count(*),count(DISTINCT operation_id) FROM dqa_business.resource_events WHERE resource_id='{EQ}' AND detail->>'loan_phase' IN('BORROW','RETURN');",'2|2')
 def test_replay_borrow_does_not_deduct_twice(self):self.ok(auth()+save(borrow('material'))+save(borrow('material'))+f"RESET ROLE;SELECT (SELECT available_quantity FROM dqa_business.materials WHERE id='{MAT}'),count(*) FROM dqa_business.resource_loan_events WHERE borrow_id='{OP}';",'3.000000|1')
 def test_replay_return_does_not_restore_twice(self):self.ok(auth()+save(borrow('material'))+save(returned('material'),OP2)+save(returned('material'),OP2)+f"RESET ROLE;SELECT (SELECT available_quantity FROM dqa_business.materials WHERE id='{MAT}'),count(*) FROM dqa_business.resource_loan_events WHERE borrow_id='{OP}';",'5.000000|2')
 def test_different_operation_cannot_return_twice(self):self.deny(auth()+save(borrow('material'))+save(returned('material'),OP2)+save(returned('material',expected_revision=3,borrow_revision=2),OP3),'LOAN_RETURN_CONFLICT')
 def test_multiple_material_borrowers_and_independent_full_returns(self):self.ok(auth()+save(borrow('material'))+save(borrow('material',expected_revision=2,borrower_id=M3),OP2)+save(returned('material',expected_revision=3),OP3)+f"RESET ROLE;SELECT available_quantity,total_quantity FROM dqa_business.materials WHERE id='{MAT}';",'3.000000|5.000000')
 def stock(self,mode,quantity):
  c={'kind':'material','action':'stock','id':MAT,'expected_revision':2,'data':{'mode':mode,'quantity':quantity,'reason':'Synthetic ordinary stock movement'}};return f"SELECT dqa_business.prepare_resource_operation('{T}','{OP3}',{lit(c)});SELECT dqa_business.execute_resource_operation('{T}','{OP3}',{lit(c)});"
 def test_receiving_stock_during_signed_loan_preserves_hold(self):self.ok(auth()+save(borrow('material'))+self.stock('RECEIVE',5)+save(returned('material',expected_revision=3),OP2)+f"RESET ROLE;SELECT total_quantity,available_quantity FROM dqa_business.materials WHERE id='{MAT}';",'10.000000|10.000000')
 def test_issuing_free_stock_keeps_loan_and_return_valid(self):self.ok(auth()+save(borrow('material'))+self.stock('ISSUE',3)+save(returned('material',expected_revision=3),OP2)+f"RESET ROLE;SELECT total_quantity,available_quantity,status FROM dqa_business.materials WHERE id='{MAT}';",'2.000000|2.000000|AVAILABLE')
 def test_insufficient_stock_rejected(self):self.deny(auth()+save(borrow('material',quantity=6)),'LOAN_STOCK_INSUFFICIENT')
 def test_signature_required_at_both_ends(self):
  self.deny(auth()+save(borrow(signature_data='')),'LOAN_SIGNATURE_REQUIRED');self.deny(auth()+save(borrow())+save(returned(signature_data=''),OP2),'LOAN_SIGNATURE_REQUIRED')
 def test_invalid_image_rejected(self):self.deny(auth()+save(borrow(signature_data='data:image/png;base64,'+'a'*80)),'LOAN_SIGNATURE_REQUIRED')
 def test_signer_acknowledgement_required(self):self.deny(auth()+save(borrow(signer_confirmed=False)),'LOAN_SIGNATURE_REQUIRED')
 def test_supervisor_confirmation_required(self):self.deny(auth()+save(borrow(supervisor_confirmed=False)),'LOAN_FIELDS_INVALID')
 def test_wrong_level_supervisor_rejected(self):self.deny(auth()+save(borrow(supervisor_id=M2)),'LOAN_SUPERVISOR_REQUIRED')
 def test_disabled_borrower_rejected(self):self.deny(f"UPDATE dqa_business.memberships SET enabled=false WHERE id='{M2}';"+auth()+save(borrow()),'LOAN_BORROWER_INVALID')
 def test_cross_workspace_borrower_rejected(self):self.deny(auth()+save(borrow(borrower_id='b2000000-0000-0000-0000-000000000001')),'LOAN_BORROWER_INVALID')
 def test_past_or_invalid_date_rejected(self):
  for d in ['2020-01-01','2026-02-30','infinity']:self.deny(auth()+save(borrow(return_date=d)),'LOAN_DATE_INVALID')
 def test_equipment_busy_states_rejected(self):
  for state in ['IN_USE','MAINTENANCE','CALIBRATION','PAUSED','ON_LOAN']:self.deny(f"UPDATE dqa_business.equipment SET operational_status='{state}' WHERE id='{EQ}';"+auth()+save(borrow(expected_revision=2)),'LOAN_RESOURCE_UNAVAILABLE')
 def test_retired_resource_rejected(self):self.deny(f"UPDATE dqa_business.equipment SET deleted_at=clock_timestamp() WHERE id='{EQ}';"+auth()+save(borrow(expected_revision=2)),'REVISION_CONFLICT')
 def test_stale_revision_rejected(self):self.deny(auth()+save(borrow(expected_revision=2)),'REVISION_CONFLICT')
 def test_equipment_quantity_must_be_one(self):self.deny(auth()+save(borrow(quantity=2)),'LOAN_FIELDS_INVALID')
 def test_too_many_decimals_rejected(self):self.deny(auth()+save(borrow('material',quantity=0.1234567)),'LOAN_FIELDS_INVALID')
 def test_return_cannot_target_another_resource(self):self.deny(auth()+save(borrow())+save(returned('material',expected_revision=1),OP2),'LOAN_RETURN_CONFLICT')
 def test_future_real_allocation_blocks_borrow(self):self.deny(auth()+save(borrow(return_date='2027-01-05')),'LOAN_SCHEDULE_CONFLICT')
 def test_readonly_actor_cannot_operate(self):self.deny(auth('10000000-0000-0000-0000-000000000002')+save(borrow()),'LOAN_ACCESS_DENIED')
 def test_cross_tenant_actor_cannot_operate(self):self.deny(auth('20000000-0000-0000-0000-000000000001')+save(borrow()),'LOAN_ACCESS_DENIED')
 def test_lab_operator_can_record_without_gaining_edit_rights(self):self.ok("UPDATE dqa_business.roles SET systems='{lab}',permissions=array_append(permissions,'lab.execute') WHERE code='test-lab' AND tenant_id='"+T+"';"+auth('10000000-0000-0000-0000-000000000003')+save(borrow())+f"SELECT dqa_private.can('{T}','equipment.manage'),dqa_business.resource_loan_result('{T}','{OP}')->>'state';",'f|SAVED')
 def test_material_manager_can_record(self):self.ok("UPDATE dqa_business.roles SET systems='{lms}',permissions=array_append(permissions,'materials.manage') WHERE code='test-lab' AND tenant_id='"+T+"';"+auth('10000000-0000-0000-0000-000000000003')+save(borrow('material'))+f"SELECT dqa_business.resource_loan_result('{T}','{OP}')->>'state';",'SAVED')
 def test_signatures_are_immutable(self):self.deny(auth()+save(borrow())+"RESET ROLE;UPDATE dqa_business.resource_loan_events SET reason='tamper';",'APPEND_ONLY_RECORD')
 def test_context_omits_signature_bytes(self):self.ok(auth()+save(borrow())+f"SELECT position('data:image' in dqa_business.resource_loan_context('{T}','equipment','{EQ}')::text),dqa_business.resource_loan_context('{T}','equipment','{EQ}')->>'can_manage';",'0|true')
 def test_other_member_cannot_read_signature(self):self.ok(auth()+save(borrow())+f"RESET ROLE;SELECT set_config('test.loan.image',(SELECT id::text FROM dqa_business.resource_loan_events WHERE borrow_id='{OP}'),true);"+auth('10000000-0000-0000-0000-000000000003')+f"SELECT dqa_business.resource_loan_signature('{T}',current_setting('test.loan.image')::uuid) IS NULL;",'t')
 def test_borrower_can_read_own_signature(self):self.ok(auth()+save(borrow())+f"RESET ROLE;SELECT set_config('test.loan.image',(SELECT id::text FROM dqa_business.resource_loan_events WHERE borrow_id='{OP}'),true);"+auth('10000000-0000-0000-0000-000000000002')+f"SELECT dqa_business.resource_loan_signature('{T}',current_setting('test.loan.image')::uuid)->>'phase';",'BORROW')
 def test_private_operations_not_writable(self):self.deny(auth()+f"INSERT INTO dqa_private.resource_loan_operations(tenant_id,id,actor_id,fingerprint)VALUES('{T}','{OP}','{U}','fake');",'permission denied')
 def test_direct_borrow_write_stays_denied(self):self.deny(auth()+f"INSERT INTO dqa_business.borrows(tenant_id,legacy_id,borrower_member_id,equipment_id,quantity,status)VALUES('{T}','FORGED','{M1}','{EQ}',1,'APPROVED');",'permission denied')
 def test_resource_status_cannot_bypass_return_signature(self):
  c={'kind':'equipment','action':'status','id':EQ,'expected_revision':2,'data':{'status':'IDLE','reason':'Unsigned return bypass'}};self.deny(auth()+save(borrow())+f"SELECT dqa_business.prepare_resource_operation('{T}','{OP2}',{lit(c)});SELECT dqa_business.execute_resource_operation('{T}','{OP2}',{lit(c)});",'RESOURCE_RESERVED')
 def test_expired_operation_has_no_stock_effect(self):self.ok(auth()+f"SELECT dqa_business.prepare_resource_loan('{T}','{OP}',{lit(borrow('material'))});RESET ROLE;UPDATE dqa_private.resource_loan_operations SET expires_at=clock_timestamp()-interval '1 second';"+auth()+f"SELECT dqa_business.resource_loan_result('{T}','{OP}')->>'state';",'EXPIRED')
 def test_outcome_lookup_is_actor_scoped(self):self.ok(auth()+save(borrow())+auth('10000000-0000-0000-0000-000000000002')+f"SELECT dqa_business.resource_loan_result('{T}','{OP}')->>'state';",'NOT_FOUND')
 def test_concurrent_borrowers_cannot_overdraw(self):
  race=str(uuid.uuid4());setup=run(f"INSERT INTO dqa_business.materials(id,tenant_id,legacy_id,name,category,unit,total_quantity,available_quantity)VALUES('{race}','{T}','MAT-LOAN-RACE-{race[:8]}','Synthetic race','Tool','件',5,5);",True);self.assertEqual(setup.returncode,0,setup.stderr)
  def attempt(n):return run(auth()+save(borrow('material',resource_id=race,quantity=4),str(uuid.uuid4())),True)
  with concurrent.futures.ThreadPoolExecutor(2)as pool:rows=list(pool.map(attempt,[301,302]))
  self.assertEqual(sum(x.returncode==0 for x in rows),1,[x.stderr for x in rows]);self.ok(f"SELECT available_quantity,total_quantity FROM dqa_business.materials WHERE id='{race}';",'1.000000|5.000000')
if __name__=='__main__':
 result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests));Path(a.result).write_text(json.dumps({'tests':result.testsRun,'failures':len(result.failures),'errors':len(result.errors),'passed':result.wasSuccessful(),'scope':'synthetic local only'},indent=2));raise SystemExit(not result.wasSuccessful())
