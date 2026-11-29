import { dataSource } from '.';
import { getAdminFirestore } from './adapters/firestore/admin';

// A small "data version" kept in Firestore (meta/cache). Cached data is stored under the current
// version, and /api/revalidate bumps it on every admin save. Why not revalidateTag alone: Next.js 14
// hands back a tag-invalidated entry once more while it refetches in the background, so the first
// page rebuilt after a save got the old data and kept it for up to an hour. A new version has no
// entry yet, so that rebuild must read fresh data.

const DOC = { collection: 'meta', id: 'cache' };

/** The current data version (one tiny read per page build). Falls back to a fixed value if unreadable. */
export async function cacheGeneration(): Promise<string> {
  if (dataSource !== 'firestore') return 'mock';
  try {
    const snap = await getAdminFirestore().collection(DOC.collection).doc(DOC.id).get();
    return String(snap.get('generation') ?? '0');
  } catch {
    return 'unavailable';
  }
}

/** Starts a new data version, so every cached read after this fetches fresh data. */
export async function bumpCacheGeneration(): Promise<string> {
  const generation = Date.now().toString(36);
  if (dataSource === 'firestore') {
    await getAdminFirestore().collection(DOC.collection).doc(DOC.id).set({ generation, bumpedAt: new Date().toISOString() }, { merge: true });
  }
  return generation;
}
