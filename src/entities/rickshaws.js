// Three-wheelers: the green and yellow CNG auto (measured after the Bajaj RE, 2635 x 1300 x 1700 mm,
// wheelbase 2000) and the battery e-rickshaw (about 2790 x 995 x 1780 mm). +z forward, +x left, metres.
import * as THREE from 'three';
import { Kit, EM } from '../core/kit.js';
import { M, range } from './carBody.js';
import { SPARE } from './stepney.js';
const { PAINT, GLASS, BLACK, RUBBER, CHROME, HEAD, TAIL, AMBER, CLEAR, SEAM } = M, HP = Math.PI / 2, pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
const tube = (k, pts, r, m, hi, seg = 8) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), false, 'catmullrom', 0.15), hi ? Math.max(6, pts.length * 4) : pts.length, r, hi ? seg : 4), m);
const guard = (k, cz, wy, r, a0, a1, w, m, hi) => k.surf(range(a0, a1, hi ? 14 : 5).map(a => [-1, -0.92, -0.5, 0, 0.5, 0.92, 1].map(x => { const q = r - Math.abs(x) ** 4 * 0.035; return [x * w, wy + Math.sin(a) * q, cz + Math.cos(a) * q]; })), m, true);
// block letters, for the CNG mark on the back
const STROKES = { C: [[0, .5, 1, 0], [.5, 1, 0, 1], [.5, 0, 0, 1]], N: [[0, .5, 1, 0], [1, .5, 1, 0], [.5, .5, 1.12, 2]], G: [[0, .5, 1, 0], [.5, 1, 0, 1], [.5, 0, 0, 1], [1, .22, .45, 0], [.75, .42, 0, 3]] };
// skins must face away from the body's centre line, or they shade themselves in stripes
const out = k => { for (let i = 0; i < k.p.length; i += 9) { const cx = (k.p[i] + k.p[i + 3] + k.p[i + 6]) / 3, cy = (k.p[i + 1] + k.p[i + 4] + k.p[i + 7]) / 3, cz = (k.p[i + 2] + k.p[i + 5] + k.p[i + 8]) / 3, az = Math.max(-0.95, Math.min(0.62, cz)), nx = k.n[i], ny = k.n[i + 1], nz = k.n[i + 2]; if (nx * cx + ny * (cy - 0.8) * 0.6 + nz * (cz - az) * 1.5 < 0) { for (let j = 0; j < 9; j++) k.n[i + j] *= -1; for (const A of [k.p, k.n]) for (let j = 3; j < 6; j++) [A[i + j], A[i + j + 3]] = [A[i + j + 3], A[i + j]]; } } return k; };
const word = (k, s, x, y, z, h, m, face) => [...s].forEach((c, i) => { const w = h * 0.52; for (const [px, py, len, d] of STROKES[c]) k.box(d === 1 ? w + 0.010 : d === 3 ? w * 0.5 : 0.011, d === 1 || d === 3 ? 0.012 : h * len, 0.004, { ...m, at: [x + face * (i * h * 0.86 + px * w), y + (py - 0.5) * h, z], rot: [0, 0, d === 2 ? face * 0.46 : 0] }); });

