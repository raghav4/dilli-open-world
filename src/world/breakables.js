// Street furniture that gives way when a vehicle hits it. Poles bend first and fall on the second or
// third hit; benches, bins and barricades are knocked over at once; a hawker's cart loses its wheels first and
// is wrecked by a hard hit or a second one. Nothing gives way beside a place of worship.
import * as THREE from 'three';
import { clamp } from '../core/util.js';

const Y = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(1, 1, 1);
const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _p = new THREE.Vector3(), _a = new THREE.Vector3(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _z = new THREE.Matrix4().makeScale(0, 0, 0);
// need: how much hitting it takes. weight: kilograms thrown against the car. tall: how far it reaches when it falls
// half, top, up: how high its own middle sits when it lies on its side, upside down, or stands. rest: how it may come to lie
const KIND = {
  lamp: { need: 3, weight: 300, tall: 8.4, pole: true }, signal: { need: 3, weight: 280, tall: 4.8, pole: true }, cctv: { need: 2, weight: 200, tall: 5.6, pole: true }, // a camera goes blind at the first knock
 
  bench: { need: 1, weight: 90, half: 0.25, top: 0.85 }, bin: { need: 1, weight: 30, half: 0.24, top: 0.95 }, barricade: { need: 1, weight: 30, half: 0.12, top: 1.18 },
  cart: { need: 2, weight: 130, half: 0.53, top: 1.36, wide: 0.8, cart: true },
  canopy: { half: 0.76, top: 0.04, up: 0.76, wide: 0.85, rest: 'over', soft: 0.5 }, wheel: { half: 0.03, top: 0.335, up: 0.335, rest: 'flat', soft: 0.35 },
};
const SAG = 0.3, TRACK = 0.45; // a cart without its far wheels leans this much, on the wheels it still has
const BEND = [0, 0.13, 0.36]; // how far a pole leans after each hit

export class Breakables {
  constructor(world) { this.world = world; this.busy = new Set(); this.events = []; world.breaks = this; }
  // parts: [{ mesh, i, local }] instances that move with it. walls / post: what stops a car until it gives way
  add(kind, x, y, z, h, parts, o = {}) {
    const b = { kind, K: KIND[kind], x, y, z, h, parts, hp: KIND[kind].need, walls: o.walls || [], post: o.post, onLight: o.onLight, goods: o.goods, home: [x, y, z, h], lean: 0, to: 0, dx: 0, dz: 1, st: 'ok', t: 0 };
    for (const w of b.walls) w.o = b; if (b.post) b.post.o = b;
    if (o.kids) b.kids = o.kids.map(k => ({ kind: k.kind, K: KIND[k.kind], parent: b, at: k.at, parts: k.parts, off: local(...k.at), skew: null, st: 'on', lean: 0, dx: 0, dz: 1, t: 0 })); return b;
  }
  // A car runs into it at vn metres a second, pushing towards (dx, dz). Returns true when it gives way.
  hit(b, v, vn, dx, dz) {
    if (b.st !== 'ok' || vn < (b.K.cart ? 1.4 : 2.4) || this.world.holy.peace(b.x, b.z) || this.world.holy.peace(v.x, v.z)) return false;
    const now = performance.now(); if (now - (b.last || -1e9) < 450 && b.by === v) return false; b.last = now; b.by = v; b.t = 0;
    b.hp -= b.K.cart ? (vn > (v.T.bike ? 10 : 6.5) || v.T.m > 5000 ? 2 : 1) : !b.K.pole ? 1 : v.T.bike ? 0.5 : vn > 11 || v.T.m > 5000 ? 1.5 : 1; // a pole never goes down in one hit
    if (b.K.pole) this.aim(b, dx, dz); else if (b.K.cart) this.side(b, dx, dz); else { b.dx = dx; b.dz = dz; } this.busy.add(b);
    if (b.K.cart && b.hp > 0) { this.buckle(b, vn, dx, dz); this.events.push({ t: 'bend', b, v, vn }); return false; }
    if (b.hp > 0) { b.to = Math.max(b.to, BEND[Math.min(2, Math.ceil(b.K.need - b.hp))]); b.shake = 1; this.events.push({ t: 'bend', b, v, vn }); if (b.hp < 1.6) this.light(b, false); return false; }
    this.light(b, false); this.free(b); b.st = 'fall'; b.w = b.K.pole ? 0.5 + vn * 0.05 : 0;
    if (b.K.cart) this.wreck(b, vn, dx, dz);
    if (!b.K.pole) { const k = clamp(vn, 3, 14); b.vx = dx * k * 0.85 + v.vx * 0.15; b.vz = dz * k * 0.85 + v.vz * 0.15; b.vy = 1.1 + k * 0.14; b.w = 2.5 + k * 0.45; b.wy = (Math.random() - 0.5) * k * 0.5; }
    this.events.push({ t: 'break', b, v, vn }); return true;
  }
  // a cart goes over on its long side, whichever is nearer to the way it was pushed
  side(b, dx, dz) { if (b.sag) return; const s = Math.sin(b.h), c = Math.cos(b.h), q = dx * s + dz * c, w = Math.abs(q) > 0.15 ? Math.sign(q) : Math.random() < 0.5 ? 1 : -1; b.dx = s * w; b.dz = c * w; b.far = w; }
  // the first bump: the two far wheels come off, the cart drops on that side, the canopy hangs askew, half the goods roll away
  buckle(b, vn, dx, dz) {
    this.pose(b); b.sag = true; b.to = SAG; b.shake = 0.6; for (const k of b.kids) if (k.kind === 'wheel' && Math.sign(k.at[2]) === b.far) this.loosen(k, vn * 0.35, b.dx * 0.8 + dx * 0.3, b.dz * 0.8 + dz * 0.3, 0.6);
    const c = b.kids[0]; c.skew = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.13 * b.far, 0.06, 0.12)).setPosition(0.08, -0.09, 0.07 * b.far); this.drop(b, 1, vn * dx * 0.4 + b.dx * 1.2, vn * dz * 0.4 + b.dz * 1.2, 1.2); this.pose(b);
  }
  // wrecked: the canopy flies off, the goods go everywhere and the frame goes over with whatever wheels are left on that side
  wreck(b, vn, dx, dz) {
    this.pose(b); const k = clamp(vn, 3, 14); this.drop(b, 1, dx * k * 0.75, dz * k * 0.75, 1.4 + k * 0.16); this.drop(b, 2, dx * k * 0.65, dz * k * 0.65, 1.8 + k * 0.18); if (b.sag) { b.y += this.low(b); b.sag = false; } let n = 0;
    for (const q of b.kids) { if (q.st !== 'on') continue; const a = (Math.random() - 0.5) * 1.1, s = Math.sin(a), c = Math.cos(a), x = dx * c + dz * s, z = dz * c - dx * s; if (q.kind === 'canopy') this.loosen(q, k * 0.62, x, z, 2.2 + k * 0.12); else if (n++ < 2 || vn > 11) this.loosen(q, k * (0.7 + Math.random() * 0.5), x, z, 1.2 + k * 0.1); }
  }
  // which: 1 or 2, the two heaps on the table
  drop(b, which, vx, vz, up) { const p = b.parts[which]; if (p.off) return; p.off = true; this.loose.spill(b, 13, vx, vz, up); }
  // a piece comes off and moves by itself from here on
  loosen(k, v, dx, dz, up) {
    const e = k.kind === 'wheel', p = k.parent; _p.setFromMatrixPosition(k.m); k.x = _p.x; k.y = _p.y; k.z = _p.z; k.h = p.h; k.lean = 0; k.st = 'fall'; k.t = 0; k.vx = dx * v; k.vz = dz * v; k.vy = up; k.wy = e ? 0 : (Math.random() - 0.5) * 2; k.w = e ? 1.2 + Math.random() * 2 : 2.7 + Math.random();
    const s = Math.sin(p.h), c = Math.cos(p.h), q = e ? Math.sign(dx * s + dz * c) || 1 : 0; k.dx = e ? s * q : dx; k.dz = e ? c * q : dz; this.busy.add(k); // a wheel topples along its own axle, so that it ends up flat
  }
  low(b) { return -Math.sin(b.lean) * TRACK; } // the wheels that are left stay on the ground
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
    _m.compose(_p.set(b.x, b.y + (b.sag ? this.low(b) : 0), b.z), _r, O); for (const p of b.parts) { if (p.off) _n.copy(_z); else p.local ? _n.multiplyMatrices(_m, p.local) : _n.copy(_m); p.mesh.setMatrixAt(p.i, _n); p.mesh.instanceMatrix.needsUpdate = true; }
    if (b.kids) for (const k of b.kids) if (k.st === 'on') { k.m ||= new THREE.Matrix4(); k.m.multiplyMatrices(_m, k.off); if (k.skew) k.m.multiply(k.skew); for (const p of k.parts) { p.mesh.setMatrixAt(p.i, k.m); p.mesh.instanceMatrix.needsUpdate = true; } } b.moved?.(b, _m);
  }
  update(dt, me, cars) {
    this.loose?.update(dt);
    for (const b of this.busy) {
      b.t += dt; let still = true; const far = Math.hypot(b.x - me.x, b.z - me.z);
      if (b.st === 'ok') { // bent, still standing
        b.shake = Math.max(0, (b.shake || 0) - dt * 1.6); const want = b.to + Math.sin(b.t * 26) * 0.045 * b.shake * b.shake; if (Math.abs(want - b.lean) > 1e-4) { b.lean += (want - b.lean) * Math.min(1, dt * 22); still = false; }
      } else if (b.st === 'fall' && b.K.pole) {
        const end = 1.555; b.w += Math.sin(b.lean + 0.12) * 2.3 * dt; b.lean += b.w * dt; still = false; if (b.lean >= end) { b.lean = end; if (b.w > 0.7) { this.events.push({ t: 'thud', b, v: b.w }); b.w *= -0.16; } else { b.w = 0; b.st = 'down'; } }
      } else if (b.st === 'fall') {
        still = false; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.h += b.wy * dt; b.lean += b.w * dt; if (b.wy) { const s = Math.sin(b.wy * dt), c = Math.cos(b.wy * dt), x = b.dx; b.dx = x * c + b.dz * s; b.dz = b.dz * c - x * s; } const p = this._p ||= {}, o = reach(b), px = p.x = b.x + b.dx * o, pz = p.z = b.z + b.dz * o; if (this.world.collide(p, b.K.wide ? Math.min(b.K.wide, 0.4 + b.t * 1.5) : 0.4, b.y - lift(b))) { b.x += p.x - px; b.z += p.z - pz; b.vx *= 0.5; b.vz *= 0.5; }
        const g = this.world.groundY(b.x, b.z, b.y) + lift(b); if (b.y < g) { b.y = g; if (b.vy < -1.4) { this.events.push({ t: 'thud', b, v: -b.vy * 0.4 * (b.K.soft || 1) }); b.vy *= -0.28; } else b.vy = 0; const f = Math.max(0, 1 - 4.5 * dt); b.vx *= f; b.vz *= f; b.wy *= f; const rest = settle(b); b.w += (clamp((rest - b.lean) * 60, -42, 42) - b.w * 9) * dt; if (!b.vy && Math.hypot(b.vx, b.vz) < 0.08 && Math.abs(rest - b.lean) < 0.02) { b.lean = rest; b.st = 'down'; } }
      }
      if (!b.K.pole && (b.st === 'down' || b.st === 'fall' && b.t > 0.35)) for (const v of cars) if (v.speed > (b.K.cart ? 0.3 : 1.5) && Math.hypot(v.x - b.x, v.z - b.z) < v.T.L / 2 + 1.4) { const s = Math.sin(v.h), c = Math.cos(v.h), o = reach(b), rx = b.x + b.dx * o - v.x, rz = b.z + b.dz * o - v.z, lx = rx * c - rz * s, out = b.K.cart ? 0.75 : 0.35; if (Math.abs(rx * s + rz * c) < v.T.L / 2 + out && Math.abs(lx) < v.T.W / 2 + out) { b.st = 'fall'; b.t = 0; b.vx = v.vx * 1.05 + c * lx; b.vz = v.vz * 1.05 - s * lx; const soft = v.speed < 1.5; b.vy = soft ? 0.1 : 0.8 + v.speed * 0.06; b.w = soft ? 0 : 1.5 + v.speed * 0.2; b.wy = lx * 2; if (!soft) this.events.push({ t: 'thud', b, v: Math.min(3, v.speed * 0.3) * (b.K.soft || 1) }); still = false; break; } }
      if (!still) this.pose(b);
      if (!b.parent && b.t > 100 && far > 190) this.mend(b); // the municipality comes round when nobody is looking
    }
  }
  mend(b) { [b.x, b.y, b.z, b.h] = b.home; if (b.st !== 'ok') this.bind(b); b.st = 'ok'; b.hp = b.K.need; b.lean = b.to = 0; b.sag = false; if (b.kids) { for (const k of b.kids) { k.st = 'on'; k.skew = null; this.busy.delete(k); } for (const p of b.parts) p.off = false; this.loose.clear(b); } this.light(b, true); this.pose(b); this.busy.delete(b); }
}
// how high the middle of a tumbling thing is above the ground, and the way up it will settle
const lift = b => { const c = Math.cos(b.lean), K = b.K; return Math.abs(Math.sin(b.lean)) * K.half + (c > 0 ? c * (K.up || 0) : -c * (K.top || 0)); };
const reach = b => b.K.cart ? Math.sin(b.lean) * 0.6 : 0; // a cart on its side lies away from the point it turned over
const settle = b => { const q = Math.PI / 2, n = b.lean / q; return (b.K.rest ? 2 * Math.max(0, Math.round((n - (b.K.rest === 'over' ? 2 : 1)) / 2)) + (b.K.rest === 'over' ? 2 : 1) : Math.max(1, Math.round(n))) * q; };
export const local = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, ry), O);
