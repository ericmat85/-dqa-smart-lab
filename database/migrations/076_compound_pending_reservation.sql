-- Allow a signed compound request to revalidate its own one-click reservation
-- while entering sample numbers or editing the schedule before first review.
DO $migration$
DECLARE
  definition text := pg_get_functiondef('dqa_private.calculate_schedule_draft_plan_v55(uuid,jsonb,boolean)'::regprocedure);
  old_clause text := $old$s.request_id=q.id AND s.status NOT IN('DRAFT','CANCELLED')$old$;
  new_clause text := $new$s.request_id=q.id AND s.status NOT IN('DRAFT','CANCELLED')
      AND NOT (newflow AND s.status='PENDING_APPROVAL'
        AND EXISTS (SELECT 1 FROM dqa_business.schedule_drafts owned
                    WHERE owned.tenant_id=p_tenant AND owned.request_id=q.id AND owned.id=s.draft_id)
        AND q.request_document_version_id IS NOT NULL
        AND s.plan->>'document_id' IS NOT DISTINCT FROM q.request_document_version_id::text)$new$;
BEGIN
  IF (length(definition)-length(replace(definition,old_clause,'')))/length(old_clause)<>1 THEN
    RAISE EXCEPTION 'COMPOUND_RESERVATION_BASELINE_CHANGED';
  END IF;
  EXECUTE replace(definition,old_clause,new_clause);
END $migration$;
