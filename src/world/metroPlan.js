// Rajiv Chowk metro station, plan and movement. Everything here is measured from the centre of
// Central Park: x east, z south, y up. The real station has a concourse, the Blue Line on side
// platforms and the Yellow Line on an island platform under a ribbed dome; sizes are our own estimate.
import { clamp, lerp } from '../core/util.js';
export const Y1 = -7.5, Y2 = -12.9, Y3 = -18.9;   // concourse, Yellow Line platforms, Blue Line platforms
export const RO = 46, VR = 28, VX = 16.6, RD = 34, C1 = -4.4; // hall radius, void, dome radius, concourse ceiling
export const ZV = Math.sqrt(VR * VR - VX * VX), CW = 2.2, LR = 3.6, SW = 1.95, S0 = 3.1, S1 = S0 - (0.15 - Y1) * 2, LC = S1 - Math.sqrt(LR * LR - SW * SW);
export const PX = 12.5, PZ = 93, BX = 92, BZ0 = 4.1, BZ1 = 10.5; // platform edges
export const dome = r => -0.75 - 3.65 * Math.pow(Math.min(1, r / RD), 1.9);
export const HOLES = [[-10, -3.5, 5.8, 9.2, 1], [3.5, 10, -9.2, -5.8, -1]]; // stair openings from Yellow to Blue: x0 x1 z0 z1, way down

// Names as the boards write them
export const HINDI = { 'Rajiv Chowk': 'राजीव चौक', 'New Delhi': 'नई दिल्ली', 'Patel Chowk': 'पटेल चौक', 'Central Secretariat': 'केंद्रीय सचिवालय', 'Udyog Bhawan': 'उद्योग भवन', 'Barakhamba Road': 'बाराखंबा रोड', 'Mandi House': 'मंडी हाउस', 'Ramakrishna Ashram Marg': 'रामकृष्ण आश्रम मार्ग', Janpath: 'जनपथ', 'Shivaji Stadium': 'शिवाजी स्टेडियम', Metro: 'मेट्रो' };
// A mapped gate is only a point, and some of them lie inside the building beside it: slide those to the nearest clear ground
function clear(world, m) {
  const cost = (x, z, h) => { const s = Math.sin(h), c = Math.cos(h); let k = 0; for (const [a, b] of [[0, 0], [-2.4, -3.7], [2.4, -3.7], [-2.4, 0], [2.4, 0], [-2.4, 3.6], [2.4, 3.6], [0, 4.5], [0, 6], [-1.4, 6], [1.4, 6], [0, 7.5]]) { const X = x + a * c + b * s, Z = z - a * s + b * c; if (world.buildSD(X, Z) < 0.55) k += b > 3.7 ? 2 : 1.5; if (world.roadSD(X, Z) < 0.35) k += 1; if (world.holy.within(X, Z, 1.5, true) || world.gov.within(X, Z, 1)) k += 4; } return k; };
  const turns = [0, Math.PI, Math.PI / 2, -Math.PI / 2]; let best = Math.min(cost(m[0], m[1], m[2]), cost(m[0], m[1], m[2] + Math.PI)); if (best < 2) return; let to = null;
  for (let d = 0; d <= 22; d += 1.5) for (let i = 0; i < (d ? 16 : 1); i++) for (const f of turns) { const a = i * 0.3927, x = m[0] + Math.sin(a) * d, z = m[1] + Math.cos(a) * d, k = cost(x, z, m[2] + f) + d * 0.09 + (f % Math.PI ? 0.2 : 0); if (k < best && !world.metro.some(q => q !== m && Math.hypot(q[0] - x, q[1] - z) < 12)) { best = k; to = [x, z, m[2] + f]; } }
  if (to) [m[0], m[1], m[2]] = to;
}
// Turn each street gate so its mouth is clear, and work out where its stairs and passage go
export function planGates(world) {
  world.metro = world.metro.filter((m, i, L) => !L.some((q, j) => j < i && q[4] === m[4] && Math.hypot(q[0] - m[0], q[1] - m[1]) < 10)); // the same stairs, mapped twice
  const pits = []; world.stairs = (x, z, o = 1.2) => pits.some(f => f(x, z, o)); // walls and pillars built later keep off the steps
  return world.metro.map((m, i) => {
    clear(world, m);
    const hub = Math.hypot(m[0], m[1]) < 165; let best = null;
    for (const f of [0, Math.PI]) { const h = m[2] + f, s = Math.sin(h), c = Math.cos(h), at = (x, z) => [m[0] + x * c + z * s, m[1] - x * s + z * c]; let bad = f ? 0.2 : 0; for (const [x, z] of [[0, 4.5], [0, 6], [1.5, 5], [-1.5, 5]]) { const p = at(x, z); if (world.roadSD(...p) < 0.6) bad += 1; if (world.buildSD(...p) < 1) bad += 1; } if (!best || bad < best.bad) best = { bad, h, s, c, at }; }
    m[2] = best.h; const L = best.at(0, LC), l = Math.hypot(...L), d = hub ? [-L[0] / l, -L[1] / l] : [-best.s, -best.c];
    const g = { i, x: m[0], z: m[1], h: best.h, s: best.s, c: best.c, at: best.at, L, d, hub, len: hub ? l - RO : 15, no: hub ? (Math.hypot(m[0] + 77.5, m[1] + 139.2) < 6 ? 'A' : Math.hypot(m[0] + 156.8, m[1] - 21.9) < 6 ? 'B' : m[3]) : m[3], name: hub ? 'Rajiv Chowk' : m[4] || 'Metro' };
    const inPit = (x, z, o = 0.6) => { const [a, b] = local(g, x, z); return Math.abs(a) < 2.3 + o && b > -3.6 - o && b < 8.5; };
    world.trees = world.trees.filter(t => !inPit(t[0], t[1], 1.2)); world.lamps = world.lamps.filter(t => !inPit(t[0], t[1])); world.parked = world.parked.filter(t => !inPit(t[0], t[1], 2)); pits.push(inPit); world.mow((x, z) => inPit(x, z, 0.9), m[0], m[1], 11); return g;
  });
}
export const local = (g, x, z) => { const dx = x - g.x, dz = z - g.z; return [dx * g.c - dz * g.s, dx * g.s + dz * g.c]; };

