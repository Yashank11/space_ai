import React, { useMemo, useState } from 'react';
import { LocateFixed, CalendarPlus, Download, Eye } from 'lucide-react';
import { look, sunElevation, compass, fmtUtc, fmtDur } from '../lib/orbit';
import { useTick, Dot } from './ui';

export const PRESETS = [
  { name: 'Greenwich', lat: 51.4779, lon: -0.0015 },
  { name: 'New York', lat: 40.7128, lon: -74.006 },
  { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
  { name: 'São Paulo', lat: -23.5505, lon: -46.6333 },
  { name: 'Nairobi', lat: -1.2921, lon: 36.8219 },
  { name: 'Reykjavík', lat: 64.1466, lon: -21.9426 },
];

const polar = (az, el, R) => {
  const r = R * (1 - Math.max(0, el) / 90);
  const a = (az - 90) * Math.PI / 180;
  return [R + r * Math.cos(a), R + r * Math.sin(a)];
};

function SkyDome({ up, pass, selectedId, onSelect, size = 260 }) {
  const R = size / 2;
  return (
    <svg viewBox={`-14 -14 ${size + 28} ${size + 28}`} className="w-full max-w-[320px] mx-auto block">
      {[0, 30, 60].map((el) => <circle key={el} cx={R} cy={R} r={R * (1 - el / 90)} fill="none" className={el === 0 ? 'stroke-ink' : 'stroke-rule'} strokeWidth={el === 0 ? 1.2 : 0.8} />)}
      <line x1={R} x2={R} y1={0} y2={size} className="stroke-rule" strokeWidth={0.6} />
      <line y1={R} y2={R} x1={0} x2={size} className="stroke-rule" strokeWidth={0.6} />
      {[['N', R, -4], ['E', size + 7, R + 3], ['S', R, size + 11], ['W', -9, R + 3]].map(([t, x, y]) => <text key={t} x={x} y={y} textAnchor="middle" className="fill-ink h-wide" fontSize="10">{t}</text>)}
      {[30, 60].map((el) => <text key={el} x={R + 3} y={R - R * (1 - el / 90) + 9} className="fill-mute num" fontSize="7">{el}°</text>)}
      {pass && (
        <>
          <polyline fill="none" className="stroke-cobalt" strokeWidth={1.8} points={pass.track.filter((p) => p.el >= 0).map((p) => polar(p.az, p.el, R).join(',')).join(' ')} />
          {(() => { const p0 = pass.track.find((p) => p.el >= 0); if (!p0) return null; const [x, y] = polar(p0.az, p0.el, R); return <text x={x + 4} y={y} className="fill-cobalt num" fontSize="8">rise</text>; })()}
        </>
      )}
      {up.map(({ s, l }) => {
        const [x, y] = polar(l.az, l.el, R);
        const sel = s.id === selectedId;
        return (
          <g key={s.id} onClick={() => onSelect(s.id)} className="cursor-pointer">
            <circle cx={x} cy={y} r={sel ? 4.5 : 2.2} className={s.kind === 'debris' ? 'fill-risk' : s.kind === 'rocket' ? 'fill-caution' : 'fill-cobalt'} opacity={sel ? 1 : 0.8} />
            {sel && <circle cx={x} cy={y} r={8} fill="none" className="stroke-cobalt" />}
            <title>{s.name} · el {l.el.toFixed(0)}° az {l.az.toFixed(0)}°</title>
          </g>
        );
      })}
    </svg>
  );
}

const icsStamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function downloadIcs(sat, p, observer) {
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//OrbitMind//Pass//EN', 'BEGIN:VEVENT',
    `UID:${sat.id}-${p.aos.getTime()}@orbitmind`, `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(p.aos)}`, `DTEND:${icsStamp(p.los)}`,
    `SUMMARY:${sat.name} pass (max ${p.maxEl.toFixed(0)}°)`,
    `DESCRIPTION:Rises ${compass(p.aosAz)}\\, peaks ${p.maxEl.toFixed(0)}° at ${fmtUtc(p.tca)}\\, sets ${compass(p.losAz)}. ${p.visible ? 'Naked-eye visible.' : 'Not visible to the eye.'} Predicted by OrbitMind.`,
    `LOCATION:${observer.name} (${observer.lat.toFixed(3)}\\, ${observer.lon.toFixed(3)})`,
    'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', `DESCRIPTION:${sat.name} rises in 10 minutes`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
  a.download = `${sat.name.replace(/\W+/g, '_')}_pass.ics`;
  a.click();
}

function downloadCsv(sat, passes) {
  const rows = [['satellite', 'norad', 'aos_utc', 'max_el_deg', 'tca_utc', 'los_utc', 'duration_s', 'rise_dir', 'set_dir', 'visible']];
  passes.forEach((p) => rows.push([sat.name, sat.id, p.aos.toISOString(), p.maxEl.toFixed(1), p.tca.toISOString(), p.los.toISOString(), Math.round(p.duration), compass(p.aosAz), compass(p.losAz), p.visible]));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }));
  a.download = `${sat.name.replace(/\W+/g, '_')}_passes.csv`;
  a.click();
}

