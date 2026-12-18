import React, { useMemo, useState } from 'react';
import { Crosshair, Navigation, Link2, X, AlertTriangle, Flame } from 'lucide-react';
import { stateAt, groundTrack, decayOutlook, epochAgeDays, isSunlit, fmtUtc } from '../lib/orbit';
import { useTick, Dot } from './ui';
import GroundMap from './GroundMap';

const MU = 398600.4418;

/** Clohessy–Wiltshire offset (km) after an along-track impulse dv (km/s), t seconds later. */
function cwOffset(n, dv, t) {
  return { radial: (2 * dv / n) * (1 - Math.cos(n * t)), along: (dv / n) * (4 * Math.sin(n * t) - 3 * n * t) };
}

function BurnPlanner({ sat, date, conj, onFocusConj }) {
  const [dv, setDv] = useState(0.5); // m/s
  const st = stateAt(sat, date);
  if (!st || sat.regime !== 'LEO') return <p className="p-3 text-xs text-mute">Burn planning is available for near-circular LEO objects.</p>;
  const r = Math.hypot(st.eci.x, st.eci.y, st.eci.z);
  const n = Math.sqrt(MU / r ** 3);
  const P = (2 * Math.PI) / n;
  const dvk = dv / 1000;
  const da = (2 * r * r * Math.hypot(st.v.x, st.v.y, st.v.z) * dvk) / MU; // vis-viva, small dv
  const drift = Math.abs(cwOffset(n, dvk, P).along);
  // effect on screened approaches involving this object, if they are after the burn
  const hits = (conj?.results ?? []).filter((c) => (c.a.id === sat.id || c.b.id === sat.id) && c.tca > date.getTime()).slice(0, 3).map((c) => {
    const t = (c.tca - date.getTime()) / 1000;
    const off = cwOffset(n, dvk, t);
    const shift = Math.hypot(off.radial, off.along);
    // displacement adds (roughly orthogonally for crossing geometry) to the original miss
    const after = Math.sqrt(c.missKm ** 2 + shift ** 2);
    return { c, t, shift, after };
  });
  // radial / along-track profile over 3 orbits
  const prof = Array.from({ length: 61 }, (_, k) => { const t = (k / 60) * 3 * P; return { t, ...cwOffset(n, dvk, t) }; });
  const maxA = Math.max(...prof.map((p) => Math.abs(p.along)), 0.001);
  return (
    <div className="p-3 space-y-3">
      <div>
        <div className="flex justify-between items-baseline"><span className="tag">Along-track Δv</span><span className="num text-sm font-semibold">{dv > 0 ? '+' : ''}{dv.toFixed(2)} m/s</span></div>
        <input type="range" className="scrub w-full" min={-200} max={200} value={dv * 100} onChange={(e) => setDv(Number(e.target.value) / 100 || 0.01)} />
        <p className="text-[10px] text-mute">Burn applied now ({fmtUtc(date, false)}). Clohessy–Wiltshire linear model, valid for small burns over ~1 day.</p>
      </div>
      <div className="grid grid-cols-3 gap-px bg-rule border border-rule">
        {[['Δ semi-major axis', `${da >= 0 ? '+' : ''}${da.toFixed(2)} km`], ['Drift / orbit', `${drift.toFixed(1)} km`], ['After 24 h', `${Math.abs(cwOffset(n, dvk, 86400).along).toFixed(0)} km`]].map(([k, v]) => (
          <div key={k} className="bg-panel p-2"><div className="tag !text-[8px]">{k}</div><div className="num text-xs font-semibold">{v}</div></div>
        ))}
      </div>
      <svg viewBox="0 0 300 70" className="w-full h-16 border border-rule bg-paper">
        <line x1="0" x2="300" y1="35" y2="35" className="stroke-rule" />
        <polyline fill="none" className="stroke-cobalt" strokeWidth="1.5" points={prof.map((p, k) => `${k * 5},${35 - (p.along / maxA) * 30}`).join(' ')} />
        <polyline fill="none" className="stroke-nominal" strokeWidth="1" strokeDasharray="3 2" points={prof.map((p, k) => `${k * 5},${35 - (p.radial / maxA) * 30}`).join(' ')} />
        <text x="4" y="10" className="fill-mute num" fontSize="8">along-track (solid) · radial (dashed) · 3 orbits</text>
      </svg>
      {hits.length > 0 && (
        <div>
          <div className="tag mb-1">Effect on screened approaches</div>
          {hits.map(({ c, t, after }) => (
            <button key={c.key} onClick={() => onFocusConj(c)} className="w-full text-left flex items-center justify-between text-xs border-b border-dashed border-rule py-1 cursor-pointer hover:text-cobalt">
              <span className="truncate">vs {c.a.id === sat.id ? c.b.name : c.a.name} <span className="text-mute">in {(t / 3600).toFixed(1)} h</span></span>
              <span className="num shrink-0"><span className="text-risk">{c.missKm.toFixed(2)}</span> → <span className="text-nominal font-semibold">≈{after.toFixed(2)} km</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ObjectPanel({ sat, clockRef, observer, follow, onFollow, onCenter, onClose, onShare, conj, onFocusConj }) {
  useTick(500);
  const [tab, setTab] = useState('state');
  const date = new Date(clockRef.current.now());
  const st = stateAt(sat, date);
  const bucket = Math.floor(date.getTime() / 20000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const track = useMemo(() => groundTrack(sat, date, Math.min(sat.el.period * 0.5, 90), Math.min(sat.el.period * 1.5, 300), sat.el.period > 300 ? 300 : 30), [sat, bucket]);
  const age = epochAgeDays(sat, date.getTime());
  const decay = decayOutlook(sat);
  const sunlit = st ? isSunlit(st.eci, date) : null;
  const footprint = st ? Math.acos(6378 / (6378 + st.alt)) * 6378 : null; // horizon radius, km

  return (
    <div className="flex flex-col min-h-0">
      <div className="px-3 pt-3 pb-2 border-b border-rule">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="tag flex items-center gap-1.5"><Dot kind={sat.kind} />{sat.kind} · {sat.regime} · {sat.group}</div>
            <h2 className="h-wide text-xl leading-tight mt-1 break-words">{sat.name}</h2>
            <div className="num text-[11px] text-mute">NORAD {sat.id} · {sat.intl}</div>
          </div>
          <button className="text-mute hover:text-ink cursor-pointer" onClick={onClose} title="Deselect"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex gap-1 mt-2">
          <button className={`btn ${follow ? '!border-cobalt !text-cobalt' : ''}`} onClick={onFollow}><Navigation className="w-3 h-3" />{follow ? 'Following' : 'Follow'}</button>
          <button className="btn" onClick={onCenter}><Crosshair className="w-3 h-3" />Center</button>
          <button className="btn" onClick={onShare}><Link2 className="w-3 h-3" />Link</button>
        </div>
      </div>

      <div className="tabs">
        {[['state', 'State'], ['track', 'Track'], ['burn', 'Burn']].map(([k, l]) => <button key={k} data-on={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'state' && (
        <div className="p-3 space-y-3">
          {!st ? <p className="text-xs text-risk">SGP4 could not propagate this object at this time (likely decayed or stale elements).</p> : (
            <div className="grid grid-cols-2 gap-px bg-rule border border-rule">
              {[['Latitude', `${st.lat.toFixed(3)}°`], ['Longitude', `${st.lon.toFixed(3)}°`], ['Altitude', `${st.alt.toFixed(1)} km`], ['Speed', `${st.speed.toFixed(3)} km/s`], ['Illumination', sunlit ? 'Sunlit' : 'Eclipse'], ['Horizon radius', `${footprint.toFixed(0)} km`]].map(([k, v]) => (
                <div key={k} className="bg-panel px-2.5 py-2"><div className="tag !text-[9px]">{k}</div><div className={`num text-sm font-semibold ${k === 'Illumination' ? (sunlit ? 'text-caution' : 'text-mute') : ''}`}>{v}</div></div>
              ))}
            </div>
          )}
          <div>
            <div className="tag mb-1">Mean elements (epoch {new Date(sat.epoch).toISOString().slice(0, 16).replace('T', ' ')}Z)</div>
            <div className="kv"><span>Perigee × apogee</span><span>{sat.el.perigee.toFixed(0)} × {sat.el.apogee.toFixed(0)} km</span></div>
            <div className="kv"><span>Inclination</span><span>{sat.el.i.toFixed(3)}°</span></div>
            <div className="kv"><span>Period</span><span>{sat.el.period.toFixed(2)} min</span></div>
            <div className="kv"><span>Eccentricity</span><span>{sat.el.e.toFixed(6)}</span></div>
            <div className="kv"><span>RAAN · arg. perigee</span><span>{sat.el.raan.toFixed(2)}° · {sat.el.argp.toFixed(2)}°</span></div>
            <div className="kv"><span>B* drag term</span><span>{sat.el.bstar?.toExponential(2)}</span></div>
          </div>
          {age > 7 && <div className="flex gap-2 text-[11px] text-caution border border-caution/40 bg-caution/5 p-2"><AlertTriangle className="w-3.5 h-3.5 shrink-0" />Elements are {age.toFixed(0)} days old. Position error may be tens of km.</div>}
          {decay && (
            <div className={`flex gap-2 text-[11px] p-2 border ${decay.level === 'imminent' ? 'text-risk border-risk/40 bg-risk/5' : 'text-caution border-caution/40 bg-caution/5'}`}>
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>Re-entry outlook: <strong>{decay.level}</strong>, roughly {decay.days < 1 ? 'under a day' : `${decay.days.toFixed(0)} days`} at the current decay rate (heuristic, ±50%).</span>
            </div>
          )}
        </div>
      )}

      {tab === 'track' && (
        <div className="p-3 space-y-2">
          <GroundMap date={date} observer={observer} footprintKm={footprint}
            tracks={[{ segs: track.map((s) => s.filter((p) => p.past)), className: 'stroke-mute', dashed: true }, { segs: track.map((s) => s.filter((p) => !p.past)) }]}
            marks={st ? [{ lat: st.lat, lon: st.lon }] : []} />
          <p className="text-[10px] text-mute">Dashed: last half orbit · solid: next 1.5 orbits · shaded: night side · yellow dot: subsolar point · circle: area that can see the object.</p>
        </div>
      )}

      {tab === 'burn' && <BurnPlanner sat={sat} date={date} conj={conj} onFocusConj={onFocusConj} />}
    </div>
  );
}
