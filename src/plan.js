// v57: observing & photo planner (in 見ごろ, folded): which nights in the next 30 have a dark, moonless window
// while the chosen thing is up — the Milky Way's centre, a meteor shower's radiant, the Moon rising, or any object.
// Only astronomy is computed here; the weather line (tonight and tomorrow) is JMA's forecast, shown as it is.
import { t, JA } from './i18n.js';

const MW = { ra: 266.42, dec: -29.01 }; // Sgr A* — the bright centre of the Milky Way
const AX0 = 17, AXH = 14; // bar axis: 17:00 → 07:00 local

export function createPlan(deps) {
  const { S, A, st, esc, hm, dir, dayKey, localAt, dayLabel, goTime, objPos, objName, weatherFor, iconSvg } = deps;
  let mode = 'mw', target = null, open = false, cache = new Map(), selKey = null;
  const root = () => document.getElementById('plan-body');

  const moonPos = (d) => S.bodyAltAz(A.Body.Moon, d, st.place);
  const lit = (d) => A.Illumination(A.Body.Moon, d).phase_fraction;
  const fixed = (ra, dec) => (d) => S.horizonMapper(d, st.place)(ra, dec);

  // one night: sample sunset → sunrise every 10 min
  function nightRows(n, pos, minAlt) {
    const rows = [];
    const now = Date.now();
    const eve0 = localAt(now - (localHourOf(now) < 12 ? 864e5 : 0), 12).getTime(); // noon of this evening's day
    for (let i = 0; i < n; i++) {
      const noon = localAt(eve0 + i * 864e5 + 3600e3, 12); // DST-safe: re-anchor to local noon each day
      const w = S.nightWindow(noon, st.place);
      const d0 = w.astroDusk || w.nauticalDusk, d1 = w.astroDawn || w.nauticalDawn;
      const r = { day: noon, w, dark: d0 && d1 ? [d0.getTime(), d1.getTime()] : null, good: [], dk: [], best: null, moonUp: false, lowOnly: false };
      if (r.dark) {
        let segG = null, segD = null, anyUp = false;
        const flush = () => { if (segG) { r.good.push(segG); segG = null; } if (segD) { r.dk.push(segD); segD = null; } };
        for (let ms = r.dark[0]; ms <= r.dark[1] + 1; ms += 10 * 60e3) {
          const d = new Date(Math.min(ms, r.dark[1]));
          const m = moonPos(d), mUp = m.alt > 0 && lit(d) > 0.08;
          if (mUp) r.moonUp = true;
          const p = pos(d), up = p && p.alt >= minAlt;
          if (up) { anyUp = true; if (!r.best || p.alt > r.best.alt) r.best = { t: d.getTime(), alt: p.alt, az: p.az, moon: mUp }; }
          const good = up && !mUp;
          if (good) { if (segD) { r.dk.push(segD); segD = null; } segG = segG || [d.getTime(), d.getTime()]; segG[1] = d.getTime(); }
          else { if (segG) { r.good.push(segG); segG = null; } segD = segD || [d.getTime(), d.getTime()]; segD[1] = d.getTime(); }
        }
        flush();
        r.lowOnly = !anyUp;
      }
      r.moonLit = lit(new Date((r.w.sunset.getTime() + r.w.sunrise.getTime()) / 2));
      rows.push(r);
    }
    return rows;
  }
  function localHourOf(ms) { return +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: deps.TZ }).format(new Date(ms)); }

  // bar position of a time on the fixed 17:00→07:00 axis of its evening
  function pct(ms, day) {
    const a = localAt(day.getTime(), AX0).getTime();
    return Math.max(0, Math.min(100, (ms - a) / (AXH * 3600e3) * 100));
  }
  function bar(r) {
    if (!r.dark) return '<span class="bar"></span>';
    const seg = (s, cls) => { const a = pct(s[0], r.day), b = pct(s[1] + 10 * 60e3, r.day); return `<i class="${cls}" style="left:${a.toFixed(2)}%;width:${Math.max(0.8, b - a).toFixed(2)}%"></i>`; };
    return `<span class="bar">${r.dk.map(s => seg(s, 'dk')).join('')}${r.good.map(s => seg(s, 'mf')).join('')}</span>`;
  }
  function rightText(r) {
    if (!r.dark) return t('planNoDark');
    if (r.good.length) { const g = r.good[0]; const whole = g[0] <= r.dark[0] + 60e3 && r.good[r.good.length - 1][1] >= r.dark[1] - 11 * 60e3; return whole ? t('planAllNight') : hm(new Date(g[0])) + t('planFrom'); }
    return r.lowOnly ? t('planLow') : t('planMoon');
  }
  function axis() { return `<div class="axis"><span></span><span><span>${t('planAx', AX0)}</span><span>${t('planAx', 0)}</span><span>${t('planAx', (AX0 + AXH) % 24)}</span></span><span></span></div>`; }
  const legend = () => `<div class="legend2"><span><i class="lg-mf"></i>${esc(lgText || t(lgKey))}</span><span><i class="lg-dk"></i>${esc(t('planLgDk'))}</span></div>`;

  function seg() {
    const B = [['mw', t('planMw')], ['met', t('planMet')], ['moon', t('planMoonT')], ['obj', target ? objName(target) : t('planOther')]];
    return `<div class="plan-seg" role="tablist">${B.map(([k, l]) => `<button type="button" data-pm="${k}" aria-pressed="${mode === k}">${esc(l)}</button>`).join('')}</div>`;
  }

  function list(rows, extra = () => '', sel = () => false) {
    return legend() + axis() + '<ul class="pl">' + rows.map((r, i) => `<li${sel(r) ? ' class="sel"' : ''}><button type="button" data-pr="${i}"><span class="d">${esc(dayLabel(r.day))}</span>${bar(r)}<span class="r">${esc(extra(r) || rightText(r))}</span></button></li>`).join('') + '</ul>';
  }

  function compute(key, fn) { if (!cache.has(key)) { if (cache.size > 8) cache.delete(cache.keys().next().value); cache.set(key, fn()); } return cache.get(key); }
  const placeKey = () => [st.place.lat, st.place.lon, dayKey(Date.now())].join('|');

  // the next night (from tomorrow, up to ~a year) when the Milky Way's centre is 10° up in a dark sky
  function nextMwNight() {
    const now = Date.now();
    for (let i = 1; i < 380; i += 2) {
      const noon = localAt(now + i * 864e5, 12), w = S.nightWindow(noon, st.place);
      const d0 = w.astroDusk, d1 = w.astroDawn; if (!d0 || !d1) continue;
      for (let ms = d0.getTime(); ms <= d1.getTime(); ms += 20 * 60e3) {
        const p = fixed(MW.ra, MW.dec)(new Date(ms));
        if (p.alt >= 10) return { day: noon, t: ms };
      }
    }
    return null;
  }

  let rowsShown = [], detailIdx = -1, lgKey = 'planLgGood', lgText = '', bestOk = true;
  function render() {
    const el = root(); if (!el || !open) return;
    let html = seg();
    rowsShown = []; lgText = '';
    if (mode === 'mw') {
      const rows = compute('mw|' + placeKey(), () => nightRows(30, fixed(MW.ra, MW.dec), 10));
      if (!rows.some(r => r.best)) {
        // the centre does not rise in a dark sky this month: say when it will, and show the dark, moonless hours
        // (the faint winter Milky Way) — the bars then mean "dark and no Moon"
        const nx = compute('mwnext|' + placeKey(), nextMwNight);
        html += `<p class="plan-note">${esc(t('planMwNone'))}${nx ? `<b>${esc(t('planMwNext', dayLabel(nx.day), localHourOf(nx.t) < 12 ? t('planDawn') : t('planEve')))}</b>` : ''}<br>${esc(t('planMwWinter'))}</p>`;
        rowsShown = compute('dark|' + placeKey(), () => nightRows(30, () => ({ alt: 90, az: 0 }), 0));
        lgKey = 'planLgGood'; bestOk = false;
      } else { rowsShown = rows; lgKey = 'planLgGoodMw'; bestOk = true; }
      html += list(rowsShown);
    } else if (mode === 'met') {
      const peaks = S.showerPeaks(new Date(Date.now() - 2 * 864e5)).filter(p => p.zhr >= 10 && p.peak.getTime() - Date.now() < 120 * 864e5);
      const pk = peaks[0];
      lgKey = 'planLgGoodMet'; bestOk = true;
      if (!pk) html += `<p class="plan-note">${esc(t('planMetNone'))}</p>`;
      else {
        const pms = pk.peak.getTime(), eveMs = pms - (localHourOf(pms) < 12 ? 864e5 : 0), pkKey = dayKey(eveMs);
        const n = Math.min(32, Math.max(3, Math.ceil((eveMs - Date.now()) / 864e5) + 4));
        const all = compute('met|' + pk.code + '|' + placeKey(), () => nightRows(n, fixed(pk.ra, pk.dec), 20));
        const ip = all.findIndex(r => dayKey(r.day.getTime()) === pkKey);
        rowsShown = ip < 0 ? all.slice(-5) : all.slice(Math.max(0, ip - 2), ip + 3);
        html += `<p class="plan-note"><b>${esc(JA ? pk.ja : pk.en)}</b>　${esc(t('planPeak', dayLabel(localAt(eveMs, 12))))}</p>`;
        html += list(rowsShown, (r) => dayKey(r.day.getTime()) === pkKey ? t('planPeakShort') : '', (r) => dayKey(r.day.getTime()) === pkKey);
      }
    } else if (mode === 'moon') {
      const fm = A.SearchMoonPhase(180, A.MakeTime(new Date(Date.now() - 2 * 864e5)), 40).date;
      const fmKey = dayKey(fm.getTime());
      const o = new A.Observer(st.place.lat, st.place.lon, 0);
      const days = [-2, -1, 0, 1, 2].map(k => localAt(fm.getTime() + k * 864e5, 12));
      html += `<p class="plan-note"><b>${esc(t('planFull'))}</b>　${esc(dayLabel(days[2]))}</p><ul class="pl moonl">`;
      rowsShown = days.map(dy => { const r = A.SearchRiseSet(A.Body.Moon, o, +1, A.MakeTime(dy), 1); const tt = r ? r.date : null; return { day: dy, rise: tt, az: tt ? moonPos(tt).az : null, lit: lit(dy) }; });
      html += rowsShown.map((r, i) => `<li${dayKey(r.day.getTime()) === fmKey ? ' class="sel"' : ''}><button type="button" data-pr="${i}"><span class="d">${esc(dayLabel(r.day))}</span><span class="mt">${r.rise ? esc(t('planMoonrise', hm(r.rise), dir(r.az))) : '—'}${dayKey(r.day.getTime()) === fmKey ? ` <b>${esc(t('planFull'))}</b>` : ''}</span></button></li>`).join('') + '</ul>';
      html += `<p class="plan-note small">${esc(t('planMoonTip'))}</p>`;
    } else if (mode === 'obj') {
      if (!target) html += `<p class="plan-note">${esc(t('planPickHint'))}</p>`;
      // v60: choosing again is always possible (before, the tab only opened the finder while nothing was chosen)
      const again = deps.pickOther ? `<button type="button" class="plan-re" data-pick>${esc(t(target ? 'planPickAgain' : 'planPickNow'))}</button>` : '';
      if (!target) html += again;
      else {
        const minAlt = target.kind === 'planet' || target.kind === 'moon' ? 15 : 20;
        const rows = compute('obj|' + objKey(target) + '|' + placeKey(), () => nightRows(30, (d) => objPos(target, d), minAlt));
        rowsShown = rows; lgKey = 'planLgGoodObj'; bestOk = true;
        html += `<p class="plan-note"><b>${esc(objName(target))}</b></p>` + again + list(rows);
      }
    }
    el.innerHTML = html + `<div class="pdet-slot"></div>`;
    el.querySelectorAll('[data-pm]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.pm; if (k === 'obj' && (!target || mode === 'obj')) { mode = 'obj'; render(); deps.pickOther && deps.pickOther(); return; } mode = k; detailIdx = -1; render(); }));
    el.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => deps.pickOther && deps.pickOther()));
    el.querySelectorAll('[data-pr]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.pr; detailIdx = detailIdx === i ? -1 : i; renderDetail(); }));
    renderDetail();
  }
  const objKey = (o) => o.kind + ':' + (o.i ?? o.id ?? (o.m && o.m[0]) ?? (o.n && o.n[1]) ?? (o.sh && o.sh.code) ?? o.ja ?? o.en);

  function renderDetail() {
    const el = root(); if (!el) return;
    const slot = el.querySelector('.pdet-slot'); if (!slot) return;
    el.querySelectorAll('.pl li').forEach((li, i) => li.classList.toggle('open', i === detailIdx));
    const r = rowsShown[detailIdx];
    if (!r) { slot.innerHTML = ''; return; }
    let rows = '', go = null;
    if (mode === 'moon') {
      if (r.rise) { rows += `<span class="k">${esc(t('planKRise'))}</span>${esc(hm(r.rise))} ${esc(dir(r.az))}（${Math.round(r.az)}°）<br>`; go = r.rise.getTime() + 15 * 60e3; }
      rows += `<span class="k">${esc(t('planKLit'))}</span>${Math.round(r.lit * 100)}%<br>`;
    } else {
      if (r.dark) rows += `<span class="k">${esc(t('planKDark'))}</span>${esc(hm(new Date(r.dark[0])))}〜${esc(hm(new Date(r.dark[1])))}<br><span class="k">${esc(t('planKMoon'))}</span>${esc(r.moonUp ? t('planMoonLit', Math.round(r.moonLit * 100)) : t('planNoMoon'))}<br>`;
      else rows += `<span class="k">${esc(t('planKDark'))}</span>${esc(t('planNoDark'))}<br>`;
      if (r.best && bestOk) {
        const lab = mode === 'met' ? t('planKRad') : mode === 'mw' ? t('planKMw') : t('planKBest');
        rows += `<span class="k">${esc(lab)}</span>${esc(t('planBest', hm(new Date(r.best.t)), dir(r.best.az), Math.round(r.best.alt)))}<br>`;
        go = r.best.t;
      } else if (bestOk) rows += `<span class="k">${esc(t('planKBest'))}</span>${esc(t('planLowLong'))}<br>`;
      if (!go && r.dark) go = r.good[0] ? r.good[0][0] : r.dark[0] + 30 * 60e3;
    }
    const wx = weatherFor && weatherFor(r.day);
    if (wx) rows += `<span class="k">${esc(t('planKWx'))}</span><span class="wxi">${iconSvg(wx.code, 16)}</span>${wx.src === 'met' ? esc(t('metShort', Math.abs(wx.first - wx.last) >= 20 ? wx.first + '→' + wx.last : wx.first)) + `<small class="wxsrc">${esc(t('metSrcShort'))}</small>` : esc(wx.p18 != null ? wx.p18 + '%' : wx.text) + `<small class="wxsrc">${esc(t('wxSrcShort'))}</small>`}`;
    slot.innerHTML = `<div class="pdet"><h4>${esc(t('planNight', dayLabel(r.day)))}</h4>${rows}${go ? `<button type="button" class="go">${esc(t('planGo'))} ›</button>` : ''}</div>`;
    const b = slot.querySelector('.go'); if (b) b.addEventListener('click', () => goTime(go));
  }

  return {
    setOpen(v) { open = v; if (v) render(); },
    render() { if (open) render(); },
    target(o) { target = o; mode = 'obj'; detailIdx = -1; if (open) render(); },
    reset() { cache.clear(); if (open) render(); },
  };
}
