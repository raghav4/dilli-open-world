// Vehicle bodies. Cars are skins lofted over a handful of measurements, with wheel arches cut
// into the sides. +z is forward, +x is the vehicle's left, y is height above the road. Metres.
import * as THREE from 'three';
import { Kit, EM } from '../core/kit.js';
import { clamp, lerp } from '../core/util.js';
import { CARS } from './carModels.js';
import { sportsWheel } from './sportsCar.js';
import { TEMERARIO } from './temerario.js';
import { THAR, tharWheel } from './thar.js';
import { DEFENDER, defenderWheel } from './defender.js';
import { auto, erick } from './rickshaws.js';
import { scooter } from './scooters.js';
import { classic350 } from './classic350.js';
import { bus, busDoors } from './bus.js';
import { TOW } from './towTrucks.js';

const GLASS = { color: '#0a0e0f', rough: 0.05, metal: 0, em: EM.glass }, SOLID = { color: '#07090b', rough: 0.05, metal: 0.25 }, BLACK = { color: '#121314', rough: 0.55 }, RUBBER = { color: '#0b0b0c', rough: 0.9 }, CHROME = { color: '#d5d8da', rough: 0.14, metal: 0.95 }, PAINT = { color: '#ffffff', paint: 1, rough: 0.42, metal: 0.18 }, SEAM = { color: '#08090a', rough: 0.8 }, AMBER = { color: '#d86a12', rough: 0.2 }, HEAD = { color: '#98a2a9', rough: 0.10, metal: 0.92, em: EM.head }, TAIL = { color: '#8c0f0c', rough: 0.14, em: EM.tail };
const line = pts => z => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const t = (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return lerp(pts[i - 1][1], pts[i][1], t * t * (3 - 2 * t) * 0.45 + t * 0.55); } return pts[pts.length - 1][1]; };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

