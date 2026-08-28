import React, { useState, useEffect } from 'react';
import { Satellite, AlertTriangle, ShieldAlert, Activity, RefreshCw, Cpu } from 'lucide-react';

export default function TelemetryHeader({ stats = {}, onRefresh = () => {}, isRefreshing = false }) {
  const [utcTime, setUtcTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setUtcTime(d.toUTCString().replace('GMT', 'UTC'));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="glass-panel border-b border-space-border px-6 py-3 flex flex-wrap items-center justify-between gap-4 z-20">
      {/* Brand & Mission Command Status */}
      <div className="flex items-center gap-3">
        <div className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-space-cyan/10 border border-space-cyan/40 text-space-cyan shadow-[0_0_15px_rgba(0,240,255,0.3)]">
          <Satellite className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-wider font-heading text-white">ORBITMIND</h1>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-space-cyan/20 text-space-cyan border border-space-cyan/30">
              SSA LIVE v1.0
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-space-success animate-ping"></span>
            ORBITAL INTELLIGENCE PLATFORM • CELESTRAK ENGINE
          </p>
        </div>
      </div>

      {/* KPI Metrics Dashboard Cards */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Tracked Objects */}
        <div className="glass-panel px-3.5 py-1.5 rounded-lg border border-space-border flex items-center gap-3">
          <Activity className="w-4 h-4 text-space-cyan" />
          <div>
            <div className="text-[10px] text-gray-400 font-mono uppercase">Objects Tracked</div>
            <div className="text-sm font-bold font-mono text-white">
              {stats.total_objects ? stats.total_objects.toLocaleString() : '28,431'}
            </div>
          </div>
        </div>

        {/* Active Satellites */}
        <div className="glass-panel px-3.5 py-1.5 rounded-lg border border-space-border flex items-center gap-3">
          <Satellite className="w-4 h-4 text-space-success" />
          <div>
            <div className="text-[10px] text-gray-400 font-mono uppercase">Active Satellites</div>
            <div className="text-sm font-bold font-mono text-space-success">
              {stats.active_satellites ? stats.active_satellites.toLocaleString() : '12,482'}
            </div>
          </div>
        </div>

        {/* Orbital Anomalies */}
        <div className="glass-panel-warning px-3.5 py-1.5 rounded-lg flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 text-space-warning" />
          <div>
            <div className="text-[10px] text-space-warning/80 font-mono uppercase">Anomalies</div>
            <div className="text-sm font-bold font-mono text-space-warning">
              {stats.orbital_anomalies !== undefined ? stats.orbital_anomalies : '47'}
            </div>
          </div>
        </div>

        {/* Conjunction Events */}
        <div className="glass-panel-alert px-3.5 py-1.5 rounded-lg flex items-center gap-3">
          <ShieldAlert className="w-4 h-4 text-space-alert animate-pulse" />
          <div>
            <div className="text-[10px] text-space-alert/80 font-mono uppercase">High Risk Approach</div>
            <div className="text-sm font-bold font-mono text-space-alert">
              {stats.high_risk_conjunctions !== undefined ? stats.high_risk_conjunctions : '3'}
            </div>
          </div>
        </div>
      </div>

      {/* Clock & Refresh Controls */}
      <div className="flex items-center gap-3">
        <div className="text-right hidden lg:block">
          <div className="text-xs font-mono font-semibold text-space-cyan">{utcTime}</div>
          <div className="text-[10px] text-gray-400 font-mono">TELEMETRY REFRESH: 2h CADENCE</div>
        </div>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="glass-panel hover:bg-space-cyan/20 p-2.5 rounded-lg border border-space-border text-space-cyan transition-all flex items-center gap-2 text-xs font-mono"
          title="Refresh CelesTrak GP Dataset"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">SYNC TELEMETRY</span>
        </button>
      </div>
    </header>
  );
}