export function auto(hi) {
  const k = new Kit(), g = { color: '#0d6b3c', rough: 0.36, metal: 0.05 }, y = { color: '#e6ad0a', rough: 0.72 }, yd = { color: '#b98a08', rough: 0.8 }, rex = { color: '#231b18', rough: 0.55 }, W = 0.65, n = hi ? 14 : 6;
  // nose: narrow at the wheel, full width at the windscreen, sides swept back to the doorway
  const N = [[0.34, 0.27, 0.92, 0.13], [0.44, 0.38, 0.90, 0.19], [0.58, 0.48, 0.85, 0.235], [0.76, 0.565, 0.77, 0.27], [0.92, 0.605, 0.70, 0.27], [1.02, 0.615, 0.66, 0.255], [1.045, 0.60, 0.64, 0.23]], back = z => [[-1, 0.30], [-1, 0.42]];
  const nose = ([h, w, z0, d], a) => { const t = a * HP; return [pw(Math.sin(t), 0.72) * w, h, z0 + Math.cos(t) * d]; }, A = range(-1, 1, n);
  k.surf(N.map(r => [[-r[1] - 0.012, r[0], 0.34], [-r[1] - 0.008, r[0], r[2] - 0.16], ...A.map(a => nose(r, a)), [r[1] + 0.008, r[0], r[2] - 0.16], [r[1] + 0.012, r[0], 0.34]]), g, true);
  if (hi) { k.surf([[0.605, 0], [0.625, 0]].map(([h]) => A.map(a => { const p = nose([h, 0.506, 0.842, 0.246], a); return p; })), { color: '#e6ad0a', rough: 0.4 }, true); k.surf([[0.875], [0.89]].map(([h]) => A.map(a => nose([h, 0.606, 0.724, 0.276], a))), SEAM, true); }
  // windscreen in a black rubber frame, leaning back to the hood
  const S = [[1.045, 0.60, 0.64, 0.23], [1.075, 0.598, 0.625, 0.228], [1.50, 0.575, 0.43, 0.20], [1.54, 0.57, 0.41, 0.195]]; k.surf(S.map(r => A.map(a => nose(r, a))), (i, j) => i !== 1 || j < 1 || j >= n - 1 ? BLACK : GLASS, true);
  if (hi) k.box(0.008, 0.36, 0.008, { ...BLACK, at: [-0.10, 1.24, 0.795], rot: [-0.42, 0, 0.35] }).cyl(0.018, 0.018, 0.05, { ...BLACK, at: [-0.05, 1.07, 0.885], rot: [HP, 0, 0] }, 8);
  // rear tub and hood follow one rounded outline
  const R = 0.15, zb = -1.30, zd = -0.52, path = []; for (const z of [zd, -0.62, -0.74, -0.80, -0.88, -0.98, -1.08, -1.13]) path.push([W, z]); for (const a of range(0, HP, hi ? 5 : 2)) path.push([W - R + Math.cos(a) * R, zb + R - Math.sin(a) * R]); if (hi) path.push([0.25, zb - 0.008], [0, zb - 0.010]); const half = path.length; for (let i = half - 1 - (hi ? 1 : 0); i >= 0; i--) path.push([-path[i][0], path[i][1]]);
  const arch = z => { const d = Math.abs(z + 0.98); return d < 0.26 ? 0.20 + Math.sqrt(0.0676 - d * d) : 0; }, bow = (h, f) => 1 + (h > 0.4 && h < 0.9 ? 0.012 : 0) - f;
  k.surf([0.31, 0.42, 0.60, 0.80, 0.93, 0.955].map((h, i) => path.map(([x, z]) => [x * bow(h, i === 5 ? 0.02 : 0), Math.max(h, Math.min(arch(z) + i * 0.004, h + 0.3)), z * (i === 0 ? 0.985 : 1)])), g, true);
  k.surf([0.80, 0.828].map(h => path.map(([x, z]) => [x * 1.016, h, z * 1.004])), { color: '#e6ad0a', rough: 0.4 }, true);
  // canvas hood: rear walls, then a roof stretched over hoops
  const roof = z => 1.695 - 0.13 * Math.pow(Math.max(0, -z - 0.75) / 0.55, 2.2) - 0.12 * Math.pow(Math.max(0, z + 0.05) / 0.62, 2); const zs = hi ? [-1.30, -1.27, -1.18, -1.0, -0.8, -0.52, -0.2, 0.1, 0.35, 0.52, 0.60, 0.61] : [-1.30, -1.18, -0.8, -0.2, 0.35, 0.60], X = hi ? range(-1, 1, 16) : range(-1, 1, 6);
  const RX = (z, a) => { const w = z < -1.15 ? W - R + Math.sqrt(Math.max(0, R * R - (z + 1.15) ** 2)) : W, t = a * HP, f = Math.cos(t); return [pw(Math.sin(t), 0.62) * w * 0.985, roof(z) - 0.20 * (1 - Math.pow(Math.max(0, f), 0.62)), z]; };
  k.surf(zs.map(z => X.map(a => RX(z, a))), (i) => hi && i >= 10 ? BLACK : y, false);
  if (hi) for (const z of [-0.86, -0.50, -0.02]) k.surf([z - 0.006, z + 0.006].map(q => X.map(a => { const p = RX(q, a); return [p[0] * 1.004, p[1] + 0.004, p[2]]; })), yd, false);
  k.surf([0.95, 1.15, 1.40, 1.50, 1.56].map((h, i) => path.map(([x, z]) => { const lim = roof(z) - 0.195; return [x * (i > 2 ? 0.985 : 0.995), Math.min(h, Math.abs(x) > 0.5 || z > -1.2 ? lim : h), z + (h - 0.95) * (z < -1.2 ? 0.02 : 0)]; })), y, true);
  k.surf([0, 0.5, 1].map(f => range(0, Math.PI * 2, hi ? 22 : 8).map(a => [pw(Math.cos(a), 0.6) * 0.245 * f, 1.30 + pw(Math.sin(a), 0.7) * 0.085 * f, zb - 0.022])), { color: '#15191b', rough: 0.15 }); if (hi) k.surf([1, 1.12].map(f => range(0, Math.PI * 2, 22).map(a => [pw(Math.cos(a), 0.6) * 0.245 * f, 1.30 + pw(Math.sin(a), 0.7) * 0.085 * f, zb - 0.025])), yd);
  // floor, driver's box, passenger bench
  k.box(1.24, 0.05, 1.75, { ...BLACK, at: [0, 0.325, -0.32] }).box(1.12, 0.36, 0.46, { ...g, color: '#0a4d2c', at: [0, 0.52, -0.86] }).box(1.14, 0.13, 0.50, { ...rex, at: [0, 0.755, -0.84] }).box(1.14, 0.50, 0.12, { ...rex, at: [0, 1.06, -1.16], rot: [-0.16, 0, 0] }).box(0.44, 0.34, 0.30, { ...g, color: '#0a4d2c', at: [0, 0.52, -0.06] }).box(0.52, 0.11, 0.34, { ...rex, at: [0, 0.735, -0.04] }).box(0.50, 0.28, 0.06, { ...rex, at: [0, 0.98, -0.23], rot: [-0.08, 0, 0] });
  for (const s of [1, -1]) k.box(0.035, 0.08, 0.86, { ...g, at: [s * 0.625, 0.34, -0.09] });
  k.box(1.16, 0.035, 0.035, { ...BLACK, at: [0, 0.98, -0.36] }).box(1.16, 0.035, 0.035, { ...BLACK, at: [0, 1.52, -0.50] });
  for (const s of [1, -1]) { k.cyl(0.016, 0.016, 1.20, { ...BLACK, at: [s * 0.615, 0.94, -0.52] }, 6).cyl(0.016, 0.016, 0.66, { ...BLACK, at: [s * 0.60, 0.66, -0.36] }, 6); if (hi) k.box(0.15, 0.12, 0.03, { ...BLACK, at: [s * 0.735, 1.20, 0.70] }).box(0.13, 0.10, 0.004, { ...CHROME, rough: 0.03, at: [s * 0.735, 1.20, 0.683] }).cyl(0.007, 0.007, 0.16, { ...BLACK, at: [s * 0.655, 1.17, 0.67], rot: [0, 0, s * 1.2] }, 6); }
  // steering column, bar, fare meter
  k.cyl(0.022, 0.022, 0.68, { ...BLACK, at: [0, 0.72, 0.62], rot: [-0.42, 0, 0] }, 8); tube(k, [[-0.30, 1.0, 0.40], [-0.16, 1.03, 0.47], [0, 1.02, 0.50], [0.16, 1.03, 0.47], [0.30, 1.0, 0.40]], 0.014, BLACK, hi); if (hi) k.box(0.16, 0.11, 0.09, { color: '#d6d3c8', rough: 0.5, at: [0.34, 1.13, 0.70] }).box(0.12, 0.045, 0.004, { color: '#ff2a12', em: EM.led, at: [0.34, 1.14, 0.652] }).box(0.98, 0.10, 0.16, { ...BLACK, at: [0, 1.0, 0.72] });
  // front wheel, guard and lamp
  guard(k, 1.02, 0.20, 0.245, 0.35, 2.75, 0.082, g, hi); for (const s of [1, -1]) k.box(0.022, 0.05, 0.30, { ...BLACK, at: [s * 0.075, 0.30, 0.94], rot: [0.75, 0, 0] });
  k.add(new THREE.SphereGeometry(0.082, 16, 10), { ...HEAD, scale: [1, 1, 0.42], at: [0, 0.80, 1.045] }); if (hi) k.add(new THREE.TorusGeometry(0.086, 0.011, 8, 24), { ...CHROME, at: [0, 0.80, 1.055] });
  for (const s of [1, -1]) k.add(new THREE.SphereGeometry(1, 12, 8), { ...AMBER, scale: [0.045, 0.028, 0.028], at: [s * 0.44, 0.955, 0.905], rot: [0, s * 0.7, 0] });
  // back end: engine lid with louvres, lamp clusters, bumper tube, CNG mark
  k.box(0.74, 0.30, 0.012, { ...g, color: '#0b5d34', at: [0, 0.60, zb - 0.016] }); if (hi) { for (let i = 0; i < 5; i++) for (const s of [1, -1]) k.box(0.24, 0.014, 0.012, { ...SEAM, at: [s * 0.17, 0.54 + i * 0.032, zb - 0.024] }); word(k, 'CNG', 0.46, 0.885, zb - 0.018, 0.075, { color: '#f4f2ea', rough: 0.6 }, -1); k.cyl(0.03, 0.03, 0.10, { ...CHROME, at: [-0.30, 0.26, zb], rot: [HP, 0, 0] }, 10); }
  for (const s of [1, -1]) k.box(0.075, 0.075, 0.03, { ...TAIL, at: [s * 0.515, 0.66, zb - 0.012] }).box(0.075, 0.05, 0.03, { ...AMBER, at: [s * 0.515, 0.595, zb - 0.012] }).box(0.075, 0.035, 0.03, { ...CLEAR, at: [s * 0.515, 0.55, zb - 0.012] }).box(0.13, 0.16, 0.012, { ...RUBBER, at: [s * 0.56, 0.18, -1.24] });
  tube(k, [[0.60, 0.385, -1.20], [0.52, 0.385, -1.34], [0, 0.385, -1.36], [-0.52, 0.385, -1.34], [-0.60, 0.385, -1.20]], 0.018, BLACK, hi); return out(k);
}

