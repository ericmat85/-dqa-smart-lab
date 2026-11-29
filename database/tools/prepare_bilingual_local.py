"""Prepare all migrations in an isolated PostgreSQL using synthetic fixtures."""
import argparse,hashlib,json,subprocess,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--directory',required=True);a=p.parse_args();directory=Path(a.directory).resolve();root=Path(__file__).resolve().parents[1]
subprocess.run([sys.executable,str(root/'tools/prepare_local.py'),'--directory',str(directory)],check=True)
s=json.loads((directory/'LOCAL_DATABASE.json').read_text());assert s['network']=='none' and not s['published_ports'] and s['container'].startswith('dqa-business-local-')
cmd=['docker','--host=unix:///var/run/docker.sock','exec','-i',s['container'],'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U',s['owner'],'-d',s['database']]
platform="CREATE ROLE service_role; ALTER TABLE auth.users ADD COLUMN banned_until timestamptz; CREATE SCHEMA storage; CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]); CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid(),bucket_id text,name text); ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY; GRANT USAGE ON SCHEMA storage TO authenticated,anon; GRANT SELECT,INSERT,UPDATE,DELETE ON storage.objects TO authenticated;"
def apply(sql):
 r=subprocess.run(cmd,input=sql,text=True,capture_output=True)
 if r.returncode:raise RuntimeError(r.stderr[-3000:])
apply(platform)
manifest=json.loads((directory/'APPLIED_MIGRATIONS.json').read_text())
for f in sorted((root/'migrations').glob('*.sql')):
 if int(f.name[:3])<4:continue
 digest=hashlib.sha256(f.read_bytes()).hexdigest()
 apply('BEGIN;'+f.read_text()+f"\nINSERT INTO dqa_business.schema_migrations(name,sha256) VALUES('{f.name}','{digest}');COMMIT;")
 manifest.append({'name':f.name,'sha256':digest})
(directory/'APPLIED_MIGRATIONS.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps({'migrations':len(manifest),'network':'none','published_ports':0}))
