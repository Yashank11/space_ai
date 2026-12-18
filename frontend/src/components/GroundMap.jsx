import React, { useMemo } from 'react';
import { landPaths } from '../lib/earthDots';
import { subsolar } from '../lib/orbit';

const W = 360, H = 180;
const X = (lon) => ((lon + 180) / 360) * W;
const Y = (lat) => ((90 - lat) / 180) * H;

/** Night-side polygon from the subsolar point. */
function nightPath(ss) {
  const d = ss.lat * Math.PI / 180;
  const pts = [];
  for (let lon = -180; lon <= 180; lon += 3) {
    const h = (lon - ss.lon) * Math.PI / 180;
    const lat = Math.atan(-Math.cos(h) / Math.tan(d || 1e-6)) * 180 / Math.PI;
    pts.push(`${X(lon).toFixed(1)},${Y(lat).toFixed(1)}`);
  }
  const pole = ss.lat > 0 ? H : 0; // night covers the pole away from the sun
  return `M0,${pole}L${pts.join('L')}L${W},${pole}Z`;
}

export default function GroundMap({ tracks = [], marks = [], observer, date, height = 'auto', footprintKm }) {
  const land = useMemo(() => landPaths(W, H), []);
  const ss = subsolar(date);
  const bucket = Math.floor(date.getTime() / 60000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const night = useMemo(() => nightPath(ss), [bucket]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full block bg-paper" style={{ height }} preserveAspectRatio="none">
      {[-60, -30, 0, 30, 60].map((l) => <line key={l} x1={0} x2={W} y1={Y(l)} y2={Y(l)} className="stroke-rule" strokeWidth={0.4} />)}
      {[-120, -60, 0, 60, 120].map((l) => <line key={l} y1={0} y2={H} x1={X(l)} x2={X(l)} className="stroke-rule" strokeWidth={0.4} />)}
      <path d={land} className="fill-ink/15 stroke-ink/40" strokeWidth={0.3} />
      <path d={night} className="fill-ink/15" />
      <circle cx={X(ss.lon)} cy={Y(ss.lat)} r={3} className="fill-caution" />
      {tracks.map((t, k) => t.segs.map((seg, i) => (
        <polyline key={`${k}-${i}`} fill="none" points={seg.map((p) => `${X(p.lon).toFixed(1)},${Y(p.lat).toFixed(1)}`).join(' ')}
          className={t.className ?? 'stroke-cobalt'} strokeWidth={1} strokeDasharray={t.dashed ? '2 2' : undefined} />
      )))}
      {observer && <g transform={`translate(${X(observer.lon)},${Y(observer.lat)})`}><path d="M0,-5L3,0L0,5L-3,0Z" className="fill-nominal" /></g>}
      {marks.map((m, i) => (
        <g key={i} transform={`translate(${X(m.lon)},${Y(m.lat)})`}>
          {footprintKm && i === 0 && <circle r={(footprintKm / 111) * (W / 360)} className="fill-cobalt/10 stroke-cobalt/40" strokeWidth={0.5} />}
          <circle r={3.2} className={m.className ?? 'fill-cobalt'} />
          <circle r={6} fill="none" className={m.ring ?? 'stroke-cobalt'} strokeWidth={0.8} />
        </g>
      ))}
    </svg>
  );
}
