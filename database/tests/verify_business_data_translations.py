"""Synthetic translation lifecycle tests; network-disabled local PostgreSQL only."""
import argparse,json,subprocess,unittest,uuid
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--state',required=True);p.add_argument('--result',required=True);a=p.parse_args();state=json.loads(Path(a.state).read_text())
assert state['network']=='none' and not state['published_ports'] and state['container'].startswith('dqa-business-local-')
cmd=['docker','--host=unix:///var/run/docker.sock','exec','-i',state['container'],'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U',state['owner'],'-d',state['database']]
T='a0000000-0000-0000-0000-000000000001';OTHER='b0000000-0000-0000-0000-000000000001';ID='ec000000-0000-4000-8000-000000000071';ADMIN='10000000-0000-0000-0000-000000000001';READER='10000000-0000-0000-0000-000000000003'
def literal(x):return "'"+str(x).replace("'","''")+"'"
def auth(uid=ADMIN):return f"SET LOCAL request.jwt.claim.sub='{uid}';SET LOCAL ROLE authenticated;"
def sql(text,commit=False):return subprocess.run(cmd,input='BEGIN;'+text+('COMMIT;' if commit else 'ROLLBACK;'),text=True,capture_output=True)
def command(kind='equipment',id=ID):
 if kind=='equipment':data=dict(legacy_id='EQ-BILINGUAL-'+id[-8:],name='恆溫恆濕機 BILINGUAL',category='溫度試驗',model='SKU-71',serial_number='SN-71',space_units=2,daily_hours=24,specification='100 °C',next_calibration=None,next_maintenance=None,display_details=dict(location='合成位置',owner='Synthetic owner',manufacturer='合成品牌',notes='100 °C，樣品 #RT-2，IEC 60068-2-2。'))
 elif kind=='material':data=dict(legacy_id='MAT-BILINGUAL',name='測試治具',category='治具',unit='件',total_quantity=10,available_quantity=10,min_stock=1,reason='合成建檔',display_details=dict(location='合成位置',owner='Synthetic owner',manufacturer='合成品牌',model='SKU-71',notes='合成備註'))
 else:data=dict(name='高溫試驗 BILINGUAL',aliases=[],profile_code='UNVERIFIED',specification='試驗時間：4 小時。',acceptance='合成判定',equipment_reference='合成設備',specification_version='IEC-SYNTHETIC',duration_hours=4)
 return dict(kind=kind,action='save',id=id,expected_revision=0,data=data)
def create(kind='equipment',id=ID):
 c=literal(json.dumps(command(kind,id),ensure_ascii=False));op=str(uuid.uuid4());return f"SELECT dqa_business.prepare_resource_operation('{T}','{op}',{c}::jsonb);SELECT dqa_business.execute_resource_operation('{T}','{op}',{c}::jsonb);"
def context(kind='equipment',id=ID,t=T):return f"dqa_business.business_text_context('{t}','{kind}','{id}')"
def save(field='name',english='Temperature and humidity chamber BILINGUAL',extra='',kind='equipment',id=ID):
 return f"""DO $test$ DECLARE c jsonb;f jsonb;BEGIN c:={context(kind,id)};SELECT v INTO f FROM jsonb_array_elements(c->'fields') v WHERE v->>'field'='{field}';{extra}
 PERFORM dqa_business.save_business_text('{T}','{kind}','{id}','{field}',(f->>'source_revision')::bigint,f->>'source_hash',(f->>'translation_revision')::bigint,(c->>'glossary_revision')::bigint,{literal(english)},'MANUAL','{uuid.uuid4()}');END $test$;"""
