// Orbital mechanics helpers built on satellite.js (real SGP4/SDP4).
import {
  json2satrec, propagate, gstime, eciToGeodetic, eciToEcf, ecfToLookAngles, geodeticToEcf,
  sunPos, jday, shadowFraction, degreesLat, degreesLong, constants,
} from 'satellite.js';

export const RE = 6378.137; // km (scene unit)
const MU = constants.mu;
const DEG = Math.PI / 180;

/** Build a tracked object from a CelesTrak OMM record. */
export function buildSat(rec) {
  let satrec = null;
  try { satrec = json2satrec(rec); } catch { return null; }
  const n = rec.MEAN_MOTION; // rev/day
  const nRad = (n * 2 * Math.PI) / 86400;
  const a = Math.cbrt(MU / (nRad * nRad));
  const e = rec.ECCENTRICITY;
  const perigee = a * (1 - e) - RE;
  const apogee = a * (1 + e) - RE;
  const period = 1440 / n;
  const regime = e > 0.25 ? 'HEO' : period > 1300 && period < 1600 ? 'GEO' : apogee < 2000 ? 'LEO' : 'MEO';
  return {
    id: rec.NORAD_CAT_ID,
    name: rec.OBJECT_NAME ?? `NORAD ${rec.NORAD_CAT_ID}`,
    intl: rec.OBJECT_ID,
    kind: rec.kind ?? 'payload',
    group: rec.group,
    rec,
    satrec,
    el: { a, e, i: rec.INCLINATION, raan: rec.RA_OF_ASC_NODE, argp: rec.ARG_OF_PERICENTER, n, period, perigee, apogee, bstar: rec.BSTAR, ndot: rec.MEAN_MOTION_DOT },
    regime,
    epoch: Date.parse(rec.EPOCH.endsWith('Z') ? rec.EPOCH : `${rec.EPOCH}Z`),
  };
}

/** ECF km → three.js scene coords (Earth radii, Y = north). */
export const ecfToScene = (p) => [p.x / RE, p.z / RE, -p.y / RE];
export const latLonToScene = (latDeg, lonDeg, r = 1) => {
  const la = latDeg * DEG, lo = lonDeg * DEG;
  return [r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)];
};

/** Full state at a date. Returns null if SGP4 fails (decayed / bad elements). */
export function stateAt(sat, date, gmst = gstime(date)) {
  const pv = propagate(sat.satrec, date);
  if (!pv || !pv.position || typeof pv.position === 'boolean') return null;
  const { position: eci, velocity: v } = pv;
  if (!Number.isFinite(eci.x)) return null;
  const geo = eciToGeodetic(eci, gmst);
  return {
    eci, v,
    ecf: eciToEcf(eci, gmst),
    lat: degreesLat(geo.latitude),
    lon: degreesLong(geo.longitude),
    alt: geo.height,
    speed: Math.hypot(v.x, v.y, v.z),
  };
}

/** Fast position-only propagation into a Float32Array slot (scene coords). */
export function writeScenePos(sat, date, gmst, out, i) {
  const pv = propagate(sat.satrec, date);
  const p = pv?.position;
  if (!p || typeof p === 'boolean' || !Number.isFinite(p.x)) { out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = 0; return false; }
  const c = Math.cos(gmst), s = Math.sin(gmst);
  const x = c * p.x + s * p.y, y = -s * p.x + c * p.y; // ECI → ECF (rotation about z)
  out[i * 3] = x / RE; out[i * 3 + 1] = p.z / RE; out[i * 3 + 2] = -y / RE;
  return true;
}

/** Earth-fixed trajectory spanning one orbital period centred on `date`. */
export function orbitPath(sat, date, steps = 240) {
  const P = Math.min(sat.el.period, 1440) * 60000;
  const pts = [];
  for (let k = 0; k <= steps; k++) {
    const t = new Date(date.getTime() - P / 2 + (P * k) / steps);
    const s = stateAt(sat, t);
    if (s) pts.push(ecfToScene(s.ecf));
  }
  return pts;
}

/** Ground track as segments split at the antimeridian. */
export function groundTrack(sat, date, minutesBack = 50, minutesFwd = 100, stepSec = 30) {
  const segs = [[]];
  let prevLon = null;
  for (let t = -minutesBack * 60; t <= minutesFwd * 60; t += stepSec) {
    const s = stateAt(sat, new Date(date.getTime() + t * 1000));
    if (!s) continue;
    if (prevLon !== null && Math.abs(s.lon - prevLon) > 180) segs.push([]);
    segs[segs.length - 1].push({ lat: s.lat, lon: s.lon, past: t < 0 });
    prevLon = s.lon;
  }
  return segs;
}