function car(S, hi) {
  const k = new Kit(), { L, W, H, belt, sill = 0.24, wr, zf, zr, cab, roofW, top } = S, E = L / 2, AR = wr + 0.055, yB = line(belt), body = S.body || PAINT, roofM = S.roof || body;
  const hw = z => W / 2 * (1 - (S.taper ?? 0.13) * Math.pow(Math.abs(z / E), 4.5)); const arch = z => { let y = sill + 0.10 * Math.pow(Math.abs(z / E), 8); for (const c of [zf, zr]) { const d = Math.abs(z - c); if (d < AR) y = Math.max(y, wr + Math.sqrt(AR * AR - d * d)); } return y; };
  const zs = [...new Set([...range(-E, E, hi ? 26 : 10), ...[zf, zr].flatMap(c => hi ? range(-1, 1, 12).map(t => c + Math.sin(t * Math.PI / 2) * AR) : [c - AR, c - AR * 0.7, c, c + AR * 0.7, c + AR]), ...cab])].map(z => +z.toFixed(4)).sort((a, b) => a - b), T = hi ? [0, 0.10, 0.26, 0.44, 0.60, 0.74, 0.88, 1] : [0, 0.3, 0.7, 1], prof = line([[0, S.lowIn ?? 0.95], [0.26, 0.985], [0.55, 1], [0.78, 0.985], [1, S.beltIn ?? 0.93]]);
  const side = (z, t) => { const y0 = arch(z), y1 = yB(z), y = lerp(y0, Math.max(y1, y0 + 0.04), t), f = clamp((y - sill) / (y1 - sill)); return [hw(z) * prof(f), y, z]; };
  const lower = S.clad ? { ...BLACK, color: '#1b1c1e' } : body;
  for (const s of [1, -1]) k.surf(zs.map(z => T.map(t => { const p = side(z, t); return [p[0] * s, p[1], p[2]]; })), (i, j) => j === 0 ? lower : body, s > 0);
  // bonnet, scuttle and boot lid
  const X = hi ? [-1, -0.82, -0.5, 0, 0.5, 0.82, 1] : [-1, 0, 1]; k.surf(zs.map(z => X.map(x => [x * hw(z) * prof(1), yB(z) + (S.crown ?? 0.05) * (1 - x * x) + (S.ridge ? S.ridge * Math.max(0, 1 - Math.abs(Math.abs(x) - 0.5) * 5) : 0), z])), body, false);
  // nose and tail
  const XF = hi ? range(-1, 1, 12) : range(-1, 1, 4); for (const s of [1, -1]) k.surf(T.map(t => XF.map(x => { const p = side(s * E, t), f = t; return [x * p[0], p[1], s * (E + (S.bulge ?? 0.10) * (1 - Math.pow(Math.abs(x), 2.4)) * (0.55 + 0.45 * Math.sin(Math.min(1, f * 1.15) * Math.PI)))]; })), (i) => (i === 0 || S.clad && T[i] < 0.25) ? { ...BLACK } : body, s < 0);
  // passenger cell
  const [c0, c1, c2, c3] = cab, xb = z => hw(z) * prof(1) * 0.985, TR = hi ? [0, 0.05, 0.3, 0.6, 0.85, 0.94, 1] : [0, 0.05, 0.85, 1], bow = t => Math.pow(1 - t, 0.82); const UU = S.pillars, wall = (u, t) => { const z0 = lerp(c0, c3, u), z1 = lerp(c1, c2, u), z = lerp(z0, z1, t), y0 = yB(z0) + 0.01; return [roofW / 2 + (xb(z0) - roofW / 2) * bow(t), lerp(y0, top, 1 - Math.pow(1 - t, 1.12)), z]; };
  const us = [...new Set([...UU.flat(), ...range(0, 1, hi ? 12 : 4)])].sort((a, b) => a - b), solid = u => UU.some(([a, b]) => u >= a - 1e-6 && u <= b + 1e-6);
  for (const s of [1, -1]) k.surf(us.map(u => TR.map(t => { const p = wall(u, t); return [p[0] * s, p[1], p[2]]; })), (i, j) => { const um = (us[i] + us[i + 1]) / 2; return j === 0 || TR[j + 1] > 0.86 ? (TR[j + 1] > 0.95 ? roofM : S.black ? BLACK : roofM) : solid(um) ? (um > 0.2 && um < 0.85 ? BLACK : roofM) : GLASS; }, s > 0);
  const XG = hi ? [-1, -0.93, -0.6, -0.3, 0, 0.3, 0.6, 0.93, 1] : [-1, -0.93, 0.93, 1]; for (const [u, s] of [[1, 1], [0, -1]]) k.surf(TR.map(t => XG.map(x => { const p = wall(u, t); return [x * p[0], p[1] + (t > 0.9 ? 0.02 * (1 - x * x) : 0), p[2] + s * 0.07 * (1 - x * x)]; })), (i, j) => (j === 0 || j === XG.length - 2) ? roofM : (TR[i] < 0.86 ? GLASS : roofM), s < 0);
  k.surf(us.map(u => X.map(x => { const p = wall(u, 1), e = Math.min(u, 1 - u); return [x * p[0], top + (H - top) * (1 - x * x) * clamp(0.35 + e * 5), p[2] + (u > 0.99 ? 0.07 : u < 0.01 ? -0.07 : 0) * (1 - x * x)]; })), roofM, false);
  // floor and wheel wells
  k.box(W * 0.8, 0.12, L * 0.94, { ...RUBBER, at: [0, sill + 0.08, 0] }); for (const z of [zf, zr]) k.add(new THREE.CylinderGeometry(AR, AR, W * 0.92, hi ? 18 : 8, 1, true, -Math.PI * 0.5, Math.PI), { ...RUBBER, at: [0, wr, z], rot: [0, 0, Math.PI / 2] }); for (const z of [zf, zr]) k.box(W * 0.6, AR * 0.9, AR * 1.9, { ...RUBBER, at: [0, sill + 0.06 + AR * 0.45, z] });
  if (!hi) { for (const s of [1, -1]) k.box(0.36, 0.13, 0.06, { ...HEAD, at: [s * W * 0.34, S.lampY, E + 0.05] }).box(0.3, 0.16, 0.06, { ...TAIL, at: [s * W * 0.36, S.tailY, -E - 0.04] }); k.box(W * 0.45, 0.18, 0.05, { ...BLACK, at: [0, S.lampY - 0.05, E + 0.1] }); return k; }
  // cabin: seats, dashboard and wheel, seen through the glass
  { const fl = sill + 0.14, sy = fl + 0.06, trim = { color: S.black ? '#2b2826' : '#6d6355', rough: 0.85 }, dark = { color: '#1c1b1a', rough: 0.8 }, fr = lerp(c0, c3, 0.60), rr = lerp(c0, c3, 0.22), hb = Math.min(top - 0.20, sy + 0.80), seat = (x, w, z) => { k.box(w, 0.16, 0.48, { ...trim, at: [x, sy, z + 0.20] }).box(w, hb - sy - 0.12, 0.13, { ...trim, at: [x, (hb + sy) / 2 - 0.02, z - 0.10], rot: [-0.20, 0, 0] }); };
    for (const s of [1, -1]) { seat(s * 0.36, 0.48, fr - 0.12); k.box(0.25, 0.16, 0.08, { ...trim, at: [s * 0.36, hb + 0.03, fr - 0.31], rot: [-0.15, 0, 0] }); } seat(0, W * 0.72, rr); k.box(W * 0.80, 0.24, 0.34, { ...dark, at: [0, yB(c3) - 0.12, c3 - 0.20] }).box(W * 0.86, 0.02, 0.62, { ...dark, at: [0, yB(c3) - 0.01, c3 - 0.06] }).box(W * 0.84, 0.02, Math.max(0.2, c1 - c0), { ...dark, at: [0, yB(c0) - 0.01, (c0 + c1) / 2] }).box(W * 0.80, 0.03, c3 - c0, { ...dark, at: [0, fl, (c0 + c3) / 2] }).add(new THREE.TorusGeometry(0.175, 0.016, 8, 22), { ...dark, at: [-0.36, yB(c3) + 0.03, c3 - 0.50], rot: [0.45, 0, 0] }).box(0.20, 0.05, 0.02, { ...dark, at: [0, top - 0.13, c2 + 0.10] }); for (const s of [1, -1]) k.box(0.03, yB(0) - fl - 0.10, (c3 - c0) * 0.62, { ...trim, at: [s * (hw(0) * 0.86), (yB(0) + fl) / 2 - 0.05, (c0 + c3) / 2] }); }
  // shut lines, handles, mirrors, trim
  const seam = (z, t0 = 0.1) => { for (const s of [1, -1]) k.surf([-0.006, 0.006].map(d => T.filter(t => t >= t0).map(t => { const p = side(z + d, t); return [(p[0] + 0.004) * s, p[1], p[2]]; })), SEAM, s > 0); }; (S.doors || []).forEach(z => seam(z)); for (const z of S.handles || []) for (const s of [1, -1]) { const p = side(z, 0.8); k.box(0.035, 0.028, 0.17, { ...(S.chrome ? CHROME : body), at: [(p[0] + 0.012) * s, p[1], z] }); }
  for (const s of [1, -1]) { const z = c3 - 0.16, x = xb(z); k.add(new THREE.SphereGeometry(0.1, 10, 8), { ...(S.black ? BLACK : body), scale: [1.02, 0.66, 0.42], at: [s * (x + 0.13), yB(z) + 0.13, z] }).box(0.12, 0.03, 0.04, { ...BLACK, at: [s * (x + 0.04), yB(z) + 0.08, z] }).box(0.13, 0.09, 0.01, { ...CHROME, rough: 0.05, at: [s * (x + 0.13), yB(z) + 0.13, z - 0.05] }); }
  // points on the body surface, so lamps and grilles follow its curve and wrap round the corners
  const wide = (z, y) => hw(z) * prof(clamp((y - sill) / (yB(z) - sill))), nP = (x, y, s, o = 0) => { const z = s * E, t = clamp((y - arch(z)) / (yB(z) - arch(z))); return [x * wide(z, y), y, s * (E + (S.bulge ?? 0.10) * (1 - Math.pow(Math.abs(x), 2.4)) * (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.15) * Math.PI)) + o)]; };
  const wP = (w, y, q, s, o) => { if (w <= 1) { const p = nP(w * q, y, s, o); p[0] += q * o * clamp((w - 0.8) * 5); return p; } const z = s * (E - (w - 1)); return [q * (wide(z, Math.min(y, yB(z))) + o), y, z]; };
  const patch = (w0, w1, lo, hiY, q, s, o, m, n = 8) => k.surf(range(w0, w1, n).map(w => range(0, 1, 4).map(v => wP(w, lerp(lo(w), hiY(w), v), q, s, o))), m, q * s > 0);
  const disc = (w, y, r, q, s, o, m) => k.surf([0.02, 0.6, 1].map(f => range(0, Math.PI * 2, 14).map(a => wP(w + Math.cos(a) * r * f / hw(E), y + Math.sin(a) * r * f, q, s, o + (1 - f * f) * 0.012))), m, q * s > 0);
  const fz = E + (S.bulge ?? 0.10), nose = x => E + (S.bulge ?? 0.10) * (1 - Math.pow(Math.abs(x) / (hw(E) || 1), 2.4)); S.face(k, { S, patch, disc, yF: yB(E), yR: yB(-E), E, fz, nose, W, hw, yB, body, HEAD, TAIL, CHROME, BLACK, AMBER });
  k.cyl(0.028, 0.028, 0.2, { ...CHROME, at: [-W * 0.28, 0.26, -E], rot: [Math.PI / 2, 0, 0] }, 8); for (const s of [0.3, -0.1]) k.box(0.55, 0.012, 0.02, { ...BLACK, at: [s, yB(c3) + 0.09, c3 + 0.02], rot: [0, 0.12, 0] }); if (S.extra) S.extra(k); return k;
}

