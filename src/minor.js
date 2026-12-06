// Bodies that a telescope or binoculars show but the naked-eye planet list (sky.js PLANETS) leaves out (v51):
// Uranus, Neptune and Pluto (computed by Astronomy Engine) and the four brightest asteroids (two-body orbits below).
// They appear in search, in Point and in cards only — not in the almanac, tonight's highlight, photos or the share image.
import * as A from 'astronomy-engine';

// Osculating elements, heliocentric ecliptic J2000: NASA/JPL Small-Body Database API (full precision), epoch JD 2461200.5
// (2026-06-18 TDB), fetched 2026-12-07. A two-body orbit from these stays within 1′ of JPL Horizons until autumn 2027 and about
// 1.6′ at the end of 2027 (tools/check-minor.mjs); refresh the numbers about once a year (asteroidsFresh() hides them after 2028-06). H, G: the same database.
const EPOCH = 2461200.5;
export const ASTEROIDS = [
  { id: 'ceres', no: 1, ja: 'ケレス', en: 'Ceres', dwarf: true, a: 2.765552595034094, e: 0.07969229514816586, i: 10.58802780183462, om: 80.24862682043221, w: 73.29421453021587, ma: 274.4193463761342, H: 3.34, G: 0.12 },
  { id: 'pallas', no: 2, ja: 'パラス', en: 'Pallas', a: 2.769559010737709, e: 0.2307000995648547, i: 34.93279321851542, om: 172.8866193357694, w: 310.9699161652136, ma: 254.2496521742734, H: 4.12, G: 0.11 },
  { id: 'juno', no: 3, ja: 'ジュノー', en: 'Juno', a: 2.670989527103278, e: 0.2556999836681878, i: 12.98659236598085, om: 169.8115953492418, w: 247.8950743075613, ma: 262.7322944883855, H: 5.19, G: 0.32 },
  { id: 'vesta', no: 4, ja: 'ベスタ', en: 'Vesta', a: 2.361365965127599, e: 0.09020374382834395, i: 7.143925545058711, om: 103.701293265032, w: 151.4686478221564, ma: 81.19015607686903, H: 3.25, G: 0.32 },
];
export const OUTER = [
  { body: A.Body.Uranus, ja: '天王星', en: 'Uranus' },
  { body: A.Body.Neptune, ja: '海王星', en: 'Neptune' },
  { body: A.Body.Pluto, ja: '冥王星', en: 'Pluto', dwarf: true },
];

export const asteroidsFresh = (d) => d.getTime() < Date.UTC(2028, 5, 1); // past this the error grows: hide rather than mislead
const D2R = Math.PI / 180, K = 0.01720209895, EPS = 23.4392911 * D2R, C_AUD = 173.1446326846693; // Gauss constant, obliquity J2000, light speed (au/day)
const jd = (d) => d.getTime() / 864e5 + 2440587.5 + 69.2 / 86400; // TT ≈ UTC + 69 s

// heliocentric position, equatorial J2000 (au), at Julian day t (TT)
function helio(o, t) {
  const n = K / Math.pow(o.a, 1.5);
  let M = (o.ma * D2R + n * (t - EPOCH)) % (2 * Math.PI);
  let E = M; for (let k = 0; k < 12; k++) E -= (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E));
  const xv = o.a * (Math.cos(E) - o.e), yv = o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E);
  const v = Math.atan2(yv, xv), r = Math.hypot(xv, yv);
  const O = o.om * D2R, w = o.w * D2R, i = o.i * D2R, u = v + w;
  const x = r * (Math.cos(O) * Math.cos(u) - Math.sin(O) * Math.sin(u) * Math.cos(i));
  const y = r * (Math.sin(O) * Math.cos(u) + Math.cos(O) * Math.sin(u) * Math.cos(i));
  const z = r * Math.sin(u) * Math.sin(i);
  return [x, y * Math.cos(EPS) - z * Math.sin(EPS), y * Math.sin(EPS) + z * Math.cos(EPS)];
}

// astrometric RA/Dec (degrees, J2000), distances (au) and magnitude of an asteroid at date d
export function asteroidAt(o, d) {
  const t = jd(d), ev = A.HelioVector(A.Body.Earth, d), E = [ev.x, ev.y, ev.z];
  let tau = 0, g, h;
  for (let k = 0; k < 3; k++) { h = helio(o, t - tau); g = [h[0] - E[0], h[1] - E[1], h[2] - E[2]]; tau = Math.hypot(...g) / C_AUD; }
  const delta = Math.hypot(...g), r = Math.hypot(...h), R = Math.hypot(...E);
  const ra = (Math.atan2(g[1], g[0]) / D2R + 360) % 360, dec = Math.asin(g[2] / delta) / D2R;
  // H-G magnitude system (IAU 1985)
  const ph = Math.acos(Math.max(-1, Math.min(1, (r * r + delta * delta - R * R) / (2 * r * delta))));
  const tp = Math.tan(ph / 2), p1 = Math.exp(-3.33 * Math.pow(tp, 0.63)), p2 = Math.exp(-1.87 * Math.pow(tp, 1.22));
  const mag = o.H + 5 * Math.log10(r * delta) - 2.5 * Math.log10((1 - o.G) * p1 + o.G * p2);
  return { ra, dec, delta, r, mag, phase: ph / D2R };
}
