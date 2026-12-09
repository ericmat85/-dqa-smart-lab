-- In-person handover after Level 1 confirmation. Existing applications/history are retained.
-- No existing business rows, role permissions or signed reports are rewritten.
CREATE TABLE dqa_private.resource_loan_operations(
 tenant_id uuid NOT NULL REFERENCES dqa_business.tenants,id uuid NOT NULL,actor_id uuid NOT NULL,
 fingerprint text NOT NULL,state text NOT NULL DEFAULT 'PLANNED' CHECK(state IN('PLANNED','BUILDING','SAVED')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),expires_at timestamptz NOT NULL DEFAULT clock_timestamp()+interval '15 minutes',
 borrow_id uuid,from_status text,to_status text,transaction_id bigint,result jsonb,PRIMARY KEY(tenant_id,id)
);
CREATE TABLE dqa_business.resource_loan_events(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL,borrow_id uuid NOT NULL,
 phase text NOT NULL CHECK(phase IN('BORROW','RETURN')),borrower_member_id uuid NOT NULL,recorder_member_id uuid NOT NULL,supervisor_member_id uuid,
 resource_kind text NOT NULL CHECK(resource_kind IN('equipment','material')),resource_id uuid NOT NULL,
 resource_code text NOT NULL,resource_name text NOT NULL,quantity numeric(18,6) NOT NULL CHECK(quantity>0),unit text NOT NULL,
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 1000),
 signature_data text NOT NULL CHECK(length(signature_data) BETWEEN 40 AND 1400000),signature_sha256 text NOT NULL CHECK(signature_sha256~'^[a-f0-9]{64}$'),
 verification text NOT NULL DEFAULT 'IN_PERSON_ACKNOWLEDGEMENT' CHECK(verification='IN_PERSON_ACKNOWLEDGEMENT'),created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(tenant_id,id),UNIQUE(tenant_id,borrow_id,phase),
 FOREIGN KEY(tenant_id,borrow_id) REFERENCES dqa_business.borrows(tenant_id,id),
 FOREIGN KEY(tenant_id,borrower_member_id) REFERENCES dqa_business.memberships(tenant_id,id),
 FOREIGN KEY(tenant_id,recorder_member_id) REFERENCES dqa_business.memberships(tenant_id,id),
 FOREIGN KEY(tenant_id,supervisor_member_id) REFERENCES dqa_business.memberships(tenant_id,id),
 CHECK(phase<>'BORROW' OR supervisor_member_id IS NOT NULL)
);
CREATE INDEX resource_loan_events_resource ON dqa_business.resource_loan_events(tenant_id,resource_kind,resource_id,created_at DESC);
ALTER TABLE dqa_business.resource_loan_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE dqa_business.resource_loan_events FORCE ROW LEVEL SECURITY;
CREATE TRIGGER append_only BEFORE UPDATE OR DELETE ON dqa_business.resource_loan_events FOR EACH ROW EXECUTE FUNCTION dqa_private.reject_immutable_change();
CREATE TRIGGER append_audit AFTER INSERT ON dqa_business.resource_loan_events FOR EACH ROW EXECUTE FUNCTION dqa_private.record_audit();
REVOKE ALL ON dqa_private.resource_loan_operations,dqa_business.resource_loan_events FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION dqa_private.can_record_resource_loan(p_tenant uuid,p_kind text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT coalesce(p_kind IN('equipment','material'),false) AND dqa_private.can(p_tenant,CASE WHEN p_kind='material' THEN 'materials.read' ELSE 'equipment.read' END) AND EXISTS(SELECT 1 FROM dqa_business.memberships m JOIN dqa_business.roles r ON r.tenant_id=m.tenant_id AND r.id=m.role_id WHERE m.tenant_id=p_tenant AND m.id=dqa_private.member_id(p_tenant) AND m.deleted_at IS NULL AND r.enabled AND (r.is_tenant_admin OR ((r.systems&&ARRAY['lms','lab']) AND (r.review_level=1 OR (CASE WHEN p_kind='material' THEN 'materials.manage' ELSE 'equipment.manage' END)=ANY(r.permissions) OR 'lab.execute'=ANY(r.permissions)))))
$$;
CREATE FUNCTION dqa_private.can_read_loan_signature(p_tenant uuid,p_borrow uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM dqa_business.borrows b WHERE b.tenant_id=p_tenant AND b.id=p_borrow AND dqa_private.can(p_tenant) AND (b.borrower_member_id=dqa_private.member_id(p_tenant) OR dqa_private.can_record_resource_loan(p_tenant,CASE WHEN b.equipment_id IS NULL THEN 'material' ELSE 'equipment' END) OR EXISTS(SELECT 1 FROM dqa_business.resource_loan_events e WHERE e.tenant_id=p_tenant AND e.borrow_id=b.id AND e.supervisor_member_id=dqa_private.member_id(p_tenant))))
$$;
REVOKE ALL ON FUNCTION dqa_private.can_record_resource_loan(uuid,text),dqa_private.can_read_loan_signature(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

-- A transaction-bound, actor-bound permit opens only this handover, preserving all other workflow gates.
DO $gate$ DECLARE body text:=pg_get_functiondef('dqa_private.workflow_policy_gate()'::regprocedure);needle text:='BEGIN';addition text:=$permit$
 IF TG_TABLE_SCHEMA='dqa_business' AND TG_TABLE_NAME='borrows' AND EXISTS(SELECT 1 FROM dqa_private.resource_loan_operations p WHERE p.tenant_id=NEW.tenant_id AND p.borrow_id=NEW.id AND p.actor_id=auth.uid() AND p.state='BUILDING' AND p.transaction_id=txid_current() AND p.from_status IS NOT DISTINCT FROM CASE WHEN TG_OP='UPDATE' THEN OLD.status ELSE NULL END AND p.to_status=NEW.status) THEN RETURN NEW;END IF;
$permit$;BEGIN
 IF position('resource_loan_operations' IN body)>0 OR position(needle IN body)=0 THEN RAISE EXCEPTION 'RESOURCE_LOAN_GATE_BASELINE_CHANGED';END IF;
 EXECUTE overlay(body placing needle||addition from position(needle IN body) for length(needle));
END $gate$;

CREATE FUNCTION dqa_private.validate_resource_loan(p_tenant uuid,p_command jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE action text:=p_command->>'action';kind text:=p_command->>'kind';image bytea;due date;
BEGIN
 IF NOT dqa_private.can_record_resource_loan(p_tenant,kind) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='LOAN_ACCESS_DENIED';END IF;
 IF jsonb_typeof(p_command) IS DISTINCT FROM 'object' OR coalesce(action,'') NOT IN('BORROW','RETURN') OR NOT(p_command ?& ARRAY['action','kind','resource_id','expected_revision','reason','signature_data','signer_confirmed']) OR (p_command-ARRAY['action','kind','resource_id','expected_revision','reason','signature_data','signer_confirmed','borrower_id','supervisor_id','supervisor_confirmed','quantity','return_date','borrow_id','borrow_revision'])<>'{}' OR octet_length(p_command::text)>1500000 OR jsonb_typeof(p_command->'resource_id') IS DISTINCT FROM 'string' OR jsonb_typeof(p_command->'expected_revision') IS DISTINCT FROM 'number' OR coalesce(p_command->>'resource_id','')!~'^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' OR coalesce(p_command->>'expected_revision','')!~'^[1-9][0-9]{0,14}$' OR jsonb_typeof(p_command->'reason') IS DISTINCT FROM 'string' OR length(btrim(p_command->>'reason')) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='LOAN_FIELDS_INVALID';END IF;
 IF p_command->'signer_confirmed' IS DISTINCT FROM 'true'::jsonb OR jsonb_typeof(p_command->'signature_data') IS DISTINCT FROM 'string' OR length(p_command->>'signature_data') NOT BETWEEN 40 AND 1400000 OR p_command->>'signature_data'!~'^data:image/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$' THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='LOAN_SIGNATURE_REQUIRED';END IF;
 BEGIN image:=decode(split_part(p_command->>'signature_data',',',2),'base64');EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'LOAN_SIGNATURE_REQUIRED';END;
 IF NOT (left(p_command->>'signature_data',15)='data:image/png;' AND encode(substring(image FROM 1 FOR 8),'hex')='89504e470d0a1a0a' OR left(p_command->>'signature_data',16)='data:image/jpeg;' AND encode(substring(image FROM 1 FOR 3),'hex')='ffd8ff') THEN RAISE EXCEPTION 'LOAN_SIGNATURE_REQUIRED';END IF;
 IF action='BORROW' THEN
  IF p_command ?| ARRAY['borrow_id','borrow_revision'] OR NOT(p_command ?& ARRAY['borrower_id','supervisor_id','supervisor_confirmed','quantity','return_date']) OR coalesce(p_command->>'borrower_id','')!~'^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' OR coalesce(p_command->>'supervisor_id','')!~'^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' OR p_command->'supervisor_confirmed' IS DISTINCT FROM 'true'::jsonb OR jsonb_typeof(p_command->'quantity') IS DISTINCT FROM 'number' OR coalesce(p_command->>'quantity','')!~'^[0-9]+([.][0-9]{1,6})?$' OR (p_command->>'quantity')::numeric NOT BETWEEN 0.000001 AND 999999999 OR kind='equipment' AND (p_command->>'quantity')::numeric<>1 THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='LOAN_FIELDS_INVALID';END IF;
  IF NOT EXISTS(SELECT 1 FROM dqa_business.memberships m JOIN dqa_business.roles r ON r.tenant_id=m.tenant_id AND r.id=m.role_id WHERE m.tenant_id=p_tenant AND m.id=(p_command->>'borrower_id')::uuid AND m.enabled AND m.deleted_at IS NULL AND r.enabled) THEN RAISE EXCEPTION 'LOAN_BORROWER_INVALID';END IF;
  IF NOT EXISTS(SELECT 1 FROM dqa_business.memberships m JOIN dqa_business.roles r ON r.tenant_id=m.tenant_id AND r.id=m.role_id WHERE m.tenant_id=p_tenant AND m.id=(p_command->>'supervisor_id')::uuid AND m.enabled AND m.deleted_at IS NULL AND r.enabled AND (r.is_tenant_admin OR r.review_level=1 AND 'lms'=ANY(r.systems))) THEN RAISE EXCEPTION 'LOAN_SUPERVISOR_REQUIRED';END IF;
  BEGIN IF coalesce(p_command->>'return_date','')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN RAISE EXCEPTION 'DATE';END IF;due:=(p_command->>'return_date')::date;IF NOT isfinite(due) OR due<(clock_timestamp() AT TIME ZONE 'Asia/Taipei')::date THEN RAISE EXCEPTION 'DATE';END IF;EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'LOAN_DATE_INVALID';END;
 ELSE
  IF p_command ?| ARRAY['borrower_id','supervisor_id','supervisor_confirmed','quantity','return_date'] OR NOT(p_command ?& ARRAY['borrow_id','borrow_revision']) OR coalesce(p_command->>'borrow_id','')!~'^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' OR coalesce(p_command->>'borrow_revision','')!~'^[1-9][0-9]{0,14}$' THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='LOAN_FIELDS_INVALID';END IF;
 END IF;
END $$;
REVOKE ALL ON FUNCTION dqa_private.validate_resource_loan(uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION dqa_business.prepare_resource_loan(p_tenant uuid,p_operation uuid,p_command jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE fp text;op dqa_private.resource_loan_operations;
BEGIN
 PERFORM dqa_private.validate_resource_loan(p_tenant,p_command);IF p_operation IS NULL THEN RAISE EXCEPTION 'LOAN_FIELDS_INVALID';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('resource-loan-prepare:'||p_tenant||':'||auth.uid(),0));fp:=encode(sha256(convert_to(p_command::text,'UTF8')),'hex');
 SELECT * INTO op FROM dqa_private.resource_loan_operations WHERE tenant_id=p_tenant AND id=p_operation;
 IF FOUND THEN IF op.actor_id<>auth.uid() OR op.fingerprint<>fp THEN RAISE EXCEPTION 'LOAN_OPERATION_CONFLICT';END IF;IF op.state='SAVED' THEN RETURN op.result;END IF;IF op.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'LOAN_OPERATION_EXPIRED';END IF;RETURN jsonb_build_object('id',op.id,'state',op.state);END IF;
 IF (SELECT count(*) FROM dqa_private.resource_loan_operations WHERE tenant_id=p_tenant AND actor_id=auth.uid() AND created_at>clock_timestamp()-interval '10 minutes')>=50 THEN RAISE EXCEPTION 'LOAN_RATE_LIMITED';END IF;
 INSERT INTO dqa_private.resource_loan_operations(tenant_id,id,actor_id,fingerprint) VALUES(p_tenant,p_operation,auth.uid(),fp);RETURN jsonb_build_object('id',p_operation,'state','PLANNED');
END $$;

CREATE FUNCTION dqa_business.execute_resource_loan(p_tenant uuid,p_operation uuid,p_command jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE op dqa_private.resource_loan_operations;loan dqa_business.borrows;eq dqa_business.equipment;mat dqa_business.materials;
 kind text:=p_command->>'kind';action text:=p_command->>'action';target uuid:=(p_command->>'resource_id')::uuid;expected bigint:=(p_command->>'expected_revision')::bigint;
 actor uuid;due timestamptz;qty numeric;label text;code text;unit text;supervisor uuid;loan_id uuid;event_id uuid:=gen_random_uuid();receipt jsonb;final_revision bigint;before_available numeric;
BEGIN
 PERFORM dqa_private.validate_resource_loan(p_tenant,p_command);
 PERFORM pg_advisory_xact_lock(hashtextextended('workspace-access:'||p_tenant,0));PERFORM pg_advisory_xact_lock(hashtextextended('case-maintenance:'||p_tenant,0));PERFORM pg_advisory_xact_lock(hashtextextended('schedule-drafts:'||p_tenant,0));PERFORM pg_advisory_xact_lock(hashtextextended('resources:'||p_tenant,0));
 SELECT * INTO op FROM dqa_private.resource_loan_operations WHERE tenant_id=p_tenant AND id=p_operation AND actor_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR op.fingerprint<>encode(sha256(convert_to(p_command::text,'UTF8')),'hex') THEN RAISE EXCEPTION 'LOAN_OPERATION_CONFLICT';END IF;
 IF op.state='SAVED' THEN RETURN op.result;END IF;IF op.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'LOAN_OPERATION_EXPIRED';END IF;
 actor:=dqa_private.member_id(p_tenant);
 IF kind='equipment' THEN SELECT * INTO eq FROM dqa_business.equipment WHERE tenant_id=p_tenant AND id=target AND deleted_at IS NULL FOR UPDATE;IF NOT FOUND OR eq.revision<>expected THEN RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='REVISION_CONFLICT';END IF;label:=eq.name;code:=eq.legacy_id;unit:='台';
 ELSE SELECT * INTO mat FROM dqa_business.materials WHERE tenant_id=p_tenant AND id=target AND deleted_at IS NULL FOR UPDATE;IF NOT FOUND OR mat.revision<>expected THEN RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='REVISION_CONFLICT';END IF;label:=mat.name;code:=mat.legacy_id;unit:=mat.unit;before_available:=mat.available_quantity;END IF;
 IF action='BORROW' THEN
  loan_id:=p_operation;qty:=(p_command->>'quantity')::numeric;supervisor:=(p_command->>'supervisor_id')::uuid;due:=(((p_command->>'return_date')::date+1)::timestamp AT TIME ZONE 'Asia/Taipei');
  IF kind='equipment' THEN
   IF eq.operational_status<>'IDLE' OR EXISTS(SELECT 1 FROM dqa_business.borrows b WHERE b.tenant_id=p_tenant AND b.equipment_id=target AND b.status IN('PENDING','APPROVED','ON_LOAN')) THEN RAISE EXCEPTION 'LOAN_RESOURCE_UNAVAILABLE';END IF;
   IF EXISTS(SELECT 1 FROM dqa_business.schedule_equipment a JOIN dqa_business.schedules s ON s.tenant_id=a.tenant_id AND s.id=a.schedule_id WHERE a.tenant_id=p_tenant AND a.equipment_id=target AND a.released_at IS NULL AND s.status NOT IN('CANCELLED','COMPLETED') AND dqa_private.case_row_active(p_tenant,'schedules',s.id) AND (a.reserve_from<due AND clock_timestamp()<a.reserve_until OR s.status IN('RUNNING','PAUSED'))) THEN RAISE EXCEPTION 'LOAN_SCHEDULE_CONFLICT';END IF;
   IF EXISTS(SELECT 1 FROM dqa_business.schedule_drafts d JOIN dqa_business.requests q ON q.tenant_id=d.tenant_id AND q.id=d.request_id WHERE d.tenant_id=p_tenant AND q.execution_kind='REAL' AND q.status NOT IN('CANCELLED','CLOSED','COMPLETED') AND dqa_private.case_row_active(p_tenant,'requests',q.id) AND jsonb_path_exists(d.plan,'$.**.equipment_id ? (@ == $equipment)',jsonb_build_object('equipment',target::text)) AND coalesce((d.plan->>'reserve_until')::timestamptz,(((d.plan->>'end_date')::date+1)::timestamp AT TIME ZONE 'Asia/Taipei'), 'infinity'::timestamptz)>clock_timestamp() AND coalesce((d.plan->>'reserve_from')::timestamptz,((d.plan->>'start_date')::date::timestamp AT TIME ZONE 'Asia/Taipei'),'-infinity'::timestamptz)<due) THEN RAISE EXCEPTION 'LOAN_SCHEDULE_CONFLICT';END IF;
  ELSE IF mat.status<>'AVAILABLE' OR mat.available_quantity<qty THEN RAISE EXCEPTION 'LOAN_STOCK_INSUFFICIENT';END IF;END IF;
  UPDATE dqa_private.resource_loan_operations SET state='BUILDING',borrow_id=loan_id,from_status=NULL,to_status='APPROVED',transaction_id=txid_current() WHERE tenant_id=p_tenant AND id=p_operation;
  INSERT INTO dqa_business.borrows(id,tenant_id,legacy_id,borrower_member_id,equipment_id,material_id,quantity,purpose,starts_at,due_at,status) VALUES(loan_id,p_tenant,'LOAN-'||upper(replace(loan_id::text,'-','')),(p_command->>'borrower_id')::uuid,CASE WHEN kind='equipment' THEN target END,CASE WHEN kind='material' THEN target END,qty,btrim(p_command->>'reason'),clock_timestamp(),due,'APPROVED') RETURNING * INTO loan;
  IF kind='equipment' THEN UPDATE dqa_business.equipment SET operational_status='ON_LOAN' WHERE tenant_id=p_tenant AND id=target RETURNING revision INTO final_revision;
  ELSE UPDATE dqa_business.materials SET available_quantity=available_quantity-qty WHERE tenant_id=p_tenant AND id=target RETURNING revision INTO final_revision;INSERT INTO dqa_business.material_transactions(tenant_id,material_id,borrow_id,actor_member_id,kind,available_delta,reason) VALUES(p_tenant,target,loan_id,actor,'RESERVATION',-qty,btrim(p_command->>'reason'));END IF;
 ELSE
  SELECT * INTO loan FROM dqa_business.borrows WHERE tenant_id=p_tenant AND id=(p_command->>'borrow_id')::uuid FOR UPDATE;
  IF NOT FOUND OR loan.status NOT IN('APPROVED','ON_LOAN') OR loan.revision<>(p_command->>'borrow_revision')::bigint OR (CASE WHEN kind='equipment' THEN loan.equipment_id IS DISTINCT FROM target ELSE loan.material_id IS DISTINCT FROM target END) THEN RAISE EXCEPTION 'LOAN_RETURN_CONFLICT';END IF;
  loan_id:=loan.id;qty:=loan.quantity;
  IF kind='equipment' THEN IF eq.operational_status<>'ON_LOAN' THEN RAISE EXCEPTION 'LOAN_RETURN_CONFLICT';END IF;
  ELSE IF mat.available_quantity+qty>mat.total_quantity THEN RAISE EXCEPTION 'LOAN_RETURN_CONFLICT';END IF;END IF;
  UPDATE dqa_private.resource_loan_operations SET state='BUILDING',borrow_id=loan_id,from_status=loan.status,to_status='RETURNED',transaction_id=txid_current() WHERE tenant_id=p_tenant AND id=p_operation;
  UPDATE dqa_business.borrows SET status='RETURNED' WHERE tenant_id=p_tenant AND id=loan_id RETURNING * INTO loan;
  IF kind='equipment' THEN UPDATE dqa_business.equipment SET operational_status='IDLE' WHERE tenant_id=p_tenant AND id=target RETURNING revision INTO final_revision;
  ELSE UPDATE dqa_business.materials SET available_quantity=available_quantity+qty,status=CASE WHEN status='OUT_OF_STOCK' THEN 'AVAILABLE' ELSE status END WHERE tenant_id=p_tenant AND id=target RETURNING revision INTO final_revision;INSERT INTO dqa_business.material_transactions(tenant_id,material_id,borrow_id,actor_member_id,kind,available_delta,reason) VALUES(p_tenant,target,loan_id,actor,'RETURN',qty,btrim(p_command->>'reason'));END IF;
 END IF;
 INSERT INTO dqa_business.resource_loan_events(id,tenant_id,borrow_id,phase,borrower_member_id,recorder_member_id,supervisor_member_id,resource_kind,resource_id,resource_code,resource_name,quantity,unit,reason,signature_data,signature_sha256) VALUES(event_id,p_tenant,loan_id,action,loan.borrower_member_id,actor,supervisor,kind,target,code,label,qty,unit,btrim(p_command->>'reason'),p_command->>'signature_data',encode(sha256(decode(split_part(p_command->>'signature_data',',',2),'base64')),'hex'));
 INSERT INTO dqa_business.resource_events(tenant_id,kind,resource_id,operation_id,actor_member_id,actor_label,action,reason,detail)
 VALUES(p_tenant,kind,target,p_operation,actor,(SELECT display_name FROM dqa_business.memberships WHERE tenant_id=p_tenant AND id=actor),CASE WHEN kind='equipment' THEN 'STATUS' ELSE 'STOCK' END,btrim(p_command->>'reason'),jsonb_build_object('borrow_id',loan_id,'loan_phase',action,'signature_event_id',event_id,'before_revision',expected,'after_revision',final_revision)||CASE WHEN kind='equipment' THEN jsonb_build_object('before_status',eq.operational_status,'after_status',CASE WHEN action='BORROW' THEN 'ON_LOAN' ELSE 'IDLE' END) ELSE jsonb_build_object('total_delta',0,'available_delta',CASE WHEN action='BORROW' THEN -qty ELSE qty END,'unit',unit) END);
 receipt:=jsonb_build_object('state','SAVED','id',p_operation,'borrow_id',loan_id,'borrow_code',loan.legacy_id,'action',action,'resource_revision',final_revision,'event_id',event_id);
 UPDATE dqa_private.resource_loan_operations SET state='SAVED',result=receipt,transaction_id=NULL WHERE tenant_id=p_tenant AND id=p_operation;RETURN receipt;
END $$;

CREATE FUNCTION dqa_business.resource_loan_result(p_tenant uuid,p_operation uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE op dqa_private.resource_loan_operations;
BEGIN
 IF NOT dqa_private.can(p_tenant) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='LOAN_ACCESS_DENIED';END IF;
 SELECT * INTO op FROM dqa_private.resource_loan_operations WHERE tenant_id=p_tenant AND id=p_operation AND actor_id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('id',p_operation,'state','NOT_FOUND');END IF;
 RETURN CASE WHEN op.state='SAVED' THEN op.result ELSE jsonb_build_object('id',op.id,'state',CASE WHEN op.expires_at<=clock_timestamp() THEN 'EXPIRED' ELSE 'PLANNED' END) END;
END $$;

CREATE FUNCTION dqa_business.resource_loan_signature(p_tenant uuid,p_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object('id',e.id,'borrow_id',e.borrow_id,'phase',e.phase,'data',e.signature_data,'sha256',e.signature_sha256,'verification',e.verification) FROM dqa_business.resource_loan_events e WHERE e.tenant_id=p_tenant AND e.id=p_id AND dqa_private.can_read_loan_signature(p_tenant,e.borrow_id)
$$;
CREATE FUNCTION dqa_business.resource_loan_snapshot(p_tenant uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object('available',true,'active',coalesce(jsonb_agg(jsonb_build_object('id',b.id,'code',b.legacy_id,'equipment_id',b.equipment_id,'material_id',b.material_id,'borrower_id',b.borrower_member_id,'borrower',m.display_name,'due_at',b.due_at,'quantity',b.quantity)),'[]')) FROM dqa_business.borrows b JOIN dqa_business.memberships m ON m.tenant_id=b.tenant_id AND m.id=b.borrower_member_id WHERE b.tenant_id=p_tenant AND b.status IN('APPROVED','ON_LOAN') AND dqa_private.can(p_tenant,CASE WHEN b.equipment_id IS NULL THEN 'materials.read' ELSE 'equipment.read' END)
$$;
CREATE FUNCTION dqa_business.resource_loan_context(p_tenant uuid,p_kind text,p_resource uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE result jsonb;can_manage boolean;resource jsonb;loans jsonb;events jsonb;
BEGIN
 IF p_kind NOT IN('equipment','material') OR NOT dqa_private.can(p_tenant,CASE WHEN p_kind='equipment' THEN 'equipment.read' ELSE 'materials.read' END) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='LOAN_ACCESS_DENIED';END IF;
 can_manage:=dqa_private.can_record_resource_loan(p_tenant,p_kind);
 IF p_kind='equipment' THEN SELECT jsonb_build_object('id',id,'revision',revision,'status',operational_status,'name',name,'deleted',deleted_at IS NOT NULL) INTO resource FROM dqa_business.equipment WHERE tenant_id=p_tenant AND id=p_resource;
 ELSE SELECT jsonb_build_object('id',id,'revision',revision,'status',status,'name',name,'available',available_quantity,'total',total_quantity,'unit',unit,'deleted',deleted_at IS NOT NULL) INTO resource FROM dqa_business.materials WHERE tenant_id=p_tenant AND id=p_resource;END IF;
 IF resource IS NULL THEN RAISE EXCEPTION 'LOAN_RESOURCE_UNAVAILABLE';END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO loans FROM(SELECT b.id,b.legacy_id,b.revision,b.status,b.quantity,b.purpose,b.starts_at,b.due_at,b.borrower_member_id,m.display_name borrower,dqa_private.can_read_loan_signature(p_tenant,b.id) can_view_signature FROM dqa_business.borrows b JOIN dqa_business.memberships m ON m.tenant_id=b.tenant_id AND m.id=b.borrower_member_id WHERE b.tenant_id=p_tenant AND CASE WHEN p_kind='equipment' THEN b.equipment_id=p_resource ELSE b.material_id=p_resource END ORDER BY CASE WHEN b.status IN('APPROVED','ON_LOAN') THEN 0 ELSE 1 END,b.created_at DESC LIMIT 1000)x;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO events FROM(SELECT e.id,e.borrow_id,e.phase,e.created_at,e.signature_sha256,e.reason,rec.display_name recorder,sup.display_name supervisor FROM dqa_business.resource_loan_events e JOIN dqa_business.memberships rec ON rec.tenant_id=e.tenant_id AND rec.id=e.recorder_member_id LEFT JOIN dqa_business.memberships sup ON sup.tenant_id=e.tenant_id AND sup.id=e.supervisor_member_id WHERE e.tenant_id=p_tenant AND e.resource_kind=p_kind AND e.resource_id=p_resource AND EXISTS(SELECT 1 FROM jsonb_array_elements(loans) b WHERE b->>'id'=e.borrow_id::text) ORDER BY e.created_at DESC LIMIT 2000)x;
 result:=jsonb_build_object('resource',resource,'can_manage',can_manage AND NOT (resource->>'deleted')::boolean,'loans',loans,'events',events,'history_limited',jsonb_array_length(loans)=1000);
 IF can_manage THEN
  RETURN result||jsonb_build_object('borrowers',coalesce((SELECT jsonb_agg(jsonb_build_object('id',m.id,'name',m.display_name) ORDER BY m.display_name) FROM dqa_business.memberships m JOIN dqa_business.roles r ON r.tenant_id=m.tenant_id AND r.id=m.role_id WHERE m.tenant_id=p_tenant AND m.enabled AND m.deleted_at IS NULL AND r.enabled),'[]'),'supervisors',coalesce((SELECT jsonb_agg(jsonb_build_object('id',m.id,'name',m.display_name) ORDER BY m.display_name) FROM dqa_business.memberships m JOIN dqa_business.roles r ON r.tenant_id=m.tenant_id AND r.id=m.role_id WHERE m.tenant_id=p_tenant AND m.enabled AND m.deleted_at IS NULL AND r.enabled AND (r.is_tenant_admin OR r.review_level=1 AND 'lms'=ANY(r.systems))),'[]'));
 END IF;
 RETURN result||jsonb_build_object('borrowers','[]'::jsonb,'supervisors','[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION dqa_business.prepare_resource_loan(uuid,uuid,jsonb),dqa_business.execute_resource_loan(uuid,uuid,jsonb),dqa_business.resource_loan_result(uuid,uuid),dqa_business.resource_loan_signature(uuid,uuid),dqa_business.resource_loan_context(uuid,text,uuid),dqa_business.resource_loan_snapshot(uuid) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION dqa_business.prepare_resource_loan(uuid,uuid,jsonb),dqa_business.execute_resource_loan(uuid,uuid,jsonb),dqa_business.resource_loan_result(uuid,uuid),dqa_business.resource_loan_signature(uuid,uuid),dqa_business.resource_loan_context(uuid,text,uuid),dqa_business.resource_loan_snapshot(uuid) TO authenticated;

-- Receiving/issuing stock remains usable while signed loans hold their own quantities.
-- Legacy untracked reservations retain their original protection; direct count edits stay blocked.
DO $stock$ DECLARE body text:=pg_get_functiondef('dqa_business.execute_resource_operation(uuid,uuid,jsonb)'::regprocedure);
 needle text:=$old$IF expected=0 OR reserved OR old_mat.status NOT IN ('AVAILABLE','OUT_OF_STOCK') THEN$old$;
 replacement text:=$new$IF expected=0 OR old_mat.status NOT IN ('AVAILABLE','OUT_OF_STOCK') OR (reserved AND EXISTS(SELECT 1 FROM dqa_business.borrows held WHERE held.tenant_id=p_tenant AND held.material_id=target AND held.status IN('REQUESTED','APPROVED') AND NOT EXISTS(SELECT 1 FROM dqa_business.resource_loan_events e WHERE e.tenant_id=p_tenant AND e.borrow_id=held.id AND e.phase='BORROW'))) THEN$new$;
BEGIN
 IF (length(body)-length(replace(body,needle,'')))/length(needle)<>1 THEN RAISE EXCEPTION 'RESOURCE_LOAN_STOCK_BASELINE_CHANGED';END IF;
 EXECUTE replace(body,needle,replacement);
END $stock$;
