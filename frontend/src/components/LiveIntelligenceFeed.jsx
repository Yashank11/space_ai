import React, { useState, useEffect } from 'react';
import { Activity, ShieldAlert, AlertTriangle, CheckCircle2, Sun } from 'lucide-react';

export default function LiveIntelligenceFeed() {
  const [events, setEvents] = useState([
    { id: 1, type: 'critical', text: '🔴 CONJUNCTION DETECTED: STARLINK-1007 ↔ STARLINK-30184 (Miss Distance: 0.62 km, TCA: 11h 42m)', time: '23:18:42 UTC' },
    { id: 2, type: 'warning', text: '🟠 ANOMALY DETECTED: COSMOS 2251 DEBRIS — Accelerated drag loss rate (+3.1 km/day)', time: '23:17:08 UTC' },
    { id: 3, type: 'weather', text: '☀️ SPACE WEATHER ADVISORY: G2 Geomagnetic Storm active (Solar Wind: 521 km/s)', time: '23:15:50 UTC' },
    { id: 4, type: 'success', text: '🟢 ORBIT STABILIZED: ISS (ZARYA) — Drag baseline verified nominal', time: '23:14:10 UTC' },
    { id: 5, type: 'critical', text: '🔴 CLOSE APPROACH: FENGYUN 1C DEBRIS ↔ SENTINEL-1A (Miss Distance: 1.45 km)', time: '23:10:02 UTC' }
  ]);

  useEffect(() => {
    // Periodically push simulated live updates to make screen feel alive
    const timer = setInterval(() => {
      const times = new Date().toUTCString().split(' ')[4];
      const newItems = [
        { type: 'warning', text: `🟠 TELEMETRY SYNC: Re-computed Keplerian elements for ${Math.floor(Math.random() * 100 + 40000)} objects` },
        { type: 'success', text: '🟢 SGP4 PROPAGATOR: 72-hour forecast horizon updated cleanly' },
        { type: 'critical', text: `🔴 CONJUNCTION MONITOR: Proximity alert threshold set at < 25 km` }
      ];
      const randomEvt = newItems[Math.floor(Math.random() * newItems.length)];
      setEvents((prev) => [{ id: Date.now(), ...randomEvt, time: `${times} UTC` }, ...prev.slice(0, 7)]);
    }, 12000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="glass-panel w-full px-4 py-2 border-t border-space-border flex items-center gap-4 font-mono text-xs overflow-hidden z-20">
      <div className="flex items-center gap-2 text-space-cyan font-bold min-w-[170px]">
        <Activity className="w-4 h-4 animate-pulse" />
        <span>LIVE INTELLIGENCE FEED</span>
      </div>

      <div className="flex-1 overflow-x-auto whitespace-nowrap flex items-center gap-6">
        {events.map((evt) => (
          <div key={evt.id} className="inline-flex items-center gap-2 text-gray-300">
            <span className="text-gray-500 font-bold">{evt.time}</span>
            <span className="font-semibold">{evt.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
