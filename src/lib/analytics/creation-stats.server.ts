// Server only: records one creation event through the database function (which de-duplicates
// and counts). Silently does nothing before the migration or on any error: stats never break a page.
import { dedupeKey, takeToken, utcDay, type Bucket, type CreationEvent } from "./creation-stats";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;

// Per server instance: at most ~600 events a minute per creation (bursts of 120).
const buckets = new Map<string, Bucket>();
function allowed(projectId: string): boolean {
  if (buckets.size > 5000) buckets.clear();
  const r = takeToken(buckets.get(projectId), Date.now(), 120, 600);
  buckets.set(projectId, r.bucket);
  return r.ok;
}

export async function recordEvent(db: Db, projectId: string, event: CreationEvent, device: string): Promise<boolean> {
  try {
    if (!allowed(projectId)) return false;
    const key = await dedupeKey(projectId, event, utcDay(), device);
    const { data, error } = await db.rpc("record_creation_event", { p_project: projectId, p_kind: event, p_key: key });
    return !error && data === true;
  } catch {
    return false;
  }
}
