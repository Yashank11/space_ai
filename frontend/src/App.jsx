import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Plus, Minus, Satellite } from 'lucide-react';
import TopBar from './components/TopBar';
import Globe from './components/Globe';
import CatalogPanel from './components/CatalogPanel';
import TimeBar from './components/TimeBar';
import ObjectPanel from './components/ObjectPanel';
import OverheadPanel from './components/OverheadPanel';
import ConjunctionPanel from './components/ConjunctionPanel';
import WeatherPanel from './components/WeatherPanel';
import DirectorPanel from './components/DirectorPanel';
import { AboutModal, CommandPalette, Boot, CreatorLinks } from './components/Overlays';
import { Dot } from './components/ui';
import { loadCatalog, DEFAULT_GROUPS } from './lib/catalog';
import { buildSat, predictPasses, latLonToScene, stateAt, fmtUtc, fmtDur } from './lib/orbit';
import { createClock } from './lib/clock';
import { loadSpaceWeather } from './lib/weather';
import { backendHealth, askDirector } from './lib/api';
import { answer } from './lib/analyst';
import { CREATOR } from './config/creator';

const store = {
  get: (k, d) => { try { const v = localStorage.getItem(`orbitmind.${k}`); return v ? JSON.parse(v) : d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(`orbitmind.${k}`, JSON.stringify(v)); } catch { /* ignore */ } },
};
const params = new URLSearchParams(window.location.search);
const MAX_SCREEN = 20000; // LEO objects per screening run

