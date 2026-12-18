import React, { useState } from 'react';
import { Play, Download, Crosshair, Sparkles } from 'lucide-react';
import { useTick, Dot } from './ui';
import { fmtUtc, fmtDur } from '../lib/orbit';

const tier = (km) => (km < 1 ? { label: 'RED', cls: 'bg-risk text-white' } : km < 5 ? { label: 'AMBER', cls: 'bg-caution text-ink' } : { label: 'WATCH', cls: 'bg-rule text-ink' });

export default function ConjunctionPanel({ conj, hideIntra, onHideIntra, running, progress, onRun, onFocus, focusedKey, onExplain, clockRef, candidateCount }) {
  useTick(1000);
  const [hours, setHours] = useState(6);
  const [threshold, setThreshold] = useState(10);
  const now = clockRef.current.now();

  const exportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ generated: new Date().toISOString(), method: 'SGP4 screening, spatial hash, linear TCA refinement', ...conj }, null, 2)], { type: 'application/json' }));
    a.download = `orbitmind_conjunctions_${new Date().toISOString().slice(0, 13)}.json`;
    a.click();
  };

  return (
    <div className="p-3 space-y-3">
      <div className="border border-rule bg-paper p-2.5 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="tag">Horizon</span>
          <div className="seg">{[3, 6, 12, 24].map((h) => <button key={h} data-on={hours === h} onClick={() => setHours(h)}>{h}h</button>)}</div>
          <span className="tag ml-1">Within</span>
          <div className="seg">{[5, 10, 25].map((t) => <button key={t} data-on={threshold === t} onClick={() => setThreshold(t)}>{t}km</button>)}</div>
        </div>
        <button className="btn-cobalt w-full justify-center" disabled={running || !candidateCount} onClick={() => onRun({ hours, threshold })}>
          <Play className="w-3.5 h-3.5" />{running ? `Screening ${Math.round(progress * 100)}%` : `Screen ${candidateCount.toLocaleString()} LEO objects`}
        </button>
        {running && <div className="h-1 bg-rule"><div className="h-full bg-cobalt transition-all" style={{ width: `${progress * 100}%` }} /></div>}
        <p className="text-[10px] text-mute leading-snug">Every object is propagated with SGP4 at 60 s steps in a background thread. Nearby pairs are refined to the time of closest approach. Public TLEs carry ~1 km error at epoch, so treat results as screening, not collision probabilities.</p>
      </div>

      {conj && (
        <div className="flex items-center justify-between">
          <span className="tag">{conj.results.length} shown · {conj.screened.toLocaleString()} objects · {conj.hours} h · {(conj.ms / 1000).toFixed(1)} s</span>
          <button className="btn !py-0.5" onClick={exportJson}><Download className="w-3 h-3" />JSON</button>
        </div>
      )}
      {conj && (
        <label className="flex items-start gap-2 text-[11px] text-ink2 cursor-pointer">
          <input type="checkbox" className="mt-0.5 accent-[rgb(var(--cobalt))]" checked={hideIntra} onChange={(e) => onHideIntra(e.target.checked)} />
          <span>Hide pairs inside one constellation{conj.hidden ? ` (${conj.hidden} hidden)` : ''}. Starlink–Starlink and similar pairs are coordinated by their operator, so cross-operator and debris encounters matter more.</span>
        </label>
      )}

      {conj && conj.results.length === 0 && <p className="text-xs text-mute">No {hideIntra && conj.hidden ? 'cross-operator ' : ''}approaches inside {conj.threshold} km. Try a longer horizon, a wider threshold, or load debris groups.</p>}

      <div className="space-y-1.5">
        {conj?.results.map((c) => {
          const t = tier(c.missKm);
          const dt = (c.tca - now) / 1000;
          const on = focusedKey === c.key;
          return (
            <div key={c.key} className={`border ${on ? 'border-ink' : 'border-rule'} bg-panel`}>
              <button className="w-full text-left p-2 cursor-pointer" onClick={() => onFocus(c)}>
                <div className="flex items-center gap-2">
                  <span className={`num text-[9px] font-semibold px-1.5 py-0.5 ${t.cls}`}>{t.label}</span>
                  <span className="num text-lg font-semibold leading-none">{c.missKm < 1 ? `${(c.missKm * 1000).toFixed(0)} m` : `${c.missKm.toFixed(2)} km`}</span>
                  <span className="flex-1" />
                  <span className={`num text-[11px] ${dt > 0 && dt < 3600 ? 'text-risk' : 'text-mute'}`}>{dt > 0 ? `T−${fmtDur(dt)}` : `${fmtDur(-dt)} ago`}</span>
                </div>
                <div className="mt-1.5 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs"><Dot kind={c.a.kind} /><span className="truncate">{c.a.name}</span></div>
                  <div className="flex items-center gap-1.5 text-xs"><Dot kind={c.b.kind} /><span className="truncate">{c.b.name}</span></div>
                </div>
                <div className="grid grid-cols-3 gap-1 mt-1.5 num text-[10px] text-mute">
                  <span>TCA {fmtUtc(new Date(c.tca))}</span><span>v<sub>rel</sub> {c.vrel.toFixed(2)} km/s</span><span>alt {c.altKm.toFixed(0)} km</span>
                </div>
              </button>
              {on && (
                <div className="flex gap-1 px-2 pb-2">
                  <button className="btn" onClick={() => onFocus(c, true)}><Crosshair className="w-3 h-3" />Jump to TCA</button>
                  <button className="btn" onClick={() => onExplain(c)}><Sparkles className="w-3 h-3" />Explain</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
