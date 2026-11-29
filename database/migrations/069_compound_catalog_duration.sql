-- Compound catalog entries take their duration from the selected project stages.
-- Keep NULL in storage; the editor's 0 sentinel is not an executable duration.
DO $patch$ DECLARE d text;a text:='duration_hours=hours WHERE tenant_id=p_tenant AND id=target';b text:=$new$duration_hours=CASE WHEN payload->>'profile_code'='COMPOUND_ENVIRONMENT' THEN NULL ELSE hours END WHERE tenant_id=p_tenant AND id=target$new$;
BEGIN
 d:=pg_get_functiondef('dqa_business.execute_resource_operation(uuid,uuid,jsonb)'::regprocedure);
 IF (length(d)-length(replace(d,a,'')))/length(a)<>1 THEN RAISE EXCEPTION 'COMPOUND_DURATION_BASELINE_CHANGED';END IF;
 EXECUTE replace(d,a,b);
END $patch$;
