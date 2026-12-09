-- Finishing an earlier job legitimately increments a device's revision twice.
-- Revalidate the later reservation against current resources while keeping the
-- original booking receipt intact. Unrelated edits still require a new preview.
CREATE FUNCTION dqa_private.recheck_reserved_plan(t uuid, cmd jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE
  reservation dqa_business.schedules;
  entry record;
  expected bigint;
  actual bigint;
  updates bigint;
  status_only boolean;
  original_versions jsonb := cmd#>'{data,equipment_revisions}';
  versions jsonb := original_versions;
  checked jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('workspace-access:'||t,0));
  SELECT s.* INTO reservation FROM dqa_business.schedules s
  JOIN dqa_business.requests q ON q.tenant_id=s.tenant_id AND q.id=s.request_id
  JOIN dqa_business.schedule_drafts d ON d.tenant_id=t AND d.id=s.draft_id AND d.request_id=q.id
  WHERE s.tenant_id=t AND s.request_id=(cmd->>'request_id')::uuid
    AND s.status='PENDING_APPROVAL' AND q.status='AWAITING_LMS_REVIEW' AND q.request_review_level=0
    AND s.plan->>'document_id'=q.request_document_version_id::text
    AND s.plan->'equipment_revisions'=original_versions AND d.revision=(cmd->>'expected_draft_revision')::bigint;
  IF NOT FOUND THEN RETURN dqa_private.schedule_draft_plan(t,cmd); END IF;

  FOR entry IN SELECT * FROM jsonb_each_text(original_versions) LOOP
    expected:=entry.value::bigint;
    SELECT revision INTO actual FROM dqa_business.equipment WHERE tenant_id=t AND id=entry.key::uuid;
    IF actual IS DISTINCT FROM expected THEN
      SELECT count(*),bool_and(operation='UPDATE' AND 'operational_status'=ANY(changed_columns)
        AND changed_columns <@ ARRAY['operational_status','revision','updated_at']::text[])
      INTO updates,status_only FROM dqa_business.audit_events
      WHERE tenant_id=t AND table_name='equipment' AND record_id=entry.key::uuid AND created_at>reservation.updated_at;
      IF actual IS NULL OR actual<=expected OR updates<>actual-expected OR status_only IS DISTINCT FROM true THEN
        RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='REVISION_CONFLICT';
      END IF;
      versions:=versions||jsonb_build_object(entry.key,actual);
    END IF;
  END LOOP;
  IF versions=original_versions THEN RETURN dqa_private.schedule_draft_plan(t,cmd); END IF;
  checked:=dqa_private.schedule_draft_plan(t,jsonb_set(cmd,'{data,equipment_revisions}',versions));
  IF (checked-ARRAY['equipment_revisions','sample_code','sample_revision'])
      IS DISTINCT FROM (reservation.plan-ARRAY['equipment_revisions','sample_code','sample_revision']) THEN
    RAISE EXCEPTION 'PREAPPROVAL_PLAN_REQUIRED';
  END IF;
  RETURN jsonb_set(checked,'{equipment_revisions}',original_versions);
END $$;
REVOKE ALL ON FUNCTION dqa_private.recheck_reserved_plan(uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;

DO $migration$
DECLARE sig text; definition text; marker text:='dqa_private.schedule_draft_plan(p_tenant,';
BEGIN
  FOREACH sig IN ARRAY ARRAY[
    'dqa_business.save_preapproval_sample_numbers(uuid,uuid,uuid,uuid,bigint,integer,bigint,text,jsonb)',
    'dqa_private.preapproval_bind_plan(uuid,uuid,jsonb,jsonb,bigint,boolean)',
    'dqa_private.preapproval_transition(uuid,uuid,uuid,text,text)'
  ] LOOP
    definition:=pg_get_functiondef(sig::regprocedure);
    IF (length(definition)-length(replace(definition,marker,'')))/length(marker)<>1 THEN
      RAISE EXCEPTION 'RESERVED_EQUIPMENT_BASELINE_CHANGED: %',sig;
    END IF;
    EXECUTE replace(definition,marker,'dqa_private.recheck_reserved_plan(p_tenant,');
  END LOOP;
END $migration$;
