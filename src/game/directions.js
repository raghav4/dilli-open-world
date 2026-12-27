// Live directions to a place: which way to turn, how far off the turn is, and on to which street.
// The way itself comes from traffic.route, the green or gold line on the maps. This reads the turns out of it.
import { clamp, wrap } from '../core/util.js';

const hyp = Math.hypot, STEP = 3;
// where on the line P you are nearest to, looking only at the first `far` metres of it
function nearest(P, x, z, far = 1e9) {
  let b = null, s = 0; for (let i = 1; i < P.length && s < far; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, L = hyp(dx, dz); if (L < 1e-6) continue; const k = clamp(((x - ax) * dx + (z - az) * dz) / (L * L)), q = [ax + dx * k, az + dz * k], d = hyp(q[0] - x, q[1] - z); if (!b || d < b.d - 0.01) b = { d, i, q, s: s + L * k }; s += L; } return b;
}
// cuts off the stretch behind you, which is there because a route starts at the nearest junction
const cut = (P, x, z) => { const b = nearest(P.slice(1), x, z, 160); return b && b.d < 26 ? [b.q, ...P.slice(b.i + 1)] : P.slice(); };
const metres = d => d < 15 ? 'now' : d < 100 ? `${Math.round(d / 5) * 5} m` : d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`;
export { metres };

export class Directions {
  constructor(world, traffic) {
    this.w = world; this.P = null; this.L = 0; this.turns = []; this.last = null;
    // how many roads meet at each junction: a bend with nowhere else to go needs no telling
    const N = world.nodes, near = N.map(() => new Set()); for (const d of traffic.D) { near[d.a].add(d.b); near[d.b].add(d.a); } this.meet = N.map((p, i) => [p[0], p[1], near[i].size]).filter(p => p[2] > 2);
  }
  // raw: the way as traffic.route gives it. It loses the detours at both ends
  set(raw, from, to, car = false) {
    this.to = { x: to.x, z: to.z, car }; if (!raw || raw.length < 2) { this.P = null; return; }
    let P = cut(raw, from.x, from.z); P = cut(P.reverse(), to.x, to.z).reverse(); if (P.length < 2) { this.P = [[from.x, from.z], [to.x, to.z]]; this.S = [0, hyp(to.x - from.x, to.z - from.z)]; this.L = this.S[1]; this.turns = []; return; }
    P = P.filter((p, i) => !i || hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.05); this.P = P; const S = this.S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.L = S[S.length - 1];
    const way = (a, b) => { const A = this.at(a), B = this.at(b); return Math.atan2(B[0] - A[0], B[1] - A[1]); }, turns = this.turns = []; let best = null;
    for (let s = 5; s < this.L - 5; s += STEP) { const d = wrap(way(s + 2, Math.min(this.L, s + 13)) - way(Math.max(0, s - 13), s - 2)); if (Math.abs(d) > 0.6) { if (best && Math.sign(best.d) !== Math.sign(d)) { turns.push(best); best = null; } if (!best || Math.abs(d) > Math.abs(best.d)) best = { s, d }; } else if (best) { turns.push(best); best = null; } } if (best) turns.push(best);
    this.turns = turns.filter(t => { const [x, z] = this.at(t.s); return this.meet.some(m => hyp(m[0] - x, m[1] - z) < 16); }); for (const t of this.turns) { const q = this.at(Math.min(this.L, t.s + 16)), p = this.at(Math.max(0, t.s - 16)); t.on = this.w.street(...q); t.off = this.w.street(...p); }
  }
  // still the same trip, and still on the line? Then the way stays as it is, or it would change its mind at every junction
  holds(p, to, car) { if (!this.P || !this.to || this.to.car !== car || hyp(this.to.x - to.x, this.to.z - to.z) > 6) return false; const b = nearest(this.P, p.x, p.z); return !!b && b.d < (car ? 20 : 26); }
  // what is left of it, for the maps to draw
  rest(p, to) { if (!this.P) return null; const b = nearest(this.P, p.x, p.z); return [[p.x, p.z], ...(b ? [b.q, ...this.P.slice(b.i)] : this.P), [to.x, to.z]]; }
  at(s) { const P = this.P, S = this.S; let i = 1; while (i < P.length - 1 && S[i] < s) i++; const L = S[i] - S[i - 1] || 1, k = clamp((s - S[i - 1]) / L); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; }
  // h: the way you face, or drive. A turn to the left makes the heading grow
  now(p, h, to, name) {
    if (!this.P) return null; const b = nearest(this.P, p.x, p.z), s = b ? b.s : 0, left = this.L - s + (b ? b.d : 0), D = hyp(to.x - p.x, to.z - p.z), side = d => d > 0 ? 'left' : 'right', bear = Math.atan2(to.x - p.x, to.z - p.z);
    if (D < 22 || this.L - s < 10) { if (D < 3) return { icon: 'up', d: 0, text: `${name} is right here`, total: D }; const d = wrap(bear - h), a = Math.abs(d); return { icon: a < 0.6 ? 'up' : a > 2.5 ? 'back' : 'side', left: d > 0, d: D, text: a < 0.6 ? `${name} is straight ahead` : a > 2.5 ? `${name} is behind you` : `${name} is on your ${side(d)}`, total: D }; }
    const f = this.at(Math.min(this.L, s + 9)), o = this.at(s), d0 = wrap(Math.atan2(f[0] - o[0], f[1] - o[1]) - h), t = this.turns.find(t => t.s > s + 4), near = t && t.s - s < 14 ? this.last = { p: this.at(t.s), on: t.on } : this.last, here = near && near.on && hyp(near.p[0] - p.x, near.p[1] - p.z) < 34 ? near.on : this.w.street(...this.at(Math.min(this.L, s + (t ? clamp(t.s - s - 6, 9, 22) : 22)))), total = left; // close to a junction the nearest street may be the one you just left
    if (Math.abs(d0) > 2.2 && !(t && t.s - s < 14)) return { icon: 'back', left: d0 > 0, d: 0, text: 'Turn around', total };
    if (Math.abs(d0) > 0.85 && !(t && t.s - s < 14)) return { icon: 'turn', left: d0 > 0, d: 0, text: `Go ${side(d0)}${here ? ` on ${here}` : ''}`, total };
    if (!t) return { icon: 'up', d: this.L - s, text: here ? `Straight on ${here}` : 'Straight on', total };
    const a = Math.abs(t.d); return { icon: a > 2.5 ? 'back' : a < 1 ? 'bear' : 'turn', left: t.d > 0, d: t.s - s, text: `${a > 2.5 ? 'Turn back' : `${a < 1 ? 'Keep' : 'Turn'} ${side(t.d)}`}${t.on && t.on !== t.off ? ` on to ${t.on}` : ''}`, total };
  }
}
