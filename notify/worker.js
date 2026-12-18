// Zenith notifications (v64) — Cloudflare Workers, free plan.
//   GET  /vapid          the public key the browser subscribes with
//   POST /sub            { sub, topics }  save (or update) a subscription
//   POST /unsub          { endpoint }     forget it
//   cron 08:30 UTC       (17:30 Japan time) send tonight's message to those whose topics match
// Stored (KV "SUBS"): one key per subscription, the subscription itself in the key's metadata
// (so one list() reads everything). Nothing else about the reader is kept: no place, no IP.
// The VAPID key pair is made here on first use and never leaves this Worker.
import { newVapid, send, sendDetail } from './webpush.js';
import { tonight, messageFor } from './events.js';

const ORIGINS = ['https://ise-kk.github.io'];
const TOPICS = ['shower', 'eclipse', 'close'];
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const SUBJECT = 'https://ise-kk.github.io/zenith/';
const BATCH = 40; // free plan: 50 outgoing requests per invocation

const cors = (req) => {
  const o = req.headers.get('Origin');
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) || /^http:\/\/localhost(:\d+)?$/.test(o || '') ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
};
const json = (req, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });

async function keyOf(endpoint) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)));
  return 's:' + [...h.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function vapid(env) {
  const v = await env.SUBS.get('vapid', 'json');
  if (v) return v;
  const nv = await newVapid();
  await env.SUBS.put('vapid', JSON.stringify(nv));
  return nv;
}
async function token(env) { // for the Worker calling itself to send the next batch
  let t = await env.SUBS.get('selftoken');
  if (!t) { t = crypto.randomUUID(); await env.SUBS.put('selftoken', t); }
  return t;
}

function validSub(s) {
  try {
    if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 600) return false;
    const u = new URL(s.endpoint);
    if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname)) return false;
    return typeof s.keys?.p256dh === 'string' && typeof s.keys?.auth === 'string' && s.keys.p256dh.length < 120 && s.keys.auth.length < 40;
  } catch { return false; }
}

// send tonight's message to one page of subscribers; then hand the rest to a fresh invocation
async function sendPage(env, origin, cursor, items) {
  const v = await vapid(env);
  const page = await env.SUBS.list({ prefix: 's:', cursor, limit: BATCH });
  let sent = 0, gone = 0;
  for (const k of page.keys) {
    const m = k.metadata; if (!m) continue;
    const msg = messageFor(items, m.topics || []);
    if (!msg) continue;
    try {
      const st = await send({ endpoint: m.e, keys: { p256dh: m.p, auth: m.a } }, msg, v, SUBJECT);
      if (st === 404 || st === 410) { await env.SUBS.delete(k.name); gone++; } else if (st < 300) sent++;
    } catch { /* one failure does not stop the rest */ }
  }
  if (!page.list_complete && origin) {
    await fetch(`${origin}/next?c=${encodeURIComponent(page.cursor)}&t=${await token(env)}`, { method: 'POST' });
  }
  return { sent, gone, more: !page.list_complete };
}

// v68: weather outside Japan — MET Norway's Locationforecast passed on as it is (CC BY 4.0, credit MET Norway).
// The app sends a place rounded to 0.1° (about 10 km); answers are cached here until MET's own Expires time
// (at least 30 min), so many readers near one place make one request. Only hourly cloud cover, precipitation and
// MET's symbol for the next 54 hours go back to the app.
const MET_UA = 'ZenithSky/1.0 https://ise-kk.github.io/zenith/';
async function weather(req, url, ctx) {
  const lat = Math.round(Number(url.searchParams.get('lat')) * 10) / 10, lon = Math.round(Number(url.searchParams.get('lon')) * 10) / 10;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return json(req, { ok: false }, 400);
  const key = new Request(`https://cache.zenith/wx/${lat.toFixed(1)}/${lon.toFixed(1)}`);
  const cache = caches.default;
  let hit = await cache.match(key);
  if (!hit) {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(1)}&lon=${lon.toFixed(1)}`, { headers: { 'User-Agent': MET_UA, Accept: 'application/json' } });
    if (!r.ok) return json(req, { ok: false, status: r.status }, 502);
    const d = await r.json();
    const ts = (d.properties?.timeseries || []).slice(0, 54).map((x) => {
      const n1 = x.data?.next_1_hours;
      return [x.time, x.data?.instant?.details?.cloud_area_fraction ?? null, n1?.details?.precipitation_amount ?? null, n1?.summary?.symbol_code || x.data?.next_6_hours?.summary?.symbol_code || null];
    });
    const exp = Date.parse(r.headers.get('Expires') || '') || 0;
    const ttl = Math.max(1800, Math.min(4 * 3600, Math.round((exp - Date.now()) / 1000)));
    hit = new Response(JSON.stringify({ ok: true, updated: d.properties?.meta?.updated_at || null, ts }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}` } });
    ctx.waitUntil(cache.put(key, hit.clone()));
  }
  const body = await hit.text();
  return new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=900', ...cors(req) } });
}

