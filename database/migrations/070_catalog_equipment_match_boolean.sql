-- A missing or removed asset must be rejected by both IF guards and WHERE filters.
CREATE OR REPLACE FUNCTION dqa_private.trial_equipment_type_matches(p_tenant uuid,p_trial uuid,p_equipment uuid,p_pattern text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT coalesce((SELECT CASE WHEN jsonb_array_length(coalesce(s.details->'equipment_ids','[]'))>0 THEN s.details->'equipment_ids' ? e.id::text
 WHEN jsonb_array_length(coalesce(s.details->'sub_trials','[]'))>0 THEN EXISTS(SELECT 1 FROM jsonb_array_elements(s.details->'sub_trials')g WHERE g->'equipment_ids' ? e.id::text)
 ELSE e.name ~* p_pattern END
 FROM dqa_business.equipment e LEFT JOIN dqa_private.trial_editor_settings s ON s.tenant_id=e.tenant_id AND s.trial_id=p_trial
 WHERE e.tenant_id=p_tenant AND e.id=p_equipment AND e.deleted_at IS NULL),false)
$$;
REVOKE ALL ON FUNCTION dqa_private.trial_equipment_type_matches(uuid,uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
