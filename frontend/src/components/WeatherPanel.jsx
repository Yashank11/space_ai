import React from 'react';
import { RefreshCw } from 'lucide-react';
import { kpLabel } from '../lib/weather';

const kpColor = (kp) => (kp >= 7 ? 'bg-risk' : kp >= 5 ? 'bg-caution' : kp >= 4 ? 'bg-sky' : 'bg-ink');

export default function WeatherPanel({ w, onRefresh }) {
  if (!w) return <p className="p-3 text-xs text-mute animate-blink">Contacting NOAA SWPC…</p>;
  if (!w.ok) return <div className="p-3 text-xs text-mute">NOAA space weather is unreachable right now. <button className="underline cursor-pointer" onClick={onRefresh}>Retry</button></div>;
  const drag = w.drag ?? 1;
  return (
    <div className="p-3 space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <div className="tag">Planetary K-index</div>
          <div className="flex items-baseline gap-2"><span className="h-wide text-4xl leading-none">{w.kpNow?.toFixed(1) ?? '—'}</span><span className="text-sm">{kpLabel(w.kpNow)}</span></div>
        </div>
        <button className="btn !py-0.5" onClick={onRefresh}><RefreshCw className="w-3 h-3" />Refresh</button>
      </div>
      <div>
        <div className="flex items-end gap-0.5 h-20 border-b border-ink">
          {w.kpSeries.map((p) => <div key={p.t} title={`${new Date(p.t).toISOString().slice(5, 16).replace('T', ' ')}Z · Kp ${p.kp}`} className={`flex-1 ${kpColor(p.kp)}`} style={{ height: `${Math.max(4, (p.kp / 9) * 100)}%` }} />)}
        </div>
        <div className="flex justify-between num text-[9px] text-mute mt-1"><span>−72 h</span><span>3-hour Kp · 0–9</span><span>now</span></div>
      </div>
      <div className="grid grid-cols-3 gap-px bg-rule border border-rule">
        {[['F10.7 flux', w.flux ? `${w.flux.toFixed(0)} sfu` : '—'], ['Solar wind', w.speed ? `${w.speed} km/s` : '—'], ['IMF Bz', w.bz != null ? `${w.bz} nT` : '—']].map(([k, v]) => (
          <div key={k} className="bg-panel p-2"><div className="tag !text-[8px]">{k}</div><div className="num text-sm font-semibold">{v}</div></div>
        ))}
      </div>
      {w.scales && (
        <div className="grid grid-cols-3 gap-1">
          {[['R', 'Radio blackout'], ['S', 'Radiation storm'], ['G', 'Geomagnetic storm']].map(([k, l]) => (
            <div key={k} className={`border p-2 ${w.scales[k] > 0 ? 'border-caution bg-caution/10' : 'border-rule'}`}>
              <div className="h-wide text-lg leading-none">{k}{w.scales[k]}</div>
              <div className="tag !text-[8px] mt-1">{l}</div>
            </div>
          ))}
        </div>
      )}
      <div>
        <div className="flex justify-between items-baseline"><span className="tag">LEO drag outlook</span><span className="num text-sm font-semibold">{drag.toFixed(2)}× quiet</span></div>
        <div className="relative h-2 bg-rule mt-1">
          <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-nominal via-caution to-risk" style={{ width: `${Math.min(100, ((drag - 1) / 1.5) * 100)}%` }} />
        </div>
        <p className="text-[10px] text-mute mt-1.5 leading-snug">Solar EUV (F10.7) and geomagnetic storms (Kp) heat and inflate the thermosphere. Higher drag lowers LEO orbits faster and makes TLE predictions drift sooner. Qualitative index derived from live NOAA values.</p>
      </div>
      <div className="num text-[9px] text-mute">Source: NOAA Space Weather Prediction Center · {new Date(w.fetchedAt).toISOString().slice(11, 16)}Z</div>
    </div>
  );
}
