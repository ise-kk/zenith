// What tonight's notification says (v64). Nationwide: one message for all of Japan, worded so it does not
// depend on the reader's town (no local clock times except for eclipses, whose times are the same everywhere).
// Reference point for "can it be seen" checks: Tokyo. Times are Japan time.
import { almanac, nextEclipses } from '../src/almanac.js';
import { A } from '../src/sky.js';

const JP = { lat: 35.68, lon: 139.77 };
const DAY = 864e5, HOUR = 3600e3;
const jst = (d) => new Date(d.getTime() + 9 * HOUR);
const hmJ = (d) => { const x = jst(d); return `${x.getUTCHours()}:${String(x.getUTCMinutes()).padStart(2, '0')}`; };
const PLANET_JA = { Mercury: '水星', Venus: '金星', Mars: '火星', Jupiter: '木星', Saturn: '土星' };
const DIR = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
const dir8 = (az) => DIR[Math.round(((az % 360) + 360) % 360 / 45) % 8];
// part of the night, from Japan time
const part = (d) => { const h = jst(d).getUTCHours(); return h >= 17 && h < 22 ? '宵' : h >= 22 || h < 2 ? '夜半' : '明け方'; };
const LUNAR = { penumbral: null, partial: '部分月食', total: '皆既月食' };
const SOLAR = { partial: '部分日食', annular: '金環日食', total: '皆既日食' };

// evening = 17:00 JST of the day the message goes out (a Date)
export async function tonight(evening) {
  const from = evening, to = new Date(evening.getTime() + 16 * HOUR); // 17:00 → 09:00
  // 17:00 Japan time of the calendar day that contains ms
  const at17 = (ms) => { const x = jst(new Date(ms)); return new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate(), 17 - 9)); };
  const ev = await almanac(from, 1, JP, 4.5, at17);
  const out = [];

  for (const e of ev) {
    if (e.t < from || e.t > to) continue;
    if (e.kind === 'shower' && e.rate >= 5) {
      out.push({ topic: 'shower', text: `${e.shower.ja}の極大。${part(e.t)}がいちばんの見ごろで、${e.moonUp ? '月明かりがあります' : '月明かりはありません'}。` });
    }
    if (e.kind === 'moonPlanet' && e.sep <= 3) {
      out.push({ topic: 'close', text: `${part(e.t)}の${dir8(e.az)}の空で、月と${PLANET_JA[e.planet.en] || e.planet.ja}が近づきます。` });
    }
    if (e.kind === 'planets' && e.sep <= 1.5 && !e.after) {
      out.push({ topic: 'close', text: `${part(e.t)}の${dir8(e.az)}の空で、${PLANET_JA[e.a.en]}と${PLANET_JA[e.b.en]}が大接近（間隔 約${e.sep < 1 ? e.sep.toFixed(1) : e.sep.toFixed(0)}°）。` });
    }
  }

  // eclipses: a lunar eclipse tonight, or a solar eclipse tomorrow in the daytime (seen from Japan)
  const E = nextEclipses(new Date(from.getTime() - 2 * HOUR), JP, 1.1);
  if (E.lunar && LUNAR[E.lunar.kind] && E.lunar.t >= from && E.lunar.t <= to) {
    out.push({ topic: 'eclipse', text: `今夜は${LUNAR[E.lunar.kind]}。${hmJ(E.lunar.t)}ごろ最大（日本中ほぼ同じ時刻）。` });
  }
  if (E.solar && E.solar.t > to && E.solar.t <= new Date(to.getTime() + 12 * HOUR) && E.solar.obscuration >= 0.1) {
    out.push({ topic: 'eclipse', text: `あすの昼は${SOLAR[E.solar.kind] || '日食'}（東京で${hmJ(E.solar.t)}ごろ最大・場所で時刻と欠け方が変わります）。太陽は日食グラスで。` });
  }
  return out;
}

// one message per subscriber: only the topics they chose, at most once a day
export function messageFor(items, topics) {
  const mine = items.filter((x) => topics.includes(x.topic));
  if (!mine.length) return null;
  return { title: '今夜の空', body: mine.map((x) => x.text).join('\n'), tag: 'zenith-tonight', url: './#highlights' };
}

export { A };
