import React, { useState } from 'react';
import { HelpCircle, X, Info } from 'lucide-react';

export default function ExplainTooltip({ term = "BSTAR", title = "", content = "" }) {
  const [open, setOpen] = useState(false);

  const explanations = {
    BSTAR: {
      title: "What is BSTAR Drag Coefficient?",
      content: "BSTAR represents an estimated ballistic drag coefficient used by SGP4 to model atmospheric drag on satellite orbits. An unusual increase indicates thermosphere heating or orbital altitude decay."
    },
    RAAN: {
      title: "What is Right Ascension of Ascending Node (RAAN)?",
      content: "RAAN (Ω) is the angle measured eastward along the equator from the Vernal Equinox to the point where the satellite crosses the equator moving northward. It defines the orientation of the orbital plane in 3D space."
    },
    TCA: {
      title: "What is Time of Closest Approach (TCA)?",
      content: "TCA is the exact predicted timestamp when two orbital objects reach their minimum 3D Euclidean distance separation. It defines the peak risk encounter window."
    },
    SGP4: {
      title: "What is SGP4 Orbit Propagation?",
      content: "Simplified General Perturbations 4 (SGP4) is an analytical physics model created by NORAD/Space Force to compute satellite position and velocity vectors over time using Two-Line Element (TLE) GP data."
    }
  };

  const info = explanations[term] || { title: title || term, content: content || "Orbital telemetry metric." };

  return (
    <span className="inline-flex items-center ml-1">
      <button
        onClick={() => setOpen(!open)}
        className="text-gray-500 hover:text-space-cyan transition-all cursor-pointer"
        title="Explain Metric"
      >
        <HelpCircle className="w-3 h-3" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel p-4 rounded-xl max-w-sm border border-space-cyan shadow-2xl font-mono text-xs space-y-2 relative animate-in fade-in">
            <div className="flex items-center justify-between text-space-cyan font-bold border-b border-gray-800 pb-1.5">
              <span className="flex items-center gap-1.5">
                <Info className="w-4 h-4" />
                {info.title}
              </span>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-gray-300 leading-relaxed">{info.content}</p>
          </div>
        </div>
      )}
    </span>
  );
}
