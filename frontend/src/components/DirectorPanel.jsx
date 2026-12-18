import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { Md } from './ui';

const SUGGEST = ['Where is the ISS?', "What's the biggest risk?", "How's space weather?", 'When can I see it?', "What's re-entering soon?", 'Give me an overview'];

export default function DirectorPanel({ messages, onAsk, busy, backend, provider, setProvider }) {
  const [q, setQ] = useState('');
  const box = useRef(null);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }); }, [messages, busy]);
  const send = (t) => { if (!t.trim() || busy) return; onAsk(t.trim()); setQ(''); };
  return (
    <div className="flex flex-col h-full min-h-[420px]">
      <div className="px-3 py-2 border-b border-rule flex items-center justify-between gap-2">
        <span className="tag">{backend ? 'LLM via OrbitMind backend' : 'Local analyst · answers from live data'}</span>
        {backend && (
          <select className="field !py-0.5 !text-[10px]" value={provider} onChange={(e) => setProvider(e.target.value)}>
            {['groq', 'gemini', 'mistral', 'openrouter'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        )}
      </div>
      <div ref={box} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && <p className="text-xs text-mute">Ask about any object, the closest approaches, space weather or passes over you. Answers use the orbits and data computed in this browser{backend ? ', enhanced by the backend LLM' : ''}.</p>}
        {messages.map((m, i) => m.role === 'user' ? (
          <div key={i} className="flex justify-end animate-rise"><div className="max-w-[85%] bg-ink text-paper text-xs px-2.5 py-1.5">{m.text}</div></div>
        ) : (
          <div key={i} className="animate-rise">
            <div className="tag !text-cobalt mb-1">{m.source}</div>
            <div className="text-xs leading-relaxed text-ink2 border-l-2 border-cobalt pl-2.5"><Md text={m.text} /></div>
          </div>
        ))}
        {busy && <div className="tag animate-blink">Thinking…</div>}
      </div>
      <div className="p-2 border-t border-rule space-y-1.5">
        <div className="flex gap-1 overflow-x-auto pb-1">{SUGGEST.map((s) => <button key={s} onClick={() => send(s)} className="shrink-0 font-mono text-[10px] px-1.5 py-0.5 border border-rule text-mute hover:text-ink hover:border-ink cursor-pointer">{s}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="flex gap-1">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask mission control…" className="field flex-1" />
          <button className="btn-ink !px-2" disabled={busy || !q.trim()}><ArrowUp className="w-3.5 h-3.5" /></button>
        </form>
      </div>
    </div>
  );
}
