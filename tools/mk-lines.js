// v66: constellation lines = the IAU / Sky & Telescope figures (as published on the IAU site; machine-readable copy:
// Stellarium skycultures/modern_iau/index.json, CC BY-SA 4.0). Stars are matched by Hipparcos number to our catalogue
// (stars-more.json 'hip'), and each line point is the star's own position from data.js.
// Usage: node tools/mk-lines.js <modern_iau index.json> data.js stars-more.json data.raw.js   (then tools/pack-data.js)
const fs = require('fs');
const [iauPath, dataPath, morePath, outPath] = process.argv.slice(2);
global.window = {}; eval(fs.readFileSync(dataPath, 'utf8')); const D = window.ZENITH_DATA;
const M = JSON.parse(fs.readFileSync(morePath, 'utf8'));
const hip2i = new Map(); M.hip.forEach((h, i) => { if (h) hip2i.set(h, i); });
// HIP 55203 (ξ UMa, a close pair) is stored without a Hipparcos number: take our star at its place
const near = (ra, dec) => { let b = -1, bd = 9; D.stars.forEach((s, i) => { const d = Math.hypot((s[0] - ra) * Math.cos(dec * Math.PI / 180), s[1] - dec); if (d < bd) { bd = d; b = i; } }); return bd < 0.05 ? b : -1; };
const EXTRA = { 55203: [169.545, 31.529] };
const iau = JSON.parse(fs.readFileSync(iauPath, 'utf8')).constellations;
const missing = [];
const pt = (h) => { let i = hip2i.get(h); if (i == null && EXTRA[h]) i = near(...EXTRA[h]); if (i == null || i < 0) { missing.push(h); return null; } const s = D.stars[i]; return [s[0], s[1]]; };
for (const c of iau) {
  const id = c.id.split(' ').pop();
  const lines = c.lines.map((ln) => ln.map(pt)).filter((ln) => ln.every(Boolean));
  const mine = D.cons.filter((x) => x.id === id);
  if (!mine.length) throw new Error('no constellation ' + id);
  if (mine.length === 1) mine[0].lines = lines;
  else { // Serpens: head (west, RA < 250°) and tail
    const caput = mine.find((x) => x.lab[0] < 250), cauda = mine.find((x) => x !== caput);
    caput.lines = lines.filter((ln) => ln.every((p) => p[0] < 250));
    cauda.lines = lines.filter((ln) => !ln.every((p) => p[0] < 250));
  }
}
if (missing.length) throw new Error('stars not found: ' + missing.join(' '));
fs.writeFileSync(outPath, 'window.ZENITH_DATA=' + JSON.stringify(D) + ';\n');
console.log('constellations', iau.length);
