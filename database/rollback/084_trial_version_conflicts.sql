-- Restore the pre-084 SQLSTATEs for the three catalog version guards.
DO $migration$
DECLARE
  guard record;
  definition text;
  original text;
  replacement text;
BEGIN
  FOR guard IN SELECT * FROM (VALUES
    ('dqa_business.update_request_draft(uuid,uuid,bigint,jsonb)', 'DRAFT_TRIAL_VERSION_REVIEW_REQUIRED'),
    ('dqa_business.execute_request_operation(uuid,uuid,jsonb)', 'DRAFT_TRIAL_VERSION_REVIEW_REQUIRED'),
    ('dqa_business.execute_request_operation(uuid,uuid,jsonb)', 'SIGNED_TRIAL_VERSION_REVIEW_REQUIRED')
  ) AS guards(signature, message) LOOP
    definition := pg_get_functiondef(guard.signature::regprocedure);
    original := format('ERRCODE=%L,MESSAGE=%L', 'PT409', guard.message);
    replacement := format('ERRCODE=%L,MESSAGE=%L', '40001', guard.message);
    IF length(definition) - length(replace(definition, original, '')) <> length(original) THEN
      RAISE EXCEPTION 'Unexpected trial version guard in %', guard.signature;
    END IF;
    EXECUTE replace(definition, original, replacement);
  END LOOP;
END $migration$;
