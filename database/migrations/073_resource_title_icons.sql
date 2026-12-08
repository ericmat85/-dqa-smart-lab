-- Optional presentation metadata only. No resource, quantity, permission or schedule is rewritten.
CREATE FUNCTION dqa_private.resource_display_details_valid(p jsonb,kind text) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE allowed text[];presets text[];image text;bytes bytea;limit_length int;
BEGIN
 IF kind='equipment' THEN
  allowed:=ARRAY['manufacturer','purchasedAt','maintenancePlan','notes','location','owner'];limit_length:=2000;
  presets:=ARRAY['auto','upload','cabinet','temperature-humidity','temperature','mechanical','electrical','measurement','protection','weather'];
 ELSIF kind='material' THEN
  allowed:=ARRAY['model','serial','manufacturer','specification','notes','purchasedAt','location','owner'];limit_length:=6000;
  presets:=ARRAY['auto','upload','consumables','tools','fixtures','instruments','inspection','chip','reel','protection'];
 ELSE RETURN false;END IF;
 IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RETURN false;END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(p) k WHERE NOT k=ANY(allowed||ARRAY['iconPreset','iconImage']))
 OR EXISTS(SELECT 1 FROM jsonb_each(p) e WHERE jsonb_typeof(e.value)<>'string' OR length(e.value#>>'{}')>CASE WHEN e.key='iconImage' THEN 24000 ELSE limit_length END)
 OR coalesce(length(btrim(p->>'location')),0)=0 OR coalesce(length(btrim(p->>'owner')),0)=0 THEN RETURN false;END IF;
 IF NOT(p ? 'iconPreset' OR p ? 'iconImage') THEN RETURN true;END IF;
 IF NOT(p ?& ARRAY['iconPreset','iconImage']) OR NOT(p->>'iconPreset'=ANY(presets)) THEN RETURN false;END IF;
 IF p->>'iconPreset'<>'upload' THEN RETURN p->>'iconImage'='';END IF;
 image:=p->>'iconImage';
 IF image!~'^data:image/png;base64,[A-Za-z0-9+/]+={0,2}$' THEN RETURN false;END IF;
 bytes:=decode(substr(image,23),'base64');
 RETURN octet_length(bytes)>=68 AND substr(bytes,1,8)=decode('89504e470d0a1a0a','hex')
 AND substr(bytes,13,4)=decode('49484452','hex') AND substr(bytes,17,4)=decode('00000040','hex') AND substr(bytes,21,4)=decode('00000040','hex')
 AND substr(bytes,octet_length(bytes)-7,4)=decode('49454e44','hex');
EXCEPTION WHEN OTHERS THEN RETURN false;
END $$;
REVOKE ALL ON FUNCTION dqa_private.resource_display_details_valid(jsonb,text) FROM PUBLIC,anon,authenticated,service_role;

DO $patch$
DECLARE definition text;old text;replacement text;resource_kind text;keys text;limit_length text;
BEGIN
 SELECT pg_get_functiondef('dqa_business.execute_resource_operation(uuid,uuid,jsonb)'::regprocedure) INTO definition;
 FOREACH resource_kind IN ARRAY ARRAY['equipment','material'] LOOP
  keys:=CASE resource_kind WHEN 'equipment' THEN '''manufacturer'',''purchasedAt'',''maintenancePlan'',''notes'',''location'',''owner''' ELSE '''model'',''serial'',''manufacturer'',''specification'',''notes'',''purchasedAt'',''location'',''owner''' END;
  limit_length:=CASE resource_kind WHEN 'equipment' THEN '2000' ELSE '6000' END;
  old:='jsonb_typeof(payload->''display_details'') IS DISTINCT FROM ''object'' OR EXISTS(SELECT 1 FROM jsonb_object_keys(payload->''display_details'') k WHERE k NOT IN ('||keys||')) OR EXISTS(SELECT 1 FROM jsonb_each(payload->''display_details'') e WHERE jsonb_typeof(e.value)<>''string'' OR length(e.value#>>''{}'')>'||limit_length||') OR coalesce(length(btrim(payload->''display_details''->>''location'')),0)=0 OR coalesce(length(btrim(payload->''display_details''->>''owner'')),0)=0';
  replacement:='NOT dqa_private.resource_display_details_valid(payload->''display_details'','''||resource_kind||''')';
  IF strpos(definition,old)=0 THEN RAISE EXCEPTION 'RESOURCE_ICON_PATCH_TARGET_MISSING: %',resource_kind;END IF;
  definition:=replace(definition,old,replacement);
 END LOOP;
 -- Parenthesize JSON extraction so older clients preserve existing optional metadata.
 FOREACH resource_kind IN ARRAY ARRAY['eq','mat'] LOOP
  old:='display_details=old_'||resource_kind||'.display_details||payload->''display_details''';
  replacement:='display_details=old_'||resource_kind||'.display_details||(payload->''display_details'')';
  IF strpos(definition,old)=0 THEN RAISE EXCEPTION 'RESOURCE_ICON_MERGE_TARGET_MISSING: %',resource_kind;END IF;
  definition:=replace(definition,old,replacement);
 END LOOP;
 EXECUTE definition;
END $patch$;
