import React, { useState, useEffect } from 'react';
import { ShieldAlert, Zap, AlertCircle, CheckCircle2, ChevronRight, Activity } from 'lucide-react';

export default function ThreatRadar({
  threatSummary = {},
  onSelectConjunction = () => {},
  onOpenAIExplain = () => {}
}) {
  const levels = threatSummary.threat_levels || {
    critical: 2,
    high: 7,
    elevated: 19,
    nominal: 28403
  };

  const nextEvent = threatSummary.next_critical_event || {
    id: "conj_44713_47532",
    object_a: { name: "COSMOS-2542", norad_id: 44713 },
    object_b: { name: "STARLINK-1007", norad_id: 47532 },
    min_distance_km: 0.82,
    min_distance_m: 820,
    tca_formatted: "03h 42m 18s",
    relative_velocity_kms: 13.4,
    risk_score: 0.89,
    risk_level: "HIGH"
  };

  return (
    <div className="glass-panel w-full p-4 rounded-xl border border-space-border space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-space-border pb-2.5">
        <div className="flex items-center gap-2 text-space-alert font-heading font-bold text-sm tracking-wider">
          <ShieldAlert className="w-4 h-4 animate-pulse-fast text-space-alert" />
          <span>ORBITAL THREAT RADAR</span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-space-alert/20 text-space-alert border border-space-alert/30 font-bold uppercase animate-pulse">
          DEFCON 2
        </span>
      </div>

      {/* Persistent Animated Threat Counters */}
      <div className="grid grid-cols-4 gap-2 font-mono text-center">
        {/* Critical */}
        <div className="glass-panel-alert p-2 rounded-lg border border-space-alert/50">
          <div className="text-[10px] text-space-alert/90 font-bold">🔴 CRITICAL</div>
          <div className="text-base font-extrabold text-space-alert animate-pulse">
            {String(levels.critical).padStart(2, '0')}
          </div>
        </div>

        {/* High */}
        <div className="glass-panel-warning p-2 rounded-lg border border-space-warning/40">
          <div className="text-[10px] text-space-warning/90 font-bold">🟠 HIGH</div>
          <div className="text-base font-bold text-space-warning">
            {String(levels.high).padStart(2, '0')}
          </div>
        </div>

        {/* Elevated */}
        <div className="glass-panel p-2 rounded-lg border border-yellow-500/30 bg-yellow-950/20">
          <div className="text-[10px] text-yellow-400 font-bold">🟡 ELEVATED</div>
          <div className="text-base font-bold text-yellow-400">
            {String(levels.elevated).padStart(2, '0')}
          </div>
        </div>

        {/* Nominal */}
        <div className="glass-panel p-2 rounded-lg border border-space-success/30 bg-space-success/10">
          <div className="text-[10px] text-space-success font-bold">🟢 NOMINAL</div>
          <div className="text-base font-bold text-space-success">
            {levels.nominal ? levels.nominal.toLocaleString() : '28,403'}
          </div>
        </div>
      </div>

      {/* Spotlight: Next Critical Event Card */}
      <div className="glass-panel-alert p-3.5 rounded-xl border border-space-alert space-y-3 shadow-[0_0_20px_rgba(255,46,99,0.25)] relative overflow-hidden">
        <div className="flex items-center justify-between text-[11px] font-mono border-b border-space-alert/30 pb-2">
          <span className="text-space-alert font-bold flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            NEXT CRITICAL CONJUNCTION
          </span>
          <span className="bg-space-alert text-white px-2 py-0.5 rounded font-bold">
            {(nextEvent.risk_score * 100).toFixed(0)}% RISK
          </span>
        </div>

        {/* Event Encounter Vector */}
        <div className="font-mono text-xs space-y-1.5 py-1">
          <div className="flex justify-between items-center text-white font-bold">
            <span>🛰️ {nextEvent.object_a.name}</span>
            <span className="text-space-alert text-sm">↓</span>
          </div>
          <div className="flex justify-between items-center text-white font-bold">
            <span>☄️ {nextEvent.object_b.name}</span>
            <span className="text-[10px] text-gray-400">#{nextEvent.object_b.norad_id}</span>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-2 text-[10px] font-mono bg-black/40 p-2 rounded-lg border border-gray-800 text-gray-300">
          <div>
            <div className="text-gray-500">TCA</div>
            <div className="text-space-cyan font-bold text-xs">{nextEvent.tca_formatted}</div>
          </div>
          <div>
            <div className="text-gray-500">MISS DIST</div>
            <div className="text-space-alert font-bold text-xs">{nextEvent.min_distance_km} km</div>
          </div>
          <div>
            <div className="text-gray-500">REL VEL</div>
            <div className="text-white font-bold text-xs">{nextEvent.relative_velocity_kms} km/s</div>
          </div>
        </div>

        {/* Trigger Action */}
        <button
          onClick={() => {
            onSelectConjunction(nextEvent);
            onOpenAIExplain(nextEvent);
          }}
          className="w-full bg-space-alert hover:bg-space-alert/80 text-white font-bold font-mono py-2 rounded-lg transition-all flex items-center justify-center gap-2 text-xs shadow-[0_0_15px_rgba(255,46,99,0.4)] cursor-pointer"
        >
          <Activity className="w-4 h-4" />
          ANALYZE CRITICAL EVENT
        </button>
      </div>
    </div>
  );
}
