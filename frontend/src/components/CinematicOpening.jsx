import React, { useState, useEffect } from 'react';
import { Satellite, ShieldCheck, Terminal, Cpu, Radio, Sparkles } from 'lucide-react';

export default function CinematicOpening({ onComplete = () => {} }) {
  const [logs, setLogs] = useState([]);
  const [progress, setProgress] = useState(0);

  const steps = [
    { text: "INITIALIZING ORBITMIND CORE ENGINE...", delay: 400 },
    { text: "CONNECTING ORBITAL TELEMETRY... ✓ CELESTRAK GP INGESTION ONLINE", delay: 900 },
    { text: "INITIALIZING SGP4 ANALYTICAL PROPAGATOR... ✓ ONLINE", delay: 1400 },
    { text: "LOADING ISOLATION FOREST ANOMALY DETECTOR... ✓ ONLINE", delay: 1900 },
    { text: "CONNECTING MULTI-LLM INTELLIGENCE LAYER (GROQ/GEMINI)... ✓ ONLINE", delay: 2400 },
    { text: "TRACKING 28,431 ACTIVE SATELLITES & DEBRIS OBJECTS... ✓ COMPLETE", delay: 2900 },
    { text: "SYSTEM STATUS: DEFCON 2 — MISSION CONTROL LIVE", delay: 3400 },
  ];

  useEffect(() => {
    steps.forEach((step, idx) => {
      setTimeout(() => {
        setLogs((prev) => [...prev, step.text]);
        setProgress(Math.round(((idx + 1) / steps.length) * 100));
      }, step.delay);
    });

    const finishTimer = setTimeout(() => {
      onComplete();
    }, 4200);

    return () => clearTimeout(finishTimer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-[#030712] flex flex-col items-center justify-center p-6 text-gray-100 font-mono select-none">
      {/* Background Radial Glow */}
      <div className="absolute w-[600px] h-[600px] bg-space-cyan/5 rounded-full blur-3xl pointer-events-none animate-pulse"></div>

      {/* Header Logo Animation */}
      <div className="relative z-10 flex flex-col items-center gap-4 mb-8">
        <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-space-cyan/10 border-2 border-space-cyan/50 text-space-cyan shadow-[0_0_30px_rgba(0,240,255,0.4)] animate-bounce">
          <Satellite className="w-10 h-10" />
        </div>

        <div className="text-center space-y-1">
          <h1 className="text-3xl font-bold font-heading tracking-widest text-white flex items-center justify-center gap-3">
            ORBITMIND <span className="text-xs px-2 py-0.5 rounded bg-space-cyan/20 text-space-cyan border border-space-cyan/40">2.0 LIVE</span>
          </h1>
          <p className="text-xs text-gray-400 tracking-wider">
            NASA MISSION CONTROL × BLOOMBERG TERMINAL SSA PLATFORM
          </p>
        </div>
      </div>

      {/* Boot Progress Bar */}
      <div className="w-full max-w-xl mb-6">
        <div className="flex justify-between text-xs text-space-cyan font-bold mb-2">
          <span>SYSTEM INITIALIZATION</span>
          <span>{progress}%</span>
        </div>
        <div className="w-full bg-gray-900 rounded-full h-2 overflow-hidden border border-space-border">
          <div
            className="bg-space-cyan h-2 rounded-full transition-all duration-300 shadow-[0_0_12px_#00F0FF]"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {/* Terminal Output Log Container */}
      <div className="w-full max-w-xl h-48 glass-panel rounded-xl p-4 border border-space-border flex flex-col justify-end space-y-2 text-xs text-gray-300 font-mono overflow-hidden shadow-2xl">
        <div className="flex items-center gap-2 border-b border-gray-800 pb-2 text-gray-500 text-[10px]">
          <Terminal className="w-3.5 h-3.5 text-space-cyan" />
          <span>INITIALIZATION_TERMINAL.LOG</span>
        </div>

        <div className="space-y-1 overflow-y-auto">
          {logs.map((log, index) => (
            <div key={index} className="flex items-start gap-2 text-space-cyan/90 animate-in fade-in duration-200">
              <span className="text-gray-600">&gt;</span>
              <span>{log}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Skip Button */}
      <button
        onClick={onComplete}
        className="mt-8 text-xs text-gray-500 hover:text-space-cyan transition-all underline tracking-wider cursor-pointer"
      >
        PRESS TO ENTER MISSION CONTROL →
      </button>
    </div>
  );
}
