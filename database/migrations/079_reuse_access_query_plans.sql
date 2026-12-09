-- Snapshot reads check access for each row. PL/pgSQL reuses the query plan
-- across calls on a connection. Every invocation still evaluates the current
-- identity, tenant, role, recycle state and request assignment.
CREATE OR REPLACE FUNCTION dqa_private.can(p_tenant uuid, p_permission text DEFAULT ''::text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 RETURN (SELECT EXISTS(SELECT 1 FROM dqa_business.memberships m
 JOIN dqa_business.tenants t ON t.id=m.tenant_id AND t.enabled
 JOIN dqa_business.roles r ON r.tenant_id=m.tenant_id AND r.id=m.role_id AND r.enabled
 WHERE m.tenant_id=p_tenant AND m.auth_user_id=(SELECT auth.uid()) AND m.enabled
 AND (p_permission='' OR r.is_tenant_admin OR p_permission=ANY(r.permissions))));
END
$function$;

CREATE OR REPLACE FUNCTION dqa_private.member_id(p_tenant uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 RETURN (SELECT m.id FROM dqa_business.memberships m
 JOIN dqa_business.tenants t ON t.id=m.tenant_id AND t.enabled
 JOIN dqa_business.roles r ON r.tenant_id=m.tenant_id AND r.id=m.role_id AND r.enabled
 WHERE m.tenant_id=p_tenant AND m.auth_user_id=(SELECT auth.uid()) AND m.enabled);
END
$function$;

CREATE OR REPLACE FUNCTION dqa_private.case_row_active(p_tenant uuid, p_entity text, p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 RETURN (SELECT dqa_private.can(p_tenant) AND NOT EXISTS(
  SELECT 1 FROM dqa_private.case_recycle_items i WHERE i.tenant_id=p_tenant AND i.entity=p_entity AND i.record_id=p_id AND i.restored_at IS NULL
 ) AND NOT (p_entity='import_rows' AND EXISTS(
  SELECT 1 FROM dqa_business.import_rows envelope
  JOIN dqa_business.import_rows child ON child.tenant_id=envelope.tenant_id AND child.batch_id=envelope.batch_id
  JOIN dqa_private.case_recycle_items i ON i.tenant_id=child.tenant_id AND i.entity='import_rows' AND i.record_id=child.id AND i.restored_at IS NULL
  WHERE envelope.tenant_id=p_tenant AND envelope.id=p_id AND envelope.source_collection='_source_envelope'
 )));
END
$function$;

CREATE OR REPLACE FUNCTION dqa_private.can_read_request(p_tenant uuid, p_request uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 RETURN (SELECT dqa_private.can(p_tenant)
 AND dqa_private.case_row_active(p_tenant,'requests',p_request)
 AND EXISTS(SELECT 1 FROM dqa_business.requests r
  WHERE r.tenant_id=p_tenant AND r.id=p_request AND (
   dqa_private.can(p_tenant,'requests.read_all')
   OR r.owner_member_id=dqa_private.member_id(p_tenant)
   OR r.supervisor_member_id=dqa_private.member_id(p_tenant)
   OR (dqa_private.can(p_tenant,'lab.execute') AND EXISTS(
    SELECT 1 FROM dqa_business.schedules s WHERE s.tenant_id=p_tenant
     AND s.request_id=r.id AND s.status NOT IN('DRAFT','CANCELLED','PENDING_APPROVAL')
     AND s.executor_member_id=dqa_private.member_id(p_tenant))))));
END
$function$;
