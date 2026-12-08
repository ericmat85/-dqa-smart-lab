-- Project exactly the same fields as the legacy snapshot under the caller's RLS.
CREATE VIEW dqa_private.workflow_snapshot_rows WITH (security_invoker=true) AS
SELECT r.tenant_id, 'workflow_versions'::text AS collection, r.id, to_jsonb(entry) AS payload
FROM dqa_business.request_document_versions r
CROSS JOIN LATERAL (SELECT r.id, r.request_id, r.version, r.request_revision, r.document_sha256, r.submitted_by, r.created_at) entry
UNION ALL
SELECT r.tenant_id, 'workflow_signatures'::text AS collection, r.id, to_jsonb(entry) AS payload
FROM dqa_business.request_signatures r
CROSS JOIN LATERAL (SELECT r.id, r.request_id, r.document_version_id, r.approval_event_id, r.actor_member_id, r.signature_sha256, r.verification, r.created_at) entry
UNION ALL
SELECT r.tenant_id, 'workflow_events'::text AS collection, r.id, to_jsonb(entry) AS payload
FROM dqa_business.approval_events r
CROSS JOIN LATERAL (SELECT r.id, r.request_id, r.actor_member_id, r.stage, r.decision, r.comment, r.request_document_version_id, r.operation_id, r.actor_label, r.created_at) entry;
REVOKE ALL ON dqa_private.workflow_snapshot_rows FROM PUBLIC, anon;
GRANT SELECT ON dqa_private.workflow_snapshot_rows TO authenticated;

-- Keep the base response small. Page boundaries and digests describe the rows
-- visible in the same PostgreSQL statement as the rest of the snapshot.
CREATE FUNCTION dqa_private.workflow_snapshot_index(p_tenant uuid, p_collection text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $$
 WITH numbered AS (
   SELECT id, payload, (row_number() OVER (ORDER BY id)-1)/128 AS page
   FROM dqa_private.workflow_snapshot_rows
   WHERE tenant_id=p_tenant AND collection=p_collection
 ), pages AS (
   SELECT page, jsonb_agg(payload ORDER BY id) AS items FROM numbered GROUP BY page
 )
 SELECT CASE WHEN count(*)<=1
   THEN jsonb_build_object(p_collection,coalesce(((jsonb_agg(items) FILTER (WHERE page=0))->0),'[]'::jsonb))
   ELSE jsonb_build_object('pages',jsonb_agg(jsonb_build_object(
     'first',items->0->>'id','count',jsonb_array_length(items),'digest',md5(items::text)
   ) ORDER BY page)) END
 FROM pages
$$;

CREATE FUNCTION dqa_business.workflow_snapshot_page(p_tenant uuid,p_collection text,p_first uuid,p_count int,p_digest text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE items jsonb;
BEGIN
 IF NOT dqa_private.can(p_tenant) THEN RAISE EXCEPTION 'MEMBERSHIP_REQUIRED' USING ERRCODE='42501'; END IF;
 IF p_collection IS NULL OR p_collection NOT IN ('workflow_events','workflow_signatures','workflow_versions')
 OR p_first IS NULL OR p_count IS NULL OR p_count NOT BETWEEN 1 AND 128
 OR p_digest IS NULL OR p_digest !~ '^[0-9a-f]{32}$' THEN RAISE EXCEPTION 'QUERY_INVALID'; END IF;
 SELECT coalesce(jsonb_agg(payload ORDER BY id),'[]'::jsonb) INTO items
 FROM (SELECT id,payload FROM dqa_private.workflow_snapshot_rows
       WHERE tenant_id=p_tenant AND collection=p_collection AND id>=p_first
       ORDER BY id LIMIT p_count) page;
 IF md5(items::text)<>p_digest OR jsonb_array_length(items)<>p_count THEN
   RAISE EXCEPTION 'REVISION_CONFLICT' USING ERRCODE='PT409';
 END IF;
 RETURN items;
END $$;

-- Keep the existing snapshot RPC usable by older releases. Reuse its current
-- projection, including the archive and preapproval extensions.
DO $migration$
DECLARE body text:=pg_get_functiondef('dqa_business.original_ui_snapshot(uuid)'::regprocedure);
 anchor text:=' ) t(name,table_name,columns) LOOP';
 replacement text:=anchor || $patch$
 IF definition.name IN ('workflow_events','workflow_signatures','workflow_versions') THEN
   rows:=dqa_private.workflow_snapshot_index(p_tenant,definition.name);
   IF rows ? 'pages' THEN
     result:=result||jsonb_build_object('workflow_pages',coalesce(result->'workflow_pages','{}'::jsonb)
                                  ||jsonb_build_object(definition.name,rows->'pages'));
   ELSE result:=result||rows;
   END IF;
   CONTINUE;
 END IF;$patch$;
BEGIN
 IF strpos(body,anchor)=0 OR strpos(body,'CREATE OR REPLACE FUNCTION dqa_business.original_ui_snapshot(')<>1 THEN
   RAISE EXCEPTION 'Unexpected snapshot definition';
 END IF;
 EXECUTE replace(replace(body,'FUNCTION dqa_business.original_ui_snapshot(','FUNCTION dqa_business.paged_original_ui_snapshot('),anchor,replacement);
END $migration$;
REVOKE ALL ON FUNCTION dqa_business.paged_original_ui_snapshot(uuid), dqa_private.workflow_snapshot_index(uuid,text),
 dqa_business.workflow_snapshot_page(uuid,text,uuid,int,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION dqa_business.paged_original_ui_snapshot(uuid), dqa_private.workflow_snapshot_index(uuid,text),
 dqa_business.workflow_snapshot_page(uuid,text,uuid,int,text) TO authenticated;
