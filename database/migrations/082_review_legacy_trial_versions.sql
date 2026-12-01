-- Revising a draft may bind it to an updated catalog. Verify the version shown
-- to the editor under the same row lock as the write and signature.
DO $migration$
DECLARE edit record; definition text;
BEGIN
 FOR edit IN SELECT * FROM (VALUES
  ('dqa_business.update_request_draft(uuid,uuid,bigint,jsonb)',
   'PERFORM dqa_private.validate_draft(p_data);',
   $new$PERFORM dqa_private.validate_draft(p_data-'reviewed_trial_version');$new$),
  ('dqa_business.update_request_draft(uuid,uuid,bigint,jsonb)',
   $old$id=(p_data->>'trial_id')::uuid AND enabled;$old$,
   $new$id=(p_data->>'trial_id')::uuid AND enabled FOR SHARE;$new$),
  ('dqa_business.update_request_draft(uuid,uuid,bigint,jsonb)',
   ' END IF;
 UPDATE dqa_business.requests SET',
   $new$  IF (p_data ? 'reviewed_trial_version' OR
       (result.trial_id=trial.id AND result.trial_snapshot->>'version' IS DISTINCT FROM trial.specification_version))
     AND (jsonb_typeof(p_data->'reviewed_trial_version') IS DISTINCT FROM 'string' OR
          p_data->>'reviewed_trial_version' IS DISTINCT FROM trial.specification_version) THEN
    RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='DRAFT_TRIAL_VERSION_REVIEW_REQUIRED';
   END IF;
 END IF;
 UPDATE dqa_business.requests SET$new$),
  ('dqa_business.execute_request_operation(uuid,uuid,jsonb)',
   'id=req.trial_id AND enabled;',
   'id=req.trial_id AND enabled FOR SHARE;'),
  ('dqa_business.execute_request_operation(uuid,uuid,jsonb)',
   'IF trial.id IS NULL OR coalesce(length(btrim(req.product_code))',
   $new$IF trial.id IS NOT NULL AND req.trial_snapshot->>'version' IS DISTINCT FROM trial.specification_version THEN
    RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='DRAFT_TRIAL_VERSION_REVIEW_REQUIRED';
   END IF;
   IF trial.profile_code='COMPOUND_ENVIRONMENT' THEN
    PERFORM dqa_private.validate_compound_protocol(p_tenant,req.form_details->'compoundStages');
   END IF;
   IF trial.id IS NULL OR coalesce(length(btrim(req.product_code))$new$),
  ('dqa_business.execute_request_operation(uuid,uuid,jsonb)',
   $old$workflow_stage:='REQUEST_MANAGER';next_status:='AWAITING_LMS_REVIEW';$old$,
   $new$IF action='MANAGER_APPROVE' THEN
    SELECT * INTO trial FROM dqa_business.trial_definitions WHERE tenant_id=p_tenant AND id=req.trial_id AND enabled FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'TRIAL_NOT_AVAILABLE'; END IF;
    IF dqa_private.request_equipment_mode(p_tenant,req.id) IS DISTINCT FROM 'OUTSOURCED'
       AND doc.payload->'trial_snapshot'->>'version' IS DISTINCT FROM trial.specification_version THEN
     RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='SIGNED_TRIAL_VERSION_REVIEW_REQUIRED';
    END IF;
    IF trial.profile_code='COMPOUND_ENVIRONMENT' THEN
     PERFORM dqa_private.validate_compound_protocol(p_tenant,doc.payload->'form_details'->'compoundStages');
    END IF;
   END IF;
   workflow_stage:='REQUEST_MANAGER';next_status:='AWAITING_LMS_REVIEW';$new$),
  ('dqa_private.guard_compound_protocol()',
   $old$IF TG_OP='UPDATE' AND NEW.form_details IS NOT DISTINCT FROM OLD.form_details$old$,
   $new$IF TG_OP='UPDATE' AND OLD.status IN ('DRAFT','RETURNED') AND NEW.status=OLD.status
      AND NEW.trial_id IS NOT DISTINCT FROM OLD.trial_id
      AND NEW.form_details-'notes' IS NOT DISTINCT FROM OLD.form_details-'notes' THEN RETURN NEW;END IF;
   IF TG_OP='UPDATE' AND NEW.form_details IS NOT DISTINCT FROM OLD.form_details$new$),
  ('dqa_private.batch_schedule_candidate(uuid,uuid,jsonb,jsonb,timestamptz)',
   'IF NOT external AND NOT compound AND NOT(patterns ? trial.profile_code)',
   $new$IF dqa_private.request_equipment_mode(tid,q.id) IS DISTINCT FROM 'OUTSOURCED'
      AND q.trial_snapshot->>'version' IS DISTINCT FROM trial.specification_version THEN
    RETURN jsonb_build_object('reason_code','PLANNING_TRIAL_VERSION_CHANGED','checks',0);
   END IF;
   IF compound THEN
    BEGIN
     PERFORM dqa_private.validate_compound_protocol(tid,q.form_details->'compoundStages');
    EXCEPTION WHEN SQLSTATE '40001' OR SQLSTATE '22023' THEN
     IF SQLERRM IN ('COMPOUND_CATALOG_CHANGED','COMPOUND_PROTOCOL_INVALID','COMPOUND_PROTOCOL_REQUIRED') THEN
      RETURN jsonb_build_object('reason_code',SQLERRM,'checks',0);
     END IF;
     RAISE;
    END;
   END IF;
   IF NOT external AND NOT compound AND NOT(patterns ? trial.profile_code)$new$),
  ('dqa_private.calculate_schedule_draft_plan_v55(uuid,jsonb,boolean)',
   $old$IF q.request_document_version_id IS NULL OR q.quantity NOT BETWEEN 1 AND 1000$old$,
   $new$IF t.enabled AND q.trial_snapshot->>'version' IS DISTINCT FROM t.specification_version THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='PLANNING_TRIAL_VERSION_CHANGED';
   END IF;
   IF q.request_document_version_id IS NULL OR q.quantity NOT BETWEEN 1 AND 1000$new$),
  ('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',
   'IF FOUND AND rule IS NOT NULL AND NOT external',
   $new$IF FOUND AND rule IS NOT NULL AND dqa_private.request_equipment_mode(p_tenant,req.id) IS DISTINCT FROM 'OUTSOURCED'$new$)
 ) AS edits(signature,original,replacement) LOOP
   definition:=pg_get_functiondef(edit.signature::regprocedure);
   IF (length(definition)-length(replace(definition,edit.original,'')))/length(edit.original) <> 1 THEN
     RAISE EXCEPTION 'LEGACY_TRIAL_BASELINE_CHANGED: %',edit.signature;
   END IF;
   EXECUTE replace(definition,edit.original,edit.replacement);
 END LOOP;
END $migration$;