function today17() { const now = new Date(Date.now() + 9 * 3600e3); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 8)); }

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    if (url.pathname === '/wx' && req.method === 'GET') return weather(req, url, ctx);
    if (url.pathname === '/vapid' && req.method === 'GET') return json(req, { key: (await vapid(env)).pub });
    if (url.pathname === '/sub' && req.method === 'POST') {
      if (Number(req.headers.get('Content-Length') || 0) > 2000) return json(req, { ok: false }, 413);
      const b = await req.json().catch(() => null);
      if (!b || !validSub(b.sub)) return json(req, { ok: false }, 400);
      const topics = (Array.isArray(b.topics) ? b.topics : []).filter((x) => TOPICS.includes(x));
      const k = await keyOf(b.sub.endpoint);
      if (!topics.length) { await env.SUBS.delete(k); return json(req, { ok: true, topics }); }
      const had = await env.SUBS.getWithMetadata(k);
      await env.SUBS.put(k, '', { metadata: { e: b.sub.endpoint, p: b.sub.keys.p256dh, a: b.sub.keys.auth, topics } });
      let hello = null;
      if (!had.metadata) { // first time: one message so the reader sees it works
        const names = { shower: '流星群', eclipse: '月食・日食', close: '月と惑星の接近' };
        hello = await send(b.sub, { title: 'お知らせをオンにしました', body: `${topics.map((x) => names[x]).join('・')}の日の夕方5時半ごろにお届けします。`, tag: 'zenith-hello', url: './#more' }, await vapid(env), SUBJECT).catch(() => 0);
      }
      return json(req, { ok: true, topics, hello });
    }
    if (url.pathname === '/test' && req.method === 'POST') { // v70: one test message to this subscription, with the push service's answer
      if (Number(req.headers.get('Content-Length') || 0) > 2000) return json(req, { ok: false }, 413);
      const b = await req.json().catch(() => null);
      if (!b || !validSub(b.sub)) return json(req, { ok: false }, 400);
      const k = await keyOf(b.sub.endpoint);
      const had = await env.SUBS.getWithMetadata(k);
      if (!had.metadata) return json(req, { ok: false, registered: false });
      const lim = 'test:' + k;
      if (await env.SUBS.get(lim)) return json(req, { ok: false, wait: true });
      await env.SUBS.put(lim, '1', { expirationTtl: 60 });
      const ja = b.lang !== 'en';
      const r = await sendDetail(b.sub, { title: ja ? 'テスト通知' : 'Test notification', body: ja ? 'Zenith のお知らせは届いています。' : 'Zenith notifications are reaching you.', tag: 'zenith-test', url: './#more' }, await vapid(env), SUBJECT).catch((e) => ({ status: 0, reason: String(e).slice(0, 160) }));
      if (r.status === 404 || r.status === 410) await env.SUBS.delete(k);
      return json(req, { ok: r.status >= 200 && r.status < 300, ...r });
    }
    if (url.pathname === '/unsub' && req.method === 'POST') {
      const b = await req.json().catch(() => null);
      if (b && typeof b.endpoint === 'string') await env.SUBS.delete(await keyOf(b.endpoint));
      return json(req, { ok: true });
    }
    if (url.pathname === '/next' && req.method === 'POST') { // the Worker itself, continuing a send
      if (url.searchParams.get('t') !== await env.SUBS.get('selftoken')) return new Response('no', { status: 403 });
      const items = await env.SUBS.get('tonight', 'json') || [];
      return Response.json(await sendPage(env, url.origin, url.searchParams.get('c'), items));
    }
    return new Response('Zenith notifications', { status: 404 });
  },
  async scheduled(ev, env, ctx) {
    const day = today17();
    const mark = 'sent:' + day.toISOString().slice(0, 10);
    if (await env.SUBS.get(mark)) return; // once a day, whatever happens
    const items = await tonight(day);
    await env.SUBS.put(mark, '1', { expirationTtl: 3 * 86400 });
    if (!items.length) return;
    await env.SUBS.put('tonight', JSON.stringify(items), { expirationTtl: 86400 });
    ctx.waitUntil(sendPage(env, env.SELF_URL || '', undefined, items));
  },
};
