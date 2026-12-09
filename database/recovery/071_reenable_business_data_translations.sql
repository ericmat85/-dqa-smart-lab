-- After rollback/071_disable_business_data_translations.sql, restore only its four triggers and two grants.
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE TRIGGER business_text_source AFTER INSERT OR UPDATE ON dqa_business.equipment FOR EACH ROW EXECUTE FUNCTION dqa_private.track_business_text_source('equipment');
CREATE TRIGGER business_text_source AFTER INSERT OR UPDATE ON dqa_business.materials FOR EACH ROW EXECUTE FUNCTION dqa_private.track_business_text_source('material');
CREATE TRIGGER business_text_source AFTER INSERT OR UPDATE ON dqa_business.trial_definitions FOR EACH ROW EXECUTE FUNCTION dqa_private.track_business_text_source('trial');
CREATE TRIGGER business_text_source AFTER INSERT OR UPDATE ON dqa_business.requests FOR EACH ROW EXECUTE FUNCTION dqa_private.track_business_text_source('request');
GRANT EXECUTE ON FUNCTION dqa_business.save_business_text(uuid,text,uuid,text,bigint,text,bigint,bigint,text,text,uuid),dqa_business.save_business_text_glossary(uuid,bigint,jsonb) TO authenticated;
COMMIT;
