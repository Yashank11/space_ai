import React from 'react';
import { Search, Moon, Sun, Info, Radio, Server, Camera } from 'lucide-react';
import { useTick } from './ui';
import { fmtUtc } from '../lib/orbit';

export const Mark = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden>
    <circle cx="20" cy="20" r="9" className="fill-ink" />
    <ellipse cx="20" cy="20" rx="17" ry="6.5" fill="none" className="stroke-cobalt" strokeWidth="1.8" transform="rotate(-24 20 20)" />
    <circle cx="34.5" cy="13.6" r="2.4" className="fill-risk" />
  </svg>
);

export default function TopBar({ clockRef, count, dataStatus, backend, theme, onTheme, onSearch, onAbout, onSnapshot }) {
  useTick(250);
  const now = new Date(clockRef.current.now());
  const off = (now.getTime() - Date.now()) / 3600000;
  const live = Math.abs(off) < 0.01 && clockRef.current.speed === 1 && !clockRef.current.paused;
  return (
    <header className="h-14 shrink-0 border-b border-ink flex items-stretch bg-paper">
      <div className="flex items-center gap-2.5 px-4 border-r border-rule">
        <Mark />
        <div className="leading-none">
          <div className="h-wide text-lg">Orbit<span className="text-cobalt">mind</span></div>
          <div className="tag !text-[9px] mt-0.5">Orbital situational awareness</div>
        </div>
      </div>

      <div className="hidden md:flex flex-col justify-center px-4 border-r border-rule min-w-[220px]">
        <div className="tag !text-[9px] flex items-center gap-1.5">
          {live ? <><span className="w-1.5 h-1.5 rounded-full bg-risk animate-blink" />Live UTC</> : <>Sim time · T{off >= 0 ? '+' : '−'}{Math.abs(off).toFixed(1)} h</>}
        </div>
        <div className="num text-lg leading-tight">{now.toISOString().slice(0, 10)} <span className="font-semibold">{fmtUtc(now)}</span></div>
      </div>

      <div className="hidden lg:flex flex-col justify-center px-4 border-r border-rule">
        <div className="tag !text-[9px]">Objects tracked</div>
        <div className="num text-lg leading-tight font-semibold">{count.toLocaleString()}</div>
      </div>

      <div className="hidden lg:flex flex-col justify-center px-4 border-r border-rule">
        <div className="tag !text-[9px] flex items-center gap-1"><Radio className="w-3 h-3" />Elements</div>
        <div className={`num text-xs leading-tight ${dataStatus.kind === 'snapshot' ? 'text-caution' : 'text-ink'}`}>{dataStatus.label}</div>
      </div>

      <div className="hidden xl:flex flex-col justify-center px-4 border-r border-rule">
        <div className="tag !text-[9px] flex items-center gap-1"><Server className="w-3 h-3" />AI backend</div>
        <div className={`num text-xs leading-tight ${backend ? 'text-nominal' : 'text-mute'}`}>{backend === null ? 'checking…' : backend ? 'online · LLM cascade' : 'offline · local analyst'}</div>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-1.5 px-3">
        <button className="btn hidden sm:inline-flex" onClick={onSearch} title="Search objects (Ctrl K)">
          <Search className="w-3.5 h-3.5" /><span className="hidden lg:inline">Find object</span>
          <kbd className="hidden lg:inline text-[9px] border border-rule px-1 ml-1">⌃K</kbd>
        </button>
        <button className="btn" onClick={onSnapshot} title="Save globe image"><Camera className="w-3.5 h-3.5" /></button>
        <button className="btn" onClick={onTheme} title={theme === 'night' ? 'Flight Manual (light)' : 'Night Ops (dark)'}>
          {theme === 'night' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
        <button className="btn" onClick={onAbout} title="About"><Info className="w-3.5 h-3.5" /></button>
      </div>
    </header>
  );
}
