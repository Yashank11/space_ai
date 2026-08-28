import React, { useState, useEffect } from 'react';
import CinematicOpening from './components/CinematicOpening';
import TelemetryHeader from './components/TelemetryHeader';
import ThreatRadar from './components/ThreatRadar';
import SpaceWeatherPanel from './components/SpaceWeatherPanel';
import ConjunctionAlerts from './components/ConjunctionAlerts';
import OrbitalGlobe from './components/OrbitalGlobe';
import AIMissionDirector from './components/AIMissionDirector';
import AnomalyRadar from './components/AnomalyRadar';
import DigitalTwinDrawer from './components/DigitalTwinDrawer';
import LiveIntelligenceFeed from './components/LiveIntelligenceFeed';
import TimeMachine from './components/TimeMachine';
import SimulationEngine from './components/SimulationEngine';
import AIExplainModal from './components/AIExplainModal';

export default function App() {
  const [showOpening, setShowOpening] = useState(true);
  const [activeTab, setActiveTab] = useState('LIVE'); // 'LIVE', 'REPLAY', 'SIMULATION'
  
  const [stats, setStats] = useState({});
  const [threatSummary, setThreatSummary] = useState({});
  const [satellites, setSatellites] = useState([]);
  const [conjunctions, setConjunctions] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  
  const [selectedSatellite, setSelectedSatellite] = useState(null);
  const [selectedConjunction, setSelectedConjunction] = useState(null);
  
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiConjunctionTarget, setAiConjunctionTarget] = useState(null);

  const [dtHours, setDtHours] = useState(0.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch Telemetry & Threat Summary
  const fetchTelemetry = async () => {
    setIsRefreshing(true);
    try {
      const [statsRes, threatRes, satsRes, conjRes, anomRes] = await Promise.all([
        fetch(`/api/stats`),
        fetch(`/api/threat-summary`),
        fetch(`/api/satellites?dt_hours=${dtHours}`),
        fetch(`/api/conjunctions`),
        fetch(`/api/anomalies`)
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (threatRes.ok) setThreatSummary(await threatRes.json());
      if (satsRes.ok) setSatellites(await satsRes.json());
      if (conjRes.ok) {
        const conjData = await conjRes.json();
        setConjunctions(conjData);
        if (conjData.length > 0 && !selectedConjunction) {
          setSelectedConjunction(conjData[0]);
        }
      }
      if (anomRes.ok) setAnomalies(await anomRes.json());
    } catch (e) {
      console.error("Telemetry fetch error:", e);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTelemetry();
  }, [dtHours]);

  // Orbit Propagation Animation Loop
  useEffect(() => {
    let interval = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setDtHours((prev) => {
          let next = prev + 0.1 * speed;
          if (next > 72) next = -72;
          return parseFloat(next.toFixed(2));
        });
      }, 200);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isPlaying, speed]);

  const handleOpenAIExplain = (conj) => {
    setAiConjunctionTarget(conj);
    setAiModalOpen(true);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#030712] text-gray-100 overflow-hidden relative font-sans select-none">
      {/* 1. Cinematic Opening Sequence on First Boot */}
      {showOpening && (
        <CinematicOpening onComplete={() => setShowOpening(false)} />
      )}

      {/* 2. Mission Control Header */}
      <TelemetryHeader
        stats={stats}
        onRefresh={fetchTelemetry}
        isRefreshing={isRefreshing}
      />

      {/* Mode Selector Tabs (LIVE / REPLAY / SIMULATION) */}
      <div className="glass-panel px-6 py-2 border-b border-space-border flex items-center justify-between z-20">
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-gray-400 font-bold mr-2">SYSTEM OPERATING MODE:</span>
          {['LIVE', 'REPLAY', 'SIMULATION'].map((mode) => (
            <button
              key={mode}
              onClick={() => setActiveTab(mode)}
              className={`px-4 py-1 rounded-lg border font-bold transition-all cursor-pointer ${
                activeTab === mode
                  ? mode === 'SIMULATION'
                    ? 'bg-space-warning text-black border-space-warning shadow-[0_0_12px_#FF9F1C]'
                    : 'bg-space-cyan text-black border-space-cyan shadow-[0_0_12px_#00F0FF]'
                  : 'bg-space-bg text-gray-400 hover:text-white border-space-border'
              }`}
            >
              {mode === 'LIVE' && '🟢 LIVE ORBITAL INTELLIGENCE'}
              {mode === 'REPLAY' && '⏪ REPLAY & HISTORICAL REWIND'}
              {mode === 'SIMULATION' && '⚡ PHYSICS SIMULATION SANDBOX'}
            </button>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-2 text-xs font-mono text-space-cyan">
          <span className="w-2 h-2 rounded-full bg-space-cyan animate-pulse"></span>
          <span>BLOOMBERG TERMINAL × NASA MISSION CONTROL MODE</span>
        </div>
      </div>

      {/* 3. Main Mission Command Center Body */}
      <div className="flex-1 flex flex-col md:flex-row relative overflow-hidden">
        {/* Left Side: Threat Radar, Space Weather & Conjunction Alerts */}
        <div className="w-full md:w-96 flex flex-col border-r border-space-border space-y-3 p-3 overflow-y-auto z-10 glass-panel">
          <ThreatRadar
            threatSummary={threatSummary}
            onSelectConjunction={(c) => {
              setSelectedConjunction(c);
              setSelectedSatellite(null);
            }}
            onOpenAIExplain={handleOpenAIExplain}
          />

          <SpaceWeatherPanel />

          <ConjunctionAlerts
            conjunctions={conjunctions}
            selectedConjunction={selectedConjunction}
            onSelectConjunction={(c) => {
              setSelectedConjunction(c);
              setSelectedSatellite(null);
            }}
            onOpenAIExplain={handleOpenAIExplain}
          />
        </div>

        {/* Center: 3D Orbital Globe / Simulation Sandbox */}
        <div className="flex-1 relative h-full flex flex-col">
          {activeTab === 'SIMULATION' ? (
            <div className="p-4 space-y-4 overflow-y-auto flex-1 z-10">
              <SimulationEngine
                onSimulationResult={(res) => {
                  if (res.recalculated_conjunctions) {
                    setConjunctions(res.recalculated_conjunctions);
                  }
                }}
              />
              <div className="flex-1 h-[400px] rounded-xl overflow-hidden glass-panel border border-space-border relative">
                <OrbitalGlobe
                  satellites={satellites}
                  conjunctions={conjunctions}
                  selectedSatellite={selectedSatellite}
                  onSelectSatellite={(sat) => setSelectedSatellite(sat)}
                  selectedConjunction={selectedConjunction}
                  dtHours={dtHours}
                />
              </div>
            </div>
          ) : (
            <div className="w-full h-full relative">
              <OrbitalGlobe
                satellites={satellites}
                conjunctions={conjunctions}
                selectedSatellite={selectedSatellite}
                onSelectSatellite={(sat) => setSelectedSatellite(sat)}
                selectedConjunction={selectedConjunction}
                dtHours={dtHours}
              />

              {/* Group Filter Chips Top Overlay */}
              <div className="absolute top-4 left-4 z-10 glass-panel p-2 rounded-xl border border-space-border flex items-center gap-2 font-mono text-xs">
                <span className="text-gray-400 px-2 font-bold">ORBIT SHELLS:</span>
                {['ALL', 'Starlink', 'OneWeb', 'Debris', 'Space Station'].map((grp) => (
                  <button
                    key={grp}
                    onClick={async () => {
                      const url = grp === 'ALL' ? `/api/satellites?dt_hours=${dtHours}` : `/api/satellites?group=${grp}&dt_hours=${dtHours}`;
                      const r = await fetch(url);
                      if (r.ok) setSatellites(await r.json());
                    }}
                    className="px-2.5 py-1 rounded bg-space-bg hover:bg-space-cyan/20 border border-space-border hover:border-space-cyan text-gray-300 hover:text-space-cyan transition-all cursor-pointer"
                  >
                    {grp}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: AI Mission Director & Anomaly Radar */}
        <div className="w-full md:w-96 flex flex-col border-l border-space-border space-y-3 p-3 overflow-y-auto z-10 glass-panel">
          <AIMissionDirector />

          <AnomalyRadar
            anomalies={anomalies}
            onSelectSatellite={(sat) => setSelectedSatellite(sat)}
          />
        </div>

        {/* Slide-out Satellite Digital Twin Inspector */}
        <DigitalTwinDrawer
          satellite={selectedSatellite}
          onClose={() => setSelectedSatellite(null)}
          onRunAvoidance={(sat) => {
            setActiveTab('SIMULATION');
            setSelectedSatellite(null);
          }}
        />
      </div>

      {/* 4. Live Intelligence Feed ("What Just Happened?") */}
      <LiveIntelligenceFeed />

      {/* 5. Bottom Time Machine Control Timeline */}
      <TimeMachine
        dtHours={dtHours}
        onChangeDt={(val) => setDtHours(val)}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying(!isPlaying)}
        speed={speed}
        onChangeSpeed={(s) => setSpeed(s)}
      />

      {/* 6. AI Conjunction Intelligence Modal */}
      {aiModalOpen && (
        <AIExplainModal
          conjunction={aiConjunctionTarget || selectedConjunction}
          onClose={() => setAiModalOpen(false)}
        />
      )}
    </div>
  );
}
