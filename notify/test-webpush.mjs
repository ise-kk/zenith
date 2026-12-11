import { encrypt, newVapid, _test } from './webpush.js';
const { b64u, unb64u, vapidHeader } = _test;
const asPub = unb64u('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
const jwk = { kty: 'EC', crv: 'P-256', d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', x: b64u(asPub.slice(1, 33)), y: b64u(asPub.slice(33)), ext: true };
const priv = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const pub = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, true, []);
const out = await encrypt('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', unb64u('DGv6ra1nlYgDCS1FRnbzlw'), { privateKey: priv, publicKey: pub });
const want = 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN';
console.log('RFC8291 vector:', b64u(out) === want ? 'OK' : 'MISMATCH\n' + b64u(out));
// VAPID JWT: verify with the public key
const v = await newVapid();
const h = await vapidHeader('https://fcm.googleapis.com/fcm/send/abc', v, 'https://ise-kk.github.io/zenith/');
const tok = h.match(/t=([^,]+)/)[1]; const [a, b, s] = tok.split('.');
const vk = await crypto.subtle.importKey('raw', unb64u(v.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, vk, unb64u(s), new TextEncoder().encode(a + '.' + b));
console.log('VAPID signature:', ok ? 'OK' : 'BAD', JSON.parse(atob(b.replace(/-/g,'+').replace(/_/g,'/'))));
