// Local "flight dynamics analyst": answers questions from the data computed in the browser.
// Used when the LLM backend is unreachable, so every answer is grounded in live numbers.
import { stateAt, fmtUtc, fmtDur, compass, decayOutlook } from './orbit';
import { kpLabel } from './weather';

const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '—');

export function answer(q, ctx) {
  const s = q.toLowerCase();
  const { sats, conj, weather, selected, passes, observer, now } = ctx;

  // "where is <name>"
  const named = sats.length && (s.match(/where(?:'s| is)\s+(?:the\s+)?(.+?)\??$/) || s.match(/track\s+(.+?)\??$/));
  if (named) {
    const term = named[1].trim();
    const hit = sats.find((x) => x.name.toLowerCase() === term) || sats.find((x) => x.name.toLowerCase().includes(term))
      || (term === 'iss' || term === 'the iss' ? sats.find((x) => x.id === 25544) : null);
    if (hit) {
      const st = stateAt(hit, now);
      if (st) return { text: `**${hit.name}** (NORAD ${hit.id}) is over **${st.lat.toFixed(2)}°, ${st.lon.toFixed(2)}°** at **${st.alt.toFixed(0)} km**, moving at ${st.speed.toFixed(2)} km/s.\n- Orbit: ${hit.el.perigee.toFixed(0)} × ${hit.el.apogee.toFixed(0)} km, ${hit.el.i.toFixed(1)}° inclination, ${hit.el.period.toFixed(1)} min period.\n- Select it to see its ground track and passes over your location.`, select: hit.id };
    }
    return { text: `I couldn't find "${term}" in the loaded catalog (${sats.length.toLocaleString()} objects). Try loading more groups.` };
  }

  if (/risk|conjunction|close approach|collision|closest|danger/.test(s)) {
    if (!conj?.results) return { text: 'No close-approach screening has run yet. Open **Conjunctions** and press **Screen** to propagate the catalog with SGP4 and look for close approaches.' };
    if (!conj.results.length) return { text: `Screened ${conj.screened.toLocaleString()} objects over ${conj.hours} h: no approaches inside ${conj.threshold} km. Quiet sky.` };
    const c = conj.results[0];
    const dt = (c.tca - now.getTime()) / 1000;
    return {
      text: `**Closest approach:** ${c.a.name} × ${c.b.name}\n- Miss distance **${c.missKm < 1 ? `${(c.missKm * 1000).toFixed(0)} m` : `${c.missKm.toFixed(2)} km`}** at ${fmtUtc(new Date(c.tca))} (${dt > 0 ? `in ${fmtDur(dt)}` : `${fmtDur(-dt)} ago`})\n- Relative speed ${c.vrel.toFixed(2)} km/s at ~${c.altKm.toFixed(0)} km altitude\n- ${conj.results.length} pairs inside ${conj.threshold} km from ${conj.screened.toLocaleString()} objects screened.\n\nThis is a screening result from public TLEs (typical error: ~1 km at epoch, growing daily). Operators would request a high-accuracy conjunction data message before planning any maneuver.`,
      conj: c.key,
    };
  }

  if (/weather|storm|solar|kp|sun|flare|drag/.test(s)) {
    if (!weather?.ok) return { text: 'Space weather data from NOAA SWPC is not loaded yet.' };
    return { text: `**Space weather now (NOAA SWPC):**\n- Planetary Kp **${weather.kpNow?.toFixed(2) ?? '—'}**: ${kpLabel(weather.kpNow)}\n- F10.7 solar flux **${weather.flux ?? '—'} sfu**\n- Solar wind **${weather.speed ?? '—'} km/s**, Bz ${weather.bz ?? '—'} nT\n- NOAA scales: R${weather.scales?.R ?? '—'} / S${weather.scales?.S ?? '—'} / G${weather.scales?.G ?? '—'}\n\nLEO drag outlook ≈ **${weather.drag?.toFixed(2) ?? '—'}×** quiet levels. ${weather.drag > 1.4 ? 'Expect faster decay and larger along-track errors for low satellites.' : 'Atmospheric drag is near normal.'}` };
  }

  if (/pass|see|visible|overhead|above me|look up/.test(s)) {
    if (!observer) return { text: 'Set your location in **Overhead** first, then I can predict passes.' };
    const ahead = (passes ?? []).filter((p) => p.los.getTime() > now.getTime());
    if (selected && ahead.length) {
      const vis = ahead.filter((p) => p.visible);
      const p = vis[0] ?? ahead[0];
      const day = (d) => (d.toISOString().slice(0, 10) === now.toISOString().slice(0, 10) ? '' : `${d.toUTCString().slice(5, 11)}, `);
      return { text: `Next ${vis.length ? 'visible ' : ''}pass of **${selected.name}** over ${observer.name}:\n- Rises ${day(p.aos)}${fmtUtc(p.aos, false)} in the ${compass(p.aosAz)}, peaks at **${p.maxEl.toFixed(0)}°** at ${fmtUtc(p.tca, false)}, sets in the ${compass(p.losAz)}\n- Duration ${fmtDur(p.duration)}. ${p.visible ? 'It will be sunlit against a dark sky: look for a steady moving star.' : p.sunlit ? 'It is sunlit, but the sky will be too bright.' : 'It passes in Earth\'s shadow, so it will not be visible to the eye.'}\n- ${ahead.length} passes above 10° still ahead in the 48 h window, ${vis.length} of them naked-eye visible.` };
    }
    return { text: 'Select a satellite (try the ISS) and I will list its passes over your location.' };
  }

  if (/re-?ent(?:ry|er)|decay|falling|deorbit/.test(s)) {
    const d = sats.map((x) => ({ x, o: decayOutlook(x) })).filter((r) => r.o).sort((a, b) => a.o.days - b.o.days).slice(0, 5);
    if (!d.length) return { text: 'No loaded objects are below ~450 km perigee with a measurable decay rate.' };
    return { text: `**Lowest, fastest-decaying objects** (heuristic from mean-motion decay, ±50%):\n${d.map((r) => `- ${r.x.name}: perigee ${r.x.el.perigee.toFixed(0)} km, ${r.o.days < 1 ? 'under a day' : `~${r.o.days.toFixed(0)} days`}`).join('\n')}` };
  }

  // overview
  const by = (k) => sats.filter((x) => x.kind === k).length;
  const reg = (r) => sats.filter((x) => x.regime === r).length;
  return {
    text: `**Catalog overview** (${sats.length.toLocaleString()} objects loaded, propagated live with SGP4)\n- Payloads ${by('payload').toLocaleString()} · debris ${by('debris').toLocaleString()} · rocket bodies ${by('rocket').toLocaleString()}\n- LEO ${reg('LEO').toLocaleString()} (${pct(reg('LEO'), sats.length)}) · MEO ${reg('MEO')} · GEO ${reg('GEO')} · HEO ${reg('HEO')}\n\nAsk me: *where is the ISS?*, *what's the biggest risk?*, *how's space weather?*, *when can I see it?*, *what's re-entering soon?*`,
  };
}
