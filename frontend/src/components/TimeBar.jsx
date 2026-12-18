import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { useTick } from './ui';
import { LIMIT_MS } from '../lib/clock';

const SPEEDS = [1, 60, 600, 3600];

export default function TimeBar({ clockRef }) {
  useTick(200);
  const c = clockRef.current;
  const now = c.now();
  const off = now - Date.now();
  const pct = ((off + LIMIT_MS) / (2 * LIMIT_MS)) * 100;
  return (
    <div className="flex items-center gap-2 bg-paper/90 backdrop-blur border border-ink px-2 py-1.5">
      <button className="btn !px-1.5" onClick={() => c.pause(!c.paused)} title={c.paused ? 'Play' : 'Pause'}>
        {c.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
      </button>
      <div className="seg">
        {SPEEDS.map((s) => <button key={s} data-on={c.speed === s} onClick={() => c.setSpeed(s)}>{s === 1 ? '1×' : s === 60 ? '1m/s' : s === 600 ? '10m/s' : '1h/s'}</button>)}
      </div>
      <div className="relative flex-1 min-w-[120px]">
        <input type="range" className="scrub w-full" min={0} max={1000} value={Math.round(pct * 10)}
          onChange={(e) => c.set(Date.now() - LIMIT_MS + (Number(e.target.value) / 1000) * 2 * LIMIT_MS)} />
        <div className="absolute inset-x-0 -bottom-2.5 flex justify-between num text-[8px] text-mute pointer-events-none">
          <span>−72h</span><span>−24h</span><span className="text-ink">now</span><span>+24h</span><span>+72h</span>
        </div>
      </div>
      <span className="num text-[11px] w-16 text-right">{off >= 0 ? '+' : '−'}{(Math.abs(off) / 3600000).toFixed(2)}h</span>
      <button className="btn-ink" onClick={() => c.live()} title="Back to live"><RotateCcw className="w-3 h-3" />Live</button>
    </div>
  );
}
