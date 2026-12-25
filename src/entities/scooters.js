// The two scooters you see most in Delhi: a Honda Activa 6G (1833 x 697 x 1156 mm, wheelbase 1260) and
// an Ola S1 Pro (1859 x 712 x 1160 mm, wheelbase 1359). Sizes and photo notes are in docs/FINDINGS.md.
// +z is forward, +x is the rider's left, y is height above the road. Metres.
import * as THREE from 'three';
import { Kit, EM } from '../core/kit.js';

const PAINT = { color: '#ffffff', paint: 1, rough: 0.36, metal: 0.18 }, BLACK = { color: '#151618', rough: 0.55 }, SOFT = { color: '#17171a', rough: 0.82 }, MAT = { color: '#1d1e20', rough: 0.95 }, CHROME = { color: '#d5d8da', rough: 0.16, metal: 0.95 }, STEEL = { color: '#9a9fa3', rough: 0.35, metal: 0.8 }, ENG = { color: '#3b3e41', rough: 0.5, metal: 0.55 };
const HEAD = { color: '#b9c3c9', rough: 0.10, metal: 0.8, em: EM.head }, TAIL = { color: '#8f0d10', rough: 0.2, em: EM.tail }, AMBER = { color: '#d86a12', rough: 0.2 };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), V = q => new THREE.Vector3(...q);

const SHAPE = {
  activa: { zf: 0.66, zr: -0.60, rf: 0.233, rr: 0.217,
    body: [[-0.935, 0.02, 0.62, 0.66], [-0.90, 0.085, 0.555, 0.70], [-0.72, 0.145, 0.47, 0.715], [-0.50, 0.165, 0.405, 0.70], [-0.28, 0.155, 0.36, 0.67], [-0.14, 0.130, 0.33, 0.64], [-0.06, 0.105, 0.32, 0.62], [-0.045, 0.01, 0.45, 0.50]],
    seat: [[-0.83, 0.03, 0.72, 0.74], [-0.80, 0.08, 0.695, 0.765], [-0.66, 0.125, 0.685, 0.795], [-0.46, 0.138, 0.675, 0.790], [-0.34, 0.142, 0.665, 0.768], [-0.14, 0.126, 0.65, 0.764], [-0.01, 0.085, 0.64, 0.738], [0.03, 0.02, 0.67, 0.69]],
    apron: [[0.28, 0.395, 0.130], [0.36, 0.425, 0.165], [0.50, 0.475, 0.197], [0.66, 0.492, 0.200], [0.80, 0.470, 0.168], [0.89, 0.435, 0.110], [0.93, 0.415, 0.075]], bow: 0.10,
    cowl: [[0.235, 0.03, 0.965, 0.985], [0.27, 0.10, 0.935, 1.015], [0.36, 0.130, 0.905, 1.045], [0.43, 0.122, 0.885, 1.025], [0.485, 0.082, 0.895, 0.985], [0.505, 0.01, 0.935, 0.95]] },
  ola: { zf: 0.70, zr: -0.655, rf: 0.229, rr: 0.229,
    body: [[-0.915, 0.02, 0.63, 0.66], [-0.88, 0.085, 0.565, 0.715], [-0.70, 0.150, 0.475, 0.738], [-0.50, 0.172, 0.385, 0.735], [-0.30, 0.168, 0.300, 0.715], [-0.15, 0.145, 0.255, 0.69], [-0.06, 0.110, 0.250, 0.66], [-0.045, 0.01, 0.42, 0.48]],
    seat: [[-0.845, 0.03, 0.745, 0.76], [-0.81, 0.085, 0.725, 0.785], [-0.68, 0.128, 0.718, 0.802], [-0.42, 0.145, 0.71, 0.806], [-0.14, 0.132, 0.695, 0.796], [0.0, 0.088, 0.68, 0.768], [0.035, 0.02, 0.705, 0.725]],
    apron: [[0.27, 0.385, 0.120], [0.38, 0.435, 0.150], [0.52, 0.485, 0.168], [0.68, 0.498, 0.160], [0.82, 0.472, 0.130], [0.93, 0.432, 0.092], [0.97, 0.415, 0.070]], bow: 0.115,
    cowl: [[0.225, 0.03, 0.985, 1.005], [0.26, 0.10, 0.96, 1.030], [0.36, 0.132, 0.93, 1.052], [0.45, 0.128, 0.918, 1.045], [0.492, 0.098, 0.930, 1.022], [0.502, 0.01, 0.97, 0.985]] },
};

