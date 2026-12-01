// A manifest is generated in the same database snapshot as the workspace.
// Publish collections only after every page agrees with its manifest.
export const workflowCollections = ['workflow_events', 'workflow_signatures', 'workflow_versions'];
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export function validWorkflowPage(collection, page) {
  return workflowCollections.includes(collection) && uuid.test(page?.first) &&
    Number.isInteger(page.count) && page.count >= 1 && page.count <= 128 &&
    /^[0-9a-f]{32}$/.test(page.digest);
}

export async function completeWorkflowSnapshot(data, read) {
  if (!data?.workflow_pages) return data;
  const {workflow_pages: manifest, ...result} = data;
  for (const [collection, pages] of Object.entries(manifest)) {
    if (!Array.isArray(pages) || !pages.length) throw Error('UPSTREAM_RESPONSE_INVALID');
    const rows = [];
    for (const page of pages) {
      if (!validWorkflowPage(collection, page)) throw Error('UPSTREAM_RESPONSE_INVALID');
      const chunk = await read(collection, page);
      if (!Array.isArray(chunk) || chunk.length !== page.count || chunk[0]?.id !== page.first)
        throw Error('UPSTREAM_RESPONSE_INVALID');
      for (const row of chunk) {
        if (!uuid.test(row?.id) || (rows.length && rows.at(-1).id >= row.id))
          throw Error('UPSTREAM_RESPONSE_INVALID');
        rows.push(row);
      }
    }
    result[collection] = rows;
  }
  return result;
}
