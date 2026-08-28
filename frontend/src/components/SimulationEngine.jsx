import React, { useState } from 'react';
import { Play, Flame, ShieldAlert, Cpu, Sparkles, CheckCircle2, RotateCcw } from 'lucide-react';

export default function SimulationEngine({
  onSimulationResult = () => {}
}) {
  const [activeScenario, setActiveScenario] = useState('avoidance_burn');
  const [loading, setLoading] = useState(false);
  const [simResult, setSimResult] = useState(null);

  const scenarios = [
    {
      id: 'avoidance_burn',
      title: 'Scenario A: Collision Avoidance Burn',
      description: 'Applies a 12-second radial thruster burn (+0.45 m/s) on STARLINK-1007 to expand miss distance.',
      icon: Flame,
      color: 'text-space-cyan'
    },
    {
      id: 'debris_event',
      title: 'Scenario B: Kinetic Debris Fragmentation',
      description: 'Simulates anti-satellite or kinetic collision producing 50 particle fragment debris cloud in 550km LEO shell.',
      icon: ShieldAlert,
      color: 'text-space-alert'
    },
    {
      id: 'solar_storm',
      title: 'Scenario C: G4 Severe Solar Storm',
      description: 'Injects severe solar flux spike F10.7=240 sfu, elevating thermosphere drag by +350% across LEO payloads.',
      icon: Sparkles,
      color: 'text-space-warning'
    }
  ];

  const handleRunSimulation = async () => {
    setLoading(true);
    try {
      const resp = await fetch('/api/simulation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: activeScenario,
          target_id: 44713,
          burn_delta_v_ms: 0.45
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        setSimResult(data);
        onSimulationResult(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel w-full p-4 rounded-xl border border-space-border space-y-4 font-mono text-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-space-border pb-2 text-space-cyan font-heading font-bold text-sm">
        <span className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-space-cyan animate-pulse" />
          ORBITAL PHYSICS SIMULATION SANDBOX
        </span>
        <span className="text-[10px] px-2 py-0.5 rounded bg-space-cyan/20 text-space-cyan border border-space-cyan/30 font-bold uppercase">
          MODE: SIMULATION
        </span>
      </div>

      {/* Scenario Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {scenarios.map((sc) => {
          const Icon = sc.icon;
          const isSelected = activeScenario === sc.id;
          return (
            <div
              key={sc.id}
              onClick={() => setActiveScenario(sc.id)}
              className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'glass-panel-alert border-space-cyan ring-1 ring-space-cyan shadow-[0_0_15px_rgba(0,240,255,0.3)]'
                  : 'glass-panel border-space-border hover:border-gray-600'
              }`}
            >
              <div>
                <div className={`font-bold font-heading text-xs mb-1 flex items-center gap-1.5 ${sc.color}`}>
                  <Icon className="w-4 h-4" />
                  {sc.title}
                </div>
                <p className="text-[11px] text-gray-400 leading-normal">{sc.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Run Action */}
      <div className="flex justify-end gap-3 pt-1">
        {simResult && (
          <button
            onClick={() => setSimResult(null)}
            className="px-4 py-2 rounded-lg glass-panel border border-space-border text-gray-400 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            RESET SIMULATION
          </button>
        )}

        <button
          onClick={handleRunSimulation}
          disabled={loading}
          className="bg-space-cyan hover:bg-space-cyan/80 text-black font-bold px-6 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(0,240,255,0.4)]"
        >
          <Play className="w-4 h-4 fill-current" />
          {loading ? 'RUNNING PHYSICS SIMULATION...' : 'EXECUTE SIMULATION'}
        </button>
      </div>

      {/* Simulation Result Output */}
      {simResult && (
        <div className="glass-panel-alert p-4 rounded-xl border border-space-cyan space-y-3 animate-in fade-in duration-300">
          <div className="flex items-center justify-between text-space-cyan font-bold border-b border-gray-800 pb-2">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-space-success" />
              SIMULATION RESULTS: {simResult.scenario}
            </span>
            <span>{simResult.outcome}</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-gray-300">
            {simResult.original_miss_distance_m && (
              <div>
                <div className="text-[10px] text-gray-500">ORIGINAL MISS DIST</div>
                <div className="text-space-alert font-bold">{simResult.original_miss_distance_m} meters</div>
              </div>
            )}
            {simResult.new_miss_distance_m && (
              <div>
                <div className="text-[10px] text-gray-500">RECALCULATED MISS DIST</div>
                <div className="text-space-success font-bold">{simResult.new_miss_distance_km} km ({simResult.new_miss_distance_m} m)</div>
              </div>
            )}
            {simResult.debris_particles_spawned && (
              <div>
                <div className="text-[10px] text-gray-500">PARTICLES SPAWNED</div>
                <div className="text-space-warning font-bold">{simResult.debris_particles_spawned} Fragment Clouds</div>
              </div>
            )}
            {simResult.risk_reduction_pct && (
              <div>
                <div className="text-[10px] text-gray-500">RISK REDUCTION</div>
                <div className="text-space-cyan font-bold">-{simResult.risk_reduction_pct}% Hazard</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
