-- Distinguish a changed signed internal specification from a missing rule.
DO $migration$
DECLARE edit record; definition text;
BEGIN
 FOR edit IN SELECT * FROM (VALUES
  ('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',
   'IF NOT FOUND OR rule IS NULL OR (coalesce',
   $new$IF FOUND AND rule IS NOT NULL AND NOT external
      AND nullif(req.trial_snapshot->>'version','') IS NOT NULL
      AND req.trial_snapshot->>'version' <> trial.specification_version THEN
     RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='PLANNING_TRIAL_VERSION_CHANGED';
   END IF;
   IF NOT FOUND OR rule IS NULL OR (coalesce$new$),
  ('dqa_private.batch_schedule_candidate(uuid,uuid,jsonb,jsonb,timestamptz)',
   $old$IF issue IN ('PLANNING_TRIAL_UNVERIFIED',$old$,
   $new$IF issue IN ('PLANNING_TRIAL_VERSION_CHANGED','PLANNING_TRIAL_UNVERIFIED',$new$)
 ) AS edits(signature,original,replacement) LOOP
   definition:=pg_get_functiondef(edit.signature::regprocedure);
   IF (length(definition)-length(replace(definition,edit.original,'')))/length(edit.original) <> 1 THEN
     RAISE EXCEPTION 'SCHEDULE_DIAGNOSTIC_BASELINE_CHANGED';
   END IF;
   EXECUTE replace(definition,edit.original,edit.replacement);
 END LOOP;
END $migration$;

-- Return physical occupancy for one resource and one Taipei calendar month.
-- Only disclose case details when the planner may read the particular request.
CREATE FUNCTION dqa_business.schedule_resource_calendar(p_tenant uuid,p_request uuid,
 p_kind text,p_resource uuid,p_month date) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE month_start timestamptz; month_end timestamptz; own_schedule uuid;
BEGIN
 IF NOT coalesce(dqa_private.preapproval_can_plan(p_tenant,p_request),false)
    AND dqa_private.calendar_repair_id(p_tenant,p_request) IS NULL THEN
   RAISE EXCEPTION 'PLANNING_ACCESS_DENIED' USING ERRCODE='42501';
 END IF;
 IF NOT dqa_private.case_row_active(p_tenant,'requests',p_request)
 OR p_kind IS NULL OR p_kind NOT IN ('equipment','person') OR p_resource IS NULL
 OR p_month IS NULL OR extract(day FROM p_month)<>1 THEN RAISE EXCEPTION 'QUERY_INVALID'; END IF;
 month_start:=p_month::timestamp AT TIME ZONE 'Asia/Taipei';
 month_end:=(p_month+interval '1 month') AT TIME ZONE 'Asia/Taipei';
 own_schedule:=dqa_private.calendar_repair_id(p_tenant,p_request);
 IF own_schedule IS NULL THEN
   SELECT s.id INTO own_schedule FROM dqa_business.schedules s
   JOIN dqa_business.requests q ON q.id=s.request_id AND q.tenant_id=s.tenant_id
   WHERE q.id=p_request AND q.tenant_id=p_tenant AND q.status='AWAITING_LMS_REVIEW'
   AND q.request_review_level=0 AND s.status='PENDING_APPROVAL'
   AND s.plan->>'document_id'=q.request_document_version_id::text;
 END IF;
 RETURN (
 WITH reservations AS (
   SELECT s.id,s.request_id,s.plan,s.status,a.reserve_from AS begins,a.reserve_until AS ends
   FROM dqa_business.schedule_equipment a JOIN dqa_business.schedules s ON s.tenant_id=a.tenant_id AND s.id=a.schedule_id
   WHERE p_kind='equipment' AND a.tenant_id=p_tenant AND a.equipment_id=p_resource AND a.released_at IS NULL AND s.execution_kind='REAL'
   UNION ALL
   SELECT s.id,s.request_id,s.plan,s.status,coalesce(s.reserve_from,s.starts_at),coalesce(s.reserve_until,s.ends_at)
   FROM dqa_business.schedules s WHERE p_kind='person' AND s.tenant_id=p_tenant AND s.executor_member_id=p_resource
   AND s.execution_kind='REAL' AND s.status IN ('PENDING_APPROVAL','BOOKED','AWAITING_RECEIPT','RUNNING','PAUSED')
 ), entries AS (
   SELECT greatest(r.begins,month_start) AS begins,
     CASE WHEN r.status='PAUSED' THEN month_end ELSE least(r.ends,month_end) END AS ends,
     'booking' AS kind, CASE WHEN visible.allowed THEN q.legacy_id END AS reference,
     CASE WHEN visible.allowed THEN proj.name END AS project,
     CASE WHEN visible.allowed THEN q.project_item_index END AS item,
     CASE WHEN visible.allowed AND r.plan ? 'compound' THEN
       (SELECT jsonb_agg(jsonb_build_object('label',piece->>'label','start',piece->>'starts_at','end',piece->>'ends_at') ORDER BY ord)
        FROM jsonb_array_elements(r.plan->'segments') WITH ORDINALITY AS parts(piece,ord)
        WHERE (p_kind='person' OR piece->>'equipment_id'=p_resource::text)
        AND (piece->>'starts_at')::timestamptz<month_end AND month_start<(piece->>'ends_at')::timestamptz)
     END AS stages
   FROM reservations r JOIN dqa_business.requests q ON q.tenant_id=p_tenant AND q.id=r.request_id
   LEFT JOIN dqa_business.request_projects proj ON proj.tenant_id=q.tenant_id AND proj.id=q.project_group_id
   CROSS JOIN LATERAL (SELECT dqa_private.can_read_request(p_tenant,q.id) AS allowed) visible
   WHERE r.id IS DISTINCT FROM own_schedule AND r.begins<month_end AND (r.status='PAUSED' OR month_start<r.ends)
     AND dqa_private.case_row_active(p_tenant,'schedules',r.id)
   UNION ALL
   SELECT greatest(first_day::timestamp AT TIME ZONE 'Asia/Taipei',month_start),
     least((last_day+1)::timestamp AT TIME ZONE 'Asia/Taipei',month_end),'fault',NULL,NULL,NULL,NULL
   FROM dqa_private.schedule_incidents WHERE p_kind='equipment' AND tenant_id=p_tenant AND equipment_id=p_resource
     AND kind='EQUIPMENT_FAULT' AND resolved_at IS NULL AND first_day<p_month+interval '1 month' AND last_day>=p_month
 ) SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY begins,ends,reference),'[]'::jsonb) FROM entries e
 );
END $$;
REVOKE ALL ON FUNCTION dqa_business.schedule_resource_calendar(uuid,uuid,text,uuid,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION dqa_business.schedule_resource_calendar(uuid,uuid,text,uuid,date) TO authenticated;
