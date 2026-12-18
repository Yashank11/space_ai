import React, { useMemo } from 'react';
import { GROUPS } from '../lib/catalog';
import { Sheet, Dot } from './ui';

const KINDS = [
  { id: 'payload', label: 'Payloads' },
  { id: 'debris', label: 'Debris' },
  { id: 'rocket', label: 'Rocket bodies' },
];
const REGIMES = [
  { id: 'LEO', label: 'LEO', hint: '< 2,000 km' },
  { id: 'MEO', label: 'MEO', hint: 'nav belts' },
  { id: 'GEO', label: 'GEO', hint: '35,786 km' },
  { id: 'HEO', label: 'HEO', hint: 'eccentric' },
];

/** Altitude shell density 150–2000 km in 25 km bins: makes Starlink / OneWeb shells visible. */
function shellBins(sats) {
  const b = new Array(74).fill(0);
  for (const s of sats) {
    const h = (s.el.perigee + s.el.apogee) / 2;
    if (s.regime !== 'LEO' || h < 150 || h >= 2000) continue;
    b[Math.floor((h - 150) / 25)] += 1;
  }
  return b;
}

function ShellChart({ bins, range }) {
  const max = Math.max(1, ...bins);
  return (
    <div>
      <div className="flex items-end gap-px h-20">
        {bins.map((v, i) => {
          const lo = 150 + i * 25;
          const on = !range || (lo >= range[0] && lo < range[1]);
          return <div key={i} title={`${lo}–${lo + 25} km · ${v} objects`} className={`flex-1 ${on ? 'bg-ink' : 'bg-rule'}`} style={{ height: `${Math.max(v ? 3 : 0, Math.sqrt(v / max) * 100)}%` }} />;
        })}
      </div>
      <div className="flex justify-between num text-[9px] text-mute mt-1"><span>150</span><span>550</span><span>1,000</span><span>1,500</span><span>2,000 km</span></div>
    </div>
  );
}

export default function CatalogPanel({ groups, onToggleGroup, meta, loading, sats, kindOn, onKind, regimeOn, onRegime, altRange, onAltRange, visibleCount }) {
  const kindCount = (k) => sats.filter((s) => s.kind === k).length;
  const regCount = (r) => sats.filter((s) => s.regime === r).length;
  const bins = useMemo(() => shellBins(sats), [sats]);
  // densest 50 km band, found from the live catalog rather than assumed
  const dense = useMemo(() => {
    let best = 0;
    for (let i = 1; i < bins.length - 1; i++) if (bins[i] + bins[i + 1] > bins[best] + bins[best + 1]) best = i;
    return [150 + best * 25, 200 + best * 25];
  }, [bins]);
  return (
    <div className="flex flex-col gap-3">
      <Sheet title="Catalog" right={<span className="num text-[10px] text-mute">{visibleCount.toLocaleString()} shown</span>}>
        <ul className="max-h-[300px] overflow-y-auto">
          {GROUPS.map((g) => {
            const on = groups.includes(g.id);
            const m = meta[g.id];
            return (
              <li key={g.id}>
                <label className="flex items-center gap-2 px-3 py-1.5 border-b border-rule last:border-0 cursor-pointer hover:bg-paper">
                  <input type="checkbox" checked={on} onChange={() => onToggleGroup(g.id)} className="accent-[rgb(var(--cobalt))]" />
                  <span className={`flex-1 text-xs ${g.kind === 'debris' ? 'text-risk' : ''}`}>{g.label}</span>
                  {on && loading.includes(g.id) && <span className="num text-[10px] text-mute animate-blink">…</span>}
                  {on && m && <span className="num text-[10px] text-mute" title={m.source}>{m.count.toLocaleString()}{m.source === 'snapshot' ? '*' : ''}</span>}
                  {!on && g.heavy && <span className="tag !text-[8px]">large</span>}
                </label>
              </li>
            );
          })}
        </ul>
        {Object.values(meta).some((m) => m.source === 'snapshot') && <p className="px-3 py-2 text-[10px] text-caution border-t border-rule">* CelesTrak unreachable: using the bundled snapshot.</p>}
      </Sheet>

      <Sheet title="Filter">
        <div className="p-3 space-y-3">
          <div className="grid grid-cols-3 gap-1">
            {KINDS.map((k) => (
              <button key={k.id} onClick={() => onKind(k.id)} className={`border px-2 py-1.5 text-left cursor-pointer ${kindOn[k.id] ? 'border-ink bg-panel' : 'border-rule opacity-45'}`}>
                <div className="flex items-center gap-1.5"><Dot kind={k.id} /><span className="tag !text-[9px] !text-ink">{k.label}</span></div>
                <div className="num text-sm font-semibold mt-0.5">{kindCount(k.id).toLocaleString()}</div>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1">
            {REGIMES.map((r) => (
              <button key={r.id} onClick={() => onRegime(r.id)} title={r.hint} className={`border px-1.5 py-1 cursor-pointer ${regimeOn[r.id] ? 'border-ink' : 'border-rule opacity-45'}`}>
                <div className="h-wide text-[11px]">{r.label}</div>
                <div className="num text-[10px] text-mute">{regCount(r.id).toLocaleString()}</div>
              </button>
            ))}
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="tag">LEO shell density</span>
              {altRange && <button className="tag !text-cobalt cursor-pointer" onClick={() => onAltRange(null)}>clear {altRange[0]}–{altRange[1]} km</button>}
            </div>
            <ShellChart bins={bins} range={altRange} />
            <div className="flex flex-wrap gap-1 mt-2">
              {[[150, 400, 'Below 400 km'], [dense[0], dense[1], `Densest ${dense[0]}–${dense[1]}`], [700, 900, 'Sun-sync'], [1100, 1300, 'OneWeb']].map(([a, b, l]) => (
                <button key={l} onClick={() => onAltRange(altRange?.[0] === a ? null : [a, b])} className={`font-mono text-[10px] px-1.5 py-0.5 border cursor-pointer ${altRange?.[0] === a ? 'bg-ink text-paper border-ink' : 'border-rule text-mute hover:text-ink'}`}>{l}</button>
              ))}
            </div>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
