import React from 'react';
import { AlertTriangle, Activity, Gauge } from 'lucide-react';

export default function AnomalyRadar({
  anomalies = [],
  onSelectSatellite = () => {}
}) {
  return (
    <div className="glass-panel w-full md:w-80 h-full flex flex-col border-l border-space-border">
      {/* Header */}
      <div className="p-3.5 border-b border-space-border flex items-center justify-between">
        <div className="flex items-center gap-2 text-space-warning font-heading font-semibold text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>ORBITAL ANOMALY RADAR</span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-space-warning/20 text-space-warning border border-space-warning/30">
          {anomalies.length} FLAGGED
        </span>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {anomalies.length === 0 ? (
          <div className="text-center text-gray-500 font-mono text-xs py-8">
            No orbital anomalies detected in telemetry.
          </div>
        ) : (
          anomalies.map((anom) => (
            <div
              key={anom.NORAD_CAT_ID}
              onClick={() => onSelectSatellite(anom)}
              className="glass-panel-warning p-3 rounded-lg border border-space-warning/40 hover:border-space-warning transition-all cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-white truncate">
                  {anom.OBJECT_NAME}
                </span>
                <span className="text-[10px] font-mono text-gray-400">#{anom.NORAD_CAT_ID}</span>
              </div>

              {/* Driver Badge */}
              <div className="text-[11px] font-mono text-space-warning bg-space-warning/10 px-2 py-0.5 rounded border border-space-warning/20">
                🚨 {anom.anomaly_driver || 'Orbital Trajectory Drift'}
              </div>

              {/* Score Bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono text-gray-300 mb-1">
                  <span>Anomaly Score</span>
                  <span className="text-space-warning font-bold">
                    {(anom.anomaly_score * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="w-full bg-gray-900 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-space-warning h-1.5 rounded-full shadow-[0_0_8px_#FF9F1C]"
                    style={{ width: `${Math.min(100, anom.anomaly_score * 100)}%` }}
                  ></div>
                </div>
              </div>

              {/* Quick Specs */}
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-gray-400 pt-1 border-t border-gray-800">
                <div>Alt: <span className="text-gray-200">{anom.ALTITUDE} km</span></div>
                <div>Inc: <span className="text-gray-200">{anom.INCLINATION}°</span></div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
