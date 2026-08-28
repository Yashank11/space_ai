import React, { useState, useEffect } from 'react';
import { Sun, Wind, Activity, Zap } from 'lucide-react';

export default function SpaceWeatherPanel() {
  const [weather, setWeather] = useState({
    solar_flux_f107: 147.2,
    storm_rating: "G2 (Moderate)",
    solar_wind_speed_kms: 521.0,
    leo_decay_rate_increase_pct: 14.2,
    status: "G2 MODERATE GEOMAGNETIC STORM"
  });

  useEffect(() => {
    fetch('/api/space-weather')
      .then((res) => res.json())
      .then((data) => setWeather(data))
      .catch((err) => console.error(err));
  }, []);

  return (
    <div className="glass-panel p-3.5 rounded-xl border border-space-border space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-space-border pb-2 text-space-warning font-heading font-bold text-sm">
        <span className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-space-warning animate-pulse" />
          SPACE WEATHER TELEMETRY
        </span>
        <span className="text-[10px] px-2 py-0.5 rounded bg-space-warning/20 text-space-warning border border-space-warning/30 font-bold">
          {weather.storm_rating}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="glass-panel p-2 rounded-lg border border-gray-800">
          <div className="text-[10px] text-gray-400">SOLAR FLUX (F10.7)</div>
          <div className="text-sm font-bold text-space-warning">{weather.solar_flux_f107} sfu</div>
        </div>

        <div className="glass-panel p-2 rounded-lg border border-gray-800">
          <div className="text-[10px] text-gray-400">SOLAR WIND</div>
          <div className="text-sm font-bold text-space-cyan">{weather.solar_wind_speed_kms} km/s</div>
        </div>

        <div className="glass-panel p-2 rounded-lg border border-gray-800">
          <div className="text-[10px] text-gray-400">LEO DRAG IMPACT</div>
          <div className="text-sm font-bold text-space-alert">+{weather.leo_decay_rate_increase_pct}%</div>
        </div>
      </div>

      <div className="text-[11px] text-gray-400 bg-black/40 p-2 rounded-lg border border-gray-800 flex items-center gap-2">
        <Zap className="w-4 h-4 text-space-warning shrink-0" />
        <span>Elevated thermosphere density causing accelerated LEO altitude decay across Starlink shells.</span>
      </div>
    </div>
  );
}
