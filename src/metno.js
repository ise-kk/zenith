// v68: tonight's clouds outside Japan — MET Norway's Locationforecast (CC BY 4.0, credit "MET Norway"),
// through our relay (notify/worker.js /wx), which asks MET with a proper User-Agent and caches the answer.
// Only a place rounded to 0.1° (about 10 km) leaves the device. Numbers are MET's own, shown as they are;
// in Japan the app keeps to JMA's forecast (see jma.js).
const mem = new Map();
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