class Tests(unittest.TestCase):
 def ok(self,text,expected=None):
  r=sql(text);self.assertEqual(r.returncode,0,r.stderr)
  if expected is not None:self.assertEqual(r.stdout.strip().splitlines()[-1],expected)
 def denied(self,text,message):
  r=sql(text);self.assertNotEqual(r.returncode,0);self.assertIn(message,r.stderr)
 def test_create_chinese_and_persisted_english_are_same_record(self):
  self.ok(auth()+create()+save()+f"SELECT name,legacy_id,model,serial_number,space_units FROM dqa_business.equipment WHERE id='{ID}';SELECT v->>'english' FROM jsonb_array_elements({context()}->'fields') v WHERE v->>'field'='name';",'Temperature and humidity chamber BILINGUAL')
 def test_material_and_trial_names(self):
  for kind,english in [('material','Test fixture'),('trial','High-temperature test BILINGUAL')]:self.ok(auth()+create(kind)+save(english=english,kind=kind)+f"SELECT v->>'english' FROM jsonb_array_elements({context(kind)}->'fields') v WHERE v->>'field'='name';",english)
 def test_source_edit_invalidates_translation(self):
  self.ok(auth()+create()+save()+f"RESET ROLE;UPDATE dqa_business.equipment SET name='新版設備 BILINGUAL' WHERE id='{ID}';"+auth()+f"SELECT v->>'state' FROM jsonb_array_elements({context()}->'fields') v WHERE v->>'field'='name';",'ORIGINAL')
 def test_english_search_returns_the_same_authorized_id(self):
  self.ok(auth()+create()+save()+f"SELECT dqa_business.search_business_text('{T}','equipment','chamber') ? '{ID}';",'t')
 def test_request_title_and_notes_are_independent_presentation_fields(self):
  q='a6000000-0000-0000-0000-000000000001';details=literal(json.dumps(dict(testItems=['高溫試驗'],notes='合成備註'),ensure_ascii=False))
  self.ok(f"UPDATE dqa_business.requests SET form_details={details}::jsonb WHERE id='{q}';"+auth()+save(field='title',english='High-temperature test',kind='request',id=q)+save(field='notes',english='Synthetic note',kind='request',id=q)+f"SELECT form_details->>'notes' FROM dqa_business.requests WHERE id='{q}';",'合成備註')
 def test_delayed_translation_rejected_after_source_change(self):
  self.denied(auth()+create()+save(extra=f"RESET ROLE;UPDATE dqa_business.equipment SET name='新版設備 BILINGUAL' WHERE id='{ID}';SET LOCAL ROLE authenticated;"),'TRANSLATION_SOURCE_CHANGED')
 def test_aba_source_change_cannot_reuse_old_version(self):
  self.denied(auth()+create()+save(extra=f"RESET ROLE;UPDATE dqa_business.equipment SET name='過渡設備' WHERE id='{ID}';UPDATE dqa_business.equipment SET name='恆溫恆濕機 BILINGUAL' WHERE id='{ID}';SET LOCAL ROLE authenticated;"),'TRANSLATION_SOURCE_CHANGED')
 def test_concurrent_newer_translation_wins(self):
  extra=f"PERFORM dqa_business.save_business_text('{T}','equipment','{ID}','name',(f->>'source_revision')::bigint,f->>'source_hash',(f->>'translation_revision')::bigint,0,'Newest chamber BILINGUAL','MANUAL','{uuid.uuid4()}');"
  self.denied(auth()+create()+save(extra=extra),'TRANSLATION_SOURCE_CHANGED')
 def test_numbers_and_codes_and_units_protected(self):
  for english in ['95 °C, sample #RT-2, IEC 60068-2-2.','100 °F, sample #RT-2, IEC 60068-2-2.','100 m°C, sample #RT-2, IEC 60068-2-2.','100 °C, sample #ST-2, IEC 60068-2-2.','100 °C, sample #RT-2, IEC 60068-2-3.']:
   self.denied(auth()+create()+save(field='notes',english=english),'TRANSLATION_PROTECTED_TOKEN_CHANGED')
  self.ok(auth()+create()+save(field='notes',english='100 °C, sample #RT-2, IEC 60068-2-2.'))
 def test_read_only_cannot_translate(self):
  self.denied(auth()+create()+auth(READER)+save(),'TRANSLATION_ACCESS_DENIED')
 def test_other_tenant_is_denied(self):
  self.denied(auth()+create()+f"SELECT {context(t=OTHER)};",'TRANSLATION_ACCESS_DENIED')
 def test_private_storage_not_readable(self):
  self.denied(auth()+'SELECT * FROM dqa_private.data_text_sources;','permission denied')
 def test_reader_cannot_list_customer_names(self):
  self.denied(auth(READER)+f"SELECT dqa_business.business_text_glossary('{T}');",'TRANSLATION_ACCESS_DENIED')
 def test_context_does_not_leak_unrelated_approved_names(self):
  names=literal(json.dumps([dict(scope='brand',source='合成品牌',english='Synthetic Brand'),dict(scope='customer',source='其他機密客戶',english='Other Confidential Client')],ensure_ascii=False))
  self.ok(auth()+create()+f"SELECT dqa_business.save_business_text_glossary('{T}',0,{names}::jsonb);"+auth(READER)+f"SELECT jsonb_array_length({context()}->'approved_names');SELECT v->>'english' FROM jsonb_array_elements({context()}->'fields') v WHERE v->>'field'='manufacturer';",'Synthetic Brand')
 def test_customer_brand_approval_required(self):
  self.denied(auth()+create()+save(field='manufacturer',english='Invented Brand'),'TRANSLATION_NAME_APPROVAL_REQUIRED')
 def test_report_rows_are_not_modified(self):
  self.ok("SELECT set_config('test.reports', (SELECT md5(string_agg(to_jsonb(r)::text,'' ORDER BY id)) FROM dqa_business.report_versions r),true);"+auth()+create()+save()+"RESET ROLE;SELECT current_setting('test.reports')=(SELECT md5(string_agg(to_jsonb(r)::text,'' ORDER BY id)) FROM dqa_business.report_versions r);",'t')
 def test_refresh_new_database_connection(self):
  # Commit only to this isolated fixture database; the next process reads it.
  fresh=str(uuid.uuid4());r=sql(auth()+create(id=fresh)+save(id=fresh),commit=True);self.assertEqual(r.returncode,0,r.stderr)
  self.ok(auth()+f"SELECT v->>'english' FROM jsonb_array_elements({context(id=fresh)}->'fields') v WHERE v->>'field'='name';",'Temperature and humidity chamber BILINGUAL')
suite=unittest.defaultTestLoader.loadTestsFromTestCase(Tests);result=unittest.TextTestRunner(verbosity=2).run(suite)
Path(a.result).write_text(json.dumps(dict(tests=result.testsRun,failures=len(result.failures),errors=len(result.errors),passed=result.wasSuccessful(),network=state['network']),indent=2))
raise SystemExit(0 if result.wasSuccessful() else 1)
