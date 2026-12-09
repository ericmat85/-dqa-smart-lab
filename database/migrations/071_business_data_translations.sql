-- Additive presentation metadata only. No business rows, reports or document
-- snapshots are rewritten and no existing permission definition is changed.
CREATE TABLE dqa_private.data_text_sources (
 tenant_id uuid NOT NULL REFERENCES dqa_business.tenants, kind text NOT NULL CHECK(kind IN('equipment','material','trial','request')),
 record_id uuid NOT NULL,field text NOT NULL,source_text text NOT NULL,source_hash text NOT NULL,
 source_revision bigint NOT NULL CHECK(source_revision>0),translation_revision bigint NOT NULL DEFAULT 0,
 english text,method text CHECK(method IN('LOCAL_TERMBOOK','MANUAL','APPROVED_NAME')),
 glossary_revision bigint NOT NULL DEFAULT 0,operation_id uuid,actor_id uuid,updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(tenant_id,kind,record_id,field),CHECK(english IS NULL OR length(english)<=6000)
);
CREATE TABLE dqa_private.data_name_glossaries (
 tenant_id uuid PRIMARY KEY REFERENCES dqa_business.tenants,revision bigint NOT NULL DEFAULT 0,
 entries jsonb NOT NULL DEFAULT '[]',actor_id uuid,updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK(jsonb_typeof(entries)='array' AND jsonb_array_length(entries)<=500)
);
CREATE TABLE dqa_private.data_translation_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL REFERENCES dqa_business.tenants,
 kind text NOT NULL,record_id uuid NOT NULL,field text NOT NULL,source_hash text NOT NULL,
 source_revision bigint NOT NULL,translation_revision bigint NOT NULL,method text NOT NULL,
 source_text text NOT NULL,english text NOT NULL,glossary_revision bigint NOT NULL,
 operation_id uuid NOT NULL,actor_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(tenant_id,operation_id)
);
CREATE TABLE dqa_private.data_name_glossary_events (
 tenant_id uuid NOT NULL REFERENCES dqa_business.tenants,revision bigint NOT NULL,entries jsonb NOT NULL,
 actor_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(tenant_id,revision)
);
ALTER TABLE dqa_private.data_text_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE dqa_private.data_name_glossaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE dqa_private.data_translation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE dqa_private.data_name_glossary_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dqa_private.data_text_sources,dqa_private.data_name_glossaries,dqa_private.data_translation_events,dqa_private.data_name_glossary_events FROM PUBLIC,anon,authenticated;

CREATE FUNCTION dqa_private.business_text_fields(p_kind text,p_row jsonb) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
 SELECT CASE p_kind
 WHEN 'equipment' THEN jsonb_build_object('name',coalesce(p_row->>'name',''),'category',coalesce(p_row->>'category',''),
 'notes',coalesce(p_row->'display_details'->>'notes',''),'location',coalesce(p_row->'display_details'->>'location',''),
 'maintenancePlan',coalesce(p_row->'display_details'->>'maintenancePlan',''),'manufacturer',coalesce(p_row->'display_details'->>'manufacturer',''))
 WHEN 'material' THEN jsonb_build_object('name',coalesce(p_row->>'name',''),'category',coalesce(p_row->>'category',''),
 'notes',coalesce(p_row->'display_details'->>'notes',''),'location',coalesce(p_row->'display_details'->>'location',''),
 'specification',coalesce(p_row->'display_details'->>'specification',''),'manufacturer',coalesce(p_row->'display_details'->>'manufacturer',''))
 WHEN 'trial' THEN jsonb_build_object('name',coalesce(p_row->>'name',''))
 WHEN 'request' THEN jsonb_build_object('title',coalesce((SELECT string_agg(x,'、' ORDER BY n) FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(p_row->'form_details'->'testItems')='array' THEN p_row->'form_details'->'testItems' ELSE '[]'::jsonb END) WITH ORDINALITY a(x,n)),''),
 'notes',coalesce(p_row->'form_details'->>'notes',''),'project',coalesce(p_row->'form_details'->>'project',''),'customer_name',coalesce(p_row->>'customer_name',''))
 ELSE '{}'::jsonb END
$$;

