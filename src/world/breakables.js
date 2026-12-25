// Street furniture that gives way when a vehicle hits it. Poles bend first and fall on the second or
// third hit; benches, bins and barricades are knocked over at once. Nothing gives way beside a place of worship.
import * as THREE from 'three';
import { clamp } from '../core/util.js';

const Y = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(1, 1, 1);
const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _p = new THREE.Vector3(), _a = new THREE.Vector3(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _z = new THREE.Matrix4().makeScale(0, 0, 0);
// need: how much hitting it takes. weight: kilograms thrown against the car. tall: how far it reaches when it falls
const KIND = {
  lamp: { need: 3, weight: 300, tall: 8.4, pole: true }, signal: { need: 3, weight: 280, tall: 4.8, pole: true },
  bench: { need: 1, weight: 90, half: 0.25 }, bin: { need: 1, weight: 30, half: 0.24 }, barricade: { need: 1, weight: 30, half: 0.12 },
};
const BEND = [0, 0.13, 0.36]; // how far a pole leans after each hit

export class Breakables {
  constructor(world) { this.world = world; this.busy = new Set(); this.events = []; world.breaks = this; }
  // parts: [{ mesh, i, local }] instances that move with it. walls / post: what stops a car until it gives way
  add(kind, x, y, z, h, parts, o = {}) {
    const b = { kind, K: KIND[kind], x, y, z, h, parts, hp: KIND[kind].need, walls: o.walls || [], post: o.post, onLight: o.onLight, home: [x, y, z, h], lean: 0, to: 0, dx: 0, dz: 1, st: 'ok', t: 0 };
    for (const w of b.walls) w.o = b; if (b.post) b.post.o = b; return b;
  }
  // A car runs into it at vn metres a second, pushing towards (dx, dz). Returns true when it gives way.
  hit(b, v, vn, dx, dz) {
    if (b.st !== 'ok' || vn < 2.4 || this.world.holy.peace(b.x, b.z) || this.world.holy.peace(v.x, v.z)) return false;
    const now = performance.now(); if (now - (b.last || -1e9) < 450 && b.by === v) return false; b.last = now; b.by = v; b.t = 0;
    b.hp -= !b.K.pole ? 1 : v.T.bike ? 0.5 : vn > 11 || v.T.m > 5000 ? 1.5 : 1; // a pole never goes down in one hit
    if (b.K.pole) this.aim(b, dx, dz); else { b.dx = dx; b.dz = dz; } this.busy.add(b);
    if (b.hp > 0) { b.to = Math.max(b.to, BEND[Math.min(2, Math.ceil(b.K.need - b.hp))]); b.shake = 1; this.events.push({ t: 'bend', b, v, vn }); if (b.hp < 1.6) this.light(b, false); return false; }
    this.light(b, false); this.free(b); b.st = 'fall'; b.w = b.K.pole ? 0.5 + vn * 0.05 : 0;
    if (!b.K.pole) { const k = clamp(vn, 3, 14); b.vx = dx * k * 0.85 + v.vx * 0.15; b.vz = dz * k * 0.85 + v.vz * 0.15; b.vy = 1.1 + k * 0.14; b.w = 2.5 + k * 0.45; b.wy = (Math.random() - 0.5) * k * 0.5; }
    this.events.push({ t: 'break', b, v, vn }); return true;
  }
  // a pole falls the way it was pushed, or the nearest way that is clear of buildings
  aim(b, dx, dz) {
    if (b.lean > 0.2) return; const a = Math.atan2(dx, dz); for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 0]) { const s = Math.sin(a + o), c = Math.cos(a + o); b.dx = s; b.dz = c; let ok = true; for (let d = 2; d <= b.K.tall + 1; d += 1.5) if (this.world.buildSD(b.x + s * d, b.z + c * d) < 0.6) { ok = false; break; } if (ok) return; }
  }
  light(b, on) { if (b.dark === !on || !b.onLight) return; b.dark = !on; b.onLight(on, b); }
  free(b) { const W = this.world; for (const w of b.walls) W.walls.remove(w, Math.min(w.ax, w.bx), Math.min(w.az, w.bz), Math.max(w.ax, w.bx), Math.max(w.az, w.bz)); if (b.post) { const p = b.post; W.posts.remove(p, p.x - p.r, p.z - p.r, p.x + p.r, p.z + p.r); } }
  bind(b) { const W = this.world; for (const w of b.walls) W.walls.add(w, Math.min(w.ax, w.bx), Math.min(w.az, w.bz), Math.max(w.ax, w.bx), Math.max(w.az, w.bz)); if (b.post) { const p = b.post; W.posts.add(p, p.x - p.r, p.z - p.r, p.x + p.r, p.z + p.r); } }
  // put the instances where the object is now
  pose(b) {
    _r.setFromAxisAngle(Y, b.h); if (b.lean) _r.premultiply(_q.setFromAxisAngle(_a.set(b.dz, 0, -b.dx), b.lean)); // tips over towards (dx, dz)
    _m.compose(_p.set(b.x, b.y, b.z), _r, O); for (const p of b.parts) { if (p.off) _n.copy(_z); else p.local ? _n.multiplyMatrices(_m, p.local) : _n.copy(_m); p.mesh.setMatrixAt(p.i, _n); p.mesh.instanceMatrix.needsUpdate = true; } b.moved?.(b, _m);
  }
  update(dt, me, cars) {
    for (const b of this.busy) {
      b.t += dt; let still = true; const far = Math.hypot(b.x - me.x, b.z - me.z);
      if (b.st === 'ok') { // bent, still standing
        b.shake = Math.max(0, (b.shake || 0) - dt * 1.6); const want = b.to + Math.sin(b.t * 26) * 0.045 * b.shake * b.shake; if (Math.abs(want - b.lean) > 1e-4) { b.lean += (want - b.lean) * Math.min(1, dt * 22); still = false; }
      } else if (b.st === 'fall' && b.K.pole) {
        const end = 1.555; b.w += Math.sin(b.lean + 0.12) * 2.3 * dt; b.lean += b.w * dt; still = false; if (b.lean >= end) { b.lean = end; if (b.w > 0.7) { this.events.push({ t: 'thud', b, v: b.w }); b.w *= -0.16; } else { b.w = 0; b.st = 'down'; } }
      } else if (b.st === 'fall') {
        still = false; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.h += b.wy * dt; b.lean += b.w * dt; const p = this._p ||= {}; p.x = b.x; p.z = b.z; if (this.world.collide(p, 0.4, b.y)) { b.x = p.x; b.z = p.z; b.vx *= 0.5; b.vz *= 0.5; }
        const g = this.world.groundY(b.x, b.z, b.y) + Math.abs(Math.sin(b.lean)) * b.K.half; if (b.y < g) { b.y = g; if (b.vy < -1.4) { this.events.push({ t: 'thud', b, v: -b.vy * 0.4 }); b.vy *= -0.28; } else b.vy = 0; const f = Math.max(0, 1 - 4.5 * dt); b.vx *= f; b.vz *= f; b.wy *= f; const rest = Math.max(1, Math.round(b.lean / (Math.PI / 2))) * Math.PI / 2; b.w += ((rest - b.lean) * 60 - b.w * 9) * dt; if (!b.vy && Math.hypot(b.vx, b.vz) < 0.08 && Math.abs(rest - b.lean) < 0.02) { b.lean = rest; b.st = 'down'; } }
      } else if (b.st === 'down' && !b.K.pole) for (const v of cars) if (v.speed > 1.5 && Math.hypot(v.x - b.x, v.z - b.z) < v.T.L / 2 + 0.5) { const s = Math.sin(v.h), c = Math.cos(v.h), lx = (b.x - v.x) * c - (b.z - v.z) * s; if (Math.abs(lx) < v.T.W / 2 + 0.35) { b.st = 'fall'; b.t = 0; b.vx = v.vx * 1.05 + c * lx; b.vz = v.vz * 1.05 - s * lx; b.vy = 0.8 + v.speed * 0.06; b.w = 1.5 + v.speed * 0.2; b.wy = lx * 2; this.events.push({ t: 'thud', b, v: Math.min(3, v.speed * 0.3) }); break; } }
      if (!still) this.pose(b);
      if (b.t > 100 && far > 190) this.mend(b); // the municipality comes round when nobody is looking
    }
  }
  mend(b) { [b.x, b.y, b.z, b.h] = b.home; if (b.st !== 'ok') this.bind(b); b.st = 'ok'; b.hp = b.K.need; b.lean = b.to = 0; this.light(b, true); this.pose(b); this.busy.delete(b); }
}
export const local = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, ry), O);
