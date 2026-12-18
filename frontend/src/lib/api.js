// Optional OrbitMind FastAPI backend (AI Mission Director with the LLM cascade).
// The app works fully without it; when reachable, its LLM answers are used.
// Set VITE_API_BASE (e.g. https://orbitmind-api.example.com) for a remote backend.
// In dev, Vite proxies /api to http://localhost:8000.

const BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

async function asJson(res) {
  const ct = res.headers.get('content-type') ?? '';
  if (!res.ok || !ct.includes('application/json')) throw new Error('backend unavailable');
  return res.json();
}

export async function backendHealth() {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch(`${BASE}/api/space-weather`, { signal: ctl.signal });
    clearTimeout(t);
    await asJson(r);
    return true;
  } catch { return false; }
}

export async function askDirector(query, provider = 'groq') {
  const r = await fetch(`${BASE}/api/director/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, provider }),
  });
  return asJson(r); // { answer, provider_used, confidence_score }
}
