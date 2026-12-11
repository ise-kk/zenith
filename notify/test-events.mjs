import { tonight, messageFor } from './events.js';
const start = Date.UTC(2026, 11, 1, 8); // 17:00 JST
for (let i = 0; i < 400; i++) {
  const ev = new Date(start + i * 864e5);
  const items = await tonight(ev);
  if (items.length) console.log(new Date(ev.getTime()+9*3600e3).toISOString().slice(0,10), items.map(x=>`[${x.topic}] ${x.text}`).join(' / '));
}
