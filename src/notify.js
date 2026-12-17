// v64: nationwide notifications (meteor-shower peaks, eclipses, close approaches), opt-in per kind.
// The browser makes a push address; only that address and the chosen kinds go to our relay
// (Cloudflare Workers). No place, no name. Sent once a day at most, around 17:30 Japan time.
import { t } from './i18n.js';

export const NOTIFY_URL = 'https://zenith-notify.zenith-sky.workers.dev'; // the relay (notify/); empty = the section stays hidden
const TOPICS = ['shower', 'eclipse', 'close'];
const KEY = 'zenith.notify';

const b64 = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(s + '='.repeat((4 - s.length % 4) % 4)), (c) => c.charCodeAt(0)); };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const save = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { } };

export function createNotify({ $ }) {
  // a relay can be tried on a local copy: http://localhost:…/?ntf=<relay url>
  const url = NOTIFY_URL || (location.hostname === 'localhost' ? new URLSearchParams(location.search).get('ntf') || '' : '');
  const root = $('ntf'), note = $('ntf-note');
  if (!root) return null;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let on = load(), busy = false;

  function state() {
    if (!url) return 'off';
    if (ios && !standalone) return 'ios';
    if (!supported) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return 'ok';
  }
  function render(msg) {
    const s = state();
    root.querySelectorAll('[data-ntf]').forEach((b) => {
      const k = b.dataset.ntf, v = on.includes(k) && s === 'ok';
      b.setAttribute('aria-pressed', String(v));
      b.querySelector('small').textContent = t(v ? 'ntfOn' : 'ntfOff');
      b.disabled = s !== 'ok' || busy;
    });
    const tb = root.querySelector('[data-ntftest]');
    if (tb) { tb.closest('li').hidden = !(s === 'ok' && on.length); tb.disabled = busy; }
    const n = msg || (s === 'ios' ? t('ntfIos') : s === 'unsupported' ? t('ntfNo') : s === 'denied' ? t('ntfDenied') : t('ntfNote'));
    note.textContent = n;
  }

  async function subscription() {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { key } = await (await fetch(url + '/vapid')).json();
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    }
    return sub;
  }
  async function toggle(k) {
    if (busy || state() !== 'ok') return;
    const next = on.includes(k) ? on.filter((x) => x !== k) : [...on, k];
    busy = true; render();
    try {
      if (next.length && Notification.permission !== 'granted') {
        const p = await Notification.requestPermission();
        if (p !== 'granted') { busy = false; render(); return; }
      }
      const reg = await navigator.serviceWorker.ready;
      if (!next.length) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) { await fetch(url + '/unsub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => { }); await sub.unsubscribe(); }
      } else {
        const sub = await subscription();
        const r = await fetch(url + '/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON(), topics: next }) });
        if (!r.ok) throw new Error('relay');
        const j = await r.json().catch(() => ({}));
        if (j.hello != null && !(j.hello >= 200 && j.hello < 300)) { on = next; save(on); busy = false; render(t('ntfSendFail', String(j.hello))); return; } // v70
      }
      on = next; save(on); busy = false; render();
    } catch (e) { busy = false; render(t('ntfFail')); }
  }
  // v70: send one test message to this phone, and say plainly if the push service refused it
  async function test() {
    if (busy || state() !== 'ok' || !on.length) return;
    busy = true; render(t('ntfTesting'));
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      const post = (path, body) => fetch(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
      if (!sub) sub = await subscription();
      let j = await post('/test', { sub: sub.toJSON(), lang: document.documentElement.lang });
      if (j.registered === false || j.status === 404 || j.status === 410) { // the relay lost it, or the address expired: register again
        if (j.status === 404 || j.status === 410) { await sub.unsubscribe().catch(() => { }); sub = await subscription(); }
        const r = await post('/sub', { sub: sub.toJSON(), topics: on });
        j = { ok: r.hello >= 200 && r.hello < 300, status: r.hello, again: true };
      }
      busy = false;
      let why = j.reason || ''; try { why = JSON.parse(why).reason || why; } catch (e) { }
      render(j.wait ? t('ntfWait') : j.ok ? t('ntfSent') : t('ntfSendFail', [j.status, why].filter(Boolean).join(' ')));
    } catch (e) { busy = false; render(t('ntfFail')); }
  }
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-ntf]'); if (b) toggle(b.dataset.ntf); if (e.target.closest('[data-ntftest]')) test(); });
  if (url) root.closest('.ntf-wrap')?.removeAttribute('hidden');
  render();
  return { render };
}

export { TOPICS };
