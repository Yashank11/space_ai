import React from 'react';
import { X, Satellite, Compass, Activity, Zap, Layers, Globe } from 'lucide-react';

export default function SatelliteDrawer({
  satellite = null,
  onClose = () => {}
}) {
  if (!satellite) return null;

  return (
    <div className="fixed top-16 right-4 bottom-20 w-96 glass-panel border border-space-border rounded-xl z-30 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-4 border-b border-space-border flex items-center justify-between bg-space-bg/50">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-space-cyan/10 border border-space-cyan/30 text-space-cyan">
            <Satellite className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white font-heading truncate max-w-[200px]">
              {satellite.OBJECT_NAME}
            </h2>
            <p className="text-xs text-gray-400 font-mono">NORAD CAT ID: #{satellite.NORAD_CAT_ID}</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs">
        {/* Status Badges */}
        <div className="flex flex-wrap gap-2">
          <span className="px-2.5 py-1 rounded bg-space-cyan/20 text-space-cyan border border-space-cyan/40 font-bold uppercase">
            {satellite.OBJECT_TYPE || 'PAYLOAD'}
          </span>
          <span className="px-2.5 py-1 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40">
            {satellite.OBJECT_GROUP || 'Active'}
          </span>
          {satellite.is_anomaly && (
            <span className="px-2.5 py-1 rounded bg-space-warning/20 text-space-warning border border-space-warning/40 font-bold">
              ANOMALY FLAGGED
            </span>
          )}
        </div>

        {/* Live Telemetry Card */}
        <div className="glass-panel p-3 rounded-lg border border-space-border space-y-2">
          <div className="text-[11px] font-bold text-space-cyan uppercase flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            REAL-TIME STATE VECTORS
          </div>

          <div className="grid grid-cols-2 gap-2 text-gray-300">
            <div>Altitude: <span className="text-white font-bold">{satellite.alt_km || satellite.ALTITUDE} km</span></div>
            <div>Velocity: <span className="text-white font-bold">{satellite.speed_kms || satellite.VELOCITY} km/s</span></div>
            <div>Latitude: <span className="text-white font-bold">{satellite.lat || '0.00'}°</span></div>
            <div>Longitude: <span className="text-white font-bold">{satellite.lon || '0.00'}°</span></div>
          </div>
        </div>

        {/* AI Anomaly Analysis */}
        <div className="glass-panel p-3 rounded-lg border border-space-border space-y-2">
          <div className="text-[11px] font-bold text-space-warning uppercase flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            AI BEHAVIOR SCORE
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400">Anomaly Index</span>
            <span className="text-space-warning font-bold">
              {((satellite.anomaly_score || 0.07) * 100).toFixed(0)}%
            </span>
          </div>

          <div className="w-full bg-gray-900 rounded-full h-2 overflow-hidden">
            <div
              className="bg-space-warning h-2 rounded-full shadow-[0_0_10px_#FF9F1C]"
              style={{ width: `${Math.max(5, (satellite.anomaly_score || 0.07) * 100)}%` }}
            ></div>
          </div>

          <div className="text-[11px] text-gray-400">
            Driver: <span className="text-white font-semibold">{satellite.anomaly_driver || 'Nominal Orbit'}</span>
          </div>
        </div>

        {/* Orbital Parameters (TLE / OMM) */}
        <div className="glass-panel p-3 rounded-lg border border-space-border space-y-2">
          <div className="text-[11px] font-bold text-gray-300 uppercase flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-space-cyan" />
            KEPLERIAN ORBITAL ELEMENTS
          </div>

          <div className="space-y-1.5 text-gray-300">
            <div className="flex justify-between">
              <span className="text-gray-400">Inclination (i)</span>
              <span className="text-white font-bold">{satellite.INCLINATION}°</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">RAAN (Ω)</span>
              <span className="text-white font-bold">{satellite.RA_OF_ASC_NODE}°</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Eccentricity (e)</span>
              <span className="text-white font-bold">{satellite.ECCENTRICITY}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Mean Motion (n)</span>
              <span className="text-white font-bold">{satellite.MEAN_MOTION} rev/day</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">BSTAR Drag</span>
              <span className="text-white font-bold">{satellite.BSTAR}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
