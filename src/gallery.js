// v63: photo gallery — every object that has a photo (photos.js), tonight's visible ones first.
// Thumbnails (photos/t/, 300px squares) load only when the gallery or the 見ごろ strip is on screen.
import { t, JA, dir8 } from './i18n.js';
import { PHOTOS, photoPage, photoBy } from './photos.js';
import { extraDeep, loadMore, moreReady } from './starmore.js';
import { ASTEROIDS, OUTER } from './minor.js';
import { mtype } from './names.js';

export function createGallery(deps) {
  const { S, A, st, DATA, OI, esc, hm, localAt, localHour, open: openCard, plan } = deps;
  const $ = (id) => document.getElementById(id);
  const box = $('gal'), grid = $('gal-grid'), view = $('gal-view');
  let list = null, listKey = '', cur = -1;

  // PHOTOS key → the object the rest of the app understands
  function objFor(key) {
    if (/^M\d+$/.test(key)) { const m = DATA.messier.find((x) => x[0] === key); return m && { kind: 'messier', m }; }
    const pl = [...S.PLANETS, ...OUTER].find((p) => p.en === key);
    if (pl) return { kind: 'planet', body: pl.body, ja: pl.ja, en: pl.en, dwarf: !!pl.dwarf };
    if (key === 'Moon') return { kind: 'moon', body: A.Body.Moon, ja: '月' };
    if (key === 'ISS') { const sat = st.sats.find((s) => s.id === 25544); return sat && { kind: 'sat', sat }; }
    const a = ASTEROIDS.find((x) => x.en === key); if (a) return { kind: 'minor', id: a.id, a };
    const x = extraDeep().find((m) => m[0] === key); return x && { kind: 'messier', m: x };
  }
  const thumb = (p) => `photos/t/${p.file || p.id}.jpg`;

  // tonight (astronomical dusk → dawn, every 20 min): highest point and when
  function tonightBest(o) {
    if (o.kind === 'sat') return null;
    const now = Date.now();
    const noon = localAt(now - (localHour(new Date(now)) < 12 ? 864e5 : 0), 12);
    const w = S.nightWindow(noon, st.place);
    const d0 = w.astroDusk || w.nauticalDusk || w.sunset, d1 = w.astroDawn || w.nauticalDawn || w.sunrise;
    if (!d0 || !d1) return null;
    let best = null;
    for (let ms = d0.getTime(); ms <= d1.getTime(); ms += 20 * 60e3) {
      const p = OI.posOf(o, new Date(ms));
      if (p && (!best || p.alt > best.alt)) best = { t: ms, alt: p.alt, az: p.az };
    }
    return best;
  }

  function build() {
    const key = `${st.place.lat.toFixed(1)},${st.place.lon.toFixed(1)},${new Date().toDateString()},${moreReady()},${st.sats.length}`;
    if (list && key === listKey) return list;
    const seen = new Set(), out = [];
    for (const [k, p] of Object.entries(PHOTOS)) {
      if (p.todo || seen.has(p.file || p.id)) continue; // one tile per picture (NGC 869/884 share one)
      const o = objFor(k); if (!o) continue;
      seen.add(p.file || p.id);
      const b = tonightBest(o);
      const up = !!b && b.alt >= (o.kind === 'messier' ? 20 : 10);
      out.push({ k, p, o, b, up, name: OI.nameOf(o) });
    }
    // tonight's first: the Moon and planets, then the brightest; the rest keep the catalogue order
    const rank = (e) => e.o.kind === 'moon' ? -30 : e.o.kind === 'planet' ? -20 + (e.o.dwarf ? 15 : 0) : e.o.kind === 'minor' ? 0 : e.o.kind === 'messier' ? (e.o.m[3] ?? 7) : 9;
    out.sort((x, y) => (y.up - x.up) || (x.up ? rank(x) - rank(y) : 0));
    list = out; listKey = key;
    return list;
  }

  const tile = (e, i) => `<button type="button" class="gt" data-gi="${i}"><img src="${thumb(e.p)}" alt="" loading="lazy" decoding="async"><span>${esc(e.name)}</span></button>`;

  function renderGrid() {
    const L = build(), nUp = L.filter((e) => e.up).length;
    let h = '';
    if (nUp) h += `<h3 class="gal-h">${esc(t('galTonight', nUp))}</h3><div class="gal-g">${L.slice(0, nUp).map(tile).join('')}</div>`;
    h += `<h3 class="gal-h">${esc(t(nUp ? 'galOther' : 'galAll2', L.length - nUp))}</h3><div class="gal-g">${L.slice(nUp).map((e, j) => tile(e, j + nUp)).join('')}</div>`;
    grid.innerHTML = h;
  }

  function whenLine(e) {
    if (e.o.kind === 'sat') return t('galSat');
    if (!e.b) return '';
    if (!e.up) return e.b.alt > 0 ? t('galLow', Math.round(e.b.alt)) : t('galDown');
    return t('galBest', hm(new Date(e.b.t)), dir8(e.b.az), Math.round(e.b.alt));
  }

  const kindOf = (o) => o.kind === 'messier' ? mtype(o.m[2]) : o.kind === 'planet' ? t(o.dwarf ? 'kDwarf' : 'kPlanet') : o.kind === 'moon' ? '' : o.kind === 'minor' ? t(o.a.dwarf ? 'kDwarf' : 'kAsteroid') : '';
  function showView(i) {
    const L = build(); const e = L[i]; if (!e) return;
    cur = i; const p = e.p;
    const fov = p.fov ? ' · ' + esc(t('photoFov', Math.round(p.fov[0]), Math.round(p.fov[1]))) : '';
    view.innerHTML = `<div class="gv-top"><button type="button" class="gv-back" data-gback>‹ ${esc(t('galBack'))}</button><span class="gv-n">${i + 1} / ${L.length}</span></div>
      <figure class="gv-fig"><img src="photos/${p.file || p.id}.jpg" alt="${esc(e.name)}" decoding="async"></figure>
      <h2 class="gv-name">${esc(e.name)}</h2>${kindOf(e.o) ? `<p class="gv-kind">${esc(kindOf(e.o))}</p>` : ''}
      <p class="gv-when">${esc(whenLine(e))}</p>
      <div class="gv-acts"><button type="button" data-gmap>${esc(t('galMap'))}</button>${e.o.kind === 'sat' ? '' : `<button type="button" data-gplan>${esc(t('planBtn'))}</button>`}</div>
      <p class="gv-cr"><small>${esc(t('photoBy', photoBy(p)))}${fov}</small><small>${esc(t('phCredit'))}: <a href="${photoPage(p)}" target="_blank" rel="noopener">${esc(p.credit)}</a>${p.src === 'nasa' ? '' : ' (CC BY 4.0)'}</small></p>
      <div class="gv-nav"><button type="button" data-gstep="-1" aria-label="${esc(t('galPrev'))}"${i ? '' : ' disabled'}>‹</button><button type="button" data-gstep="1" aria-label="${esc(t('galNext'))}"${i < L.length - 1 ? '' : ' disabled'}>›</button></div>`;
    view.hidden = false; grid.hidden = true; view.scrollTop = 0;
  }
  function backToGrid() { view.hidden = true; grid.hidden = false; view.innerHTML = ''; const el = grid.querySelector(`[data-gi="${cur}"]`); if (el) el.scrollIntoView({ block: 'center' }); }

  function openGal(i) {
    box.hidden = false; document.body.classList.add('gal-on');
    const go = () => { renderGrid(); if (i != null) showView(i); else { view.hidden = true; grid.hidden = false; grid.scrollTop = 0; } };
    go();
    if (!moreReady()) loadMore().then(() => { list = null; renderStrip(); if (!box.hidden && view.hidden) renderGrid(); }).catch(() => { });
  }
  function closeGal() { box.hidden = true; document.body.classList.remove('gal-on'); view.innerHTML = ''; }

  // 見ごろ: a strip of tonight's photos and the way in
  function renderStrip() {
    const el = $('gal-strip'); if (!el) return;
    const L = build(), up = L.filter((e) => e.up).slice(0, 8);
    const show = up.length >= 3 ? up : L.slice(0, 8);
    el.innerHTML = show.map((e) => tile(e, L.indexOf(e))).join('') + `<button type="button" class="gt gt-all" data-gall><span>${esc(t('galAllN', L.length))}</span></button>`;
    $('gal-sub').textContent = t(up.length >= 3 ? 'galStripSub' : 'galStripAll');
  }

  box.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.gi != null) showView(+b.dataset.gi);
    else if (b.hasAttribute('data-gback')) backToGrid();
    else if (b.hasAttribute('data-gclose')) closeGal();
    else if (b.dataset.gstep) showView(cur + +b.dataset.gstep);
    else if (b.hasAttribute('data-gmap')) { const o = build()[cur].o; closeGal(); openCard(o); }
    else if (b.hasAttribute('data-gplan')) { const o = build()[cur].o; closeGal(); plan(o); }
  });
  $('gal-strip').addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-gall')) openGal(); else if (b.dataset.gi != null) openGal(+b.dataset.gi);
  });
  // swipe between photos in the viewer
  let sx = null;
  view.addEventListener('touchstart', (e) => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  view.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) showView(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
  document.addEventListener('keydown', (e) => { if (box.hidden) return; if (e.key === 'Escape') { if (!view.hidden) backToGrid(); else closeGal(); } if (!view.hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) showView(cur + (e.key === 'ArrowRight' ? 1 : -1)); });

  return { open: openGal, close: closeGal, renderStrip, isOpen: () => !box.hidden };
}
