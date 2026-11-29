-- Administrators may prepare and submit demo reports for another executor's completed
-- VIRTUAL case. Keep the assigned executor, real-case rules and signed actor unchanged.
CREATE FUNCTION dqa_private.can_admin_demo_report(p_tenant uuid,p_request uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT dqa_private.is_admin(p_tenant)
 AND EXISTS(SELECT 1 FROM dqa_business.memberships a JOIN dqa_business.roles ar ON ar.tenant_id=a.tenant_id AND ar.id=a.role_id
  WHERE a.tenant_id=p_tenant AND a.id=dqa_private.member_id(p_tenant) AND a.enabled AND a.deleted_at IS NULL AND ar.enabled
   AND 'lab'=ANY(ar.systems) AND 'requests'=ANY(ar.pages))
 AND EXISTS(SELECT 1 FROM dqa_business.requests q JOIN dqa_business.schedules s ON s.tenant_id=q.tenant_id AND s.request_id=q.id
  WHERE q.tenant_id=p_tenant AND q.id=p_request AND q.execution_kind='VIRTUAL' AND s.execution_kind='VIRTUAL' AND s.status='COMPLETED'
   AND q.status IN('COMPLETED','AWAITING_REPORT_REVIEW','AWAITING_VIEW_CONFIRMATION','CLOSED')
   AND dqa_private.can_read_request(p_tenant,q.id) AND dqa_private.case_row_active(p_tenant,'requests',q.id) AND dqa_private.case_row_active(p_tenant,'schedules',s.id))
$$;
REVOKE ALL ON FUNCTION dqa_private.can_admin_demo_report(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
DO $admin_demo_reports$
DECLARE patch record;definition text;
BEGIN
 FOR patch IN SELECT * FROM (VALUES
 ('dqa_business.request_trial_template_file(uuid,uuid)',
  $old$AND s.executor_member_id=dqa_private.member_id(p_tenant) AND s.status IN$old$,
  $new$AND (s.executor_member_id=dqa_private.member_id(p_tenant) OR dqa_private.can_admin_demo_report(p_tenant,q.id)) AND s.status IN$new$),
 ('dqa_business.prepare_report_upload(uuid,uuid,uuid,text,text,integer,text,bigint,bigint)',
  $old$AND s.status='COMPLETED' AND s.executor_member_id=dqa_private.member_id(p_tenant) AND 'lab'=ANY(role.systems)$old$,
  $new$AND s.status='COMPLETED' AND (s.executor_member_id=dqa_private.member_id(p_tenant) OR dqa_private.can_admin_demo_report(p_tenant,q.id)) AND 'lab'=ANY(role.systems)$new$),
 ('dqa_business.execute_human_operation(uuid,uuid,jsonb,text)',
  $old$OR s.executor_member_id IS DISTINCT FROM actor OR q.status NOT IN('COMPLETED','AWAITING_REPORT_REVIEW')$old$,
  $new$OR (s.executor_member_id IS DISTINCT FROM actor AND NOT dqa_private.can_admin_demo_report(p_tenant,q.id)) OR q.status NOT IN('COMPLETED','AWAITING_REPORT_REVIEW')$new$)
 ) AS changes(signature,before_text,after_text) LOOP
  definition:=pg_get_functiondef(patch.signature::regprocedure);
  IF (length(definition)-length(replace(definition,patch.before_text,'')))/length(patch.before_text)<>1 THEN
   RAISE EXCEPTION 'ADMIN_DEMO_REPORT_BASELINE_CHANGED: %',patch.signature;
  END IF;
  EXECUTE replace(definition,patch.before_text,patch.after_text);
 END LOOP;
END $admin_demo_reports$;