export function scooter(type) { return hi => {
  const S = SHAPE[type], ola = type === 'ola', k = new Kit(), n = hi ? 16 : 7, p = PAINT;
  const tube = (pts, r, m, seg = 7) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), hi ? 14 : 4, r, hi ? seg : 3), m);
  const loft = (rows, m, sq = 0.72) => k.surf(rows.map(([z, w, y0, y1]) => range(0, 1, n).map(t => { const a = t * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(s) * Math.pow(Math.abs(s), sq) * w, (y0 + y1) / 2 + Math.sign(c) * Math.pow(Math.abs(c), sq) * (y1 - y0) / 2, z]; })), m, false);
  loft(S.body, p, 0.66); loft(S.seat, SOFT, 0.62);
  // leg shield: painted outside, black inside
  const xs = range(-1, 1, hi ? 12 : 6), m = xs.length; k.surf(S.apron.map(([y, z, w]) => [...xs.map(x => [x * w, y, z - S.bow * Math.pow(Math.abs(x), 2.3)]), ...xs.slice().reverse().map(x => [x * w * 0.97, y + 0.004, z - 0.060 - S.bow * 0.75 * Math.pow(Math.abs(x), 2.3)]), [-w, y, z - S.bow]]), (i, j) => j < m - 1 ? p : j === m - 1 || j >= 2 * m - 1 ? p : BLACK, false);
  { const [y, z, w] = S.apron[0]; k.box(w * 1.9, 0.02, 0.075, { ...BLACK, at: [0, y, z - 0.07] }); }
  // floorboard, sills and belly
  k.box(0.33, 0.03, 0.47, { ...MAT, at: [0, 0.300, 0.150] }).box(0.24, 0.07, 0.62, { ...ENG, color: '#202224', at: [0, 0.245, 0.06] }); if (hi) for (let i = 0; i < 9; i++) k.box(0.28, 0.006, 0.010, { color: '#2b2c2f', rough: 0.9, at: [0, 0.318, -0.03 + i * 0.045] });
  for (const q of [1, -1]) tube(ola ? [[q * 0.150, 0.335, -0.26], [q * 0.168, 0.268, -0.04], [q * 0.168, 0.262, 0.20], [q * 0.148, 0.310, 0.36], [q * 0.128, 0.42, 0.405]] : [[q * 0.150, 0.345, -0.22], [q * 0.170, 0.282, -0.04], [q * 0.172, 0.276, 0.20], [q * 0.150, 0.295, 0.36]], ola ? 0.042 : 0.030, p, 8);
  // handlebar cover, dials, bars, mirrors
  loft(S.cowl, p, 0.80); k.box(0.17, 0.012, 0.10, { ...BLACK, at: [0, S.cowl[2][3] - 0.004, 0.315], rot: [0.28, 0, 0] }); if (ola && hi) k.box(0.135, 0.004, 0.075, { color: '#9fd8c4', em: EM.led, rough: 0.2, at: [0, S.cowl[2][3] + 0.003, 0.312], rot: [0.28, 0, 0] });
  for (const q of [1, -1]) { tube([[q * 0.08, 0.985, 0.35], [q * 0.18, 1.000, 0.325], [q * 0.335, 0.985, 0.245]], 0.013, BLACK); k.cyl(0.018, 0.018, 0.115, { ...SOFT, at: [q * 0.300, 0.990, 0.262], rot: [0, q * 0.47, Math.PI / 2] }, 9); if (hi) tube([[q * 0.20, 0.985, 0.350], [q * 0.25, 0.980, 0.345], [q * 0.325, 0.972, 0.300]], 0.005, STEEL, 5); tube([[q * 0.17, 1.005, 0.335], [q * 0.20, 1.08, 0.350], [q * 0.235, 1.145, 0.345]], 0.0065, BLACK, 5);
    k.add(new THREE.SphereGeometry(0.056, 12, 8), { ...BLACK, scale: ola ? [0.95, 0.72, 0.32] : [1.1, 0.68, 0.32], at: [q * 0.255, 1.165, 0.345], rot: [0, q * -0.18, q * 0.15] }).add(new THREE.SphereGeometry(0.050, 12, 8), { ...CHROME, rough: 0.04, scale: ola ? [0.95, 0.70, 0.16] : [1.1, 0.66, 0.16], at: [q * 0.255, 1.165, 0.330], rot: [0, q * -0.18, q * 0.15] }); }
  // front wheel: guard and fork
  const guard = (cz, cy, r, a0, a1, w, mt) => k.surf(range(a0, a1, hi ? 12 : 5).map(a => [-1, -0.75, 0, 0.75, 1].map(x => [x * w, cy + Math.sin(a) * (r - Math.abs(x) ** 3 * 0.035), cz + Math.cos(a) * (r - Math.abs(x) ** 3 * 0.035)])), mt, true); guard(S.zf, S.rf, S.rf + 0.030, ola ? 0.75 : 0.25, 2.55, ola ? 0.066 : 0.078, p); guard(S.zr, S.rr, S.rr + 0.030, 1.9, 3.35, 0.070, BLACK);
  for (const q of [1, -1]) k.cyl(0.017, 0.020, 0.34, { ...(ola ? BLACK : STEEL), at: [q * 0.072, S.rf + 0.155, S.zf - 0.075], rot: [-0.42, 0, 0] }, 8); k.cyl(0.022, 0.022, 0.17, { ...STEEL, at: [0, S.rf, S.zf], rot: [0, 0, Math.PI / 2] }, 8);
  // tail: lamp, indicators, mudflap, grab rail
  const zt = S.body[1][0] - 0.012; k.add(new THREE.SphereGeometry(1, 14, 8), { ...TAIL, scale: ola ? [0.085, 0.022, 0.028] : [0.082, 0.040, 0.034], at: [0, ola ? 0.655 : 0.650, zt] }); for (const q of [1, -1]) k.add(new THREE.SphereGeometry(0.022, 8, 6), { ...AMBER, scale: [1.3, 0.8, 1], at: [q * 0.098, ola ? 0.625 : 0.640, zt + 0.030] }); k.box(0.125, 0.25, 0.010, { ...BLACK, at: [0, 0.43, zt + 0.035], rot: [0.16, 0, 0] });
  tube([[0.118, 0.735, -0.60], [0.150, 0.775, -0.74], [0.120, 0.815, -0.90], [0, 0.826, -0.935], [-0.120, 0.815, -0.90], [-0.150, 0.775, -0.74], [-0.118, 0.735, -0.60]], 0.0125, ola ? BLACK : { ...STEEL, color: '#7d8285' });
  if (ola) { // twin round lamps in a black oval with a white ring, slot badge, belt drive, no exhaust
    k.add(new THREE.SphereGeometry(1, 18, 10), { ...BLACK, rough: 0.2, scale: [0.082, 0.040, 0.020], at: [0, 0.980, 0.488] }).add(new THREE.TorusGeometry(0.076, 0.0050, 7, 30), { color: '#ffffff', em: EM.head, rough: 0.3, scale: [1, 0.47, 1], at: [0, 0.980, 0.502] }); for (const q of [1, -1]) k.add(new THREE.SphereGeometry(0.023, 12, 8), { ...HEAD, scale: [1, 1, 0.55], at: [q * 0.032, 0.980, 0.503] }).add(new THREE.SphereGeometry(0.017, 8, 6), { ...AMBER, scale: [1.2, 0.7, 1], at: [q * 0.115, 0.915, 0.418] }); k.box(0.115, 0.020, 0.012, { ...BLACK, at: [0, 0.60, 0.498] });
    k.box(0.045, 0.075, 0.40, { ...ENG, at: [0.105, 0.265, -0.47], rot: [0.05, 0, 0] }).cyl(0.075, 0.075, 0.03, { ...ENG, at: [0.115, S.rr, S.zr], rot: [0, 0, Math.PI / 2] }, 14).box(0.03, 0.05, 0.38, { ...ENG, at: [-0.105, 0.255, -0.47], rot: [0.05, 0, 0] }); for (const q of [1, -1]) k.box(0.012, 0.020, 0.15, { ...BLACK, at: [q * 0.166, 0.43, -0.30], rot: [0.12, 0, 0] });
  } else { // lamp in the handlebar cover, V-shaped position lamps, belt case, exhaust, chrome guards
    k.add(new THREE.SphereGeometry(1, 16, 10), { ...HEAD, scale: [0.086, 0.046, 0.030], at: [0, 0.938, 0.494] }); for (const q of [1, -1]) k.box(0.020, 0.115, 0.012, { ...HEAD, at: [q * 0.098, 0.782, 0.452], rot: [-0.28, q * 0.50, q * -0.62] }).add(new THREE.SphereGeometry(0.021, 8, 6), { ...AMBER, scale: [1.2, 1.5, 0.7], at: [q * 0.128, 0.835, 0.415] }).box(0.010, 0.13, 0.010, { ...CHROME, at: [q * 0.050, 0.700, 0.488], rot: [0.04, 0, q * -0.42] });
    k.box(0.075, 0.13, 0.46, { ...ENG, at: [0.105, 0.265, -0.42], rot: [0.06, 0, 0] }).cyl(0.080, 0.080, 0.05, { ...ENG, at: [0.115, S.rr + 0.01, S.zr], rot: [0, 0, Math.PI / 2] }, 14).cyl(0.052, 0.058, 0.40, { color: '#1b1c1e', rough: 0.5, metal: 0.4, at: [-0.150, 0.262, -0.60], rot: [Math.PI / 2 - 0.10, 0, 0] }, hi ? 14 : 7).box(0.012, 0.075, 0.26, { ...CHROME, at: [-0.208, 0.275, -0.62], rot: [0.10, 0, 0] });
    for (const q of [1, -1]) { tube([[q * 0.150, 0.300, 0.395], [q * 0.232, 0.430, 0.440], [q * 0.236, 0.600, 0.455], [q * 0.165, 0.690, 0.455]], 0.0075, CHROME, 6); tube([[q * 0.175, 0.262, -0.10], [q * 0.205, 0.245, 0.02], [q * 0.205, 0.245, 0.26], [q * 0.160, 0.285, 0.385]], 0.0075, CHROME, 6); if (hi) k.box(0.006, 0.030, 0.17, { ...CHROME, at: [q * 0.1635, 0.565, -0.50], rot: [-0.10, 0, 0] }); } tube([[0.150, 0.520, -0.82], [0.196, 0.380, -0.84], [0.200, 0.300, -0.66], [0.198, 0.330, -0.46], [0.160, 0.470, -0.40]], 0.0075, CHROME, 6); // the rail that keeps a sari out of the wheel
  }
  return k; }; }
