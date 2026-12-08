-- Optional metadata-write disable, in addition to reverting the deployment.
-- Translation/source history is deliberately retained. No business row is
-- rewritten, and no translated text is copied into original business fields.
BEGIN;
SET LOCAL lock_timeout='5s';
DROP TRIGGER IF EXISTS business_text_source ON dqa_business.equipment;
DROP TRIGGER IF EXISTS business_text_source ON dqa_business.materials;
DROP TRIGGER IF EXISTS business_text_source ON dqa_business.trial_definitions;
DROP TRIGGER IF EXISTS business_text_source ON dqa_business.requests;
REVOKE EXECUTE ON FUNCTION dqa_business.save_business_text(uuid,text,uuid,text,bigint,text,bigint,bigint,text,text,uuid),dqa_business.save_business_text_glossary(uuid,bigint,jsonb) FROM authenticated;
COMMIT;
