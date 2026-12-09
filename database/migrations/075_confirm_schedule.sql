-- Confirmation reserves immediately. The existing signed request stages continue
-- to control lab receipt. Unconfirmed drafts from older versions stay drafts.
CREATE FUNCTION dqa_private.reserve_confirmed_plan(t uuid, op uuid, receipt jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE q dqa_business.requests; d dqa_business.schedule_drafts; s dqa_business.schedules;
 p jsonb; a jsonb; book jsonb; sid uuid; old_status text;
BEGIN
 SELECT * INTO STRICT d FROM dqa_business.schedule_drafts WHERE tenant_id=t AND id=(receipt->>'draft_id')::uuid FOR UPDATE;
 SELECT * INTO STRICT q FROM dqa_business.requests WHERE tenant_id=t AND id=d.request_id FOR UPDATE;
 IF d.revision<>(receipt->>'revision')::bigint OR d.document_version_id IS DISTINCT FROM q.request_document_version_id
 OR d.request_revision<>q.revision THEN RAISE EXCEPTION 'REVISION_CONFLICT'; END IF;
 IF NOT dqa_private.preapproval_can_plan(t,q.id) OR NOT EXISTS(SELECT 1 FROM dqa_private.human_workflow_policy WHERE tenant_id=t AND enabled) THEN RAISE EXCEPTION 'PLANNING_ACCESS_DENIED'; END IF;
 p:=d.plan;
 IF NOT dqa_private.preapproval_document(t,q.request_document_version_id) THEN
  book:=jsonb_build_object('request_id',q.id,'action','BOOK','expected_request_revision',q.revision,
   'expected_draft_revision',d.revision,'expected_schedule_revision',0,'expected_report_revision',0,
   'signature_data','','comment','','upload_id',NULL);
  PERFORM dqa_business.prepare_human_operation(t,op,book);
  PERFORM dqa_business.execute_human_operation(t,op,book,NULL);
  SELECT id INTO STRICT sid FROM dqa_business.schedules WHERE tenant_id=t AND request_id=q.id AND status='AWAITING_RECEIPT';
 ELSE
  SELECT * INTO s FROM dqa_business.schedules WHERE tenant_id=t AND request_id=q.id AND status NOT IN ('CANCELLED','DRAFT') FOR UPDATE;
  IF s.id IS NOT NULL AND (s.status<>'PENDING_APPROVAL' OR s.draft_id IS DISTINCT FROM d.id OR s.plan->>'document_id' IS DISTINCT FROM q.request_document_version_id::text) THEN RAISE EXCEPTION 'PREAPPROVAL_STATE_INVALID'; END IF;
  sid:=coalesce(s.id,gen_random_uuid());old_status:=s.status;
  PERFORM dqa_private.human_permit(t,op,'schedules',sid,old_status,'PENDING_APPROVAL');
  IF s.id IS NULL THEN
   INSERT INTO dqa_business.schedules(id,tenant_id,legacy_id,request_id,executor_member_id,starts_at,ends_at,preparation_minutes,cleanup_minutes,status,draft_id,plan,sample_code,reserve_from,reserve_until,execution_kind)
    VALUES(sid,t,'SCH-'||q.legacy_id||'-'||sid,q.id,(p->>'executor_id')::uuid,(p->>'starts_at')::timestamptz,(p->>'ends_at')::timestamptz,(p->>'preparation_minutes')::int,(p->>'cleanup_minutes')::int,'PENDING_APPROVAL',d.id,p,p->>'sample_code',(p->>'reserve_from')::timestamptz,(p->>'reserve_until')::timestamptz,q.execution_kind);
  ELSE
   UPDATE dqa_business.schedules SET executor_member_id=(p->>'executor_id')::uuid,starts_at=(p->>'starts_at')::timestamptz,ends_at=(p->>'ends_at')::timestamptz,
    preparation_minutes=(p->>'preparation_minutes')::int,cleanup_minutes=(p->>'cleanup_minutes')::int,
    plan=p,sample_code=p->>'sample_code',reserve_from=(p->>'reserve_from')::timestamptz,reserve_until=(p->>'reserve_until')::timestamptz WHERE id=sid AND tenant_id=t;
   UPDATE dqa_business.schedule_equipment SET released_at=clock_timestamp() WHERE tenant_id=t AND schedule_id=sid AND released_at IS NULL;
  END IF;
  IF q.execution_kind='REAL' THEN
   FOR a IN SELECT value FROM jsonb_array_elements(p->'allocations') LOOP
    INSERT INTO dqa_business.schedule_equipment(tenant_id,schedule_id,equipment_id,reserve_from,reserve_until,allocated_units,sample_quantity)
    VALUES(t,sid,(a->>'equipment_id')::uuid,(p->>'reserve_from')::timestamptz,(p->>'reserve_until')::timestamptz,(a->>'space_units')::integer,(a->>'quantity')::integer)
    ON CONFLICT(tenant_id,schedule_id,equipment_id) DO UPDATE SET released_at=NULL,reserve_from=excluded.reserve_from,reserve_until=excluded.reserve_until,allocated_units=excluded.allocated_units,sample_quantity=excluded.sample_quantity;
   END LOOP;
  END IF;
  DELETE FROM dqa_private.human_permits WHERE tenant_id=t AND operation_id=op AND transaction_id=txid_current();
 END IF;
 RETURN receipt||jsonb_build_object('scope','CONFIRMED','reserved',q.execution_kind='REAL','schedule_id',sid);
END $$;
REVOKE ALL ON FUNCTION dqa_private.reserve_confirmed_plan(uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION dqa_business.confirm_schedule(p_tenant uuid,p_operation uuid,p_command jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE o dqa_private.schedule_draft_operations;confirmed_receipt jsonb;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('workspace-access:'||p_tenant,0));
 SELECT * INTO o FROM dqa_private.schedule_draft_operations WHERE tenant_id=p_tenant AND id=p_operation AND actor_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR NOT dqa_private.can_read_request(p_tenant,(p_command->>'request_id')::uuid) OR o.fingerprint IS DISTINCT FROM encode(sha256(convert_to(p_command::text,'UTF8')),'hex') THEN RAISE EXCEPTION 'PLANNING_OPERATION_CONFLICT';END IF;
 IF o.state='SAVED' THEN
  IF o.result->>'scope'='CONFIRMED' THEN RETURN o.result;END IF;
  RAISE EXCEPTION 'PLANNING_OPERATION_CONFLICT';
 END IF;
 confirmed_receipt:=dqa_private.reserve_confirmed_plan(p_tenant,p_operation,dqa_business.execute_schedule_draft(p_tenant,p_operation,p_command));
 UPDATE dqa_private.schedule_draft_operations SET result=confirmed_receipt WHERE tenant_id=p_tenant AND id=p_operation;
 RETURN confirmed_receipt;
END $$;

CREATE FUNCTION dqa_business.confirm_schedule_batch(p_tenant uuid,p_operation uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE o dqa_private.schedule_batch_operations; packet jsonb; item jsonb; receipts jsonb:='[]'; child uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('workspace-access:'||p_tenant,0));
 SELECT * INTO o FROM dqa_private.schedule_batch_operations WHERE tenant_id=p_tenant AND id=p_operation AND actor=auth.uid() FOR UPDATE;
 IF NOT FOUND OR NOT dqa_private.can(p_tenant,'schedules.plan') OR o.member_id IS DISTINCT FROM dqa_private.member_id(p_tenant) THEN RAISE EXCEPTION 'BATCH_ACCESS_DENIED';END IF;
 IF o.state='SAVED' THEN
  IF o.results->0->>'scope'='CONFIRMED' THEN RETURN dqa_private.batch_schedule_packet(o);END IF;
  RAISE EXCEPTION 'BATCH_OPERATION_CONFLICT';
 END IF;
 packet:=dqa_business.execute_schedule_batch(p_tenant,p_operation);
 FOR item IN SELECT value FROM jsonb_array_elements(packet->'results') LOOP
  child:=(item->>'operation_id')::uuid;
  item:=dqa_private.reserve_confirmed_plan(p_tenant,child,item);
  UPDATE dqa_private.schedule_draft_operations SET result=item WHERE tenant_id=p_tenant AND id=child;
  receipts:=receipts||jsonb_build_array(item);
 END LOOP;
 UPDATE dqa_private.schedule_batch_operations SET results=receipts WHERE tenant_id=p_tenant AND id=p_operation RETURNING * INTO o;
 RETURN dqa_private.batch_schedule_packet(o);
END $$;
REVOKE ALL ON FUNCTION dqa_business.confirm_schedule(uuid,uuid,jsonb),dqa_business.confirm_schedule_batch(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION dqa_business.confirm_schedule(uuid,uuid,jsonb),dqa_business.confirm_schedule_batch(uuid,uuid) TO authenticated;

DO $patch$ DECLARE r record; def text; previous_sig text;
BEGIN FOR r IN SELECT * FROM (VALUES
 ('dqa_business.execute_human_operation(uuid,uuid,jsonb,text)',
 $a$SELECT jsonb_agg(v->'equipment_id') INTO data$a$,
 $b$SELECT coalesce(jsonb_agg(v->'equipment_id'),'[]'::jsonb) INTO data$b$),
 ('dqa_private.batch_schedule_packet(dqa_private.schedule_batch_operations)',
 $a$'scope','DRAFT_ONLY','reserved',false$a$,
 $b$'scope',CASE WHEN o.results->0->>'scope'='CONFIRMED' THEN 'CONFIRMED' ELSE 'DRAFT_ONLY' END,
 'reserved',EXISTS(SELECT 1 FROM jsonb_array_elements(o.results) e WHERE e->>'reserved'='true')$b$),
 ('dqa_private.apply_schedule_calendar(uuid,uuid,jsonb)',
 $a$repair:=dqa_private.calendar_repair_id(p_tenant,p_request);$a$,
 $b$repair:=dqa_private.calendar_repair_id(p_tenant,p_request);
 IF repair IS NULL AND q.status='AWAITING_LMS_REVIEW' AND q.request_review_level=0 THEN
  SELECT id INTO repair FROM dqa_business.schedules WHERE tenant_id=p_tenant AND request_id=q.id AND status='PENDING_APPROVAL' AND plan->>'document_id'=q.request_document_version_id::text;
 END IF;$b$),
 ('dqa_private.preapproval_transition(uuid,uuid,uuid,text,text)',
 $a$receipt.operation_id IS NULL OR s.id IS NOT NULL OR$a$,
 $b$receipt.operation_id IS NULL OR (s.id IS NOT NULL AND (s.status<>'PENDING_APPROVAL' OR s.draft_id IS DISTINCT FROM d.id OR (s.plan-ARRAY['sample_code','sample_revision']) IS DISTINCT FROM (d.plan-ARRAY['sample_code','sample_revision']))) OR$b$),
 ('dqa_private.preapproval_transition(uuid,uuid,uuid,text,text)',
 $a$  PERFORM dqa_private.human_permit(p_tenant,p_operation,'schedules',sid,NULL,'PENDING_APPROVAL');$a$,
 $b$  IF s.id IS NOT NULL THEN
   PERFORM dqa_private.human_permit(p_tenant,p_operation,'schedules',s.id,s.status,s.status);
   UPDATE dqa_business.schedules SET plan=d.plan,sample_code=d.plan->>'sample_code' WHERE tenant_id=p_tenant AND id=s.id;
  ELSE
  PERFORM dqa_private.human_permit(p_tenant,p_operation,'schedules',sid,NULL,'PENDING_APPROVAL');$b$),
 ('dqa_private.preapproval_transition(uuid,uuid,uuid,text,text)',
 $a$ ELSIF p_stage='LMS_2' THEN$a$,
 $b$  END IF;
 ELSIF p_stage='LMS_1' AND p_decision='RETURN' AND s.status='PENDING_APPROVAL' THEN
  PERFORM dqa_private.human_permit(p_tenant,p_operation,'schedules',s.id,s.status,'CANCELLED');
  UPDATE dqa_business.schedules SET status='CANCELLED' WHERE tenant_id=p_tenant AND id=s.id;
  UPDATE dqa_business.schedule_equipment SET released_at=clock_timestamp() WHERE tenant_id=p_tenant AND schedule_id=s.id AND released_at IS NULL;
 ELSIF p_stage='LMS_2' THEN$b$)
 ) edits(sig,a,b) ORDER BY sig LOOP
  IF previous_sig IS DISTINCT FROM r.sig THEN
   IF previous_sig IS NOT NULL THEN EXECUTE def;END IF;
   def:=pg_get_functiondef(r.sig::regprocedure);
   previous_sig:=r.sig;
  END IF;
  IF (length(def)-length(replace(def,r.a,'')))/length(r.a)<>1 THEN RAISE EXCEPTION 'SCHEDULE_CONFIRM_BASELINE_CHANGED: %',r.sig;END IF;
  def:=replace(def,r.a,r.b);
 END LOOP;
 EXECUTE def;
END $patch$;