// ---- places you can stand. sd: distance to the edge, negative inside. y: floor height there
const rect = (cx, cz, ux, uz, hu, hv, y, o = {}) => { const f = typeof y === 'function' ? y : null; return { ...o, sd: (x, z) => { const dx = x - cx, dz = z - cz; return Math.max(Math.abs(dx * ux + dz * uz) - hu, Math.abs(dx * uz - dz * ux) - hv); }, y: f ? (x, z) => f(clamp((x - cx) * ux + (z - cz) * uz, -hu, hu)) : () => y }; };
const voidSD = (x, z) => Math.max(Math.abs(x) - VX, Math.hypot(x, z) - VR);
export class Underground {
  constructor(gates) {
    this.gates = gates; this.y = 0; this.train = null; this.dyn = []; this.solid = []; const R = this.reg = [], A = this.air = []; const up = (r, h, o) => { r.top = h; R.push(r); return r; };
    for (const g of gates) {
      const m = (S0 + 1.6 + S1) / 2, hl = (S0 + 1.6 - S1) / 2, c = g.at(0, m); // the stairs, with a bit of pavement at the top
      up(rect(c[0], c[1], g.s, g.c, hl + 0.8, SW, u => { const lz = u + m; return lz > S0 ? 0.15 : Math.max(Y1, 0.15 - (S0 - lz) * 0.5); }, { gate: g }), 2.75); const o = g.at(0, 7); A.push({ sd: rect(o[0], o[1], g.s, g.c, 5, 6, 0).sd, y0: () => 0.15, y1: () => 12 });
      const pit = g.at(0, (S0 - 3.3) / 2 + 0); A.push({ sd: rect(pit[0], pit[1], g.s, g.c, 3.3, SW, 0).sd, y0: (x, z) => Math.max(Y1, 0.15 - (S0 - local(g, x, z)[1]) * 0.5), y1: () => 3 });
      up({ sd: (x, z) => Math.hypot(x - g.L[0], z - g.L[1]) - LR, y: () => Y1, gate: g }, 3.1); const n = g.len + 2, q = [g.L[0] + g.d[0] * n / 2, g.L[1] + g.d[1] * n / 2]; up(rect(q[0], q[1], g.d[0], g.d[1], g.hub ? n / 2 : g.len / 2, CW, Y1, { gate: g }), 3.1); if (!g.hub) { R[R.length - 1] = Object.assign(rect(g.L[0] + g.d[0] * g.len / 2, g.L[1] + g.d[1] * g.len / 2, g.d[0], g.d[1], g.len / 2, CW, Y1, { gate: g }), { top: 3.1 }); }
    }
    up({ sd: (x, z) => Math.max(Math.hypot(x, z) - RO, -voidSD(x, z)), y: () => Y1, ring: 1 }, 3.1);
    for (const q of [1, -1]) for (const [x, w, v] of [[0, 1.15, 0], [3.25, 0.62, 1], [-3.25, 0.62, -1]]) up(rect(x, q * 22.8, 0, q, 6.0, w, u => { const z = u + 22.8; return clamp(lerp(Y2, Y1, (z - 17) / 10.6), Y2, Y1); }, { conv: v ? [0, -q * v] : null }), 6);
    const isl = rect(0, 0, 1, 0, PX, PZ, Y2); up({ ...isl, sd: (x, z) => { let d = isl.sd(x, z); for (const h of HOLES) d = Math.max(d, -Math.max(h[0] - x, x - h[1], h[2] - z, z - h[3])); return d; } }, 4.9);
    for (const h of HOLES) { const w = h[4], z = (h[2] + h[3]) / 2, x0 = w > 0 ? h[0] : h[1]; up(rect(x0 + w * 6, z, w, 0, 6.8, 1.55, u => clamp(Y2 - (u + 6) * 0.5, Y3, Y2)), 5); up(rect(0, w * (BZ0 + BZ1) / 2, 1, 0, BX, (BZ1 - BZ0) / 2, Y3), 5.5); }
    for (const r of R) A.push({ sd: r.sd, y0: r.y, y1: (x, z) => r.y(x, z) + (r.ring && Math.hypot(x, z) < RD ? dome(Math.hypot(x, z)) - Y1 : r.top) }); A.push({ sd: voidSD, y0: () => Y2, y1: (x, z) => dome(Math.hypot(x, z)) });
  }
  addBox(x, z, ux, uz, hu, hv, y, g) { this.solid.push({ x, z, ux, uz, hu, hv, y, g }); } addPost(x, z, r, y) { this.solid.push({ x, z, r, y }); }
  // passages of neighbouring gates may cross on the map; only the one the player is in counts
  mine(g) { const h = this.here?.(); return !g || !h || g === h || g.hub && h.hub; }
  active(y) { const h = this.here?.(); if (h !== this.hereG || !this.regs) { this.hereG = h; this.regs = this.reg.filter(q => this.mine(q.gate)); } return this.regs.concat(this.dyn); }
  // Keep a circle on the walkable floor and out of columns, counters and gates
  collide(p, r, y = this.y) {
    this.y = y; const L = this.train ? this.train.inside : this.active(y).filter(q => q.sd(p.x, p.z) < 3 && Math.abs(q.y(p.x, p.z) - y) < 1.1); if (!L.length) { if (this.last) { p.x = this.last[0]; p.z = this.last[1]; } return true; } let hit = false; const d = (x, z) => { let m = 9; for (const q of L) { const v = q.sd(x, z); if (v < m) m = v; } return m; };
    for (const s of this.train ? [] : this.solid) { if (Math.abs(s.y - y) > 1.2 || Math.abs(s.x - p.x) > 4 || Math.abs(s.z - p.z) > 4 || !this.mine(s.g)) continue; const dx = p.x - s.x, dz = p.z - s.z; if (s.r) { const l = Math.hypot(dx, dz) || 1e-3; if (l < s.r + r) { p.x = s.x + dx / l * (s.r + r); p.z = s.z + dz / l * (s.r + r); hit = true; } continue; } const u = dx * s.ux + dz * s.uz, v = dx * s.uz - dz * s.ux, cu = clamp(u, -s.hu, s.hu), cv = clamp(v, -s.hv, s.hv); let eu = u - cu, ev = v - cv, l = Math.hypot(eu, ev); if (l >= r) continue; hit = true; if (l < 1e-4) { if (s.hu - Math.abs(u) < s.hv - Math.abs(v)) { eu = Math.sign(u) || 1; ev = 0; l = -(s.hu - Math.abs(u)); } else { eu = 0; ev = Math.sign(v) || 1; l = -(s.hv - Math.abs(v)); } } else { eu /= l; ev /= l; } const k = r - l; p.x += (eu * s.ux + ev * s.uz) * k; p.z += (eu * s.uz - ev * s.ux) * k; }
    for (let i = 0; i < 5; i++) { const v = d(p.x, p.z) + r; if (v <= 1e-3) break; hit = true; const e = 0.04; let gx = d(p.x + e, p.z) - d(p.x - e, p.z), gz = d(p.x, p.z + e) - d(p.x, p.z - e); const l = Math.hypot(gx, gz); if (l < 1e-5) break; p.x -= gx / l * v; p.z -= gz / l * v; }
    if (d(p.x, p.z) > 0 && this.last) { p.x = this.last[0]; p.z = this.last[1]; } this.last = [p.x, p.z]; return hit;
  }
  region(x, z, y = this.y) { let b = null, bd = 9; for (const q of this.train ? this.train.inside : this.active(y)) if (q.sd(x, z) < 0.05) { const e = Math.abs(q.y(x, z) - y); if (e < bd) { bd = e; b = q; } } return b; }
  groundY(x, z, y) { if (y === undefined || y > 90) y = this.y; const r = this.region(x, z, y); if (r) return r.y(x, z); let lo = 1e9; for (const a of this.air) if (a.sd(x, z) < 0) lo = Math.min(lo, a.y0(x, z)); return lo < 1e8 ? Math.min(lo, y) : y - 3; }
  // How far a ray from the player's shoulder can go before leaving open space: keeps the camera indoors
  ray(x, z, dx, dz, max, y = 0, dy = 0) { const L = this.train ? this.train.space : this.air.filter(a => a.sd(x, z) < max + 1); let t = 0; for (let i = 0; i < 90 && t < max; i++) { const X = x + dx * t, Z = z + dz * t, Y = y + dy * t; let m = 9; for (const a of L) { const v = Math.max(a.sd(X, Z), a.y0(X, Z) + 0.12 - Y, Y - a.y1(X, Z) + 0.12); if (v < m) m = v; } if (m > -0.02) return Math.max(0, t - 0.05); t += Math.max(0.05, -m * 0.8); } return max; }
  roadSD() { return 9; } sees() { return true; }
}
