// Compares src/minor.js with JPL Horizons (astrometric RA/Dec, geocentre, 0h UTC) for 2026-12-07 … 2027-12-02.
// Reference values fetched from ssd.jpl.nasa.gov/api/horizons.api on 2026-12-07. Run: node tools/check-minor.mjs
import { ASTEROIDS, asteroidAt } from '../src/minor.js';
const REF = {
  ceres: [['2026-12-07', 115.57034, 26.59282, 7.502], ['2027-03-07', 101.94009, 31.95269, 7.962], ['2027-06-05', 129.60408, 26.64821, 8.771], ['2027-09-03', 168.81462, 13.04712, 8.471], ['2027-12-02', 206.04331, -2.09502, 8.805]],
  vesta: [['2026-12-07', 15.03020, -3.28363, 7.446], ['2027-03-07', 35.77705, 9.42209, 8.455], ['2027-06-05', 73.43331, 20.05567, 8.201], ['2027-09-03', 113.76671, 20.75819, 8.484], ['2027-12-02', 140.54620, 17.46302, 7.565]],
  pallas: [['2026-12-07', 13.14548, -21.52993, 9.036], ['2027-03-07', 35.12006, -11.22782, 9.408], ['2027-06-05', 77.57061, -1.36101, 9.080], ['2027-09-03', 126.00267, -4.13753, 8.991], ['2027-12-02', 166.36994, -13.81645, 8.697]],
  juno: [['2026-12-07', 314.64123, -13.75169, 10.169], ['2027-03-07', 355.80031, -3.38514, 9.710], ['2027-06-05', 43.60713, 10.35884, 9.653], ['2027-09-03', 93.64602, 11.80441, 9.357], ['2027-12-02', 120.90012, 1.21567, 8.371]],
};
const D = Math.PI / 180;
for (const o of ASTEROIDS) for (const [day, ra, dec, mag] of REF[o.id]) {
  const p = asteroidAt(o, new Date(day + 'T00:00:00Z'));
  const c = Math.sin(dec * D) * Math.sin(p.dec * D) + Math.cos(dec * D) * Math.cos(p.dec * D) * Math.cos((ra - p.ra) * D);
  console.log(o.en.padEnd(7), day, 'off', (Math.acos(Math.min(1, c)) / D * 60).toFixed(2) + "'", 'mag', p.mag.toFixed(2), 'JPL', mag);
}
