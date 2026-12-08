-- General performance and drop share the manual resource policy, but retain
-- distinct trial identities, specifications, signed hours and report templates.
INSERT INTO dqa_private.resource_trial_profiles(code,fixed_hours,calendar,mode,equipment_pattern)
VALUES ('GENERAL_PERFORMANCE',NULL,'weekdays','serial','(?!)');

UPDATE dqa_business.trial_definitions
SET profile_code='GENERAL_PERFORMANCE',equipment_reference='人工操作，不需要設備'
WHERE enabled AND profile_code='UNVERIFIED'
  AND EXISTS (SELECT 1 FROM unnest(array_prepend(name,aliases)) AS n
              WHERE lower(btrim(n)) IN ('一般性能試驗','general performance test'));

UPDATE dqa_private.trial_editor_settings AS e
SET details=jsonb_set(e.details,'{equipment_ids}','[]')
FROM dqa_business.trial_definitions t
WHERE t.tenant_id=e.tenant_id AND t.id=e.trial_id AND t.profile_code='GENERAL_PERFORMANCE';

UPDATE dqa_private.trial_type_settings AS s SET test_type='OPERATION',updated_at=clock_timestamp()
FROM dqa_business.trial_definitions t
WHERE t.tenant_id=s.tenant_id AND t.id=s.trial_id AND t.profile_code='GENERAL_PERFORMANCE'
  AND s.test_type IN ('OTHER','PLACEMENT','POWERED_PLACEMENT');

DO $migration$
DECLARE edit record; definition text;
BEGIN
 FOR edit IN SELECT * FROM (VALUES
  ('dqa_private.request_equipment_mode(uuid,uuid)',
   $a$t.profile_code='DROP'$a$,$b$t.profile_code IN ('DROP','GENERAL_PERFORMANCE')$b$,1),
  ('dqa_private.calculate_single_schedule_draft_plan_v48(uuid,jsonb,boolean)',
   'coalesce(rules->trial.profile_code,',
   $b$coalesce(rules->(CASE WHEN trial.profile_code='GENERAL_PERFORMANCE' THEN 'DROP' ELSE trial.profile_code END),$b$,1),
  ('dqa_private.trial_calendar_policy(uuid,uuid,text)',
   $a$'DROP','VOLTAGE'$a$,$b$'DROP','GENERAL_PERFORMANCE','VOLTAGE'$b$,3)
 ) AS edits(signature,before_text,after_text,expected) LOOP
   definition:=pg_get_functiondef(edit.signature::regprocedure);
   IF (length(definition)-length(replace(definition,edit.before_text,'')))/length(edit.before_text)<>edit.expected THEN
     RAISE EXCEPTION 'GENERAL_PERFORMANCE_BASELINE_CHANGED: %',edit.signature;
   END IF;
   EXECUTE replace(definition,edit.before_text,edit.after_text);
 END LOOP;
END $migration$;