export default function App() {
  // ---------- theme ----------
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains('night') ? 'night' : 'day'));
  // layout effect so the class is set before child effects (the globe) read CSS colours
  useLayoutEffect(() => { document.documentElement.classList.toggle('night', theme === 'night'); localStorage.setItem('orbitmind.theme', theme); }, [theme]);

  // ---------- clock ----------
  const clockRef = useRef(null);
  if (!clockRef.current) {
    clockRef.current = createClock();
    const t = Number(params.get('t'));
    if (Number.isFinite(t) && t) clockRef.current.set(Date.now() + t * 3600000);
  }

  // ---------- catalog ----------
  const [groups, setGroups] = useState(() => store.get('groups', DEFAULT_GROUPS));
  const [records, setRecords] = useState([]);
  const [meta, setMeta] = useState({});
  const [loadingGroups, setLoadingGroups] = useState([]);
  const [boot, setBoot] = useState({ progress: 0, total: groups.length, done: false });
  useEffect(() => {
    store.set('groups', groups);
    let live = true;
    setLoadingGroups(groups);
    loadCatalog(groups, (d, t, gid) => { if (!live) return; setBoot((b) => ({ ...b, progress: d, total: t })); setLoadingGroups((l) => l.filter((x) => x !== gid)); })
      .then(({ records: r, meta: m }) => { if (!live) return; setRecords(r); setMeta(m); setBoot((b) => ({ ...b, done: true })); });
    return () => { live = false; };
  }, [groups]);
  const sats = useMemo(() => records.map(buildSat).filter(Boolean), [records]);
  const byId = useMemo(() => new Map(sats.map((s) => [s.id, s])), [sats]);

  // ---------- filters ----------
  const [kindOn, setKindOn] = useState({ payload: true, debris: true, rocket: true });
  const [regimeOn, setRegimeOn] = useState({ LEO: true, MEO: true, GEO: true, HEO: true });
  const [altRange, setAltRange] = useState(null);
  const visible = useMemo(() => {
    const v = new Float32Array(sats.length);
    sats.forEach((s, i) => {
      const h = (s.el.perigee + s.el.apogee) / 2;
      v[i] = kindOn[s.kind] && regimeOn[s.regime] && (!altRange || (s.regime === 'LEO' && h >= altRange[0] && h < altRange[1])) ? 1 : 0;
    });
    return v;
  }, [sats, kindOn, regimeOn, altRange]);
  const visibleCount = useMemo(() => visible.reduce((a, b) => a + b, 0), [visible]);

  // ---------- selection ----------
  const [selectedId, setSelectedId] = useState(() => Number(params.get('sat')) || null);
  const selected = selectedId != null ? byId.get(selectedId) ?? null : null;
  const [follow, setFollow] = useState(false);
  const [tab, setTab] = useState(() => (params.get('sat') ? 'object' : 'sky'));
  const globeApi = useRef(null);
  const select = useCallback((id) => { setSelectedId(id); setTab('object'); }, []);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (selectedId) p.set('sat', String(selectedId)); else p.delete('sat');
    window.history.replaceState(null, '', `${window.location.pathname}${p.toString() ? `?${p}` : ''}`);
  }, [selectedId]);

  // ---------- observer + passes ----------
  const [observer, setObserverState] = useState(() => store.get('observer', null));
  const setObserver = (o) => { setObserverState(o); store.set('observer', o); };
  const [passes, setPasses] = useState(null);
  // recompute when the sim clock drifts > 6 h from the last prediction window (scrub, jump to TCA, fast-forward)
  const SIX_H = 6 * 3600000;
  const [passEpoch, setPassEpoch] = useState(() => Math.floor(clockRef.current.now() / SIX_H));
  useEffect(() => {
    const t = setInterval(() => setPassEpoch(Math.floor(clockRef.current.now() / SIX_H)), 3000);
    return () => clearInterval(t);
  }, [SIX_H]);
  useEffect(() => {
    if (!selected || !observer) { setPasses(null); return; }
    setPasses(null);
    const t = setTimeout(() => setPasses(predictPasses(selected, observer, new Date(clockRef.current.now()), 48)), 30);
    return () => clearTimeout(t);
  }, [selected, observer, passEpoch]);

  // ---------- conjunctions ----------
  const [conj, setConj] = useState(null);
  const [conjRunning, setConjRunning] = useState(false);
  const [conjProgress, setConjProgress] = useState(0);
  const [focused, setFocused] = useState(null);
  // Pairs inside one operator's constellation (Starlink–Starlink…) are coordinated by that operator.
  const [hideIntra, setHideIntra] = useState(true);
  const conjView = useMemo(() => {
    if (!conj) return null;
    const kept = hideIntra ? conj.results.filter((c) => !c.intra) : conj.results;
    return { ...conj, found: conj.results.length, hidden: conj.results.length - kept.length, results: kept.slice(0, 60) };
  }, [conj, hideIntra]);
  const workerRef = useRef(null);
  const candidates = useMemo(() => sats.filter((s, i) => visible[i] && s.regime === 'LEO'), [sats, visible]);
  const runScreen = ({ hours, threshold }) => {
    workerRef.current?.terminate();
    const w = new Worker(new URL('./lib/conj.worker.js', import.meta.url), { type: 'module' });
    workerRef.current = w;
    setConjRunning(true); setConjProgress(0);
    const startMs = clockRef.current.now();
    w.onmessage = (e) => {
      if (e.data.type === 'progress') setConjProgress(e.data.value);
      if (e.data.type === 'done') {
        setConj({ ...e.data, hours, threshold, startMs });
        setConjRunning(false); w.terminate();
        notify(`Screening done: ${e.data.results.filter((c) => !c.intra).length} cross-operator approaches, ${e.data.results.filter((c) => c.intra).length} intra-constellation`);
      }
    };
    w.onerror = () => { setConjRunning(false); notify('Screening failed'); };
    w.postMessage({ records: candidates.slice(0, MAX_SCREEN).map((s) => ({ ...s.rec, kind: s.kind })), startMs, hours, stepSec: 60, thresholdKm: threshold });
  };
  const focusConj = (c, jump) => {
    setFocused(c);
    if (jump) {
      clockRef.current.set(c.tca); clockRef.current.pause(true);
      const s = byId.get(c.a.id); const st = s && stateAt(s, new Date(c.tca));
      if (st) globeApi.current?.flyTo(latLonToScene(st.lat, st.lon));
    }
  };

  // ---------- space weather + backend ----------
  const [weather, setWeather] = useState(null);
  const refreshWeather = useCallback(() => loadSpaceWeather().then(setWeather).catch(() => setWeather({ ok: false })), []);
  useEffect(() => { refreshWeather(); const t = setInterval(refreshWeather, 10 * 60000); return () => clearInterval(t); }, [refreshWeather]);
  const [backend, setBackend] = useState(null);
  useEffect(() => { backendHealth().then(setBackend); }, []);

  // ---------- director ----------
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [provider, setProvider] = useState('groq');
  const ask = async (q) => {
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setBusy(true);
    const ctx = { sats, conj: conjView, weather, selected, passes, observer, now: new Date(clockRef.current.now()) };
    const local = answer(q, ctx);
    let reply = { text: local.text, source: 'Local analyst' };
    if (backend) {
      try {
        const r = await askDirector(`${q}\n\n[Live context computed in the browser]\n${local.text}`, provider);
        if (r?.answer && !/Local Mission Director|fallback/i.test(r.provider_used ?? '')) reply = { text: r.answer, source: r.provider_used };
      } catch { /* keep local */ }
    }
    if (local.select) setSelectedId(local.select);
    if (local.conj) { const c = conjView?.results.find((x) => x.key === local.conj); if (c) setFocused(c); }
    setMessages((m) => [...m, { role: 'agent', ...reply }]);
    setBusy(false);
  };
  const explain = (c) => { setTab('ask'); ask(`What's the biggest risk? Explain ${c.a.name} vs ${c.b.name}.`); };

  // ---------- ui chrome ----------
  const [palette, setPalette] = useState(false);
  const [about, setAbout] = useState(false);
  const [toast, setToast] = useState(null);
  const [hover, setHover] = useState(null);
  const notify = useCallback((m) => { setToast(m); setTimeout(() => setToast(null), 2800); }, []);
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
      if (e.key === 'Escape') { setAbout(false); setPalette(false); }
      if (e.target.tagName === 'INPUT') return;
      if (e.key === ' ') { e.preventDefault(); clockRef.current.pause(!clockRef.current.paused); }
      if (e.key.toLowerCase() === 'l') clockRef.current.live();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const share = async () => {
    const off = (clockRef.current.now() - Date.now()) / 3600000;
    const p = new URLSearchParams();
    if (selectedId) p.set('sat', String(selectedId));
    if (Math.abs(off) > 0.01) p.set('t', off.toFixed(3));
    const url = `${window.location.origin}${window.location.pathname}?${p}`;
    try { await navigator.clipboard.writeText(url); notify('Link copied (your location is not included)'); } catch { notify(url); }
  };
  const snapshot = () => {
    const url = globeApi.current?.snapshot(); if (!url) return;
    const a = document.createElement('a'); a.href = url; a.download = `orbitmind_${new Date(clockRef.current.now()).toISOString().slice(0, 16).replace(':', '')}.png`; a.click();
  };

  const actions = [
    { id: 'theme', label: `Switch to ${theme === 'night' ? 'Flight Manual (light)' : 'Night Ops (dark)'}`, run: () => setTheme(theme === 'night' ? 'day' : 'night') },
    { id: 'live', label: 'Back to live time', run: () => clockRef.current.live() },
    { id: 'screen', label: 'Screen for close approaches', run: () => { setTab('risk'); runScreen({ hours: 6, threshold: 10 }); } },
    { id: 'sky', label: "What's above me?", run: () => setTab('sky') },
    { id: 'weather', label: 'Space weather', run: () => setTab('sun') },
    { id: 'about', label: 'About OrbitMind', run: () => setAbout(true) },
  ];

  const dataStatus = useMemo(() => {
    const ms = Object.values(meta);
    if (!ms.length) return { label: 'loading…', kind: 'loading' };
    if (ms.some((m) => m.source === 'snapshot')) return { label: 'offline snapshot', kind: 'snapshot' };
    const at = Math.min(...ms.map((m) => m.fetchedAt || Date.now()));
    const mins = Math.round((Date.now() - at) / 60000);
    const age = mins < 1 ? 'just now' : mins < 120 ? `${mins} min ago` : `${(mins / 60).toFixed(0)} h ago`;
    const stale = ms.some((m) => m.source === 'stale');
    return { label: `CelesTrak · ${age}${stale ? ' (cached)' : ''}`, kind: stale ? 'snapshot' : 'live' };
  }, [meta]);

  const TABS = [['object', 'Object'], ['sky', 'Overhead'], ['risk', 'Conjunctions'], ['sun', 'Sun'], ['ask', 'Ask']];
  const FEATURED = [25544, 48274, 20580, 43013, 33591];

  return (
    <div className="h-full flex flex-col bg-paper text-ink">
      <Boot {...boot} />
      <TopBar clockRef={clockRef} count={sats.length} dataStatus={dataStatus} backend={backend} theme={theme} onTheme={() => setTheme(theme === 'night' ? 'day' : 'night')} onSearch={() => setPalette(true)} onAbout={() => setAbout(true)} onSnapshot={snapshot} />

      <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        {/* left: catalog */}
        <aside className="lg:w-[290px] shrink-0 border-r border-rule overflow-y-auto p-3 order-2 lg:order-1">
          <CatalogPanel groups={groups} onToggleGroup={(g) => setGroups((gs) => (gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g]))} meta={meta} loading={loadingGroups}
            sats={sats} kindOn={kindOn} onKind={(k) => setKindOn((s) => ({ ...s, [k]: !s[k] }))} regimeOn={regimeOn} onRegime={(r) => setRegimeOn((s) => ({ ...s, [r]: !s[r] }))}
            altRange={altRange} onAltRange={setAltRange} visibleCount={visibleCount} />
        </aside>

        {/* centre: globe */}
        <section className="relative flex-1 min-h-[60vh] lg:min-h-0 gridpaper reg order-1 lg:order-2 overflow-hidden">
          <Globe apiRef={globeApi} sats={sats} visible={visible} clockRef={clockRef} selectedId={selectedId} focusIds={focused ? [focused.a.id, focused.b.id] : []}
            observer={observer} theme={theme} onSelect={select} onHover={setHover} followSelected={follow} />

          <div className="absolute top-4 left-4 pointer-events-none">
            <div className="h-wide text-[20px] sm:text-[28px] leading-[0.95] max-w-[16ch]">Everything in orbit, <span className="text-cobalt">right now.</span></div>
            <div className="tag mt-2">Drag to rotate · scroll to zoom · click a dot</div>
          </div>
          <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
            <div className="sheet px-2.5 py-2 space-y-1">
              {[['payload', 'Payload'], ['debris', 'Debris'], ['rocket', 'Rocket body']].map(([k, l]) => <div key={k} className="flex items-center gap-2 tag !text-ink"><Dot kind={k} />{l}</div>)}
              <div className="flex items-center gap-2 tag !text-ink"><span className="w-2 h-[2px] bg-cobalt" />Selected orbit</div>
              <div className="flex items-center gap-2 tag !text-ink"><span className="w-0 h-0 border-x-4 border-x-transparent border-b-[7px] border-b-nominal" />Observer</div>
            </div>
            <div className="flex flex-col sheet">
              <button className="p-1.5 hover:text-cobalt cursor-pointer" onClick={() => globeApi.current?.zoom(0.85)}><Plus className="w-4 h-4" /></button>
              <button className="p-1.5 hover:text-cobalt cursor-pointer border-t border-rule" onClick={() => globeApi.current?.zoom(1.18)}><Minus className="w-4 h-4" /></button>
            </div>
          </div>

          {hover && (
            <div className="absolute z-10 pointer-events-none sheet px-2 py-1.5 shadow-lg" style={{ left: hover.x + 14, top: hover.y + 10 }}>
              <div className="flex items-center gap-1.5 text-xs font-semibold"><Dot kind={hover.sat.kind} />{hover.sat.name}</div>
              <div className="num text-[10px] text-mute">{hover.sat.id} · {hover.sat.regime} · {hover.sat.el.perigee.toFixed(0)}×{hover.sat.el.apogee.toFixed(0)} km</div>
            </div>
          )}

          {focused && (
            <div className="absolute top-28 left-4 sheet !border-risk p-2.5 max-w-[280px] animate-rise">
              <div className="tag !text-risk">Close approach</div>
              <div className="text-xs mt-1">{focused.a.name} × {focused.b.name}</div>
              <div className="num text-lg font-semibold">{focused.missKm < 1 ? `${(focused.missKm * 1000).toFixed(0)} m` : `${focused.missKm.toFixed(2)} km`} <span className="text-xs text-mute">at {fmtUtc(new Date(focused.tca))}</span></div>
              <button className="tag !text-cobalt cursor-pointer mt-1" onClick={() => setFocused(null)}>clear</button>
            </div>
          )}

          <div className="absolute bottom-3 inset-x-3"><TimeBar clockRef={clockRef} /></div>
        </section>

        {/* right: tabs */}
        <aside className="lg:w-[400px] shrink-0 border-l border-rule flex flex-col min-h-0 bg-panel order-3">
          <div className="tabs bg-paper">
            {TABS.map(([k, l]) => <button key={k} data-on={tab === k} onClick={() => setTab(k)}>{l}{k === 'risk' && conjView?.results.length ? <span className="ml-1 text-risk">{conjView.results.length}</span> : null}</button>)}
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            {tab === 'object' && (selected
              ? <ObjectPanel sat={selected} clockRef={clockRef} observer={observer} follow={follow} onFollow={() => setFollow(!follow)} onClose={() => { setSelectedId(null); setFollow(false); }}
                  onCenter={() => { const st = stateAt(selected, new Date(clockRef.current.now())); if (st) globeApi.current?.flyTo(latLonToScene(st.lat, st.lon)); }}
                  onShare={share} conj={conjView} onFocusConj={(c) => { setTab('risk'); focusConj(c); }} />
              : (
                <div className="p-4 space-y-3">
                  <Satellite className="w-6 h-6 text-mute" />
                  <p className="text-sm text-ink2">Click any dot on the globe, search with <kbd className="num text-[10px] border border-rule px-1">Ctrl K</kbd>, or start with one of these:</p>
                  <div className="space-y-1">
                    {FEATURED.map((id) => byId.get(id)).filter(Boolean).map((s) => (
                      <button key={s.id} onClick={() => select(s.id)} className="w-full flex items-center justify-between border border-rule px-2.5 py-2 hover:border-ink cursor-pointer">
                        <span className="flex items-center gap-2 text-sm"><Dot kind={s.kind} />{s.name}</span><span className="num text-[10px] text-mute">{s.regime} · {s.el.period.toFixed(0)} min</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            {tab === 'sky' && <OverheadPanel sats={sats} visibleMask={visible} observer={observer} setObserver={setObserver} selected={selected} onSelect={select} passes={passes} clockRef={clockRef} notify={notify} />}
            {tab === 'risk' && <ConjunctionPanel conj={conjView} hideIntra={hideIntra} onHideIntra={setHideIntra} running={conjRunning} progress={conjProgress} onRun={runScreen} onFocus={focusConj} focusedKey={focused?.key} onExplain={explain} clockRef={clockRef} candidateCount={Math.min(candidates.length, MAX_SCREEN)} />}
            {tab === 'sun' && <WeatherPanel w={weather} onRefresh={refreshWeather} />}
            {tab === 'ask' && <DirectorPanel messages={messages} onAsk={ask} busy={busy} backend={backend} provider={provider} setProvider={setProvider} />}
          </div>
        </aside>
      </main>

      <footer className="shrink-0 border-t border-ink bg-paper px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="tag">Built by <span className="text-ink font-semibold">{CREATOR.name}</span></span>
          <CreatorLinks className="[&_.btn]:!py-0.5 [&_.btn]:!px-1.5" />
        </div>
        <div className="tag !text-[9px] hidden md:block">CelesTrak GP · NOAA SWPC · SGP4 · {passes && selected && observer ? `${passes.length} passes for ${selected.name}` : 'Space toggles pause · L returns to live'}</div>
      </footer>

      {about && <AboutModal onClose={() => setAbout(false)} />}
      <CommandPalette open={palette} onClose={() => setPalette(false)} sats={sats} actions={actions} onPick={select} />
      {toast && <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[130] bg-ink text-paper text-xs font-mono px-3 py-2 shadow-xl animate-rise">{toast}</div>}
    </div>
  );
}
