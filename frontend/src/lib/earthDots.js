// Dot-matrix Earth: Fibonacci-sphere points kept where a land mask (Natural Earth 110m) is filled.
import { feature } from 'topojson-client';
import land from 'world-atlas/land-110m.json';

let cached = null;

export function landDots(count = 26000) {
  if (cached) return cached;
  const W = 1440, H = 720;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000';
  const geo = feature(land, land.objects.land);
  const proj = ([lon, lat]) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];
  g.beginPath();
  for (const f of geo.features) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) for (const ring of poly) {
      ring.forEach((pt, k) => { const [x, y] = proj(pt); if (k) g.lineTo(x, y); else g.moveTo(x, y); });
      g.closePath();
    }
  }
  g.fill('evenodd');
  const mask = g.getImageData(0, 0, W, H).data;

  const pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const x = Math.cos(th) * r, z = Math.sin(th) * r;
    // scene coords: y = north, x = lon 0, -z = lon 90E
    const lat = Math.asin(y) * 180 / Math.PI;
    const lon = Math.atan2(-z, x) * 180 / Math.PI;
    const px = Math.min(W - 1, Math.floor(((lon + 180) / 360) * W));
    const py = Math.min(H - 1, Math.floor(((90 - lat) / 180) * H));
    if (mask[(py * W + px) * 4 + 3] > 0) pts.push(x * 1.001, y * 1.001, z * 1.001);
  }
  cached = new Float32Array(pts);
  return cached;
}

/** Land outline paths for the 2D map (equirectangular SVG path string generator). */
export function landPaths(W, H) {
  const geo = feature(land, land.objects.land);
  const proj = ([lon, lat]) => `${(((lon + 180) / 360) * W).toFixed(1)},${(((90 - lat) / 180) * H).toFixed(1)}`;
  let d = '';
  for (const f of geo.features) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) for (const ring of poly) d += `M${ring.map(proj).join('L')}Z`;
  }
  return d;
}
