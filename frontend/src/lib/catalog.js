// Live orbital catalog from CelesTrak GP (OMM JSON), with a 2-hour cache (CelesTrak asks
// clients not to re-download unchanged data more often) and a bundled offline snapshot.

export const GROUPS = [
  { id: 'active', label: 'All active', note: '~17k payloads', kind: 'payload', heavy: true },
  { id: 'stations', label: 'Space stations', kind: 'payload' },
  { id: 'visual', label: 'Brightest 150', kind: 'payload' },
  { id: 'starlink', label: 'Starlink', kind: 'payload', heavy: true },
  { id: 'oneweb', label: 'OneWeb', kind: 'payload' },
  { id: 'gps-ops', label: 'GPS', kind: 'payload' },
  { id: 'galileo', label: 'Galileo', kind: 'payload' },
  { id: 'geo', label: 'Geostationary', kind: 'payload' },
  { id: 'weather', label: 'Weather', kind: 'payload' },
  { id: 'science', label: 'Science', kind: 'payload' },
  { id: 'last-30-days', label: 'Launched last 30 days', kind: 'payload' },
  { id: 'fengyun-1c-debris', label: 'Fengyun-1C debris (2007 ASAT)', kind: 'debris' },
  { id: 'cosmos-2251-debris', label: 'Cosmos 2251 debris (2009 collision)', kind: 'debris' },
  { id: 'iridium-33-debris', label: 'Iridium 33 debris (2009 collision)', kind: 'debris' },
];

export const DEFAULT_GROUPS = ['active', 'cosmos-2251-debris', 'iridium-33-debris'];

const TTL_MS = 2 * 60 * 60 * 1000;
const CACHE = 'orbitmind-gp-v1';
const url = (g) => `https://celestrak.org/NORAD/elements/gp.php?GROUP=${encodeURIComponent(g)}&FORMAT=json`;

export function classify(name, groupKind) {
  if (groupKind === 'debris' || /\bDEB\b/.test(name)) return 'debris';
  if (/\bR\/B\b|ROCKET/.test(name)) return 'rocket';
  return 'payload';
}

let snapshotPromise = null;
function snapshot() {
  snapshotPromise ??= fetch(`${import.meta.env.BASE_URL}data/snapshot.json`).then((r) => r.json());
  return snapshotPromise;
}

/** Returns { records, source: 'live' | 'cache' | 'stale' | 'snapshot' | 'unavailable', fetchedAt } for one group. */
async function loadGroup(id) {
  const canCache = typeof caches !== 'undefined';
  let stale = null; // an expired cached copy still beats the small bundled snapshot
  if (canCache) {
    try {
      const c = await caches.open(CACHE);
      const hit = await c.match(url(id));
      const at = Number(hit?.headers.get('x-fetched-at') ?? 0);
      if (hit) {
        const records = await hit.json();
        if (Date.now() - at < TTL_MS) return { records, source: 'cache', fetchedAt: at };
        stale = { records, source: 'stale', fetchedAt: at };
      }
    } catch { /* ignore cache errors */ }
  }
  try {
    const res = await fetch(url(id));
    if (!res.ok) throw new Error(String(res.status));
    const text = await res.text();
    if (!text.startsWith('[')) throw new Error('not json'); // CelesTrak returns plain text on errors
    const records = JSON.parse(text);
    const at = Date.now();
    if (canCache) {
      try {
        const c = await caches.open(CACHE);
        await c.put(url(id), new Response(text, { headers: { 'content-type': 'application/json', 'x-fetched-at': String(at) } }));
      } catch { /* quota: fine */ }
    }
    return { records, source: 'live', fetchedAt: at };
  } catch {
    // CelesTrak answers 403 when the same IP re-downloads a group inside 2 hours.
    if (stale) return stale;
    const snap = await snapshot().catch(() => null);
    let recs = snap?.groups?.[id];
    // "active" is too large to bundle: stand in with every payload group the snapshot has
    if (!recs && id === 'active' && snap?.groups) recs = Object.entries(snap.groups).filter(([g]) => !g.includes('debris')).flatMap(([, r]) => r);
    if (recs) return { records: recs, source: 'snapshot', fetchedAt: Date.parse(snap.generated) };
    // groups not in the snapshot: fall back to an empty set
    return { records: [], source: 'unavailable', fetchedAt: 0 };
  }
}

/**
 * Loads several groups, dedupes by NORAD id, and tags each record with group + kind.
 * onProgress(doneCount, total, groupId)
 */
export async function loadCatalog(groupIds, onProgress) {
  const byId = new Map();
  const meta = {};
  let done = 0;
  await Promise.all(groupIds.map(async (gid) => {
    const g = GROUPS.find((x) => x.id === gid);
    const res = await loadGroup(gid);
    meta[gid] = { count: res.records.length, source: res.source, fetchedAt: res.fetchedAt };
    for (const r of res.records) {
      const prev = byId.get(r.NORAD_CAT_ID);
      const kind = classify(r.OBJECT_NAME ?? '', g?.kind);
      if (prev) {
        // prefer the more specific group label (debris groups win over "active")
        if (gid !== 'active') prev.group = gid;
        continue;
      }
      byId.set(r.NORAD_CAT_ID, { ...r, group: gid, kind });
    }
    done += 1;
    onProgress?.(done, groupIds.length, gid);
  }));
  return { records: [...byId.values()], meta };
}
