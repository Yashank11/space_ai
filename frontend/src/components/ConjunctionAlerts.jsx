import React from 'react';
import { ShieldAlert, Zap, Cpu, ArrowUpRight, Crosshair } from 'lucide-react';

export default function ConjunctionAlerts({
  conjunctions = [],
  selectedConjunction = null,
  onSelectConjunction = () => {},
  onOpenAIExplain = () => {}
}) {
  return (
    <div className="glass-panel w-full md:w-80 h-full flex flex-col border-r border-space-border">
      {/* Panel Header */}
      <div className="p-3.5 border-b border-space-border flex items-center justify-between">
        <div className="flex items-center gap-2 text-space-alert font-heading font-semibold text-sm">
          <ShieldAlert className="w-4 h-4 animate-pulse-fast" />
          <span>CLOSE APPROACH ALERTS</span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-space-alert/20 text-space-alert border border-space-alert/30">
          {conjunctions.length} DETECTED
        </span>
      </div>

      {/* Conjunction Card List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {conjunctions.length === 0 ? (
          <div className="text-center text-gray-500 font-mono text-xs py-8">
            No high-risk conjunctions detected in current window.
          </div>
        ) : (
          conjunctions.map((conj) => {
            const isSelected = selectedConjunction && selectedConjunction.id === conj.id;
            const isHighRisk = conj.risk_level === 'HIGH';

            return (
              <div
                key={conj.id}
                onClick={() => onSelectConjunction(conj)}
                className={`p-3 rounded-lg border transition-all cursor-pointer relative overflow-hidden ${
                  isSelected
                    ? 'glass-panel-alert border-space-alert ring-1 ring-space-alert shadow-[0_0_15px_rgba(255,46,99,0.3)]'
                    : isHighRisk
                    ? 'glass-panel-alert border-space-alert/40 hover:border-space-alert'
                    : 'glass-panel border-space-border hover:border-space-cyan/50'
                }`}
              >
                {/* Risk Badge & TCA */}
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1 ${
                      isHighRisk
                        ? 'bg-space-alert text-white shadow-[0_0_8px_#FF2E63]'
                        : 'bg-space-warning/20 text-space-warning border border-space-warning/40'
                    }`}
                  >
                    <Zap className="w-3 h-3" />
                    {conj.risk_level} RISK ({(conj.risk_score * 100).toFixed(0)}%)
                  </span>

                  <span className="text-[11px] font-mono text-gray-300 flex items-center gap-1">
                    TCA: <strong className="text-space-cyan">{conj.tca_formatted}</strong>
                  </span>
                </div>

                {/* Satellite A vs Satellite B */}
                <div className="space-y-1.5 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-200 truncate font-semibold">
                      🛰️ {conj.object_a.name}
                    </span>
                    <span className="text-[10px] text-gray-400">#{conj.object_a.norad_id}</span>
                  </div>

                  <div className="text-center text-[10px] text-space-alert font-mono py-0.5 bg-space-alert/10 rounded flex items-center justify-center gap-1">
                    <Crosshair className="w-3 h-3 text-space-alert" />
                    APPROACH GAUGED: {conj.min_distance_m}m ({conj.min_distance_km} km)
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-200 truncate font-semibold">
                      ☄️ {conj.object_b.name}
                    </span>
                    <span className="text-[10px] text-gray-400">#{conj.object_b.norad_id}</span>
                  </div>
                </div>

                {/* Additional Telemetry Details */}
                <div className="mt-2 pt-2 border-t border-gray-800/80 flex items-center justify-between text-[10px] font-mono text-gray-400">
                  <span>Rel Vel: <strong className="text-gray-200">{conj.relative_velocity_kms} km/s</strong></span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectConjunction(conj);
                      onOpenAIExplain(conj);
                    }}
                    className="flex items-center gap-1 text-space-cyan hover:text-white font-bold bg-space-cyan/10 hover:bg-space-cyan/30 border border-space-cyan/30 px-2 py-1 rounded transition-all"
                  >
                    <Cpu className="w-3 h-3" />
                    AI BRIEF
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
