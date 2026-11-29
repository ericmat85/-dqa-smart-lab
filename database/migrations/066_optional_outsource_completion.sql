-- A booked appointment does not establish an actual completion date. Validate
-- supplied dates, but never require invented dates for an uncompleted/no-OT case.
DO $patch$
DECLARE body text:=pg_get_functiondef('dqa_private.validate_template_stage_fields(text,jsonb,text[])'::regprocedure);
needle text:='ELSIF k=''outsourceExpectedDate'' THEN need:=need AND p_fields->>''outsourced''=''yes'';';
BEGIN
 IF (length(body)-length(replace(body,needle,'')))/length(needle)<>1 THEN RAISE EXCEPTION 'OPTIONAL_COMPLETION_BASELINE_CHANGED';END IF;
 EXECUTE replace(body,needle,'ELSIF k=''outsourceCompletedDate'' THEN need:=false; '||needle);
END $patch$;
