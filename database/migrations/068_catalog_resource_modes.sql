-- Catalog-driven resource policy. Client flags cannot bypass equipment requirements.
CREATE FUNCTION dqa_private.request_equipment_mode(p_tenant uuid,p_request uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT CASE WHEN q.form_details->>'priority'='委外' OR ts.test_type='OUTSOURCED' OR t.profile_code='EMC' THEN 'OUTSOURCED'
 WHEN t.profile_code='DROP' THEN 'NONE' ELSE 'REQUIRED' END
 FROM dqa_business.requests q JOIN dqa_business.trial_definitions t ON t.tenant_id=q.tenant_id AND t.id=q.trial_id
 LEFT JOIN dqa_private.trial_type_settings ts ON ts.tenant_id=t.tenant_id AND ts.trial_id=t.id
 WHERE q.tenant_id=p_tenant AND q.id=p_request
$$;
CREATE FUNCTION dqa_private.trial_equipment_type_matches(p_tenant uuid,p_trial uuid,p_equipment uuid,p_pattern text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT CASE WHEN jsonb_array_length(coalesce(s.details->'equipment_ids','[]'))>0 THEN s.details->'equipment_ids' ? e.id::text
 WHEN jsonb_array_length(coalesce(s.details->'sub_trials','[]'))>0 THEN EXISTS(SELECT 1 FROM jsonb_array_elements(s.details->'sub_trials')g WHERE g->'equipment_ids' ? e.id::text)
 ELSE e.name ~* p_pattern END
 FROM dqa_business.equipment e LEFT JOIN dqa_private.trial_editor_settings s ON s.tenant_id=e.tenant_id AND s.trial_id=p_trial
 WHERE e.tenant_id=p_tenant AND e.id=p_equipment AND e.deleted_at IS NULL
$$;
REVOKE ALL ON FUNCTION dqa_private.request_equipment_mode(uuid,uuid),dqa_private.trial_equipment_type_matches(uuid,uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION dqa_private.trial_total_hours(p_text text) RETURNS numeric
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE values_found numeric[];
BEGIN
 SELECT array_agg(DISTINCT (v[1])::numeric) INTO values_found FROM regexp_matches(p_text,'^(?:試驗總工時|Total test duration)[[:blank:]]*[:：][[:blank:]]*([0-9]+(?:\.[0-9]+)?)[[:blank:]]*(?:小時|hours?)[[:blank:]]*[。.]?[[:blank:]]*$','gim')v;
 IF cardinality(values_found)>1 OR values_found[1]<=0 OR values_found[1]>24000 THEN RAISE EXCEPTION 'TRIAL_DURATION_INVALID';END IF;
 RETURN values_found[1];
END $$;
REVOKE ALL ON FUNCTION dqa_private.trial_total_hours(text) FROM PUBLIC,anon,authenticated,service_role;
DO $patch$ DECLARE r record;d text;BEGIN FOR r IN SELECT * FROM(VALUES
('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',$old$external:=newflow AND coalesce(req.form_details->>'priority'='委外',false);$old$,$new$external:=dqa_private.request_equipment_mode(p_tenant,req.id) IN('NONE','OUTSOURCED');$new$),
('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',$old$OR machine.name!~*(rule->>'equipment_pattern')$old$,$new$OR NOT dqa_private.trial_equipment_type_matches(p_tenant,req.trial_id,machine.id,rule->>'equipment_pattern')$new$),
('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',$old$end_at:=starts+hours*interval '1 hour';execution_ends:=end_at;$old$,$new$end_at:=starts+hours*(CASE WHEN dqa_private.request_equipment_mode(p_tenant,req.id)='NONE' THEN req.quantity ELSE 1 END)*interval '1 hour';execution_ends:=end_at;$new$),
('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',$old$'outsourced',coalesce(external,false),'equipment_label',CASE WHEN external THEN '委外設備' ELSE '' END$old$,$new$'equipment_mode',dqa_private.request_equipment_mode(p_tenant,req.id),'outsourced',dqa_private.request_equipment_mode(p_tenant,req.id)='OUTSOURCED','equipment_label',CASE dqa_private.request_equipment_mode(p_tenant,req.id) WHEN 'OUTSOURCED' THEN '委外設備' WHEN 'NONE' THEN '人工操作，不需要設備' ELSE '' END$new$),
('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',$old$ELSE '{}'::jsonb END;$old$,$new$ELSE '{}'::jsonb END||jsonb_build_object('equipment_mode',dqa_private.request_equipment_mode(p_tenant,req.id),'outsourced',dqa_private.request_equipment_mode(p_tenant,req.id)='OUTSOURCED');$new$),
('dqa_private.apply_schedule_calendar(uuid,uuid,jsonb)',$old$jsonb_array_length(p_plan->'segments')=0 AND p_plan->>'outsourced'='true'$old$,$new$jsonb_array_length(p_plan->'segments')=0 AND (p_plan->>'outsourced'='true' OR p_plan->>'equipment_mode'='NONE')$new$),
('dqa_business.preapproval_context(uuid,uuid)',$old$'outsourced',coalesce(q.form_details->>'priority'='委外',false)$old$,$new$'equipment_mode',dqa_private.request_equipment_mode(p_tenant,q.id),'outsourced',dqa_private.request_equipment_mode(p_tenant,q.id)='OUTSOURCED'$new$),
('dqa_business.preapproval_context(uuid,uuid)',$old$'conditions',t.details->'conditions'$old$,$new$'conditions',t.details->'conditions','equipment_ids',t.details->'equipment_ids'$new$),
('dqa_private.preapproval_auto_fields(jsonb)',$old$ IF p_plan->>'outsourced'='true' THEN$old$,$new$ IF p_plan->>'equipment_mode'='NONE' THEN RETURN result||jsonb_build_object('equipment1','人工操作，不需要設備','equipmentStart1',p_plan->>'start_date','equipmentEnd1',p_plan->>'end_date');END IF;
 IF p_plan->>'outsourced'='true' THEN$new$),
('dqa_private.batch_schedule_candidate(uuid,uuid,jsonb,jsonb,timestamp with time zone)',$old$external:=dqa_private.preapproval_document(tid,q.request_document_version_id) AND coalesce(q.form_details->>'priority'='委外',false);$old$,$new$external:=dqa_private.request_equipment_mode(tid,q.id) IN('NONE','OUTSOURCED');$new$),
('dqa_private.batch_schedule_candidate(uuid,uuid,jsonb,jsonb,timestamp with time zone)',$old$AND(e.name||' '||coalesce(e.category,'')||' '||coalesce(e.model,''))~*(patterns->>trial.profile_code)$old$,$new$AND dqa_private.trial_equipment_type_matches(tid,q.trial_id,e.id,patterns->>trial.profile_code)$new$),
('dqa_private.batch_schedule_candidate(uuid,uuid,jsonb,jsonb,timestamp with time zone)',$old$AND(e.name||' '||coalesce(e.category,'')||' '||coalesce(e.model,''))~*(patterns->>(stage->>'profile_id'))$old$,$new$AND dqa_private.trial_equipment_type_matches(tid,(stage->>'trial_id')::uuid,e.id,patterns->>(stage->>'profile_id'))$new$),
('dqa_business.prepare_schedule_batch(uuid,uuid,jsonb)',$old$(r->>'equipment_count')::int=0 AND coalesce(q.form_details->>'priority','')<>'委外'$old$,$new$(r->>'equipment_count')::int=0 AND dqa_private.request_equipment_mode(p_tenant,q.id)='REQUIRED'$new$),
('dqa_private.batch_schedule_packet(dqa_private.schedule_batch_operations)',$old$'sample_space_units','outsourced','calendar'$old$,$new$'sample_space_units','outsourced','equipment_mode','calendar'$new$),
('dqa_private.calculate_schedule_draft_plan_v55(uuid,jsonb,boolean)',$old$IF m.name!~*(rule->>'equipment_pattern') OR$old$,$new$IF NOT dqa_private.trial_equipment_type_matches(p_tenant,(stage->>'trial_id')::uuid,m.id,rule->>'equipment_pattern') OR$new$),
('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',$old$ SELECT array_agg(DISTINCT (v[1])::numeric) INTO explicit_values FROM regexp_matches(req.specification,'(-?[0-9]+(?:\.[0-9]+)?)[[:space:]]*(?:小時|hours?|hrs?|h)(?:[^a-z]|$)','gi') v;$old$,$new$ IF dqa_private.trial_total_hours(req.specification) IS NOT NULL THEN explicit_values:=ARRAY[dqa_private.trial_total_hours(req.specification)];ELSE
 SELECT array_agg(DISTINCT (v[1])::numeric) INTO explicit_values FROM regexp_matches(req.specification,'(-?[0-9]+(?:\.[0-9]+)?)[[:space:]]*(?:小時|hours?|hrs?|h)(?:[^a-z]|$)','gi') v;
 END IF;$new$),
('dqa_business.execute_resource_operation(uuid,uuid,jsonb)',$old$  FOR txtmatch IN SELECT regexp_matches(payload->>'specification','(-?[0-9]+(?:\.[0-9]+)?)[[:space:]]*(?:小時|hours?\M|hrs?\M|h\M)','gi') LOOP IF txtmatch[1]::numeric<>hours THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='TRIAL_DURATION_INVALID'; END IF; END LOOP;$old$,$new$  IF dqa_private.trial_total_hours(payload->>'specification') IS NOT NULL THEN IF dqa_private.trial_total_hours(payload->>'specification')<>hours THEN RAISE EXCEPTION 'TRIAL_DURATION_INVALID';END IF;ELSE
  FOR txtmatch IN SELECT regexp_matches(payload->>'specification','(-?[0-9]+(?:\.[0-9]+)?)[[:space:]]*(?:小時|hours?\M|hrs?\M|h\M)','gi') LOOP IF txtmatch[1]::numeric<>hours THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='TRIAL_DURATION_INVALID'; END IF; END LOOP;
  END IF;$new$))v(sig,a,b) LOOP
 d:=pg_get_functiondef(r.sig::regprocedure);
 IF (length(d)-length(replace(d,r.a,'')))/length(r.a)<>1 THEN RAISE EXCEPTION 'CATALOG_RESOURCE_BASELINE_CHANGED: %',r.sig;END IF;
 EXECUTE replace(d,r.a,r.b);
 END LOOP;END $patch$;