export function sunEci(date) {
  return sunPos(jday(date)).rsun; // AU
}
export function sunDirScene(date) {
  const r = sunEci(date);
  const g = gstime(date);
  const ecf = eciToEcf(r, g);
  const v = [ecf.x, ecf.z, -ecf.y];
  const m = Math.hypot(...v);
  return v.map((x) => x / m);
}
export function subsolar(date) {
  const r = sunEci(date);
  const g = gstime(date);
  const ecf = eciToEcf(r, g);
  const lon = Math.atan2(ecf.y, ecf.x) / DEG;
  const lat = Math.atan2(ecf.z, Math.hypot(ecf.x, ecf.y)) / DEG;
  return { lat, lon };
}

export const observerGeo = (o) => ({ latitude: o.lat * DEG, longitude: o.lon * DEG, height: (o.alt ?? 0) / 1000 });

export function look(sat, observer, date) {
  const g = gstime(date);
  const pv = propagate(sat.satrec, date);
  const p = pv?.position;
  if (!p || typeof p === 'boolean') return null;
  const la = ecfToLookAngles(observerGeo(observer), eciToEcf(p, g));
  return { az: la.azimuth / DEG, el: la.elevation / DEG, range: la.rangeSat, eci: p };
}

/** Sun elevation (deg) at the observer. */
export function sunElevation(observer, date) {
  const r = sunEci(date);
  const AU = 149597870.7;
  const g = gstime(date);
  const ecf = eciToEcf({ x: r.x * AU, y: r.y * AU, z: r.z * AU }, g);
  return ecfToLookAngles(observerGeo(observer), ecf).elevation / DEG;
}

export const isSunlit = (eci, date) => shadowFraction(sunEci(date), eci) < 0.5;

const elevAt = (sat, obs, ms) => look(sat, obs, new Date(ms))?.el ?? -90;

/** Predict passes above `minEl` over the next `hours`. */
export function predictPasses(sat, observer, start, hours = 48, minEl = 10) {
  const out = [];
  const step = sat.el.period > 300 ? 120000 : 30000;
  const end = start.getTime() + hours * 3600000;
  let t = start.getTime();
  let prev = elevAt(sat, observer, t);
  const refine = (a, b, rising) => {
    for (let k = 0; k < 18; k++) {
      const m = (a + b) / 2;
      const above = elevAt(sat, observer, m) >= minEl;
      if (above === rising) b = m; else a = m;
    }
    return (a + b) / 2;
  };
  let aos = prev >= minEl ? t : null;
  while (t < end && out.length < 30) {
    const nt = t + step;
    const cur = elevAt(sat, observer, nt);
    if (aos === null && prev < minEl && cur >= minEl) aos = refine(t, nt, true);
    if (aos !== null && prev >= minEl && cur < minEl) {
      const los = refine(t, nt, false);
      // max elevation by sampling
      let best = { el: -90, t: aos };
      const track = [];
      const n = 48;
      for (let k = 0; k <= n; k++) {
        const tm = aos + ((los - aos) * k) / n;
        const l = look(sat, observer, new Date(tm));
        if (!l) continue;
        track.push({ az: l.az, el: l.el });
        if (l.el > best.el) best = { el: l.el, t: tm, az: l.az, eci: l.eci, range: l.range };
      }
      const tcaDate = new Date(best.t);
      const sunlit = best.eci ? isSunlit(best.eci, tcaDate) : false;
      const sunEl = sunElevation(observer, tcaDate);
      out.push({
        aos: new Date(aos), los: new Date(los), tca: tcaDate,
        maxEl: best.el, range: best.range,
        aosAz: track[0]?.az, losAz: track[track.length - 1]?.az,
        duration: (los - aos) / 1000,
        visible: sunlit && sunEl < -6,
        sunlit, sunEl, track,
      });
      aos = null;
    }
    prev = cur; t = nt;
  }
  return out;
}

export const compass = (az) => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(((az % 360) + 360) % 360 / 22.5) % 16];

/** Rough reentry risk from perigee and decay terms. Heuristic, labelled as such in the UI. */
export function decayOutlook(sat) {
  const { perigee, ndot } = sat.el;
  if (perigee > 450 || sat.regime !== 'LEO') return null;
  // ndot is half the first derivative of mean motion (rev/day²) in TLE convention
  const dndt = Math.max(2 * (ndot ?? 0), 1e-7);
  const nReentry = 16.4; // rev/day around ~150 km
  const days = Math.max(0, (nReentry - sat.el.n) / dndt);
  // Beyond a year the linear extrapolation says nothing useful (and stations reboost).
  if (days > 365) return null;
  const level = perigee < 200 || days < 14 ? 'imminent' : perigee < 300 || days < 90 ? 'high' : 'watch';
  return { days, level };
}

export function epochAgeDays(sat, now = Date.now()) { return (now - sat.epoch) / 86400000; }

export const fmtDur = (sec) => {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(r).padStart(2, '0')}s`;
};
export const fmtUtc = (d, sec = true) => d.toISOString().slice(11, sec ? 19 : 16) + 'Z';

export { geodeticToEcf };