CREATE FUNCTION dqa_private.track_business_text_source() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE resource_kind text:=TG_ARGV[0]; item record; previous jsonb;
BEGIN
 IF TG_OP='UPDATE' THEN previous:=dqa_private.business_text_fields(resource_kind,to_jsonb(OLD)); ELSE previous:='{}'; END IF;
 FOR item IN SELECT key,value FROM jsonb_each_text(dqa_private.business_text_fields(resource_kind,to_jsonb(NEW))) LOOP
  IF TG_OP='INSERT' OR (previous->>item.key) IS DISTINCT FROM item.value THEN
   INSERT INTO dqa_private.data_text_sources(tenant_id,kind,record_id,field,source_text,source_hash,source_revision)
   VALUES(NEW.tenant_id,resource_kind,NEW.id,item.key,item.value,encode(sha256(convert_to(item.value,'UTF8')),'hex'),NEW.revision)
   ON CONFLICT(tenant_id,kind,record_id,field) DO UPDATE SET
    source_text=EXCLUDED.source_text,source_hash=EXCLUDED.source_hash,source_revision=EXCLUDED.source_revision,
    english=NULL,method=NULL,operation_id=NULL,actor_id=NULL,
    translation_revision=dqa_private.data_text_sources.translation_revision+1,updated_at=clock_timestamp();
  END IF;
 END LOOP;
 RETURN NEW;
END $$;
CREATE TRIGGER business_text_source AFTER INSERT OR UPDATE ON dqa_business.equipment FOR EACH ROW EXECUTE FUNCTION dqa_private.track_business_text_source('equipment');
CREATE TRIGGER business_text_source AFTER INSERT OR UPDATE ON dqa_business.materials FOR EACH ROW EXECUTE FUNCTION dqa_private.track_business_text_source('material');
CREATE TRIGGER business_text_source AFTER INSERT OR UPDATE ON dqa_business.trial_definitions FOR EACH ROW EXECUTE FUNCTION dqa_private.track_business_text_source('trial');
CREATE TRIGGER business_text_source AFTER INSERT OR UPDATE ON dqa_business.requests FOR EACH ROW EXECUTE FUNCTION dqa_private.track_business_text_source('request');

