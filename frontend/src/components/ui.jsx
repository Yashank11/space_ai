import React, { useEffect, useState } from 'react';

/** Re-render every `ms` (for clocks / countdowns). */
export function useTick(ms = 500) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]);
}

export const Sheet = ({ title, right, children, className = '' }) => (
  <section className={`sheet ${className}`}>
    {(title || right) && (
      <div className="sheet-head">
        <h3 className="h-wide text-[11px] tracking-wide">{title}</h3>
        {right}
      </div>
    )}
    {children}
  </section>
);

export const Dot = ({ kind, className = '' }) => (
  <span className={`inline-block w-2 h-2 rounded-full ${kind === 'debris' ? 'bg-risk' : kind === 'rocket' ? 'bg-caution' : 'bg-cobalt'} ${className}`} />
);

/** Tiny markdown: **bold**, *italic*, bullets, line breaks. */
export function Md({ text }) {
  const inline = (s) => s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((p, i) =>
    p.startsWith('**') ? <strong key={i} className="font-semibold text-ink">{p.slice(2, -2)}</strong>
      : p.startsWith('*') && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em> : <React.Fragment key={i}>{p}</React.Fragment>);
  return (
    <div className="space-y-1">
      {text.split('\n').map((ln, i) => {
        const t = ln.trim();
        if (!t) return <div key={i} className="h-1" />;
        if (/^#{1,4}\s/.test(t)) return <div key={i} className="tag !text-cobalt pt-1">{t.replace(/^#+\s/, '')}</div>;
        if (/^[-*•]\s/.test(t)) return <div key={i} className="flex gap-2"><span className="text-cobalt">—</span><span>{inline(t.replace(/^[-*•]\s/, ''))}</span></div>;
        return <p key={i}>{inline(t)}</p>;
      })}
    </div>
  );
}

export const Modal = ({ onClose, children, wide }) => (
  <div className="fixed inset-0 z-[100] bg-ink/40 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={onClose}>
    <div className={`sheet relative w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[88vh] overflow-y-auto animate-rise shadow-2xl`} onClick={(e) => e.stopPropagation()}>
      <button onClick={onClose} className="absolute top-3 right-3 font-mono text-xs text-mute hover:text-ink cursor-pointer">✕ ESC</button>
      {children}
    </div>
  </div>
);
