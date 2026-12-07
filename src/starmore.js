// v52: catalogue data for every star in data.js (stars-more.json, built by tools/mk-stars-more.py from HYG v4.1).
// It is fetched only when the search opens or a faint (unnamed) star is tapped, so opening the app costs nothing more.
// Faint stars get a designation (Bayer → Flamsteed → HR → HIP → HD), spectral type, distance and luminosity.
let MORE = null, loading = null;
const DATA = () => window.ZENITH_DATA;

export const moreReady = () => !!MORE;
export function loadMore() {
  if (MORE) return Promise.resolve(MORE);
  if (!loading) loading = fetch('stars-more.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => { MORE = j; dupes(); return j; }).catch(e => { loading = null; throw e; });
  return loading;
}
// double stars listed twice (61 Cyg A and B) share a designation: the brighter gets A, the next B …
let SUFFIX = {};
function dupes() {
  const by = {}, D0 = DATA();
  for (let i = 0; i < D0.stars.length; i++) { if (D0.info[i]) continue; const d = base(i); if (d) (by[d] = by[d] || []).push(i); }
  SUFFIX = {};
  for (const list of Object.values(by)) if (list.length > 1) list.sort((a, b) => D0.stars[a][2] - D0.stars[b][2]).forEach((i, k) => { SUFFIX[i] = ' ' + String.fromCharCode(65 + k); });
}
const conId = (i) => { const c = DATA().cons[DATA().stars[i][4]]; return c ? c.id : ''; };
// "α CMa" style name for a star without one in data.js
export function designation(i) { const d = base(i); return d ? d + (SUFFIX[i] || '') : ''; }
function base(i) {
  if (!MORE) return '';
  const b = MORE.b[i], f = MORE.f[i], con = conId(i);
  if (b) return `${b} ${con}`;
  if (f) return `${f} ${con}`;
  if (MORE.hr[i]) return `HR ${MORE.hr[i]}`;
  if (MORE.hip[i]) return `HIP ${MORE.hip[i]}`;
  if (MORE.hd[i]) return `HD ${MORE.hd[i]}`;
  return '';
}
// the same shape as DATA.info: [designation, Japanese name, spectrum, light years, luminosity (Sun = 1)]
export function moreInfo(i) {
  if (!MORE || DATA().info[i]) return null;
  const ly = MORE.ly[i] || 0, m = DATA().stars[i][2];
  const lum = ly ? Math.pow(10, 0.4 * (4.83 - (m - 5 * Math.log10(ly / 3.26156 / 10)))) : 0;
  return [designation(i), '', MORE.s[i] || '', ly, lum >= 10 ? Math.round(lum) : Math.round(lum * 10) / 10];
}
// v52: well-known things too faint to draw — nearby stars (with proper motion) and deep-sky objects beyond Messier
export const extraStars = () => (MORE && MORE.n) || [];
export const extraDeep = () => (MORE && MORE.x) || []; // [id, ja, type, mag, ra, dec, con index, en, size′, search keys] — the Messier shape plus en
// position of a nearby star at date d (J2000 degrees, moved by its proper motion)
export function xstarAt(n, d) {
  const yr = (d.getTime() - Date.UTC(2000, 0, 1, 12)) / 31557600000, dec = n[3] + n[5] / 3.6e6 * yr;
  return [n[2] + n[4] / 3.6e6 * yr / Math.cos(n[3] * Math.PI / 180), dec];
}
export const properEn = (i) => (MORE && MORE.p[i]) || '';
// catalogue numbers shown on the card and used as search keys
export function catalogue(i) {
  if (!MORE) return [];
  const out = [], f = MORE.f[i];
  if (f) out.push(`${f} ${conId(i)}`);
  if (MORE.hr[i]) out.push(`HR ${MORE.hr[i]}`);
  if (MORE.hip[i]) out.push(`HIP ${MORE.hip[i]}`);
  if (MORE.hd[i]) out.push(`HD ${MORE.hd[i]}`);
  return out;
}
