// Conjunction screening worker. Real SGP4 propagation of every object at fixed steps,
// a spatial hash to find nearby pairs, then linear + SGP4 refinement of the time of closest
// approach (TCA). This is a screening tool: miss distances, not collision probabilities.
import { json2satrec, propagate } from 'satellite.js';

// Constellations whose members are station-kept by one operator.
const FLEET = /^(STARLINK|ONEWEB|HULIANWANG|QIANFAN|KUIPER|GUOWANG|FLOCK|LEMUR|GLOBALSTAR|ORBCOMM|IRIDIUM|SPACEMOBILE|YAOGAN|JILIN)/;
const fleetOf = (s) => (s.kind === 'payload' ? (s.name ?? '').toUpperCase().match(FLEET)?.[1] ?? null : null);

function pos(satrec, ms) {
  const pv = propagate(satrec, new Date(ms));
  const p = pv?.position;
  if (!p || typeof p === 'boolean' || !Number.isFinite(p.x)) return null;
  return pv;
}

self.onmessage = (ev) => {
  const { records, startMs, hours, stepSec, thresholdKm } = ev.data;
  const t0 = performance.now();
  const sats = [];
  for (const r of records) {
    try { sats.push({ id: r.NORAD_CAT_ID, name: r.OBJECT_NAME, kind: r.kind, satrec: json2satrec(r) }); } catch { /* skip */ }
  }
  const N = sats.length;
  // Cell size must exceed the largest separation at a step edge: v_rel (<= ~15.5 km/s) * dt / 2.
  const CELL = Math.max(250, stepSec * 8);
  const X = new Float64Array(N * 3);
  const V = new Float64Array(N * 3);
  const ok = new Uint8Array(N);
  const best = new Map(); // pairKey -> result
  const steps = Math.ceil((hours * 3600) / stepSec);
  const dt = stepSec;

  for (let s = 0; s <= steps; s++) {
    const ms = startMs + s * dt * 1000;
    const grid = new Map();
    for (let i = 0; i < N; i++) {
      const pv = pos(sats[i].satrec, ms);
      if (!pv) { ok[i] = 0; continue; }
      ok[i] = 1;
      const p = pv.position, v = pv.velocity;
      X[i * 3] = p.x; X[i * 3 + 1] = p.y; X[i * 3 + 2] = p.z;
      V[i * 3] = v.x; V[i * 3 + 1] = v.y; V[i * 3 + 2] = v.z;
      const key = ((Math.floor(p.x / CELL) + 256) * 512 + (Math.floor(p.y / CELL) + 256)) * 512 + (Math.floor(p.z / CELL) + 256);
      const cell = grid.get(key);
      if (cell) cell.push(i); else grid.set(key, [i]);
    }
    for (const [key, members] of grid) {
      const kz = (key % 512), ky = Math.floor(key / 512) % 512, kx = Math.floor(key / 262144);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const nkey = ((kx + dx) * 512 + (ky + dy)) * 512 + (kz + dz);
        if (nkey < key) continue; // visit each cell pair once
        const other = nkey === key ? members : grid.get(nkey);
        if (!other) continue;
        for (let a = 0; a < members.length; a++) {
          const i = members[a];
          for (let b = nkey === key ? a + 1 : 0; b < other.length; b++) {
            const j = other[b];
            const rx = X[j * 3] - X[i * 3], ry = X[j * 3 + 1] - X[i * 3 + 1], rz = X[j * 3 + 2] - X[i * 3 + 2];
            const d2 = rx * rx + ry * ry + rz * rz;
            if (d2 > CELL * CELL) continue;
            const vx = V[j * 3] - V[i * 3], vy = V[j * 3 + 1] - V[i * 3 + 1], vz = V[j * 3 + 2] - V[i * 3 + 2];
            const vv = vx * vx + vy * vy + vz * vz;
            // co-located pairs (docked modules, same object twice) are not conjunctions
            if (vv < 1e-4 && d2 < 1) continue;
            let tau = vv > 0 ? -(rx * vx + ry * vy + rz * vz) / vv : 0;
            tau = Math.max(-dt, Math.min(dt, tau));
            const mx = rx + vx * tau, my = ry + vy * tau, mz = rz + vz * tau;
            const miss = Math.sqrt(mx * mx + my * my + mz * mz);
            // linear relative motion over a 60 s half-window is good to ~1 km; keep a margin
            if (miss > thresholdKm * 1.5 + 2) continue;
            const lo = Math.min(i, j), hi = Math.max(i, j);
            const pk = lo * N + hi;
            const prev = best.get(pk);
            if (!prev || miss < prev.estMiss) best.set(pk, { i: lo, j: hi, estMiss: miss, tca: ms + tau * 1000 });
          }
        }
      }
    }
    if (s % Math.max(1, Math.floor(steps / 50)) === 0) self.postMessage({ type: 'progress', value: s / steps });
  }

  // Refine each candidate with true SGP4 around the estimated TCA.
  const out = [];
  for (const c of best.values()) {
    let t = c.tca;
    let res = null;
    for (let it = 0; it < 4; it++) {
      const A = pos(sats[c.i].satrec, t), B = pos(sats[c.j].satrec, t);
      if (!A || !B) break;
      const r = [B.position.x - A.position.x, B.position.y - A.position.y, B.position.z - A.position.z];
      const v = [B.velocity.x - A.velocity.x, B.velocity.y - A.velocity.y, B.velocity.z - A.velocity.z];
      const vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
      const tau = vv > 0 ? -(r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) / vv : 0;
      res = { r, v, A };
      if (Math.abs(tau) < 0.01) break;
      t += tau * 1000;
    }
    if (!res) continue;
    const miss = Math.hypot(...res.r);
    if (miss > thresholdKm) continue;
    const vrel = Math.hypot(...res.v);
    // Formation flyers and fresh launch trains drift together at near-zero relative speed.
    if (vrel < 0.1) continue;
    const alt = Math.hypot(res.A.position.x, res.A.position.y, res.A.position.z) - 6378.137;
    out.push({
      key: `${sats[c.i].id}-${sats[c.j].id}`,
      a: { id: sats[c.i].id, name: sats[c.i].name, kind: sats[c.i].kind },
      b: { id: sats[c.j].id, name: sats[c.j].name, kind: sats[c.j].kind },
      tca: t, missKm: miss, vrel, altKm: alt,
      intra: !!fleetOf(sats[c.i]) && fleetOf(sats[c.i]) === fleetOf(sats[c.j]),
      // Screening score: closer and faster ranks higher. Not a probability of collision.
      score: Math.round(100 * Math.exp(-miss / 3) * (0.55 + 0.45 * Math.min(vrel / 14, 1))),
    });
  }
  out.sort((x, y) => x.missKm - y.missKm);
  self.postMessage({ type: 'done', results: out.slice(0, 400), screened: N, steps, ms: performance.now() - t0 });
};
