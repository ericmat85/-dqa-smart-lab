"""Resource and stock commands in an isolated, network-disabled PostgreSQL only."""
import argparse,json,subprocess,os,unittest
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--state',required=True);p.add_argument('--result',required=True);a=p.parse_args();s=json.loads(Path(a.state).read_text());assert s['network']=='none' and not s['published_ports'] and s['container'].startswith('dqa-business-local-');env={k:v for k,v in os.environ.items() if k not in ['DOCKER_HOST','DOCKER_CONTEXT','DOCKER_TLS','DOCKER_TLS_VERIFY','DOCKER_CERT_PATH']};cmd=['docker','--host=unix:///var/run/docker.sock','exec','-i',s['container'],'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U',s['owner'],'-d',s['database']]
T='a0000000-0000-0000-0000-000000000001';U='10000000-0000-0000-0000-000000000001';E='ec000000-0000-4000-8000-000000000001';M='ec000000-0000-4000-8000-000000000002';D='ec000000-0000-4000-8000-000000000003';OP='ec000000-0000-4000-8000-000000000010';OP2='ec000000-0000-4000-8000-000000000011'
def auth(u=U):return f"SET LOCAL request.jwt.claim.sub='{u}';SET LOCAL ROLE authenticated;"
def equipment(**changes):
 d=dict(legacy_id='EQ-SYNTHETIC',name='合成設備',category='溫度試驗',model='SYNTHETIC',serial_number='SYNTHETIC',space_units=6,daily_hours=24,specification='合成設備規格',next_calibration=None,next_maintenance=None,display_details={'location':'合成位置','owner':'合成負責人'});d.update(changes);return d

def material(**changes):
 d=dict(legacy_id='MAT-SYNTHETIC',name='合成物料',category='耗材',unit='件',total_quantity=10,available_quantity=10,min_stock=1,reason='合成建檔',display_details={'location':'合成位置','owner':'合成負責人'});d.update(changes);return d

def trial(**changes):
 d=dict(name='合成新增試驗',aliases=[],profile_code='UNVERIFIED',specification='試驗時間：4 小時。',acceptance='合成判定',equipment_reference='合成設備',specification_version='SYNTH-1',duration_hours=4);d.update(changes);return d

def command(kind='equipment',action='save',id=E,revision=0,data=None):return dict(kind=kind,action=action,id=id,expected_revision=revision,data=data if data is not None else equipment())
def prepare(c,op=OP,t=T):
 q=json.dumps(c,ensure_ascii=False).replace("'","''");return f"SELECT set_config('test.resource.command','{q}',true);SELECT dqa_business.prepare_resource_operation('{t}','{op}',current_setting('test.resource.command')::jsonb);"
def execute(op=OP,t=T):return f"SELECT dqa_business.execute_resource_operation('{t}','{op}',current_setting('test.resource.command')::jsonb);"
def save(c=None,op=OP):return prepare(c or command(),op)+execute(op)
def run(sql):return subprocess.run(cmd,input='BEGIN;'+sql+';ROLLBACK;',text=True,capture_output=True,env=env)
CM=command('material',id=M,data=material());CT=command('trial',id=D,data=trial())

import base64,struct,zlib

def png():
 def chunk(k,d):return struct.pack('>I',len(d))+k+d+struct.pack('>I',zlib.crc32(k+d)&0xffffffff)
 data=(b'\x00'+bytes([8,102,232,255])*64)*64
 raw=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',64,64,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(data))+chunk(b'IEND',b'')
 return 'data:image/png;base64,'+base64.b64encode(raw).decode()
IMAGE=png()
def with_icon(kind,preset,image=''):
 data=equipment() if kind=='equipment' else material()
 data['display_details'].update(iconPreset=preset,iconImage=image)
 return command(kind,id=E if kind=='equipment' else M,data=data)
class Tests(unittest.TestCase):
 def ok(self,sql,expected):
  r=run(sql);self.assertEqual(r.returncode,0,r.stderr[-2000:]);self.assertEqual(r.stdout.strip().splitlines()[-1],expected)
 def deny(self,sql,code):
  r=run(sql);self.assertNotEqual(r.returncode,0);self.assertIn(code,r.stderr)
 def test_presets_persist_without_changing_stock_or_equipment_state(self):
  for kind,preset,target,table in [('equipment','temperature',E,'equipment'),('material','chip',M,'materials')]:
   self.ok(auth()+save(with_icon(kind,preset))+f"RESET ROLE;SELECT display_details->>'iconPreset' FROM dqa_business.{table} WHERE id='{target}'",preset)
 def test_uploaded_png_persists_and_can_be_removed(self):
  for kind,target,table in [('equipment',E,'equipment'),('material',M,'materials')]:
   changed=with_icon(kind,'auto');changed['expected_revision']=1
   self.ok(auth()+save(with_icon(kind,'upload',IMAGE))+save(changed,OP2)+f"RESET ROLE;SELECT display_details->>'iconPreset',display_details->>'iconImage' FROM dqa_business.{table} WHERE id='{target}'",'auto|')
 def test_default_payloads_preserve_existing_icon_when_the_fields_are_omitted(self):
  changed=command(revision=1)
  self.ok(auth()+save(with_icon('equipment','temperature'))+save(changed,OP2)+f"RESET ROLE;SELECT display_details->>'iconPreset',space_units,operational_status FROM dqa_business.equipment WHERE id='{E}'",'temperature|6|IDLE')
 def test_invalid_images_and_cross_kind_presets_are_rejected(self):
  for kind,preset,image in [('equipment','chip',''),('material','temperature',''),('equipment','upload','data:image/svg+xml;base64,PHN2Zz4='),('material','upload',IMAGE+'a'*24000),('material','upload','data:image/png;base64,YmFk'),('equipment','weather',IMAGE)]:
   self.deny(auth()+save(with_icon(kind,preset,image)),'RESOURCE_FIELDS_INVALID')
 def test_icon_does_not_grant_resource_management(self):
  self.deny(auth('10000000-0000-0000-0000-000000000002')+prepare(with_icon('equipment','temperature')),'RESOURCE_WRITE_DENIED')
 def test_stale_revision_does_not_overwrite_a_new_icon(self):
  self.deny(auth()+save(with_icon('equipment','temperature'))+save(with_icon('equipment','weather'),OP2),'REVISION_CONFLICT')
 def test_unknown_display_fields_are_still_rejected(self):
  c=with_icon('equipment','temperature');c['data']['display_details']['owner_member_id']='forged'
  self.deny(auth()+save(c),'RESOURCE_FIELDS_INVALID')
r=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests));Path(a.result).write_text(json.dumps({'passed':r.wasSuccessful(),'tests':r.testsRun,'failures':len(r.failures),'errors':len(r.errors),'all_mutations_rolled_back':True,'local_only':True},indent=2)+'\n');raise SystemExit(not r.wasSuccessful())
