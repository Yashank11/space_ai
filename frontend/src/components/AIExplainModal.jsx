import React, { useState, useEffect } from 'react';
import { X, Cpu, ShieldAlert, Sparkles, CheckCircle2, ChevronRight, BarChart3, FileText } from 'lucide-react';

// Lightweight Markdown Formatter for Mission Control AI Briefings
const FormattedMarkdown = ({ text }) => {
  if (!text) return null;

  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-xs font-mono leading-relaxed text-gray-200">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        // Headers ### or ####
        if (trimmed.startswith('### ') || trimmed.startswith('#### ')) {
          const headerText = trimmed.replace(/^#+\s*/, '').replace(/\*\*/g, '');
          return (
            <h4 key={idx} className="text-sm font-bold text-space-cyan font-heading pt-2 border-b border-gray-800 pb-1 uppercase tracking-wider flex items-center gap-1.5">
              <ChevronRight className="w-3.5 h-3.5 text-space-cyan" />
              {headerText}
            </h4>
          );
        }

        // Alert / Quote block >
        if (trimmed.startswith('>')) {
          const quoteText = trimmed.replace(/^>\s*/, '');
          return (
            <div key={idx} className="glass-panel-warning p-2.5 rounded-lg border border-space-warning/40 text-space-warning my-2">
              {renderInlineBold(quoteText)}
            </div>
          );
        }

        // Bullet list item - or *
        if (trimmed.startswith('- ') || trimmed.startswith('* ')) {
          const listText = trimmed.replace(/^[-*]\s*/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-space-cyan font-bold">•</span>
              <div className="flex-1">{renderInlineBold(listText)}</div>
            </div>
          );
        }

        // Numbered list item
        if (/^\d+\.\s/.test(trimmed)) {
          const listText = trimmed.replace(/^\d+\.\s*/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-space-warning font-bold">1.</span>
              <div className="flex-1">{renderInlineBold(listText)}</div>
            </div>
          );
        }

        // Standard line
        return (
          <p key={idx} className="text-gray-300">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
};

// Inline helper for **bold** text parsing
const renderInlineBold = (str) => {
  const parts = str.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="text-white font-bold bg-space-cyan/10 px-1 rounded border border-space-cyan/20">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
};

export default function AIExplainModal({
  conjunction = null,
  onClose = () => {}
}) {
  const [provider, setProvider] = useState('groq');
  const [explanation, setExplanation] = useState('');
  const [providerUsed, setProviderUsed] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchAIExplanation = async (selectedProvider) => {
    if (!conjunction) return;
    setLoading(true);
    try {
      const resp = await fetch('/api/explain-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conjunction_id: conjunction.id,
          provider: selectedProvider
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        setExplanation(data.ai_explanation);
        setProviderUsed(data.provider_used);
      } else {
        setExplanation('Failed to retrieve AI explanation from server.');
      }
    } catch (e) {
      console.error(e);
      setExplanation('Network connection error while fetching AI briefing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (conjunction) {
      fetchAIExplanation(provider);
    }
  }, [conjunction]);

  const handleProviderChange = (e) => {
    const p = e.target.value;
    setProvider(p);
    fetchAIExplanation(p);
  };

  if (!conjunction) return null;

  const contributors = conjunction.risk_contributors || {
    closest_approach: 91,
    relative_velocity: 78,
    trajectory_uncertainty: 68,
    time_to_encounter: 86
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-3xl max-h-[92vh] rounded-2xl border border-space-alert/50 shadow-[0_0_60px_rgba(255,46,99,0.3)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 border-b border-space-border flex items-center justify-between bg-space-alert/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-space-alert text-white shadow-[0_0_15px_#FF2E63]">
              <Cpu className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white font-heading tracking-wide">
                AI CONJUNCTION INTELLIGENCE BRIEFING
              </h2>
              <p className="text-xs text-space-alert font-mono font-semibold">
                EVENT: {conjunction.object_a.name} ╳ {conjunction.object_b.name}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Container (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 font-mono text-xs custom-scrollbar">
          {/* Provider Selection Bar */}
          <div className="glass-panel p-3 rounded-xl border border-space-border flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-space-cyan font-bold">
              <Sparkles className="w-4 h-4" />
              <span>LLM INTELLIGENCE MODEL</span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={provider}
                onChange={handleProviderChange}
                className="bg-space-bg border border-space-border text-white text-xs rounded-lg px-3 py-1.5 font-mono focus:border-space-cyan outline-none cursor-pointer"
              >
                <option value="groq">Groq (Llama 3.3 70B)</option>
                <option value="gemini">Gemini (Gemini 2.5 Flash Lite)</option>
                <option value="mistral">Mistral (Mistral Small)</option>
                <option value="openrouter">OpenRouter (Multi-Model)</option>
              </select>

              {providerUsed && (
                <span className="text-[10px] text-space-success bg-space-success/10 px-2.5 py-1 rounded border border-space-success/30 font-bold uppercase">
                  ACTIVE: {providerUsed}
                </span>
              )}
            </div>
          </div>

          {/* Risk Factors Breakdown */}
          <div className="glass-panel p-4 rounded-xl border border-space-border space-y-3">
            <div className="flex items-center justify-between text-space-warning font-bold text-xs">
              <span className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                SHAP RISK CONTRIBUTOR ANALYSIS
              </span>
              <span>TOTAL RISK: {(conjunction.risk_score * 100).toFixed(0)}%</span>
            </div>

            <div className="space-y-2 text-gray-300">
              <div>
                <div className="flex justify-between mb-1 text-[11px]">
                  <span>Closest Approach Proximity ({conjunction.min_distance_m}m / {conjunction.min_distance_km}km)</span>
                  <span className="text-space-alert font-bold">{contributors.closest_approach}%</span>
                </div>
                <div className="w-full bg-gray-900 rounded-full h-2">
                  <div
                    className="bg-space-alert h-2 rounded-full shadow-[0_0_8px_#FF2E63]"
                    style={{ width: `${contributors.closest_approach}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1 text-[11px]">
                  <span>Relative Encounter Speed ({conjunction.relative_velocity_kms} km/s)</span>
                  <span className="text-space-warning font-bold">{contributors.relative_velocity}%</span>
                </div>
                <div className="w-full bg-gray-900 rounded-full h-2">
                  <div
                    className="bg-space-warning h-2 rounded-full"
                    style={{ width: `${contributors.relative_velocity}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1 text-[11px]">
                  <span>Trajectory Covariance Uncertainty</span>
                  <span className="text-space-cyan font-bold">{contributors.trajectory_uncertainty}%</span>
                </div>
                <div className="w-full bg-gray-900 rounded-full h-2">
                  <div
                    className="bg-space-cyan h-2 rounded-full"
                    style={{ width: `${contributors.trajectory_uncertainty}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* AI Narrative Briefing Box */}
          <div className="glass-panel-alert p-5 rounded-xl space-y-3 border border-space-alert/40 shadow-inner">
            <div className="flex items-center justify-between border-b border-space-alert/30 pb-2">
              <div className="flex items-center gap-2 text-white font-heading font-bold text-sm">
                <ShieldAlert className="w-4 h-4 text-space-alert" />
                <span>TACTICAL MISSION CONTROL INTELLIGENCE ADVISORY</span>
              </div>
              <span className="text-[10px] text-gray-400 flex items-center gap-1 font-mono">
                <FileText className="w-3 h-3 text-space-cyan" /> UNTRUNCATED FULL REPORT
              </span>
            </div>

            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-space-cyan">
                <Cpu className="w-8 h-8 animate-spin" />
                <span className="font-mono text-xs">Generating neural intelligence briefing via {provider.toUpperCase()}...</span>
              </div>
            ) : (
              <div className="bg-black/60 p-4 rounded-xl border border-gray-800/80 max-h-[420px] overflow-y-auto">
                <FormattedMarkdown text={explanation} />
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-space-border flex justify-end bg-space-bg/80 shrink-0">
          <button
            onClick={onClose}
            className="glass-panel hover:bg-space-cyan/20 px-6 py-2.5 rounded-xl border border-space-cyan/50 text-space-cyan font-bold transition-all text-xs cursor-pointer shadow-[0_0_15px_rgba(0,240,255,0.2)]"
          >
            DISMISS BRIEFING
          </button>
        </div>
      </div>
    </div>
  );
}
