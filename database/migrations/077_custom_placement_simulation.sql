-- A classified custom placement can use its signed duration for a simulation
-- or a supplier booking. An unverified profile cannot book internal equipment.
CREATE FUNCTION dqa_private.custom_placement_schedule_rule(t uuid, rid uuid)
RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object('mode','batch','calendar','continuous','daily_hours',24,'fixed_duration',false)
 FROM dqa_business.requests q
 JOIN dqa_business.trial_definitions trial ON trial.tenant_id=q.tenant_id AND trial.id=q.trial_id
 JOIN dqa_business.request_document_versions doc ON doc.tenant_id=q.tenant_id AND doc.request_id=q.id AND doc.id=q.request_document_version_id
 JOIN dqa_private.trial_type_settings ts ON ts.tenant_id=q.tenant_id AND ts.trial_id=q.trial_id
 JOIN dqa_private.trial_editor_settings editor ON editor.tenant_id=q.tenant_id AND editor.trial_id=q.trial_id
 WHERE q.tenant_id=t AND q.id=rid AND trial.enabled AND trial.profile_code='UNVERIFIED'
 AND ts.test_type IN ('PLACEMENT','POWERED_PLACEMENT')
 AND jsonb_array_length(editor.details->'equipment_ids')>0
 AND doc.payload->'trial_snapshot'=q.trial_snapshot AND doc.payload->>'specification'=q.specification
 AND doc.payload->>'trial_id'=q.trial_id::text AND q.trial_snapshot->>'version'=trial.specification_version
 AND (q.execution_kind='VIRTUAL' OR dqa_private.request_equipment_mode(t,rid)='OUTSOURCED')
$$;
REVOKE ALL ON FUNCTION dqa_private.custom_placement_schedule_rule(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

DO $migration$
DECLARE edit record; definition text;
BEGIN
 FOR edit IN SELECT * FROM (VALUES
   ('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',
    'rule:=rules->trial.profile_code;',
    'rule:=coalesce(rules->trial.profile_code,dqa_private.custom_placement_schedule_rule(p_tenant,req.id));'),
   ('dqa_private.batch_schedule_candidate(uuid,uuid,jsonb,jsonb,timestamp with time zone)',
    'NOT(patterns ? trial.profile_code) THEN',
    'NOT(patterns ? trial.profile_code) AND dqa_private.custom_placement_schedule_rule(tid,rid) IS NULL THEN')
 ) AS edits(signature,original,replacement) LOOP
   definition:=pg_get_functiondef(edit.signature::regprocedure);
   IF (length(definition)-length(replace(definition,edit.original,'')))/length(edit.original) <> 1 THEN
     RAISE EXCEPTION 'CUSTOM_SCHEDULE_BASELINE_CHANGED: %',edit.signature;
   END IF;
   EXECUTE replace(definition,edit.original,edit.replacement);
 END LOOP;
END $migration$;
