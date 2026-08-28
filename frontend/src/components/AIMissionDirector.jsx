import React, { useState } from 'react';
import { Cpu, Send, Sparkles, UserCheck, ShieldAlert, Zap, MessageSquare, Bot } from 'lucide-react';

export default function AIMissionDirector({
  onRunSimulation = () => {}
}) {
  const [provider, setProvider] = useState('groq');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([
    {
      role: 'director',
      text: "### 📡 MISSION DIRECTOR ONLINE\nI am tracking 28,431 orbital objects. Elevating tracking cadence on **STARLINK-1007 ╳ STARLINK-30184** (0.62 km separation). Ask me any tactical question or request a maneuver simulation."
    }
  ]);

  const presetQuestions = [
    "What is the most dangerous object right now?",
    "Show me all anomalies involving Starlink satellites.",
    "Why is the STARLINK-1007 conjunction critical?",
    "Simulate collision avoidance maneuver"
  ];

  const handleSend = async (textToSend) => {
    const q = textToSend || query;
    if (!q.trim() || loading) return;

    const userMsg = { role: 'user', text: q };
    setChatHistory((prev) => [...prev, userMsg]);
    if (!textToSend) setQuery('');
    setLoading(true);

    try {
      const resp = await fetch('/api/director/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, provider })
      });
      if (resp.ok) {
        const data = await resp.json();
        setChatHistory((prev) => [...prev, { role: 'director', text: data.answer, confidence: data.confidence_score }]);
      } else {
        setChatHistory((prev) => [...prev, { role: 'director', text: "Error communicating with AI Mission Director." }]);
      }
    } catch (e) {
      console.error(e);
      setChatHistory((prev) => [...prev, { role: 'director', text: "Network error contacting Mission Director." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel w-full h-full rounded-xl border border-space-border flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-3.5 border-b border-space-border flex items-center justify-between bg-space-bg/60">
        <div className="flex items-center gap-2 text-space-cyan font-heading font-bold text-sm tracking-wider">
          <Bot className="w-5 h-5 text-space-cyan animate-pulse" />
          <span>AI MISSION DIRECTOR</span>
        </div>

        {/* Model Switcher */}
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          className="bg-black/60 border border-space-border text-gray-300 text-xs rounded-lg px-2.5 py-1 font-mono outline-none cursor-pointer hover:border-space-cyan"
        >
          <option value="groq">Groq (Llama 3.3 70B)</option>
          <option value="gemini">Gemini (2.5 Flash Lite)</option>
          <option value="mistral">Mistral Small</option>
          <option value="openrouter">OpenRouter Multi-Model</option>
        </select>
      </div>

      {/* Chat Messages Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs">
        {chatHistory.map((msg, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-xl max-w-[90%] border ${
              msg.role === 'user'
                ? 'bg-space-cyan/10 border-space-cyan/40 text-space-cyan ml-auto font-semibold'
                : 'glass-panel-alert border-space-alert/30 text-gray-200 mr-auto'
            }`}
          >
            {msg.role === 'director' && (
              <div className="flex items-center justify-between border-b border-gray-800 pb-1.5 mb-2 text-[10px] text-space-alert font-bold">
                <span className="flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  FLIGHT DIRECTOR ADVISORY
                </span>
                {msg.confidence && <span>CONFIDENCE: {msg.confidence}%</span>}
              </div>
            )}
            <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-space-cyan text-xs font-mono p-2">
            <Cpu className="w-4 h-4 animate-spin" />
            <span>Analyzing orbital telemetry...</span>
          </div>
        )}
      </div>

      {/* Preset Prompt Chips */}
      <div className="p-2 border-t border-gray-800/80 flex flex-wrap gap-1.5 bg-black/40">
        {presetQuestions.map((pq, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(pq)}
            className="text-[10px] font-mono px-2 py-1 rounded bg-space-bg hover:bg-space-cyan/20 border border-space-border text-gray-400 hover:text-space-cyan transition-all text-left truncate max-w-[200px]"
          >
            ⚡ {pq}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <div className="p-3 border-t border-space-border flex items-center gap-2 bg-space-bg/60">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask Mission Director a question..."
          className="flex-1 bg-black/50 border border-space-border text-white text-xs rounded-lg px-3 py-2 font-mono outline-none focus:border-space-cyan"
        />
        <button
          onClick={() => handleSend()}
          disabled={loading}
          className="glass-panel hover:bg-space-cyan/20 p-2 rounded-lg border border-space-cyan/40 text-space-cyan transition-all cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
