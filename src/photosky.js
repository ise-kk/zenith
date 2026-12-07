// Photo sky (v53): the ESO/S. Brunier Milky Way panorama (CC BY 4.0) drawn behind the sky in Point (かざす), off by
// default (その他 → 表示). Not on the home map: on its small disc the photo's stars were tiny next to the drawn ones. sky-photo.jpg is the panorama redrawn in J2000 equatorial coordinates with its
// turn and distortion taken out (tools/photo-sky/: stars < 5 mag match the catalogue to 2.6′ median, 4.5′ for 90 %).
// It is fetched only when the setting is turned on. WebGL2 draws it: for each screen pixel, the sky direction →
// J2000 RA/Dec (Astronomy Engine's horizon → EQJ rotation, so precession is included) → a point in the photo.
import * as A from 'astronomy-engine';

const KEY = 'zenith.photosky';
let on = (() => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } })();
let gl = null, cv = null, prog = null, tex = null, ready = false, loading = false, failed = false, onReady = null;
const U = {};

export const photoSupported = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
export const photoOn = () => on && ready;
export const photoWanted = () => on;
export const photoState = () => (failed ? 'failed' : on && !ready ? 'loading' : on ? 'on' : 'off');
export function setPhoto(v, cb) {
  on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { }
  if (on) load(cb);
}
export function whenReady(cb) { onReady = cb; if (on) load(cb); }

const VS = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D tex; uniform mat3 hor2eq; uniform int mode; uniform vec2 size; uniform float dpr;
uniform vec3 disc; uniform vec3 camV, camR, camU; uniform float focal; uniform float alpha;
out vec4 o;
const float PI = 3.14159265358979;
void main() {
  vec2 q = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr; // CSS px, y down
  vec3 enu;
  if (mode == 0) { // home map: stereographic, zenith at the centre, east on the left (app.js proj)
    vec2 d = disc.xy - q; float r = length(d) / disc.z; if (r > 1.0) discard;
    float alt = PI / 2.0 - 2.0 * atan(r), az = atan(d.x, d.y);
    enu = vec3(cos(alt) * sin(az), cos(alt) * cos(az), sin(alt));
  } else { // Point: the camera ray (ar.js screenDir)
    enu = normalize(camV + (q.x - size.x / 2.0) / focal * camR - (q.y - size.y / 2.0) / focal * camU);
  }
  float alt = asin(clamp(enu.z, -1.0, 1.0));
  float k = smoothstep(-0.005, 0.03, alt); if (k <= 0.0) discard; // nothing below the horizon
  vec3 eq = hor2eq * vec3(enu.y, -enu.x, enu.z); // Astronomy Engine horizon frame: x north, y west, z zenith
  float ra = atan(eq.y, eq.x), dec = asin(clamp(eq.z, -1.0, 1.0));
  float u = ra / (2.0 * PI); float v = 0.5 - dec / PI;
  // no seam where RA wraps: use whichever of u, u+0.5 changes smoothly between neighbouring pixels
  float u1 = fract(u), u2 = fract(u + 0.5) - 0.5;
  float uu = fwidth(u1) <= fwidth(u2) + 1e-6 ? u1 : u2;
  vec3 c = texture(tex, vec2(uu, v)).rgb;
  o = vec4(c * alpha * k, alpha * k);
}`;

function load(cb) {
  if (ready) { if (cb) cb(); return; }
  if (cb) onReady = cb;
  if (loading || failed) return;
  loading = true;
  const img = new Image();
  img.onload = () => { try { init(img); ready = true; if (onReady) onReady(); } catch (e) { failed = true; } loading = false; };
  img.onerror = () => { loading = false; failed = true; if (onReady) onReady(); };
  img.src = 'sky-photo.jpg';
}
function init(img) {
  cv = document.createElement('canvas');
  gl = cv.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) throw new Error('webgl2');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['tex', 'hor2eq', 'mode', 'size', 'dpr', 'disc', 'camV', 'camR', 'camU', 'focal', 'alpha']) U[n] = gl.getUniformLocation(prog, n);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}
function frame(W, H, dpr, d, obs) {
  const w = Math.round(W * dpr), h = Math.round(H * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const rot = A.Rotation_HOR_EQJ(d, new A.Observer(obs.lat, obs.lon, 0)).rot;
  gl.uniformMatrix3fv(U.hor2eq, false, [rot[0][0], rot[0][1], rot[0][2], rot[1][0], rot[1][1], rot[1][2], rot[2][0], rot[2][1], rot[2][2]]);
  gl.uniform2f(U.size, W, H); gl.uniform1f(U.dpr, dpr); gl.uniform1i(U.tex, 0);
}
// alpha: 0..1 (fades out in twilight). Returns the canvas to draw with drawImage, or null.
export function renderHome(W, H, dpr, CX, CY, R, d, obs, alpha) {
  if (!photoOn() || alpha <= 0) return null;
  frame(W, H, dpr, d, obs);
  gl.uniform1i(U.mode, 0); gl.uniform3f(U.disc, CX, CY, R); gl.uniform1f(U.alpha, alpha);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return cv;
}
export function renderPoint(W, H, dpr, cam, focal, d, obs, alpha) {
  if (!photoOn() || alpha <= 0) return null;
  frame(W, H, dpr, d, obs);
  gl.uniform1i(U.mode, 1); gl.uniform3fv(U.camV, cam.v); gl.uniform3fv(U.camR, cam.r); gl.uniform3fv(U.camU, cam.u);
  gl.uniform1f(U.focal, focal); gl.uniform1f(U.alpha, alpha);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return cv;
}
// how much of the photo to show: none in daylight, all once the Sun is 16° down (it is a dark-sky long exposure)
export const photoAlpha = (sunAlt) => Math.max(0, Math.min(1, (-sunAlt - 6) / 10));
