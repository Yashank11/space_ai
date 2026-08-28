import React from 'react';
import { Play, Pause, RotateCcw, Clock, FastForward } from 'lucide-react';

export default function TimeMachine({
  dtHours = 0.0,
  onChangeDt = () => {},
  isPlaying = false,
  onTogglePlay = () => {},
  speed = 1,
  onChangeSpeed = () => {}
}) {
  const formatTimeOffset = (hrs) => {
    if (hrs === 0) return 'NOW (LIVE)';
    const prefix = hrs > 0 ? '+' : '';
    const h = Math.floor(Math.abs(hrs));
    const m = Math.floor((Math.abs(hrs) - h) * 60);
    return `${prefix}${hrs < 0 ? '-' : ''}${h}h ${m}m`;
  };

  return (
    <div className="glass-panel border-t border-space-border px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 z-20">
      {/* Controls Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onTogglePlay}
          className={`p-2.5 rounded-lg border transition-all flex items-center gap-2 text-xs font-mono font-bold ${
            isPlaying
              ? 'bg-space-warning/20 text-space-warning border-space-warning/40 shadow-[0_0_12px_#FF9F1C]'
              : 'bg-space-cyan/20 text-space-cyan border-space-cyan/40 shadow-[0_0_12px_#00F0FF]'
          }`}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{isPlaying ? 'PAUSE' : 'PROPAGATE'}</span>
        </button>

        <button
          onClick={() => onChangeDt(0.0)}
          className="p-2.5 rounded-lg glass-panel hover:bg-space-cyan/20 border border-space-border text-gray-300 hover:text-white transition-all text-xs font-mono flex items-center gap-1.5"
          title="Reset to Real-Time (0h)"
        >
          <RotateCcw className="w-4 h-4 text-space-cyan" />
          <span className="hidden sm:inline">LIVE</span>
        </button>

        {/* Speed Selector */}
        <div className="flex items-center gap-1 glass-panel p-1 rounded-lg border border-space-border font-mono text-xs">
          {[1, 10, 50].map((s) => (
            <button
              key={s}
              onClick={() => onChangeSpeed(s)}
              className={`px-2 py-0.5 rounded transition-all ${
                speed === s ? 'bg-space-cyan text-black font-bold' : 'text-gray-400 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Time Slider Center */}
      <div className="flex-1 max-w-xl flex items-center gap-4">
        <span className="text-xs font-mono text-gray-400 min-w-[50px] text-right">-72h</span>

        <div className="flex-1 relative flex items-center">
          <input
            type="range"
            min="-72"
            max="72"
            step="0.5"
            value={dtHours}
            onChange={(e) => onChangeDt(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-900 rounded-lg appearance-none cursor-pointer accent-space-cyan border border-space-border"
          />
        </div>

        <span className="text-xs font-mono text-gray-400 min-w-[50px]">+72h</span>
      </div>

      {/* Time Offset Indicator Right */}
      <div className="glass-panel px-3 py-1.5 rounded-lg border border-space-border flex items-center gap-2 font-mono text-xs">
        <Clock className="w-4 h-4 text-space-cyan" />
        <span>PROPAGATION HORIZON:</span>
        <strong className="text-space-cyan font-bold">{formatTimeOffset(dtHours)}</strong>
      </div>
    </div>
  );
}
