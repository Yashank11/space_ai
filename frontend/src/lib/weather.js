// Live NOAA SWPC space weather (all endpoints allow browser CORS).
const BASE = 'https://services.swpc.noaa.gov';

async function j(path) {
  const r = await fetch(`${BASE}${path}`);
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

export async function loadSpaceWeather() {
  const [kp, f107, wind, mag, scales] = await Promise.allSettled([
    j('/products/noaa-planetary-k-index.json'),
    j('/json/f107_cm_flux.json'),
    j('/products/summary/solar-wind-speed.json'),
    j('/products/summary/solar-wind-mag-field.json'),
    j('/products/noaa-scales.json'),
  ]);
  const kpSeries = kp.status === 'fulfilled'
    ? kp.value.map((r) => ({ t: Date.parse(`${r.time_tag}Z`), kp: Number(r.Kp) })).filter((r) => Number.isFinite(r.kp)).slice(-24)
    : [];
  const flux = f107.status === 'fulfilled' ? Number(f107.value.find((r) => r.flux)?.flux) : null;
  const speed = wind.status === 'fulfilled' ? Number(wind.value[0]?.proton_speed) : null;
  const bz = mag.status === 'fulfilled' ? Number(mag.value[0]?.bz_gsm) : null;
  const bt = mag.status === 'fulfilled' ? Number(mag.value[0]?.bt) : null;
  const now = scales.status === 'fulfilled' ? scales.value['0'] : null;
  const kpNow = kpSeries.at(-1)?.kp ?? null;

  // Thermospheric drag outlook for LEO: hotter sun (F10.7) and storms (Kp) puff up the
  // upper atmosphere. A qualitative index, scaled so quiet conditions ≈ 1.0×.
  const drag = flux && kpNow !== null ? 1 + Math.max(0, (flux - 70) / 160) + Math.max(0, kpNow - 3) * 0.12 : null;

  return {
    kpSeries, kpNow, flux, speed, bz, bt, drag,
    scales: now ? { R: Number(now.R.Scale), S: Number(now.S.Scale), G: Number(now.G.Scale) } : null,
    fetchedAt: Date.now(),
    ok: [kp, f107, wind, mag, scales].some((r) => r.status === 'fulfilled'),
  };
}

export const kpLabel = (kp) => (kp == null ? '—' : kp >= 9 ? 'G5 extreme' : kp >= 8 ? 'G4 severe' : kp >= 7 ? 'G3 strong' : kp >= 6 ? 'G2 moderate' : kp >= 5 ? 'G1 minor' : kp >= 4 ? 'Active' : 'Quiet');