export default function OverheadPanel({ sats, visibleMask, observer, setObserver, selected, onSelect, passes, clockRef, notify }) {
  useTick(2000);
  const [lat, setLat] = useState(observer?.lat?.toFixed(4) ?? '');
  const [lon, setLon] = useState(observer?.lon?.toFixed(4) ?? '');
  const [passIdx, setPassIdx] = useState(0);
  const date = new Date(clockRef.current.now());
  const bucket = Math.floor(date.getTime() / 4000);

  const up = useMemo(() => {
    if (!observer) return [];
    const out = [];
    // cap work for huge catalogs: check visible objects only
    for (let i = 0; i < sats.length; i++) {
      if (visibleMask && !visibleMask[i]) continue;
      const l = look(sats[i], observer, date);
      if (l && l.el > 0) out.push({ s: sats[i], l });
    }
    return out.sort((a, b) => b.l.el - a.l.el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [observer, sats, visibleMask, bucket]);

  const sunEl = observer ? sunElevation(observer, date) : null;
  const sky = sunEl == null ? '' : sunEl > 0 ? 'Daylight' : sunEl > -6 ? 'Civil twilight' : sunEl > -12 ? 'Nautical twilight' : sunEl > -18 ? 'Astronomical twilight' : 'Dark sky';

  const geolocate = () => {
    if (!navigator.geolocation) return notify('Geolocation is not available in this browser');
    navigator.geolocation.getCurrentPosition(
      (p) => { const o = { name: 'My location', lat: p.coords.latitude, lon: p.coords.longitude, alt: p.coords.altitude ?? 0 }; setObserver(o); setLat(o.lat.toFixed(4)); setLon(o.lon.toFixed(4)); },
      () => notify('Location permission was denied'),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  };

  const pass = passes?.[passIdx] ?? passes?.[0];

  return (
    <div className="p-3 space-y-3">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="tag">Observer</span>
          {observer && <span className="num text-[10px] text-mute">{observer.name} · {observer.lat.toFixed(2)}, {observer.lon.toFixed(2)}</span>}
        </div>
        <div className="flex gap-1">
          <button className="btn-ink" onClick={geolocate}><LocateFixed className="w-3 h-3" />Use my location</button>
          <input className="field w-20" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="lat" />
          <input className="field w-20" value={lon} onChange={(e) => setLon(e.target.value)} placeholder="lon" />
          <button className="btn" onClick={() => { const a = parseFloat(lat), b = parseFloat(lon); if (Math.abs(a) <= 90 && Math.abs(b) <= 180) setObserver({ name: 'Custom', lat: a, lon: b, alt: 0 }); else notify('Enter a valid latitude and longitude'); }}>Set</button>
        </div>
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((p) => <button key={p.name} onClick={() => { setObserver({ ...p, alt: 0 }); setLat(p.lat.toFixed(4)); setLon(p.lon.toFixed(4)); }} className={`font-mono text-[10px] px-1.5 py-0.5 border cursor-pointer ${observer?.name === p.name ? 'bg-ink text-paper border-ink' : 'border-rule text-mute hover:text-ink'}`}>{p.name}</button>)}
        </div>
        <p className="text-[10px] text-mute">Your location stays in this browser. It is never sent anywhere.</p>
      </div>

      {!observer ? <p className="text-xs text-mute">Pick a location to see what is overhead and predict passes.</p> : (
        <>
          <div className="border border-rule bg-paper p-2">
            <div className="flex justify-between items-baseline mb-1">
              <span className="tag">Sky now · {up.length} above horizon</span>
              <span className={`num text-[10px] ${sunEl > -6 ? 'text-caution' : 'text-nominal'}`}>{sky} · sun {sunEl.toFixed(0)}°</span>
            </div>
            <SkyDome up={up} pass={selected ? pass : null} selectedId={selected?.id} onSelect={onSelect} />
          </div>

          {selected ? (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="tag">Passes of {selected.name} · 48 h · ≥10°</span>
                {passes?.length > 0 && <button className="btn !py-0.5" onClick={() => downloadCsv(selected, passes)}><Download className="w-3 h-3" />CSV</button>}
              </div>
              {!passes ? <p className="text-xs text-mute animate-blink">Computing…</p> : passes.length === 0 ? <p className="text-xs text-mute">No passes above 10° in the next 48 hours.</p> : (
                <div className="max-h-56 overflow-y-auto border border-rule">
                  {passes.map((p, i) => (
                    <div key={i} onClick={() => setPassIdx(i)} className={`grid grid-cols-[1fr_auto_auto] gap-2 items-center px-2 py-1.5 border-b border-rule last:border-0 cursor-pointer ${i === passIdx ? 'bg-paper' : ''}`}>
                      <div>
                        <div className="num text-xs">{p.aos.toISOString().slice(5, 10)} {fmtUtc(p.aos, false)} <span className="text-mute">→ {fmtUtc(p.los, false)}</span></div>
                        <div className="num text-[10px] text-mute">{compass(p.aosAz)} → {compass(p.losAz)} · {fmtDur(p.duration)}</div>
                      </div>
                      <div className="text-right">
                        <div className="num text-sm font-semibold">{p.maxEl.toFixed(0)}°</div>
                        {p.visible ? <div className="tag !text-[8px] !text-nominal flex items-center gap-0.5"><Eye className="w-2.5 h-2.5" />visible</div> : <div className="tag !text-[8px]">{p.sunlit ? 'day sky' : 'shadow'}</div>}
                      </div>
                      <button title="Add to calendar" className="text-mute hover:text-cobalt cursor-pointer" onClick={(e) => { e.stopPropagation(); downloadIcs(selected, p, observer); }}><CalendarPlus className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : <p className="text-xs text-mute">Select an object (in the sky dome, the list, or on the globe) to predict its passes.</p>}

          <div>
            <div className="tag mb-1">Highest right now</div>
            <div className="max-h-48 overflow-y-auto border border-rule">
              {up.slice(0, 40).map(({ s, l }) => (
                <button key={s.id} onClick={() => onSelect(s.id)} className={`w-full grid grid-cols-[auto_1fr_auto_auto] gap-2 items-center px-2 py-1 border-b border-rule last:border-0 text-left cursor-pointer hover:bg-paper ${selected?.id === s.id ? 'bg-paper' : ''}`}>
                  <Dot kind={s.kind} /><span className="text-xs truncate">{s.name}</span>
                  <span className="num text-[10px] text-mute">{compass(l.az)}</span>
                  <span className="num text-xs w-9 text-right">{l.el.toFixed(0)}°</span>
                </button>
              ))}
              {up.length === 0 && <p className="text-xs text-mute p-2">Nothing from the loaded catalog is above the horizon.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
