// Tileable surface textures, generated in code so the game ships without third-party art.
import * as THREE from 'three';
import { rng, clamp, lerp, smooth } from '../core/util.js';

function noiseTile(n, cells, seed) { // tiling value noise, n x n
  const r = rng(seed), g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r();
  const o = new Float32Array(n * n), s = cells / n;
  for (let y = 0; y < n; y++) { const fy = y * s, y0 = fy | 0, y1 = (y0 + 1) % cells; let ty = fy - y0; ty = ty * ty * (3 - 2 * ty); for (let x = 0; x < n; x++) { const fx = x * s, x0 = fx | 0, x1 = (x0 + 1) % cells; let tx = fx - x0; tx = tx * tx * (3 - 2 * tx); o[y * n + x] = lerp(lerp(g[y0 * cells + x0], g[y0 * cells + x1], tx), lerp(g[y1 * cells + x0], g[y1 * cells + x1], tx), ty); } }
  return o;
}
function fbm(n, cells, oct, seed, gain = 0.5) { const o = new Float32Array(n * n); let a = 1, t = 0; for (let k = 0; k < oct && cells <= n; k++) { const l = noiseTile(n, cells, seed + k * 71); for (let i = 0; i < o.length; i++) o[i] += l[i] * a; t += a; a *= gain; cells *= 2; } for (let i = 0; i < o.length; i++) o[i] /= t; return o; }
function data(arr, n, srgb) { const t = new THREE.DataTexture(arr, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
// fn(i,x,y) -> [r,g,b (0..1 srgb), height, roughness]
function surface(n, bump, fn) {
  const c = new Uint8Array(n * n * 4), h = new Float32Array(n * n), nr = new Uint8Array(n * n * 4);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const v = fn(i, x, y); c[i * 4] = clamp(v[0]) * 255; c[i * 4 + 1] = clamp(v[1]) * 255; c[i * 4 + 2] = clamp(v[2]) * 255; c[i * 4 + 3] = 255; h[i] = v[3]; nr[i * 4 + 2] = clamp(v[4]) * 255; }
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const dx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]; const nx = -dx * bump, ny = -dy * bump, l = 1 / Math.hypot(nx, ny, 1); nr[i * 4] = (nx * l * 0.5 + 0.5) * 255; nr[i * 4 + 1] = (ny * l * 0.5 + 0.5) * 255; nr[i * 4 + 3] = clamp(h[i]) * 255; }
  return { map: data(c, n, true), nor: data(nr, n, false) };
}
export function makeTextures() {
  const T = {}, n = 512;
  { const a = fbm(n, 4, 6, 1), b = fbm(n, 8, 5, 2), c = fbm(n, 16, 5, 3), d = fbm(n, 64, 3, 4), o = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { o[i * 4] = clamp((a[i] - 0.5) * 1.9 + 0.5) * 255; o[i * 4 + 1] = clamp((b[i] - 0.5) * 1.9 + 0.5) * 255; o[i * 4 + 2] = clamp((c[i] - 0.5) * 1.8 + 0.5) * 255; o[i * 4 + 3] = clamp((d[i] - 0.5) * 1.8 + 0.5) * 255; } T.noise = data(o, n, false); }
  { const f = fbm(n, 128, 3, 11, 0.8), l = fbm(n, 6, 4, 12), r = rng(5), sp = new Float32Array(n * n); for (let k = 0; k < 9000; k++) sp[(r() * n * n) | 0] = r(); // asphalt: dark binder, pale stone chips
    T.asphalt = surface(n, 2.2, i => { const s = sp[i] > 0.35 ? 0.10 : 0, v = 0.235 + (f[i] - 0.5) * 0.17 + (l[i] - 0.5) * 0.06 + s; return [v * 1.02, v, v * 0.97, f[i] * 0.8 + s * 2, 0.93 - (l[i] - 0.5) * 0.2]; }); }
  { const f = fbm(n, 64, 4, 21, 0.7), l = fbm(n, 5, 4, 22), cx = 4, cy = 8, r = rng(9), tone = Array.from({ length: 64 }, () => r()); // 2 m of running-bond stone pavers
    T.paver = surface(n, 3.2, (i, x, y) => { const row = (y / n * cy) | 0, fx = (x / n * cx + (row & 1) * 0.5) % cx, col = fx | 0, u = fx - col, v = y / n * cy - row, e = Math.min(Math.min(u, 1 - u) * n / cx, Math.min(v, 1 - v) * n / cy), j = smooth(1, 4, e), t = tone[(row * cx + col) % 64], red = t > 0.93 ? 1 : 0; const b = 0.56 + (t - 0.5) * 0.12 + (f[i] - 0.5) * 0.14 + (l[i] - 0.5) * 0.1; const k = lerp(0.42, 1, j); return [b * k * lerp(1.0, 1.06, red), b * k * lerp(0.965, 0.8, red), b * k * lerp(0.9, 0.7, red), j * 0.5 + f[i] * 0.22 + t * 0.08, lerp(0.95, 0.72, j)]; }); }
  { const f = fbm(n, 128, 3, 31, 0.9), l = fbm(n, 8, 4, 32); T.grass = surface(n, 5, i => { const v = f[i], d = l[i]; return [lerp(0.20, 0.40, v) + (d - 0.5) * 0.2, lerp(0.27, 0.45, v) + (d - 0.5) * 0.08, lerp(0.10, 0.19, v), v, 0.97]; }); }
  { const f = fbm(n, 32, 5, 41, 0.65), l = fbm(n, 5, 4, 42); T.dirt = surface(n, 2.4, i => { const v = 0.5 + (f[i] - 0.5) * 0.24 + (l[i] - 0.5) * 0.18; return [v * 1.04, v * 0.93, v * 0.79, f[i], 0.95]; }); }
  { const f = fbm(n, 48, 4, 51, 0.6), l = fbm(n, 4, 5, 52); T.plaster = surface(n, 1.3, i => { const v = 0.9 + (f[i] - 0.5) * 0.1 + (l[i] - 0.5) * 0.12; return [v, v, v, f[i], 0.88]; }); }
  { const f = fbm(n, 8, 5, 61, 0.7), b = fbm(n, 64, 3, 62); T.bark = surface(n, 4, (i, x, y) => { const s = Math.abs(Math.sin(x / n * Math.PI * 16 + f[i] * 7)); const v = 0.26 + s * 0.14 + (b[i] - 0.5) * 0.12; return [v * 1.1, v * 0.95, v * 0.78, s * 0.8 + b[i] * 0.3, 0.95]; }); }
  T.leaf = leafCard(3, 0.42, '#3f5a26', '#6f8a3a'); T.leafDark = leafCard(8, 0.3, '#2c4720', '#4f6d2c');
  return T;
}
function leafCard(seed, size, c1, c2) { // alpha card with a spray of leaves
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rng(seed), A = new THREE.Color(c1), B = new THREE.Color(c2), C = new THREE.Color();
  g.translate(n / 2, n / 2); g.strokeStyle = '#4a3a26'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { const a = r() * 6.28; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * n * 0.4, Math.sin(a) * n * 0.4); g.stroke(); }
  for (let k = 0; k < 520; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * n * 0.42, L = n * size * (0.075 + r() * 0.06), w = L * (0.3 + r() * 0.15); C.copy(A).lerp(B, r()).multiplyScalar(0.75 + r() * 0.5); g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(a + (r() - 0.5) * 2); g.fillStyle = '#' + C.getHexString(); g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -w * 1.6, L, 0); g.quadraticCurveTo(0, w * 1.6, -L, 0); g.fill(); g.strokeStyle = 'rgba(210,220,150,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore(); }
  // bleed leaf colour into the transparent area so mipmaps do not get dark fringes
  const im = g.getImageData(0, 0, n, n), d = im.data, av = A.clone().lerp(B, 0.4); for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 20) { d[i] = av.r * 255; d[i + 1] = av.g * 255; d[i + 2] = av.b * 255; }
  const t = data(new Uint8Array(d.buffer.slice(0)), n, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