export function erick(hi) {
  const k = new Kit(), p = { ...PAINT }, st = { color: '#c4c8ca', rough: 0.18, metal: 0.9 }, seat = { color: '#7d1624', rough: 0.55 }, dot = { color: '#f0e6d2', rough: 0.6 }, fl = { color: '#4a4d4f', rough: 0.55, metal: 0.4 }, W = 0.47;
  k.box(0.92, 0.045, 1.95, { ...fl, at: [0, 0.345, -0.36] }).box(0.80, 0.10, 2.1, { ...BLACK, at: [0, 0.28, -0.30] });
  // tubs under the two facing benches, pressed steel with a rolled lip
  const tub = (z0, z1, h, r = 0.05) => { const P = []; const c = [[W - r, z1 - r, 0], [W - r, z0 + r, -HP], [-W + r, z0 + r, -2 * HP], [-W + r, z1 - r, -3 * HP]]; for (const [cx, cz, a0] of c) for (const a of range(0, -HP, hi ? 3 : 1)) { const t = a0 + HP + a; P.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); } P.push(P[0]); k.surf([0.37, 0.40, 0.55, 0.57, h - 0.03, h].map((y, i) => P.map(([x, z]) => { const e = i === 2 || i === 3 ? 0.985 : i === 5 ? 1.015 : 1; return [x * e, y, (z - (z0 + z1) / 2) * e + (z0 + z1) / 2]; })), p, false); };
  tub(-0.36, 0.16, 0.72); tub(-1.33, -0.74, 0.72);
  // seats: driver and front passengers share one box, back to back
  const bench = (z, d, w = 0.88) => { k.box(w, 0.09, d, { ...seat, at: [0, 0.765, z] }); if (hi) for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) k.box(0.02, 0.003, 0.02, { ...dot, at: [-0.38 + i * 0.095 + (j ? 0.045 : 0), 0.812, z - d * 0.2 + j * d * 0.4], rot: [0, 0.78, 0] }); };
  bench(0.04, 0.26); bench(-0.25, 0.26); bench(-1.02, 0.44); const rest = (z, h, tilt, w = 0.88) => k.box(w, h, 0.07, { ...seat, at: [0, 0.82 + h / 2, z], rot: [tilt, 0, 0] }); rest(-0.105, 0.36, 0); rest(-1.285, 0.42, -0.12);
  k.box(0.94, 0.46, 0.025, { ...p, at: [0, 1.02, -1.345], rot: [-0.10, 0, 0] });
  for (const s of [1, -1]) { tube(k, [[s * 0.46, 0.74, -1.26], [s * 0.47, 1.0, -1.22], [s * 0.47, 1.03, -1.0], [s * 0.47, 0.98, -0.80], [s * 0.46, 0.74, -0.78]], 0.013, { color: '#e9e9e4', rough: 0.4 }, hi); tube(k, [[s * 0.46, 0.74, -0.33], [s * 0.47, 0.98, -0.31], [s * 0.47, 1.0, -0.12], [s * 0.47, 0.96, 0.08], [s * 0.46, 0.74, 0.12]], 0.013, { color: '#e9e9e4', rough: 0.4 }, hi); }
  // posts and roof
  for (const s of [1, -1]) k.cyl(0.013, 0.013, 1.30, { ...st, at: [s * 0.465, 1.05, -1.33] }, 8).cyl(0.013, 0.013, 1.30, { ...st, at: [s * 0.465, 1.05, -0.42] }, 8).cyl(0.013, 0.013, 0.84, { ...st, at: [s * 0.44, 1.29, 0.605], rot: [-0.10, 0, 0] }, 8).box(0.02, 0.02, 1.95, { ...st, at: [s * 0.465, 1.70, -0.39] });
  const RZ = range(-1.46, 0.74, hi ? 10 : 3), RXs = range(-1, 1, hi ? 12 : 4), rf = (x, z, o) => [x * 0.525, 1.735 + o + 0.045 * (1 - x * x) - 0.03 * Math.pow(Math.abs((z + 0.36) / 1.1), 6) - (Math.abs(x) > 0.96 ? 0.02 : 0), z]; k.surf(RZ.map(z => RXs.map(x => rf(x, z, 0))), p, false).surf(RZ.map(z => RXs.map(x => rf(x * 0.985, z, -0.018))), { color: '#cfcabd', rough: 0.8 }, true);
  // fringe under the roof edge
  if (hi) for (const s of [1, -1]) { const q = range(-1.46, 0.74, 44); k.surf([0, 1].map(v => q.map((z, i) => [s * 0.522, 1.725 - v * (0.05 + 0.028 * Math.abs(Math.sin(i * HP / 2))), z])), { color: '#c9a11a', rough: 0.8 }); }
  // leg shield, steering and forks
  k.surf([[0.37, 0.40, 0.60, 0.05], [0.42, 0.42, 0.64, 0.07], [0.70, 0.40, 0.66, 0.08], [0.90, 0.34, 0.645, 0.07], [0.96, 0.26, 0.63, 0.05]].map(([h, w, z, d]) => range(-1, 1, hi ? 10 : 4).map(a => [Math.sin(a * HP) * w, h, z + Math.cos(a * HP) * d])), p, true);
  k.cyl(0.028, 0.028, 0.30, { ...st, at: [0, 0.92, 0.735], rot: [-0.36, 0, 0] }, 10); for (const s of [1, -1]) { k.cyl(0.021, 0.025, 0.76, { ...st, at: [s * 0.085, 0.60, 0.925], rot: [-0.44, 0, 0] }, 8); tube(k, [[0, 1.06, 0.68], [s * 0.14, 1.10, 0.66], [s * 0.28, 1.08, 0.55], [s * 0.34, 1.07, 0.48]], 0.012, st, hi); k.cyl(0.018, 0.018, 0.11, { ...RUBBER, at: [s * 0.335, 1.07, 0.49], rot: [HP, 0, s * 0.7] }, 8); if (hi) k.cyl(0.006, 0.006, 0.20, { ...st, at: [s * 0.27, 1.18, 0.56], rot: [0, 0, -s * 0.25] }, 5).add(new THREE.SphereGeometry(0.055, 10, 8), { ...BLACK, scale: [1.1, 0.8, 0.25], at: [s * 0.30, 1.29, 0.56] }).add(new THREE.SphereGeometry(0.048, 10, 8), { ...CHROME, rough: 0.03, scale: [1.1, 0.8, 0.15], at: [s * 0.30, 1.29, 0.548] }).add(new THREE.SphereGeometry(0.026, 10, 8), { ...AMBER, at: [s * 0.16, 0.95, 0.80] }).add(new THREE.SphereGeometry(0.022, 8, 6), { ...CHROME, at: [s * 0.09, 0.80, 0.83] }); }
  guard(k, 1.10, 0.235, 0.285, 0.35, 2.75, 0.07, p, hi); k.add(new THREE.SphereGeometry(0.105, 16, 10, 0, 6.3, 0, 1.65), { ...CHROME, at: [0, 0.99, 0.83], rot: [-HP, 0, 0] }).add(new THREE.SphereGeometry(0.095, 16, 10), { ...HEAD, scale: [1, 1, 0.4], at: [0, 0.99, 0.835] }).add(new THREE.TorusGeometry(0.10, 0.010, 8, 22), { ...CHROME, at: [0, 0.99, 0.845] });
  { const [sx, sy, sz] = SPARE, r = 0.046; k.add(new THREE.TorusGeometry(0.188, r, hi ? 10 : 5, hi ? 32 : 12), { ...RUBBER, color: '#141415', at: [sx, sy, sz], rot: [-0.10, 0, 0] }).cyl(0.15, 0.15, 0.05, { ...BLACK, at: [sx, sy, sz], rot: [HP - 0.10, 0, 0] }, hi ? 20 : 8); if (hi) k.box(0.05, 0.05, 0.08, { ...st, at: [sx, sy, sz + 0.055] }); } // the stepney
  // back: lamps, bumper, dealer panel; a windscreen hung from the front posts
  for (const s of [1, -1]) k.box(0.09, 0.06, 0.03, { ...TAIL, at: [s * 0.38, 0.64, -1.345] }).box(0.05, 0.06, 0.03, { ...AMBER, at: [s * 0.30, 0.64, -1.345] }).box(0.10, 0.14, 0.01, { ...RUBBER, at: [s * 0.42, 0.18, -1.24] }); guard(k, -0.92, 0.235, 0.29, 0.2, 2.94, 0.06, BLACK, hi); tube(k, [[0.44, 0.40, -1.32], [0.38, 0.36, -1.42], [-0.38, 0.36, -1.42], [-0.44, 0.40, -1.32]], 0.016, st, hi);
  k.surf([[1.12, 0.635], [1.66, 0.575]].map(([h, z]) => [-1, 0, 1].map(x => [x * 0.42, h, z + 0.012 * (1 - x * x)])), GLASS, true).box(0.88, 0.022, 0.022, { ...st, at: [0, 1.11, 0.635] }); return out(k);
}