const lamp = (k, m, x, y, z, a, b, c, ry = 0) => { for (const s of [1, -1]) k.add(new THREE.SphereGeometry(1, 14, 10), { ...m, scale: [a, b, c], at: [s * x, y, z], rot: [0, s * ry, 0] }); };
const SPEC = {
  taxi: { L: 4.28, W: 1.66, H: 1.60, top: 1.53, sill: 0.28, wr: 0.325, zf: 1.30, zr: -1.16, belt: [[-2.14, 0.72], [-2.0, 0.92], [-1.45, 0.99], [-0.3, 0.99], [0.8, 0.98], [1.5, 0.94], [1.98, 0.86], [2.14, 0.72]], cab: [-1.52, -1.02, 0.12, 0.88], roofW: 1.10, pillars: [[0, 0.17], [0.52, 0.55], [0.95, 1]], doors: [0.80, -0.14, -0.98], handles: [0.0, -0.84], taper: 0.20, bulge: 0.13, crown: 0.10, yellow: 1, chrome: 1, lampY: 0.80, tailY: 0.72, plateY: 0.6, body: { color: '#0c0d0e', paint: 0, rough: 0.28, metal: 0.1 }, roof: { color: '#e6a90c', rough: 0.4 },
    face: (k, { fz, E, W, CHROME, BLACK }) => { for (const s of [1, -1]) k.add(new THREE.SphereGeometry(0.115, 16, 12), { ...HEAD, scale: [1, 1, 0.55], at: [s * 0.60, 0.80, fz - 0.10] }).add(new THREE.TorusGeometry(0.12, 0.02, 8, 20), { ...CHROME, at: [s * 0.60, 0.80, fz - 0.06] }).add(new THREE.SphereGeometry(0.05, 10, 8), { ...AMBER, at: [s * 0.62, 0.60, fz - 0.07] }).add(new THREE.SphereGeometry(1, 12, 8), { ...TAIL, scale: [0.05, 0.11, 0.05], at: [s * 0.68, 0.74, -E - 0.02] }); k.box(0.72, 0.20, 0.04, { ...BLACK, at: [0, 0.76, fz - 0.03] }); for (let i = 0; i < 5; i++) k.box(0.72, 0.015, 0.05, { ...CHROME, at: [0, 0.68 + i * 0.04, fz - 0.025] }); for (const s of [1, -1]) k.box(W * 0.98, 0.10, 0.09, { ...CHROME, at: [0, 0.44, s * (fz + 0.02)] }); },
    extra: k => k.box(0.42, 0.14, 0.16, { color: '#f3f0e6', em: EM.glow, at: [0, 1.67, -0.1] }).box(1.68, 0.05, 2.6, { color: '#e6a90c', rough: 0.4, at: [0, 0.68, -0.05] }) },
};