CREATE FUNCTION dqa_private.business_text_source(p_tenant uuid,p_kind text,p_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE row_data jsonb; writable boolean:=false;
BEGIN
 IF NOT dqa_private.can(p_tenant) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='TRANSLATION_ACCESS_DENIED'; END IF;
 IF p_kind='equipment' AND dqa_private.can(p_tenant,'equipment.read') THEN
  SELECT to_jsonb(e) INTO row_data FROM dqa_business.equipment e WHERE tenant_id=p_tenant AND id=p_id AND deleted_at IS NULL;
  writable:=dqa_private.can(p_tenant,'equipment.manage');
 ELSIF p_kind='material' AND dqa_private.can(p_tenant,'materials.read') THEN
  SELECT to_jsonb(m) INTO row_data FROM dqa_business.materials m WHERE tenant_id=p_tenant AND id=p_id AND deleted_at IS NULL;
  writable:=dqa_private.can(p_tenant,'materials.manage');
 ELSIF p_kind='trial' AND dqa_private.can(p_tenant,'catalog.read') THEN
  SELECT to_jsonb(t) INTO row_data FROM dqa_business.trial_definitions t WHERE tenant_id=p_tenant AND id=p_id AND enabled;
  writable:=dqa_private.can(p_tenant,'catalog.manage');
 ELSIF p_kind='request' AND dqa_private.can_read_request(p_tenant,p_id) THEN
  SELECT to_jsonb(r) INTO row_data FROM dqa_business.requests r WHERE tenant_id=p_tenant AND id=p_id;
  writable:=dqa_private.is_admin(p_tenant) OR (dqa_private.can(p_tenant,'requests.draft') AND row_data->>'owner_member_id'=dqa_private.member_id(p_tenant)::text AND row_data->>'status' IN('DRAFT','RETURNED'));
 END IF;
 IF row_data IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='TRANSLATION_ACCESS_DENIED'; END IF;
 RETURN jsonb_build_object('kind',p_kind,'id',p_id,'record_revision',row_data->'revision','can_edit',writable,'fields',dqa_private.business_text_fields(p_kind,row_data));
END $$;

CREATE FUNCTION dqa_business.business_text_context(p_tenant uuid,p_kind text,p_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE src jsonb; result jsonb; names dqa_private.data_name_glossaries;
BEGIN
 src:=dqa_private.business_text_source(p_tenant,p_kind,p_id);
 SELECT * INTO names FROM dqa_private.data_name_glossaries WHERE tenant_id=p_tenant;
 SELECT coalesce(jsonb_agg(jsonb_build_object('kind',p_kind,'id',p_id,'field',v.key,'source',v.value,
 'source_hash',encode(sha256(convert_to(v.value,'UTF8')),'hex'),
 'source_revision',CASE WHEN t.source_text=v.value THEN t.source_revision ELSE (src->>'record_revision')::bigint END,
 'translation_revision',coalesce(t.translation_revision,0),
 'english',CASE WHEN v.key IN('manufacturer','customer_name') THEN approved.english WHEN t.source_text=v.value AND t.glossary_revision=coalesce(names.revision,0) THEN t.english END,
 'method',CASE WHEN approved.english IS NOT NULL THEN 'APPROVED_NAME' WHEN t.source_text=v.value AND t.glossary_revision=coalesce(names.revision,0) THEN t.method END,
 'state',CASE WHEN approved.english IS NOT NULL OR v.key NOT IN('manufacturer','customer_name') AND t.source_text=v.value AND t.english IS NOT NULL AND t.glossary_revision=coalesce(names.revision,0) THEN 'READY' ELSE 'ORIGINAL' END) ORDER BY v.key),'[]') INTO result
 FROM jsonb_each_text(src->'fields') v LEFT JOIN dqa_private.data_text_sources t ON t.tenant_id=p_tenant AND t.kind=p_kind AND t.record_id=p_id AND t.field=v.key
 LEFT JOIN LATERAL(SELECT n->>'english' english FROM jsonb_array_elements(coalesce(names.entries,'[]')) n WHERE v.key IN('manufacturer','customer_name') AND n->>'scope'=CASE WHEN v.key='customer_name' THEN 'customer' ELSE 'brand' END AND n->>'source'=v.value) approved ON true;
 RETURN (src-'fields')||jsonb_build_object('fields',result,'glossary_revision',coalesce(names.revision,0),'approved_names',coalesce((SELECT jsonb_agg(n) FROM jsonb_array_elements(coalesce(names.entries,'[]')) n WHERE n->>'source' IN(SELECT value FROM jsonb_each_text(src->'fields'))),'[]'));
END $$;

CREATE FUNCTION dqa_private.translation_tokens_valid(p_source text,p_english text) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE a text[]; b text[]; token text; position integer:=1; found_at integer; english_tokens text[];
BEGIN
 IF length(btrim(p_english))=0 OR length(p_english)>6000 OR p_english ~ '[<>]' THEN RETURN false; END IF;
 SELECT coalesce(array_agg(m[1]),'{}') INTO a FROM regexp_matches(p_source,'([+-]?[0-9]+(?:\.[0-9]+)?)','g') m;
 SELECT coalesce(array_agg(m[1]),'{}') INTO b FROM regexp_matches(p_english,'([+-]?[0-9]+(?:\.[0-9]+)?)','g') m;
 IF a<>b THEN RETURN false; END IF;
 SELECT coalesce(array_agg(m[1]),'{}') INTO english_tokens FROM regexp_matches(p_english,'(#[A-Za-z]+-[0-9]+|[A-Za-z][A-Za-z0-9_.:/+%\-]*|[°µμΩ%]+[A-Za-z0-9/]*)','g') m;
 FOR token IN SELECT m[1] FROM regexp_matches(p_source,'(#[A-Za-z]+-[0-9]+|[A-Za-z][A-Za-z0-9_.:/+%\-]*|[°µμΩ%]+[A-Za-z0-9/]*)','g') m LOOP
  found_at:=array_position(english_tokens,token,position);IF found_at IS NULL THEN RETURN false; END IF;position:=found_at+1;
 END LOOP;
 FOR token IN SELECT m[1] FROM regexp_matches(p_source,'([-+]?[0-9]+(?:\.[0-9]+)?(?:[[:space:]]*(?:±|[~～–])[[:space:]]*[-+]?[0-9]+(?:\.[0-9]+)?)?[[:space:]]*(?:°[CF]|℃|%RH|[A-Za-zµμΩ%][A-Za-z0-9_.:/+%²³^\-]*|小時|分鐘|秒|公斤|公分|公尺|件))','g') m LOOP
  IF strpos(p_english,token)=0 THEN RETURN false; END IF;
 END LOOP;
 RETURN true;
END $$;

CREATE FUNCTION dqa_business.save_business_text(p_tenant uuid,p_kind text,p_id uuid,p_field text,p_source_revision bigint,p_source_hash text,p_expected_translation bigint,p_glossary_revision bigint,p_english text,p_method text,p_operation uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE context jsonb; item jsonb; src text; current dqa_private.data_text_sources; approved text; name_item jsonb; validation_source text;
BEGIN
 -- Same lock for metadata, source edits and name approvals; recheck permissions
 -- and versions after locking. A delayed result cannot cross a new source edit.
 PERFORM pg_advisory_xact_lock(hashtextextended('workspace-access:'||p_tenant,0));
 PERFORM pg_advisory_xact_lock(hashtextextended('data-text:'||p_tenant,0));
 IF p_kind='equipment' THEN PERFORM 1 FROM dqa_business.equipment WHERE tenant_id=p_tenant AND id=p_id FOR SHARE;
 ELSIF p_kind='material' THEN PERFORM 1 FROM dqa_business.materials WHERE tenant_id=p_tenant AND id=p_id FOR SHARE;
 ELSIF p_kind='trial' THEN PERFORM 1 FROM dqa_business.trial_definitions WHERE tenant_id=p_tenant AND id=p_id FOR SHARE;
 ELSIF p_kind='request' THEN PERFORM 1 FROM dqa_business.requests WHERE tenant_id=p_tenant AND id=p_id FOR SHARE; END IF;
 context:=dqa_business.business_text_context(p_tenant,p_kind,p_id);
 IF NOT (context->>'can_edit')::boolean THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='TRANSLATION_ACCESS_DENIED'; END IF;
 SELECT v INTO item FROM jsonb_array_elements(context->'fields') v WHERE v->>'field'=p_field;
 IF item IS NULL OR p_operation IS NULL OR p_method IS NULL OR p_method NOT IN('LOCAL_TERMBOOK','MANUAL','APPROVED_NAME') OR p_english IS NULL THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='TRANSLATION_FIELDS_INVALID'; END IF;
 IF (item->>'source_revision')::bigint IS DISTINCT FROM p_source_revision OR item->>'source_hash' IS DISTINCT FROM p_source_hash OR (context->>'glossary_revision')::bigint IS DISTINCT FROM p_glossary_revision THEN RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='TRANSLATION_SOURCE_CHANGED'; END IF;
 src:=item->>'source';
 IF p_field IN('manufacturer','customer_name') THEN
  SELECT n->>'english' INTO approved FROM jsonb_array_elements(context->'approved_names') n WHERE n->>'scope'=CASE WHEN p_field='customer_name' THEN 'customer' ELSE 'brand' END AND n->>'source'=src;
  IF approved IS NULL OR p_english<>approved OR p_method<>'APPROVED_NAME' THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='TRANSLATION_NAME_APPROVAL_REQUIRED'; END IF;
 ELSE
  validation_source:=src;
  FOR name_item IN SELECT v FROM jsonb_array_elements(context->'fields') v WHERE v->>'field' IN('manufacturer','customer_name') AND v->>'source'<>'' LOOP
   IF strpos(src,name_item->>'source')>0 THEN
    SELECT n->>'english' INTO approved FROM jsonb_array_elements(context->'approved_names') n WHERE n->>'scope'=CASE WHEN name_item->>'field'='customer_name' THEN 'customer' ELSE 'brand' END AND n->>'source'=name_item->>'source';
    approved:=coalesce(approved,name_item->>'source');
    IF strpos(p_english,approved)=0 THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='TRANSLATION_NAME_APPROVAL_REQUIRED'; END IF;
    validation_source:=replace(validation_source,name_item->>'source',approved);
   END IF;
  END LOOP;
  IF NOT dqa_private.translation_tokens_valid(validation_source,p_english) THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='TRANSLATION_PROTECTED_TOKEN_CHANGED'; END IF;
 END IF;
 SELECT * INTO current FROM dqa_private.data_text_sources WHERE tenant_id=p_tenant AND kind=p_kind AND record_id=p_id AND field=p_field FOR UPDATE;
 IF current.operation_id=p_operation AND current.english=p_english AND current.method=p_method THEN RETURN jsonb_build_object('state','SAVED','operation_id',p_operation,'translation_revision',current.translation_revision); END IF;
 IF EXISTS(SELECT 1 FROM dqa_private.data_translation_events WHERE tenant_id=p_tenant AND operation_id=p_operation) THEN RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='TRANSLATION_OPERATION_CONFLICT'; END IF;
 IF coalesce(current.translation_revision,0)<>p_expected_translation THEN RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='TRANSLATION_SOURCE_CHANGED'; END IF;
 INSERT INTO dqa_private.data_text_sources(tenant_id,kind,record_id,field,source_text,source_hash,source_revision,translation_revision,english,method,glossary_revision,operation_id,actor_id)
 VALUES(p_tenant,p_kind,p_id,p_field,src,p_source_hash,p_source_revision,p_expected_translation+1,p_english,p_method,p_glossary_revision,p_operation,auth.uid())
 ON CONFLICT(tenant_id,kind,record_id,field) DO UPDATE SET english=EXCLUDED.english,method=EXCLUDED.method,glossary_revision=EXCLUDED.glossary_revision,
  source_text=EXCLUDED.source_text,source_hash=EXCLUDED.source_hash,source_revision=EXCLUDED.source_revision,translation_revision=EXCLUDED.translation_revision,operation_id=EXCLUDED.operation_id,actor_id=EXCLUDED.actor_id,updated_at=clock_timestamp();
 INSERT INTO dqa_private.data_translation_events(tenant_id,kind,record_id,field,source_hash,source_revision,translation_revision,method,source_text,english,glossary_revision,operation_id,actor_id)
 VALUES(p_tenant,p_kind,p_id,p_field,p_source_hash,p_source_revision,p_expected_translation+1,p_method,src,p_english,p_glossary_revision,p_operation,auth.uid());
 RETURN jsonb_build_object('state','SAVED','operation_id',p_operation,'translation_revision',p_expected_translation+1);
END $$;

CREATE FUNCTION dqa_business.business_text_glossary(p_tenant uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE names dqa_private.data_name_glossaries;
BEGIN
 IF NOT dqa_private.is_admin(p_tenant) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='TRANSLATION_ACCESS_DENIED'; END IF;
 SELECT * INTO names FROM dqa_private.data_name_glossaries WHERE tenant_id=p_tenant;
 RETURN jsonb_build_object('revision',coalesce(names.revision,0),'entries',coalesce(names.entries,'[]'),'can_edit',dqa_private.is_admin(p_tenant));
END $$;
CREATE FUNCTION dqa_business.save_business_text_glossary(p_tenant uuid,p_expected bigint,p_entries jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE names dqa_private.data_name_glossaries;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('workspace-access:'||p_tenant,0));
 PERFORM pg_advisory_xact_lock(hashtextextended('data-text:'||p_tenant,0));
 IF NOT dqa_private.is_admin(p_tenant) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='TRANSLATION_ACCESS_DENIED'; END IF;
 IF jsonb_typeof(p_entries) IS DISTINCT FROM 'array' OR jsonb_array_length(p_entries)>500 OR octet_length(p_entries::text)>100000 OR EXISTS(SELECT 1 FROM jsonb_array_elements(p_entries) e WHERE jsonb_typeof(e)<>'object' OR NOT(e ?& ARRAY['scope','source','english']) OR (SELECT count(*) FROM jsonb_object_keys(e))<>3 OR e->>'scope' NOT IN('customer','brand') OR length(btrim(e->>'source')) NOT BETWEEN 1 AND 200 OR length(btrim(e->>'english')) NOT BETWEEN 1 AND 200 OR e->>'english' ~ '[一-龥<>]' OR EXISTS(SELECT 1 FROM jsonb_each(e) v WHERE jsonb_typeof(v.value)<>'string')) OR EXISTS(SELECT 1 FROM jsonb_array_elements(p_entries) e GROUP BY e->>'scope',e->>'source' HAVING count(*)>1) THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='TRANSLATION_FIELDS_INVALID'; END IF;
 SELECT * INTO names FROM dqa_private.data_name_glossaries WHERE tenant_id=p_tenant FOR UPDATE;
 IF coalesce(names.revision,0) IS DISTINCT FROM p_expected THEN RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='TRANSLATION_SOURCE_CHANGED'; END IF;
 INSERT INTO dqa_private.data_name_glossaries(tenant_id,revision,entries,actor_id) VALUES(p_tenant,p_expected+1,p_entries,auth.uid())
 ON CONFLICT(tenant_id) DO UPDATE SET revision=EXCLUDED.revision,entries=EXCLUDED.entries,actor_id=EXCLUDED.actor_id,updated_at=clock_timestamp();
 INSERT INTO dqa_private.data_name_glossary_events(tenant_id,revision,entries,actor_id) VALUES(p_tenant,p_expected+1,p_entries,auth.uid());
 RETURN jsonb_build_object('state','SAVED','revision',p_expected+1);
END $$;

CREATE FUNCTION dqa_business.business_text_snapshot(p_tenant uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE result jsonb:='[]'; ref record; context jsonb;
BEGIN
 IF NOT dqa_private.can(p_tenant) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='TRANSLATION_ACCESS_DENIED'; END IF;
 -- Only already-created translation metadata is read. Existing data is not
 -- mass-translated or copied by this migration or by this read endpoint.
 FOR ref IN SELECT DISTINCT kind,record_id FROM dqa_private.data_text_sources WHERE tenant_id=p_tenant ORDER BY kind,record_id LOOP
  BEGIN
   context:=dqa_business.business_text_context(p_tenant,ref.kind,ref.record_id);
   result:=result||(context->'fields');
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
 END LOOP;
 RETURN jsonb_build_object('fields',result,'mode','OFFLINE_TERMS_ONLY');
END $$;

CREATE FUNCTION dqa_business.search_business_text(p_tenant uuid,p_kind text,p_query text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE snapshot jsonb; matches jsonb;
BEGIN
 IF p_kind NOT IN('equipment','material','trial','request') OR length(p_query) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='TRANSLATION_FIELDS_INVALID'; END IF;
 snapshot:=dqa_business.business_text_snapshot(p_tenant);
 SELECT coalesce(jsonb_agg(id ORDER BY id),'[]') INTO matches FROM (
 SELECT DISTINCT (v->>'id')::uuid id FROM jsonb_array_elements(snapshot->'fields') v
 WHERE v->>'kind'=p_kind AND (strpos(lower(v->>'source'),lower(p_query))>0 OR v->>'state'='READY' AND strpos(lower(v->>'english'),lower(p_query))>0)) rows;
 RETURN matches;
END $$;

REVOKE ALL ON FUNCTION dqa_private.business_text_fields(text,jsonb),dqa_private.track_business_text_source(),dqa_private.business_text_source(uuid,text,uuid),dqa_private.translation_tokens_valid(text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION dqa_business.business_text_context(uuid,text,uuid),dqa_business.save_business_text(uuid,text,uuid,text,bigint,text,bigint,bigint,text,text,uuid),dqa_business.business_text_glossary(uuid),dqa_business.save_business_text_glossary(uuid,bigint,jsonb),dqa_business.business_text_snapshot(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION dqa_business.business_text_context(uuid,text,uuid),dqa_business.save_business_text(uuid,text,uuid,text,bigint,text,bigint,bigint,text,text,uuid),dqa_business.business_text_glossary(uuid),dqa_business.save_business_text_glossary(uuid,bigint,jsonb),dqa_business.business_text_snapshot(uuid) TO authenticated;
REVOKE ALL ON FUNCTION dqa_business.search_business_text(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION dqa_business.search_business_text(uuid,text,text) TO authenticated;
NOTIFY pgrst,'reload schema';
