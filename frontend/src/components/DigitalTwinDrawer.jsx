import React from 'react';
import { X, Satellite, Activity, Zap, ShieldCheck, Cpu, Compass, Layers } from 'lucide-react';

export default function DigitalTwinDrawer({
  satellite = null,
  onClose = () => {},
  onRunAvoidance = () => {}
}) {
  if (!satellite) return null;

  const healthScore = Math.max(40, 100 - (satellite.anomaly_score || 0.07) * 80);
  const stabilityScore = Math.max(50, 100 - (satellite.BSTAR || 0.0001) * 50000);
  const riskScore = Math.round((satellite.anomaly_score || 0.12) * 100);

  return (
    <div className="fixed top-16 right-4 bottom-20 w-96 glass-panel border border-space-cyan/40 rounded-2xl z-30 shadow-[0_0_40px_rgba(0,240,255,0.2)] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-4 border-b border-space-border flex items-center justify-between bg-space-cyan/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-space-cyan/20 text-space-cyan border border-space-cyan/50 shadow-[0_0_12px_#00F0FF]">
            <Satellite className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white font-heading truncate max-w-[200px]">
              {satellite.OBJECT_NAME}
            </h2>
            <p className="text-xs text-space-cyan font-mono">DIGITAL TWIN • NORAD #{satellite.NORAD_CAT_ID}</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs">
        {/* Animated Satellite Graphic Representation */}
        <div className="glass-panel p-4 rounded-xl border border-space-border text-center space-y-2 relative overflow-hidden bg-gradient-to-b from-space-bg to-space-cyan/5">
          <div className="text-[10px] text-gray-400 uppercase tracking-widest">SATELLITE DIGITAL TWIN STATUS</div>
          <div className="text-4xl py-2 animate-pulse">🛰️</div>
          <div className="text-xs font-bold text-space-cyan">{satellite.OBJECT_GROUP || 'LEO Constellation Payload'}</div>
        </div>

        {/* Dynamic Health & Stability Meters */}
        <div className="glass-panel p-3.5 rounded-xl border border-space-border space-y-3">
          <div className="text-[11px] font-bold text-space-cyan uppercase flex items-center justify-between">
            <span>SYSTEM HEALTH & STABILITY</span>
            <ShieldCheck className="w-4 h-4 text-space-success" />
          </div>

          {/* Health Score */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-gray-400">Health Score</span>
              <span className="text-space-success font-bold">{healthScore.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-gray-900 rounded-full h-2">
              <div
                className="bg-space-success h-2 rounded-full shadow-[0_0_8px_#00E676]"
                style={{ width: `${healthScore}%` }}
              ></div>
            </div>
          </div>

          {/* Orbit Stability */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-gray-400">Orbit Stability</span>
              <span className="text-space-cyan font-bold">{stabilityScore.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-gray-900 rounded-full h-2">
              <div
                className="bg-space-cyan h-2 rounded-full"
                style={{ width: `${stabilityScore}%` }}
              ></div>
            </div>
          </div>

          {/* Conjunction Risk */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-gray-400">Conjunction Threat Level</span>
              <span className="text-space-alert font-bold">{riskScore}%</span>
            </div>
            <div className="w-full bg-gray-900 rounded-full h-2">
              <div
                className="bg-space-alert h-2 rounded-full shadow-[0_0_8px_#FF2E63]"
                style={{ width: `${riskScore}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Explainable Anomaly Factor Breakdown */}
        <div className="glass-panel p-3.5 rounded-xl border border-space-border space-y-2">
          <div className="text-[11px] font-bold text-space-warning uppercase flex items-center justify-between">
            <span>ANOMALY FACTOR CONTRIBUTIONS</span>
            <Zap className="w-4 h-4 text-space-warning" />
          </div>

          <div className="space-y-2 text-gray-300">
            <div>
              <div className="flex justify-between text-[10px] mb-0.5">
                <span>Altitude Decay Acceleration</span>
                <span className="text-space-warning font-bold">47%</span>
              </div>
              <div className="w-full bg-gray-900 rounded-full h-1.5">
                <div className="bg-space-warning h-1.5 rounded-full" style={{ width: '47%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] mb-0.5">
                <span>BSTAR Drag Coefficient Spike</span>
                <span className="text-space-warning font-bold">31%</span>
              </div>
              <div className="w-full bg-gray-900 rounded-full h-1.5">
                <div className="bg-space-warning h-1.5 rounded-full" style={{ width: '31%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] mb-0.5">
                <span>Inclination Vector Drift</span>
                <span className="text-gray-400 font-bold">14%</span>
              </div>
              <div className="w-full bg-gray-900 rounded-full h-1.5">
                <div className="bg-space-cyan h-1.5 rounded-full" style={{ width: '14%' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* State Vectors & Keplerian Elements */}
        <div className="glass-panel p-3.5 rounded-xl border border-space-border space-y-2">
          <div className="text-[11px] font-bold text-gray-300 uppercase flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-space-cyan" />
            KEPLERIAN TELEMETRY
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-300">
            <div>Alt: <span className="text-white font-bold">{satellite.alt_km || satellite.ALTITUDE} km</span></div>
            <div>Vel: <span className="text-white font-bold">{satellite.speed_kms || satellite.VELOCITY} km/s</span></div>
            <div>Inc: <span className="text-white font-bold">{satellite.INCLINATION}°</span></div>
            <div>RAAN: <span className="text-white font-bold">{satellite.RA_OF_ASC_NODE}°</span></div>
            <div>Drag BSTAR: <span className="text-white font-bold">{satellite.BSTAR}</span></div>
            <div>Period: <span className="text-white font-bold">{satellite.period_minutes || 95.4}m</span></div>
          </div>
        </div>

        {/* Maneuver Action */}
        <button
          onClick={() => onRunAvoidance(satellite)}
          className="w-full glass-panel hover:bg-space-cyan/20 border border-space-cyan text-space-cyan font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(0,240,255,0.3)]"
        >
          <Cpu className="w-4 h-4" />
          SIMULATE COLLISION AVOIDANCE BURN
        </button>
      </div>
    </div>
  );
}