function truck(hi) { // small goods carrier
  const k = new Kit(), p = { ...PAINT, metal: 0 }, n = hi ? 6 : 2; const cs = [[0.70, 0.42], [0.74, 0.7], [0.74, 1.05], [0.66, 1.68], [0.58, 1.78]]; for (const s of [1, -1]) k.surf(range(0.55, 1.82, n).map((z, i) => cs.map(([x, y]) => [s * x, y, z + (z > 1.4 ? -Math.max(0, y - 1.0) * 0.45 * (z - 1.4) / 0.42 : 0)])), (i, j) => j === 2 && i > 0 && i < n - 1 ? GLASS : p, s > 0); k.surf(cs.map(([x, y]) => range(-1, 1, 6).map(q => [q * x, y, 1.82 - Math.max(0, y - 1.0) * 0.45 + 0.07 * (1 - q * q)])), i => i === 2 ? GLASS : p, false); k.box(1.18, 0.05, 0.9, { ...p, at: [0, 1.78, 1.0] }).box(1.44, 1.3, 0.05, { ...p, at: [0, 1.08, 0.55] }).box(1.5, 0.08, 2.3, { color: '#3a3f42', at: [0, 0.68, -0.68] });
  for (const s of [1, -1]) k.box(0.05, 0.36, 2.3, { ...p, at: [s * 0.74, 0.88, -0.68] }).box(0.26, 0.15, 0.06, { ...HEAD, at: [s * 0.52, 0.72, 1.86] }).box(0.12, 0.16, 0.05, { ...TAIL, at: [s * 0.62, 0.66, -1.86] }).box(0.05, 0.2, 0.12, { ...BLACK, at: [s * 0.86, 1.3, 1.5] }); k.box(1.5, 0.36, 0.05, { ...p, at: [0, 0.88, -1.83] }).box(1.4, 0.16, 0.08, { ...BLACK, at: [0, 0.46, 1.86] }).box(1.1, 0.16, 3.4, { ...RUBBER, at: [0, 0.42, 0] }); if (hi) k.box(1.2, 0.14, 0.4, { ...BLACK, at: [0, 0.74, 0.80] }).box(1.2, 0.46, 0.08, { ...BLACK, at: [0, 1.04, 0.62] }).box(1.3, 0.2, 0.26, { ...BLACK, at: [0, 0.94, 1.58] }).add(new THREE.TorusGeometry(0.17, 0.014, 8, 20), { ...BLACK, at: [-0.34, 1.10, 1.34], rot: [0.9, 0, 0] }); const col = ['#8b6a3e', '#a9844d', '#3c6e8f', '#7a4b2c', '#c2b280']; for (let i = 0; i < 9; i++) k.box(0.44, 0.34, 0.5, { color: col[i % 5], rough: 0.9, at: [-0.46 + (i % 3) * 0.46, 0.92 + (i > 5 ? 0.35 : 0), -1.45 + ((i / 3) | 0) % 3 * 0.6] }); return k;
}
// unit wheel: radius 1, width 1, axle along x. style 0 five-spoke steel look, 1 seven double-spoke cover, 2 two-tone alloy
function wheel(hi, style = 0) {
  if (style === TEMERARIO.wt || style === CARS.porsche911.wt) return sportsWheel(hi, style === CARS.porsche911.wt);
  if (style === THAR.wt) return tharWheel(hi);
  if (style === DEFENDER.wt) return defenderWheel(hi);
  const k = new Kit(), n = hi ? 38 : 20, R0 = style === 7 ? 0.590 : style === CARS.creta.wt ? 0.641 : style ? 0.665 : 0.61, ring = range(0, Math.PI * 2, n);
  // the tyre: bead at the rim, bulging sidewall with a raised band, rounded shoulder, then a tread with three grooves
  const half = style === 5 ? (hi ? [[0.725, 0.34], [0.752, 0.41], [0.80, 0.465], [0.845, 0.485], [0.90, 0.478], [0.95, 0.43], [0.982, 0.36], [0.997, 0.29], [1, 0.25]] : [[0.725, 0.36], [0.84, 0.48], [0.95, 0.43], [0.99, 0.34], [1, 0.22]]) : hi ? [[R0 - 0.01, 0.40], [R0 + 0.035, 0.455], [0.755, 0.492], [0.80, 0.505], [0.835, 0.505], [0.845, 0.494], [0.905, 0.484], [0.955, 0.452], [0.985, 0.395], [0.997, 0.32], [1, 0.25]] : [[R0 - 0.01, 0.41], [0.80, 0.5], [0.94, 0.46], [0.99, 0.36], [1, 0.22]], tread = hi ? [[0.968, 0.235], [0.968, 0.195], [1, 0.18], [1, 0.03], [0.968, 0.018]] : [], P = [...half.map(([r, x]) => [r, -x]), ...tread.map(([r, x]) => [r, -x]), ...tread.slice().reverse(), ...half.slice().reverse()];
  const RUB = { color: '#1a1b1c', rough: 0.94 }, WALL = { color: '#212223', rough: 0.80 }, GROOVE = { color: '#070707', rough: 1 }, m0 = P.length - 1; k.surf(P.map(([r, x]) => ring.map(a => [x, Math.cos(a) * r, Math.sin(a) * r])), i => { const r = Math.min(P[i][0], P[i + 1][0]), x = Math.max(Math.abs(P[i][1]), Math.abs(P[i + 1][1])); return hi && r < 0.99 && x < 0.26 ? GROOVE : i < 5 || i > m0 - 6 ? WALL : RUB; }, true);
  const ALU = { color: '#b9bdc0', metal: 0.85, rough: 0.28 }, DARK = { color: '#1b1c1e', metal: 0.5, rough: 0.35 }, COV = { color: '#a7abae', metal: 0.55, rough: 0.38 }, bore = { color: '#0c0d0e', rough: 0.9 };
  if (style === 5) { // wire wheel: chrome rim, crossed spokes, hub and brake disc
    const C = { color: '#d5d9dc', metal: 0.95, rough: 0.16 }, W = { color: '#c4c8cb', metal: 0.9, rough: 0.25 }; for (const s of [1, -1]) k.surf([[0.738, 0.335], [0.722, 0.36], [0.700, 0.345], [0.682, 0.24], [0.672, 0]].map(([r, x]) => ring.map(a => [x * s, Math.cos(a) * r, Math.sin(a) * r])), C, s > 0);
    k.cyl(0.115, 0.115, 0.62, { ...W, rot: [0, 0, Math.PI / 2] }, hi ? 18 : 8); for (const s of [1, -1]) k.cyl(0.150, 0.150, 0.05, { ...W, at: [s * 0.29, 0, 0], rot: [0, 0, Math.PI / 2] }, hi ? 18 : 8); k.cyl(0.42, 0.42, 0.030, { color: '#7f8487', metal: 0.9, rough: 0.28, at: [-0.44, 0, 0], rot: [0, 0, Math.PI / 2] }, hi ? 30 : 10).cyl(0.30, 0.30, 0.034, { color: '#1a1b1d', rough: 0.6, at: [-0.44, 0, 0], rot: [0, 0, Math.PI / 2] }, hi ? 24 : 8);
    const m = hi ? 36 : 14; for (let i = 0; i < m; i++) { const s = i % 2 ? 1 : -1, d = (i >> 1) % 2 ? 1 : -1, L = 0.575; k.box(0.045, L, hi ? 0.0085 : 0.014, { ...W, mat: new THREE.Matrix4().makeRotationX(i * Math.PI * 2 / m), at: [s * 0.15, 0.40, 0], rot: [d * 0.22, 0, s * 0.46] }); } return k; }
  if (style === 3 || style === 4) { const M = style === 3 ? { color: '#b4b8ba', metal: 0.75, rough: 0.34 } : { color: '#1a1b1d', metal: 0.5, rough: 0.35 }, m = style === 3 ? 8 : 5; for (const s of [1, -1]) k.surf([[0.675, 0.40], [0.655, 0.42], [0.60, 0.36], [0.575, 0.12]].map(([r, x]) => ring.map(a => [x * s, Math.cos(a) * r, Math.sin(a) * r])), M, s > 0);
    k.cyl(0.24, 0.24, 0.66, { ...M, rot: [0, 0, Math.PI / 2] }, hi ? 20 : 8).cyl(0.10, 0.10, 0.92, { color: '#6d7174', metal: 0.8, rough: 0.35, rot: [0, 0, Math.PI / 2] }, 10); if (style === 4) k.cyl(0.44, 0.44, 0.035, { color: '#8a8f92', metal: 0.9, rough: 0.25, at: [0.46, 0, 0], rot: [0, 0, Math.PI / 2] }, hi ? 26 : 10);
    for (let i = 0; i < m; i++) for (const q of style === 3 ? [0] : [-1, 1]) k.box(0.44, 0.40, style === 3 ? 0.13 : 0.055, { ...M, mat: new THREE.Matrix4().makeRotationX(i * Math.PI * 2 / m + q * 0.13), at: [0, 0.41, q * -0.02], rot: [q * -0.10, 0, 0] }); return k; }
  for (const s of [1, -1]) {
    // spoke from r0 to r1 at angle a, half widths w0 and w1, dished so the hub sits further in
    const spoke = (a, r0, r1, w0, w1, x0, x1, m, lean = 0) => { const pt = (r, w, x) => { const t = a + lean * (r - r0) + Math.asin(Math.max(-1, Math.min(1, w / r))); return [s * x, Math.cos(t) * r, Math.sin(t) * r]; }; k.surf([[-1, -0.05], [-0.72, 0], [0.72, 0], [1, -0.05]].map(([q, d]) => [[r0, w0, x0], [(r0 + r1) / 2, (w0 + w1) / 2, (x0 + x1) / 2 + 0.015], [r1, w1, x1]].map(([r, w, x]) => pt(r, w * q, x + d))), m); };
    if (!style) { k.surf([[0.61, 0.40], [0.56, 0.36], [0.50, 0.18]].map(([r, x]) => ring.map(a => [x * s, Math.cos(a) * r, Math.sin(a) * r])), { color: '#a9adb0', metal: 0.85, rough: 0.3 }, s > 0); k.cyl(0.52, 0.52, 0.02, { color: '#232527', rough: 0.7, metal: 0.4, at: [s * 0.17, 0, 0], rot: [0, 0, Math.PI / 2] }, n); if (hi) for (let i = 0; i < 5; i++) k.box(0.10, 0.52, 0.17, { color: '#b4b8bb', metal: 0.85, rough: 0.28, mat: new THREE.Matrix4().makeRotationX(i * Math.PI * 0.4), at: [s * 0.27, 0.29, 0] }); k.cyl(0.13, 0.15, 0.1, { color: '#8a8e91', metal: 0.85, rough: 0.3, at: [s * 0.33, 0, 0], rot: [0, 0, Math.PI / 2] }, 10); continue; }
    k.surf([[R0 + 0.012, 0.415], [R0 - 0.012, 0.445], [R0 - 0.05, 0.40], [R0 - 0.07, 0.10]].map(([r, x]) => ring.map(a => [x * s, Math.cos(a) * r, Math.sin(a) * r])), style === 1 ? COV : ALU); k.cyl(R0 - 0.05, R0 - 0.05, 0.02, { ...bore, at: [s * 0.10, 0, 0], rot: [0, 0, Math.PI / 2] }, n);
    if (hi) { k.cyl(0.42, 0.42, 0.05, { color: '#5b5f62', metal: 0.8, rough: 0.35, at: [s * 0.14, 0, 0], rot: [0, 0, Math.PI / 2] }, 24);
      if (style === 1) for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; for (const q of [-0.155, 0.155]) spoke(a + q, 0.17, R0 - 0.03, 0.055, 0.062, 0.36, 0.405, COV); spoke(a, 0.18, 0.40, 0.05, 0.10, 0.345, 0.355, COV); }
      else if (style === CARS.creta.wt) {
        // Five swept diamond-cut arms with a shorter fork returning to the rim.
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 0.4;
          spoke(a, 0.13, 0.617, 0.075, 0.098, 0.352, 0.412, DARK, -0.89);
          spoke(a - 0.018, 0.16, 0.619, 0.028, 0.059, 0.395, 0.445, ALU, -0.947);
          spoke(a + 0.016, 0.344, 0.61, 0.059, 0.068, 0.369, 0.411, DARK, 0.824);
          spoke(a + 0.037, 0.363, 0.619, 0.028, 0.053, 0.409, 0.443, ALU, 0.973);
          spoke(a + 0.143, 0.505, 0.612, 0.022, 0.019, 0.425, 0.443, ALU, -2.42);
        }
      }
      else if (style === 7) { // Legender: six swept, diamond-cut faces over a black spider.
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          spoke(a, 0.125, 0.326, 0.084, 0.091, 0.34, 0.384, DARK);
          for (const q of [-1, 1]) {
            spoke(a + q * 0.16, 0.238, 0.572, 0.065, 0.089, 0.369, 0.41, DARK, q * 0.68);
            spoke(a + q * 0.105, 0.257, 0.576, 0.034, q > 0 ? 0.068 : 0.047, 0.399, 0.437, ALU, q * 0.79);
          }
        }
      }
      else for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; for (const q of [-1, 1]) { spoke(a + q * 0.20, 0.13, R0 - 0.03, 0.050, 0.060, 0.33, 0.395, DARK, q * 0.10); spoke(a + q * 0.20 + q * 0.012, 0.16, R0 - 0.035, 0.026, 0.040, 0.352, 0.412, ALU, q * 0.10); } }
      const bolts = style === 7 ? 6 : style === CARS.creta.wt ? 5 : 4;
      for (let i = 0; i < bolts; i++) k.cyl(0.026, 0.026, 0.03, { ...(style === 7 ? ALU : DARK), at: [s * (style === 7 ? 0.405 : 0.375), Math.cos(i * 2 * Math.PI / bolts + 0.4) * 0.105, Math.sin(i * 2 * Math.PI / bolts + 0.4) * 0.105], rot: [0, 0, Math.PI / 2] }, 6); }
    else k.cyl(R0 - 0.06, R0 - 0.06, 0.02, { color: style === 1 ? '#8d9194' : '#6b6f72', metal: 0.7, rough: 0.4, at: [s * 0.33, 0, 0], rot: [0, 0, Math.PI / 2] }, n);
    k.cyl(0.155, 0.175, 0.08, { ...(style === 1 ? COV : DARK), at: [s * 0.355, 0, 0], rot: [0, 0, s * -Math.PI / 2] }, hi ? 18 : 8).cyl(0.062, 0.062, 0.02, { ...CHROME, at: [s * 0.40, 0, 0], rot: [0, 0, Math.PI / 2] }, 12); }
  return k;
}
const taxiDoor = () => { const S = SPEC.taxi, [c0, c1, c2, c3] = S.cab, yB = line(S.belt), [z1, z0] = S.doors, u = 0.945, W = S.W / 2, at = t => lerp(lerp(c0, c3, u), lerp(c1, c2, u), t), yt = S.top - 0.035, b = z => yB(z) + 0.012, bz = Math.min(z1, at(0)); return [{ side: -1, zones: [[[z0, S.sill + 0.09], [z1, S.sill + 0.09], [z1, b(z1)], [z0, b(z0)]], [[z0, b(z0)], [bz, b(bz)], [at(0.95), yt], [z0, yt]]], out: y => lerp(W * 0.80, S.roofW / 2 * 0.90, clamp((y - 0.98) / (S.top - 0.98))), whole: (x, y, z) => x > W + 0.01 && y > 0.9 && z > z0 && z < z1 + 0.2, hx: -W * 0.97, hz: z1, turn: 1.10, card: { d: 0.05, y: 0.95, col: [0.03, 0.028, 0.025] } }]; };
const sw = (S, half) => [[half, S.wr, S.zf, 1], [-half, S.wr, S.zf, 1], [half, S.wr, S.zr, 0], [-half, S.wr, S.zr, 0]]; // x, radius, z, steered
// plates: x, height, z, 1 when it faces back, shape (see plates.js), tilt
export const TYPES = {
  ...CARS,
  thar: THAR,
  defender: DEFENDER,
  temerario: TEMERARIO,
  taxi: { name: 'Kaali-Peeli taxi', L: 4.54, W: 1.68, H: 1.6, m: 1200, acc: 4.4, top: 32, grip: 7.8, steer: 0.58, wb: 2.46, ww: 0.17, wheels: sw(SPEC.taxi, 0.72), seat: [-0.36, 0.25, -0.05], plates: [[0, 0.44, 2.352, 0, 0], [0, 0.60, -2.285, 1, 0]], make: hi => car(SPEC.taxi, hi), doors: taxiDoor, cols: ['#ffffff'], eng: 0.85 },
  auto: { name: 'Auto-rickshaw', L: 2.64, W: 1.30, H: 1.70, m: 420, acc: 3.8, top: 20, grip: 7.0, steer: 0.75, wb: 2.0, ww: 0.10, wheels: [[0, 0.20, 1.02, 1], [0.56, 0.20, -0.98, 0], [-0.56, 0.20, -0.98, 0]], seat: [0, 0.32, -0.02], open: 1, plates: [[0, 0.665, 1.092, 0, 2], [-0.40, 0.475, -1.322, 1, 2]], make: auto, cols: ['#ffffff'], eng: 1.7 },
  erick: { name: 'E-rickshaw', ev: 1, L: 2.79, W: 1.0, H: 1.78, m: 360, acc: 2.6, top: 9.5, grip: 6.4, steer: 0.78, wb: 2.02, ww: 0.09, wheels: [[0, 0.235, 1.10, 1], [0.42, 0.235, -0.92, 0], [-0.42, 0.235, -0.92, 0]], seat: [0, 0.32, 0.05], open: 1, plates: [[0, 0.60, 0.752, 0, 2], [0, 0.50, -1.352, 1, 2]], make: erick, cols: ['#a5121a', '#a5121a', '#123f9c', '#0c6b52', '#c65a10', '#5a1030', '#0f7d8c'], eng: 0.55, ev: 1 },
  bike: { name: 'Royal Enfield Classic 350', L: 2.145, W: 0.785, H: 1.09, m: 265, acc: 5.6, top: 33, grip: 8.8, steer: 0.60, wb: 1.39, ww: 0.110, wt: 5, wheels: [[0, 0.331, 0.73, 1], [0, 0.325, -0.66, 0]], seat: [0, 0.27, -0.30], open: 1, bike: 1, thump: 1, plates: [[0, 0.722, 0.560, 0, 3, -0.12], [0, 0.420, -1.046, 1, 2, -0.12]], make: classic350, cols: ['#121314', '#121314', '#4c0d10', '#4c0d10', '#6c705b', '#8e9396', '#3a3e42', '#1b2f4c'], eng: 0.62 },
  activa: { name: 'Honda Activa', L: 1.833, W: 0.697, H: 1.156, m: 175, acc: 4.4, top: 24, grip: 8.4, steer: 0.68, wb: 1.26, ww: 0.090, wt: 3, wheels: [[0, 0.233, 0.66, 1], [0, 0.217, -0.60, 0]], seat: [0, 0.25, -0.26], open: 1, bike: 1, scoot: 1, plates: [[0, 0.560, 0.500, 0, 3, -0.10], [0, 0.505, -0.925, 1, 2, -0.16]], make: scooter('activa'), cols: ['#8f1d22', '#d8d9d5', '#d8d9d5', '#3a3d41', '#8d9497', '#1b1c1e', '#1f3d66'], eng: 1.7 },
  ola: { name: 'Ola S1 Pro', ev: 1, L: 1.859, W: 0.712, H: 1.16, m: 190, acc: 5.6, top: 32, grip: 8.6, steer: 0.68, wb: 1.359, ww: 0.110, wt: 4, wheels: [[0, 0.229, 0.70, 1], [0, 0.229, -0.655, 0]], seat: [0, 0.27, -0.26], open: 1, bike: 1, scoot: 1, plates: [[0, 0.500, 0.500, 0, 3, -0.08], [0, 0.505, -0.905, 1, 2, -0.16]], make: scooter('ola'), cols: ['#b5161c', '#e6e4dc', '#4d4869', '#20222a', '#2e5c8c', '#8f9699'], eng: 0.6 },
  bus: { name: 'City bus', L: 11.8, W: 2.55, H: 3.2, m: 9500, acc: 2.6, top: 22, grip: 6.5, steer: 0.62, wb: 6.1, ww: 0.30, wheels: [[1.1, 0.48, 3.35, 1], [-1.1, 0.48, 3.35, 1], [1.05, 0.48, -2.75, 0], [-1.05, 0.48, -2.75, 0]], seat: [-0.8, 0.42, 4.5], plates: [[0, 0.52, 5.965, 0, 1], [0, 0.80, -5.865, 1, 1]], make: bus, doors: busDoors, cols: ['#2f9a1b', '#2f9a1b', '#2f9a1b', '#a8121d', '#2272b8'], eng: 0.5 },
  truck: { name: 'Chhota Haathi', L: 3.8, W: 1.55, H: 1.8, m: 1100, acc: 3.6, top: 26, grip: 7.4, steer: 0.62, wb: 2.2, ww: 0.16, wheels: [[0.64, 0.27, 1.2, 1], [-0.64, 0.27, 1.2, 1], [0.64, 0.27, -1.05, 0], [-0.64, 0.27, -1.05, 0]], seat: [-0.34, 0.45, 1.0], plates: [[0, 0.47, 1.912, 0, 0], [0, 0.52, -1.875, 1, 1]], make: truck, doors: () => [{ side: -1, zones: [[[0.62, 0.50], [1.44, 0.50], [1.44, 1.68], [0.62, 1.68]]], out: y => 0.55, whole: (x, y) => x > 0.80 && y > 1.1, hx: -0.735, hz: 1.44, turn: 1.10, card: { d: 0.05, y: 1.04, col: [0.02, 0.02, 0.021] } }], cols: ['#eceae2', '#eceae2', '#c9a227', '#2d5c8f'], eng: 0.9 },
  ...TOW,
};
export { wheel };
