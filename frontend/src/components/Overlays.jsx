import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Mail, GitBranch } from 'lucide-react';
import { Modal, Dot } from './ui';
import { Mark } from './TopBar';
import { CREATOR, PROJECT } from '../config/creator';

const Github = (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" /></svg>;
const Linkedin = (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.38-1.85 3.61 0 4.28 2.38 4.28 5.47v6.27ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" /></svg>;

export const CreatorLinks = ({ className = '' }) => (
  <div className={`flex flex-wrap gap-1 ${className}`}>
    <a className="btn" href={`mailto:${CREATOR.email}`}><Mail className="w-3 h-3" />Email</a>
    <a className="btn" href={CREATOR.github} target="_blank" rel="noreferrer"><Github className="w-3 h-3" />GitHub</a>
    <a className="btn" href={CREATOR.linkedin} target="_blank" rel="noreferrer"><Linkedin className="w-3 h-3" />LinkedIn</a>
    <a className="btn" href={CREATOR.repo} target="_blank" rel="noreferrer"><GitBranch className="w-3 h-3" />Source</a>
  </div>
);

export function AboutModal({ onClose }) {
  return (
    <Modal onClose={onClose}>
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-3"><Mark className="w-10 h-10" /><div><div className="tag">About</div><h2 className="h-wide text-2xl leading-none">Orbit<span className="text-cobalt">mind</span></h2></div></div>
        <p className="text-sm text-ink2 leading-relaxed">{PROJECT.thesis}</p>
        <div className="flex flex-wrap gap-1">{PROJECT.stack.map((s) => <span key={s} className="font-mono text-[10px] border border-rule px-1.5 py-0.5 text-mute">{s}</span>)}</div>
        <div className="border-t border-ink pt-4">
          <div className="tag">Designed &amp; built by</div>
          <div className="h-wide text-xl mt-1">{CREATOR.name}</div>
          <div className="text-xs text-mute">{CREATOR.focus}</div>
          <CreatorLinks className="mt-3" />
        </div>
        <p className="text-[10px] text-mute leading-snug">Orbital elements: CelesTrak GP. Space weather: NOAA SWPC. Land: Natural Earth. Orbits computed with SGP4 (satellite.js). For awareness and research, not for operational collision avoidance.</p>
      </div>
    </Modal>
  );
}

const ALIASES = [['hubble space telescope', 20580], ['iss', 25544], ['international space station', 25544], ['tiangong', 48274], ['chinese space station', 48274]];

export function CommandPalette({ open, onClose, sats, actions, onPick }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef(null);
  useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => input.current?.focus(), 10); } }, [open]);
  const items = useMemo(() => {
    const t = q.trim().toLowerCase();
    const acts = actions.filter((a) => !t || a.label.toLowerCase().includes(t)).map((a) => ({ ...a, type: 'action' }));
    if (!t) return [...acts, ...sats.filter((s) => [25544, 48274, 20580].includes(s.id)).map((s) => ({ type: 'sat', s }))];
    const num = Number(t);
    const hits = [];
    // common names that differ from the catalog name
    const alias = ALIASES.find(([k]) => k.startsWith(t) && t.length >= 3);
    const aliased = alias && sats.find((s) => s.id === alias[1]);
    if (aliased) hits.push({ type: 'sat', s: aliased });
    for (const s of sats) {
      if (s === aliased) continue;
      if ((num && s.id === num) || s.name.toLowerCase().includes(t)) hits.push({ type: 'sat', s });
      if (hits.length > 40) break;
    }
    hits.sort((a, b) => (a.s === aliased ? -2 : a.s.name.toLowerCase().startsWith(t) ? -1 : 0) - (b.s === aliased ? -2 : b.s.name.toLowerCase().startsWith(t) ? -1 : 0));
    return [...acts, ...hits];
  }, [q, sats, actions]);
  if (!open) return null;
  const go = (it) => { if (!it) return; if (it.type === 'sat') onPick(it.s.id); else it.run(); onClose(); };
  return (
    <div className="fixed inset-0 z-[110] bg-ink/40 flex items-start justify-center pt-[12vh] px-4" onClick={onClose}>
      <div className="sheet w-full max-w-lg animate-rise shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-3 border-b border-ink">
          <Search className="w-4 h-4 text-cobalt" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} placeholder="Satellite name, NORAD ID, or action…" className="flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-mute"
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              if (e.key === 'Enter') go(items[sel]);
            }} />
          <kbd className="num text-[9px] text-mute border border-rule px-1">ESC</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto">
          {items.length === 0 && <li className="px-3 py-3 text-xs text-mute">No match in the loaded catalog.</li>}
          {items.map((it, i) => (
            <li key={it.type === 'sat' ? it.s.id : it.id}>
              <button onMouseEnter={() => setSel(i)} onClick={() => go(it)} className={`w-full flex items-center gap-2 px-3 py-1.5 text-left text-sm cursor-pointer ${i === sel ? 'bg-ink text-paper' : ''}`}>
                {it.type === 'sat' ? <><Dot kind={it.s.kind} /><span className="flex-1 truncate">{it.s.name}</span><span className="num text-[10px] opacity-60">{it.s.id} · {it.s.regime}</span></>
                  : <><span className="w-2 text-cobalt">›</span><span className="flex-1">{it.label}</span><span className="tag !text-[9px] opacity-70">action</span></>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Boot({ progress, total, done }) {
  const [hide, setHide] = useState(false);
  useEffect(() => { if (done) { const t = setTimeout(() => setHide(true), 500); return () => clearTimeout(t); } }, [done]);
  if (hide) return null;
  return (
    <div className={`fixed inset-0 z-[120] gridpaper flex items-center justify-center transition-opacity duration-500 ${done ? 'opacity-0' : 'opacity-100'}`}>
      <div className="w-[min(420px,90vw)]">
        <div className="flex items-center gap-3"><Mark className="w-12 h-12" /><div className="h-wide text-3xl leading-none">Orbit<span className="text-cobalt">mind</span></div></div>
        <div className="mt-6 h-[3px] bg-rule"><div className="h-full bg-ink transition-all" style={{ width: `${total ? (progress / total) * 100 : 5}%` }} /></div>
        <div className="mt-2 flex justify-between tag"><span>Loading orbital elements from CelesTrak</span><span>{progress}/{total}</span></div>
      </div>
    </div>
  );
}
