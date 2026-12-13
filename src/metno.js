// v68: tonight's clouds outside Japan — MET Norway's Locationforecast (CC BY 4.0, credit "MET Norway"),
// through our relay (notify/worker.js /wx), which asks MET with a proper User-Agent and caches the answer.
// Only a place rounded to 0.1° (about 10 km) leaves the device. Numbers are MET's own, shown as they are;
// in Japan the app keeps to JMA's forecast (see jma.js).
const mem = new Map();

// v68: places where MET's forecast is not shown. Mainland China (only the national weather service may issue or
// pass on public forecasts — 气象法 §22, 气象预报发布与传播管理办法) and South Korea (forecasting needs registration —
// 기상산업진흥법 §6). Japan uses JMA (jma.js). Outlines: Natural Earth 1:110m (public domain, via world-atlas, ISC),
// lon,lat to 0.1°, plus boxes for Jeju and Ulleungdo (not in the 1:110m outline); coarse on purpose — near a border the answer can be either side.
const NO_MET = '126.1,33.1 127.0,33.1 127.0,33.6 126.1,33.6|130.8,37.4 131.0,37.4 131.0,37.6 130.8,37.6|126.2,37.7 126.2,37.8 126.7,37.8 127.1,38.3 127.8,38.3 128.2,38.4 128.4,38.6 129.2,37.4 129.5,36.8 129.5,35.6 129.1,35.1 128.2,34.9 127.4,34.5 126.5,34.4 126.4,34.9 126.6,35.7 126.1,36.7 126.9,36.9 126.2,37.7|109.5,18.2 108.7,18.5 108.6,19.4 109.1,19.8 110.2,20.1 110.8,20.1 111.0,19.7 110.6,19.3 110.3,18.7 109.5,18.2|80.3,42.4 80.2,42.9 80.9,43.2 80.0,44.9 81.9,45.3 82.5,45.5 83.2,47.3 85.2,47.0 85.7,47.5 85.8,48.5 86.6,48.5 87.4,49.2 87.8,49.3 88.0,48.6 88.9,48.1 90.3,47.7 91.0,46.9 90.6,45.7 90.9,45.3 92.1,45.1 93.5,45.0 94.7,44.4 95.3,44.2 95.8,43.3 96.3,42.7 97.5,42.7 99.5,42.5 100.8,42.7 101.8,42.5 103.3,41.9 104.5,41.9 105.0,41.6 106.1,42.1 107.7,42.5 109.2,42.5 110.4,42.9 111.1,43.4 111.8,43.7 111.7,44.1 111.3,44.5 111.9,45.1 112.4,45.0 113.5,44.8 114.5,45.3 116.0,45.7 116.7,46.4 117.4,46.7 118.9,46.8 119.7,46.7 119.8,47.0 118.9,47.7 118.1,48.1 117.3,47.7 116.3,47.9 115.7,47.7 115.5,48.1 116.2,49.1 116.7,49.9 117.9,49.5 119.3,50.1 119.3,50.6 120.2,51.6 120.7,52.0 120.7,52.5 120.2,52.8 121.0,53.3 122.2,53.4 123.6,53.5 125.1,53.2 125.9,52.8 126.6,51.8 126.9,51.4 127.3,50.7 127.7,49.8 129.4,49.4 130.6,48.7 131.0,47.8 132.5,47.8 133.4,48.2 135.0,48.5 134.5,47.6 134.1,47.2 133.8,46.1 133.1,45.1 131.9,45.3 131.0,45.0 131.3,44.1 131.1,42.9 130.6,42.9 130.6,42.4 130.0,43.0 129.6,42.4 128.1,42.0 128.2,41.5 127.3,41.5 126.9,41.8 126.2,41.1 125.1,40.6 124.3,39.9 122.9,39.6 122.1,39.2 121.1,38.9 121.6,39.4 121.4,39.8 122.2,40.4 121.6,40.9 120.8,40.6 119.6,39.9 119.0,39.3 118.0,39.2 117.5,38.7 118.1,38.1 118.9,37.9 118.9,37.4 119.7,37.2 120.8,37.9 121.7,37.5 122.4,37.5 122.5,36.9 121.1,36.7 120.6,36.1 119.7,35.6 119.2,34.9 120.2,34.4 120.6,33.4 121.2,32.5 121.9,31.7 121.9,30.9 121.3,30.7 121.5,30.1 122.1,29.8 121.9,29.0 121.7,28.2 121.1,28.1 120.4,27.1 119.6,25.7 118.7,24.5 117.3,23.6 115.9,22.8 114.8,22.7 114.2,22.2 113.8,22.5 113.2,22.1 111.8,21.6 110.8,21.4 110.4,20.3 109.9,20.3 109.6,21.0 109.9,21.4 108.5,21.7 108.0,21.6 107.0,21.8 106.6,22.2 106.7,22.8 105.8,23.0 105.3,23.4 104.5,22.8 103.5,22.7 102.7,22.7 102.2,22.5 101.7,22.3 101.8,21.2 101.3,21.2 101.2,21.4 101.1,21.8 100.4,21.6 100.0,21.7 99.2,22.1 99.5,22.9 98.9,23.1 98.7,24.1 97.6,23.9 97.7,25.1 98.7,25.9 98.7,26.7 98.7,27.5 98.2,27.7 97.9,28.3 97.3,28.3 96.2,28.4 96.6,28.8 96.1,29.5 95.4,29.0 94.6,29.3 93.4,28.6 92.5,27.9 91.7,27.8 91.3,28.0 90.7,28.1 90.0,28.3 89.5,28.0 88.8,27.3 88.7,28.1 88.1,27.9 87.0,28.0 85.8,28.2 85.0,28.6 84.2,28.8 83.9,29.3 83.3,29.5 82.3,30.1 81.5,30.4 81.1,30.2 79.7,30.9 78.7,31.5 78.5,32.6 79.2,32.5 79.2,33.0 78.8,33.5 78.9,34.3 77.8,35.5 76.2,35.9 75.9,36.7 75.2,37.1 75.0,37.4 74.8,38.0 74.9,38.4 74.3,38.6 73.9,38.5 73.7,39.4 74.0,39.7 73.8,39.9 74.8,40.4 75.5,40.6 76.5,40.4 76.9,41.1 78.2,41.2 78.5,41.6 80.1,42.1 80.3,42.4';
let noRings = null;
function inRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function metAllowed(lat, lon) {
  if (!noRings) noRings = NO_MET.split('|').map((r) => r.split(' ').map((p) => p.split(',').map(Number)));
  return !noRings.some((ring) => inRing(ring, lon, lat));
}
export async function fetchMet(base, lat, lon) {
  const la = (Math.round(lat * 10) / 10).toFixed(1), lo = (Math.round(lon * 10) / 10).toFixed(1);
  const key = `${la},${lo}`, now = Date.now(), c = mem.get(key);
  if (c && now - c.at < 30 * 60e3) return c.data;
  const r = await fetch(`${base}/wx?lat=${la}&lon=${lo}`);
  if (!r.ok) throw new Error('wx ' + r.status);
  const data = await r.json();
  if (!data.ok) throw new Error('wx');
  mem.set(key, { at: now, data });
  return data;
}

// symbol_code → the same four icons as JMA's (sun / cloud / rain / snow)
export function metCode(sym) {
  if (!sym) return 200;
  if (/snow|sleet/.test(sym)) return 400;
  if (/rain|drizzle|thunder/.test(sym)) return 300;
  if (/clearsky|fair/.test(sym)) return 100;
  return 200;
}

// the hours of one night (from dusk to dawn): [{t, cloud, rain, sym}], or null if MET's forecast does not reach it
export function metNight(data, dusk, dawn) {
  const rows = (data.ts || []).map(([t, cloud, rain, sym]) => ({ t: Date.parse(t), cloud, rain, sym }))
    .filter((r) => r.t >= dusk - 30 * 60e3 && r.t <= dawn && r.cloud != null);
  if (rows.length < 2) return null;
  const syms = {}; for (const r of rows) { const c = metCode(r.sym); syms[c] = (syms[c] || 0) + 1; }
  const code = +Object.entries(syms).sort((a, b) => b[1] - a[1])[0][0];
  return { rows, code, first: Math.round(rows[0].cloud), last: Math.round(rows[rows.length - 1].cloud), rain: rows.some((r) => r.rain > 0) };
}
