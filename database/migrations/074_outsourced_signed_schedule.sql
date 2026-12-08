-- An outsourced request has no internal equipment to requalify. When the
-- catalog revision has moved, plan only from the matching submitted document.
DO $migration$
DECLARE
    signature regprocedure;
    definition text;
    original text;
    replacement text;
BEGIN
    signature := 'dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)'::regprocedure;
    original := $old$coalesce(req.trial_snapshot->>'version','')<>trial.specification_version$old$;
    replacement := $new$(coalesce(req.trial_snapshot->>'version','')<>trial.specification_version
      AND NOT EXISTS (
        SELECT 1 FROM dqa_business.request_document_versions doc
        WHERE doc.tenant_id = req.tenant_id AND doc.request_id = req.id
          AND doc.id = req.request_document_version_id
          AND dqa_private.request_equipment_mode(req.tenant_id, req.id) = 'OUTSOURCED'
          AND doc.payload->'trial_snapshot' = req.trial_snapshot
          AND doc.payload->>'trial_id' = trial.id::text
          AND req.trial_snapshot->>'trial_id' = trial.id::text
          AND nullif(btrim(req.trial_snapshot->>'version'),'') IS NOT NULL
          AND doc.payload->>'specification' = req.specification
          AND nullif(btrim(req.specification),'') IS NOT NULL
          AND doc.payload->'quantity' = to_jsonb(req.quantity)
      ))$new$;
    definition := pg_get_functiondef(signature);
    IF (length(definition)-length(replace(definition,original,'')))/length(original) <> 1 THEN
        RAISE EXCEPTION 'OUTSOURCED_PLANNER_BASELINE_CHANGED';
    END IF;
    definition := replace(definition,original,replacement);
    original := 'explicit_hours:=explicit_values[1];';
    replacement := $new$explicit_hours:=explicit_values[1];
    IF req.trial_snapshot->>'version' IS DISTINCT FROM trial.specification_version AND explicit_hours IS NULL THEN
        RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='PLANNING_DURATION_REQUIRED';
    END IF;$new$;
    IF (length(definition)-length(replace(definition,original,'')))/length(original) <> 1 THEN
        RAISE EXCEPTION 'OUTSOURCED_DURATION_BASELINE_CHANGED';
    END IF;
    EXECUTE replace(definition,original,replacement);

    -- Keep signed execution hours and segments intact. Extend the delivery
    -- window before calculating reservation bounds and checking conflicts.
    signature := 'dqa_private.apply_schedule_calendar(uuid,uuid,jsonb)'::regprocedure;
    original := '-- Buffers remain conservative whole-date reservations;';
    replacement := $new$IF p_plan->>'equipment_mode' = 'OUTSOURCED' THEN
      last_at := greatest(last_at, (((first_at AT TIME ZONE 'Asia/Taipei')::date + 30)::timestamp AT TIME ZONE 'Asia/Taipei'));
    END IF;
    -- Buffers remain conservative whole-date reservations;$new$;
    definition := pg_get_functiondef(signature);
    IF (length(definition)-length(replace(definition,original,'')))/length(original) <> 1 THEN
        RAISE EXCEPTION 'OUTSOURCED_CALENDAR_BASELINE_CHANGED';
    END IF;
    EXECUTE replace(definition,original,replacement);

    -- Changing the date or operator cannot repair the signed source.
    signature := 'dqa_private.batch_schedule_candidate(uuid,uuid,jsonb,jsonb,timestamptz)'::regprocedure;
    original := 'issue:=SQLERRM;CONTINUE;';
    replacement := $new$issue:=SQLERRM;
      IF issue IN ('PLANNING_TRIAL_UNVERIFIED','PLANNING_DURATION_REQUIRED','PLANNING_FIXED_DURATION','TRIAL_DURATION_INVALID') THEN
        RETURN jsonb_build_object('reason_code',issue,'checks',tries);
      END IF;
      CONTINUE;$new$;
    definition := pg_get_functiondef(signature);
    IF (length(definition)-length(replace(definition,original,'')))/length(original) <> 1 THEN
        RAISE EXCEPTION 'OUTSOURCED_BATCH_BASELINE_CHANGED';
    END IF;
    EXECUTE replace(definition,original,replacement);
END
$migration$;
