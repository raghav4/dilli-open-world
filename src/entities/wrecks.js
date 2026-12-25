// What an explosion leaves of the wheels: the rubber burns off, the car drops on to its rims, one wheel is thrown clear
// and torn tyres land around it. Near a place of worship nothing explodes, so none of this happens there.
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { clamp } from '../core/util.js';
import { range } from './carBody.js';

const RIM = 0.655, TAU = Math.PI * 2, STEEL = { color: '#4a3a30', metal: 0.35, rough: 0.82 }, SOOT = { color: '#141211', rough: 0.98 }, WIRE = { color: '#6b4a35', metal: 0.4, rough: 0.8 };
// bare rim, unit radius to match the other wheels: two bent lips, the barrel, a blackened centre and the steel cords of the tyre
export function rimGeo(hi) {
  const k = new Kit(), n = hi ? 30 : 14, ring = range(0, TAU, n), warp = a => 1 + 0.022 * Math.sin(a * 2 + 0.6) + 0.014 * Math.sin(a * 5); for (const s of [1, -1]) k.surf([[RIM, 0.43], [RIM * 0.985, 0.46], [RIM * 0.93, 0.42], [RIM * 0.86, 0.30], [RIM * 0.84, 0]].map(([r, x]) => ring.map(a => [x * s, Math.cos(a) * r * warp(a), Math.sin(a) * r * warp(a)])), STEEL, s > 0);
  for (const s of [1, -1]) { k.cyl(RIM * 0.84, RIM * 0.84, 0.03, { ...SOOT, at: [s * 0.16, 0, 0], rot: [0, 0, Math.PI / 2] }, n); if (hi) for (let i = 0; i < 5; i++) k.box(0.09, 0.44, 0.15, { ...STEEL, mat: new THREE.Matrix4().makeRotationX(i * TAU / 5), at: [s * 0.24, 0.31, 0] }); k.cyl(0.14, 0.16, 0.12, { ...STEEL, at: [s * 0.27, 0, 0], rot: [0, 0, Math.PI / 2] }, 10); }
  if (hi) for (const [x, r, t] of [[0.30, 0.685, 0.02], [-0.26, 0.69, -0.05], [0.04, 0.70, 0.07]]) k.add(new THREE.TorusGeometry(r, 0.010, 4, 26, 5.2), { ...WIRE, at: [x, -0.012, 0], rot: [0, Math.PI / 2 + t, 0] }); // rubber that melted and stuck, flattened under the weight
  k.surf([[-0.46, 0.02], [-0.40, 0.085], [0, 0.10], [0.40, 0.085], [0.46, 0.02]].map(([x, h]) => range(-0.62, 0.62, 7).map(z => [x, -RIM - 0.012 + h * (1 - (z / 0.66) ** 2) * (1 + 0.3 * Math.sin(z * 17 + x * 6)), z])), SOOT); return k;
}
// a tyre torn open: an uneven ring with ragged ends, unit radius, axle along x
export function rubberGeo() {
  const k = new Kit(), arc = range(0.35, 5.3, 26), RUB = { color: '#101011', rough: 0.97 }, P = [[0.68, -0.40], [0.80, -0.49], [0.93, -0.45], [0.995, -0.28], [1, 0], [0.995, 0.28], [0.93, 0.45], [0.80, 0.49], [0.68, 0.40]]; for (const t of [0, 0.045]) k.surf(P.map(([r, x], i) => arc.map((a, j) => { const e = Math.min(j, 26 - j) / 3, rag = e < 1 ? (1 - e) * 0.16 * Math.sin(i * 2.4 + j) : 0, w = 1 + 0.07 * Math.sin(a * 2 + 1) + 0.04 * Math.sin(a * 3.3); return [x * (1 - 0.16 * Math.sin(a * 1.7) ** 2) + rag, Math.cos(a + rag) * (r - t) * w, Math.sin(a + rag) * (r - t) * (2 - w)]; })), RUB, !t); return k;
}

export class Debris {
  constructor() { this.list = []; this.pops = []; }
  // v has just blown up
  blow(v, r = Math.random) {
    const W = v.T.wheels, s = Math.sin(v.h), c = Math.cos(v.h), gone = v.T.bike || W.length < 4 ? -1 : r() * W.length | 0; v.tyres = W.map((_, i) => i === gone ? 2 : 1); const R = W.reduce((a, w) => a + w[1], 0) / W.length; v.sag = R * (1 - RIM); v.sagP = v.sagR = 0; if (gone >= 0) { const [x, wr, z] = W[gone], d = wr * 0.24; v.sagP = Math.sign(z) * d * 0.7 / (v.T.wb || 2.4); v.sagR = -Math.sign(x) * d * 0.7 / v.T.W; v.sag += d * 0.3; }
    const fling = (i, kind) => { const [x, wr, z, , w = v.T.ww] = W[i], a = Math.atan2(x, z) + v.h + (r() - 0.5) * 0.8, p = 3 + r() * 4.5; this.list.push({ kind, x: v.x + s * z + c * x, z: v.z + c * z - s * x, y: v.y + wr, vx: Math.sin(a) * p, vz: Math.cos(a) * p, vy: 3.2 + r() * 3.4, h: a, spin: 0, tilt: 0, r: wr, w, st: v.T.wt || 0, t: 0, life: 46, fire: kind === 'wheel' ? 11 : 6 + r() * 4 }); };
    if (gone >= 0) fling(gone, 'wheel'); const left = W.map((_, i) => i).filter(i => i !== gone); for (let n = 0; n < Math.min(2, left.length - 1); n++) fling(left.splice(r() * left.length | 0, 1)[0], 'rubber'); while (this.list.length > 40) this.list.shift(); for (const i of left) this.pops.push({ t: 0.12 + r() * 1.6, x: v.x, z: v.z });
  }
  // how far the car has sunk on to its rims, 0 to 1
  static drop(v) { return clamp((45 - v.wreck) / 0.55); }
  update(dt, W) {
    for (const q of this.list) { q.t += dt; if (q.rest) continue; const flat = Math.PI / 2, sp = Math.hypot(q.vx, q.vz); q.vy -= 9.8 * dt; const p = { x: q.x + q.vx * dt, z: q.z + q.vz * dt }, x = p.x, z = p.z; if (W.collide(p, q.r, Math.max(0.15, q.y - q.r))) { q.vx = (p.x - q.x) / dt * 0.4; q.vz = (p.z - q.z) / dt * 0.4; if (Math.hypot(p.x - x, p.z - z) > 1) { p.x = q.x; p.z = q.z; } } q.x = p.x; q.z = p.z; q.y += q.vy * dt; q.spin += sp / q.r * dt; if (sp > 0.3) q.h = Math.atan2(q.vx, q.vz);
      const low = W.groundY(q.x, q.z, q.y) + q.r * Math.cos(q.tilt) + q.w * 0.5 * Math.sin(q.tilt); if (q.y <= low) { q.y = low; if (q.vy < -1.2) { q.vy *= -0.38; q.hit = Math.min(1, -q.vy / 2 + 0.3); } else q.vy = 0; const f = Math.exp(-dt * (q.kind === 'wheel' ? 0.55 : 2.2)); q.vx *= f; q.vz *= f; if (sp < 1.5 || q.kind === 'rubber') { q.fall = (q.fall || 0) + dt * 7; q.tilt = Math.min(flat, q.tilt + q.fall * dt); if (q.tilt >= flat && sp < 0.35) { q.rest = true; q.vx = q.vz = 0; } } } }
    this.list = this.list.filter(q => q.t < q.life);
  }
}
