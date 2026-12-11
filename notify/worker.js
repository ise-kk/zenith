// Zenith notifications (v64) — Cloudflare Workers, free plan.
//   GET  /vapid          the public key the browser subscribes with
//   POST /sub            { sub, topics }  save (or update) a subscription
//   POST /unsub          { endpoint }     forget it
//   cron 08:30 UTC       (17:30 Japan time) send tonight's message to those whose topics match
// Stored (KV "SUBS"): one key per subscription, the subscription itself in the key's metadata
// (so one list() reads everything). Nothing else about the reader is kept: no place, no IP.
// The VAPID key pair is made here on first use and never leaves this Worker.
import { newVapid, send } from './webpush.js';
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

function today17() { const now = new Date(Date.now() + 9 * 3600e3); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 8)); }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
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
