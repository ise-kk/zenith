// 使い方: node tools/pack-data.js data.raw.js data.js   （元の data.js → 小さく書き直した data.js）
// 中身は変えない：書き出したあと読み込み直し、元と全部の数値が一致することを確かめる（一致しなければエラーで止まる）。
// 星座・天の川の座標列を「前の点との差」で記録し、読み込み時に元へ戻す。アプリ側（app.js）は変更不要。
const fs = require('fs'), zlib = require('zlib'), assert = require('assert');
const src = process.argv[2];
global.window = {}; eval(fs.readFileSync(src, 'utf8')); const D = window.ZENITH_DATA;
const dec = n => { const s = String(n); if (/e/i.test(s)) throw new Error('exp ' + s); const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; };
const isPt = p => Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number';
function pack(v) {
  if (!Array.isArray(v)) { if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = pack(v[k]); return o; } return v; }
  if (v.length >= 3 && v.every(isPt)) {
    let d = 0; for (const p of v) d = Math.max(d, dec(p[0]), dec(p[1]));
    const m = 10 ** d, out = [d]; let pa = 0, pb = 0;
    for (const p of v) { const a = Math.round(p[0] * m), b = Math.round(p[1] * m); out.push(a - pa, b - pb); pa = a; pb = b; }
    return { '~': out };
  }
  return v.map(pack);
}
const P = pack(D);
const json = JSON.stringify(P);
const decoder = `(function(){function u(v){if(Array.isArray(v))return v.map(u);if(v&&typeof v==="object"){var t=v["~"];if(t){var m=Math.pow(10,t[0]),o=[],a=0,b=0;for(var i=1;i<t.length;i+=2){a+=t[i];b+=t[i+1];o.push([a/m,b/m])}return o}var r={};for(var k in v)r[k]=u(v[k]);return r}return v}`;
const out = `window.ZENITH_DATA=${decoder}return u(${json})})();\n`;
fs.writeFileSync(process.argv[3], out);
global.window = {}; eval(fs.readFileSync(process.argv[3], 'utf8'));
function eq(a,b,p){ if(Array.isArray(a)){assert(Array.isArray(b)&&a.length===b.length,p);a.forEach((x,i)=>eq(x,b[i],p+'['+i+']'));} else if(a&&typeof a==='object'){const ka=Object.keys(a),kb=Object.keys(b);assert.deepStrictEqual(ka,kb,p);ka.forEach(k=>eq(a[k],b[k],p+'.'+k));} else assert(a===b,p+' '+a+' vs '+b); }
eq(window.ZENITH_DATA, D, 'D');
assert.strictEqual(JSON.stringify(window.ZENITH_DATA), JSON.stringify(D));
console.log('raw', fs.statSync(src).size, '->', fs.statSync(process.argv[3]).size, ' gz', zlib.gzipSync(fs.readFileSync(src), { level: 9 }).length, '->', zlib.gzipSync(fs.readFileSync(process.argv[3]), { level: 9 }).length);
