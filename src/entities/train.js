// Trains you can drive. A rake standing in the yard has an engine at the end with the longer clear run; one shut in on a siding has none.
// Climb into the cab and the rake leaves its place, follows the real tracks from there, and stops by itself before a dead end or another train.
import * as THREE from 'three';
import { Grid, clamp, damp, dampAngle } from '../core/util.js';
import { POSE } from './human.js';

export const ENGINE = { name: 'WAP-7 engine', L: 20.6, W: 3.1, H: 3.9, seat: [0, 0, 8] };
// metres per second, and per second squared. A real one is slower off the mark, but the whole line is only 2.6 km
const TOP = 31, BACK = 12, PULL = 0.95, BRAKE = 1.5, HARD = 3, CALM = 1.15, NOSE = 10.6, TAIL = 12.2, BED = 0.53, DOOR = 7.6, OUT = 2.15, RUN = 350; // RUN: a rake that could not even go this far stays where it is
const key = q => q[0] + ',' + q[1], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const at = (rt, s) => { const { p, d } = rt; s = clamp(s, 0, d.at(-1)); let lo = 0, hi = d.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (d[m] <= s) lo = m; else hi = m; } const t = (s - d[lo]) / (d[hi] - d[lo] || 1); return [p[lo][0] + (p[hi][0] - p[lo][0]) * t, p[lo][1] + (p[hi][1] - p[lo][1]) * t]; };
const inside = (c, x, z) => { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.h), k = Math.cos(c.h); return [dx * k - dz * s, dx * s + dz * k]; };

// how the tracks join. Points shared by two tracks have exactly the same place on the map
class Tracks {
  constructor(rails, lines) {
    this.at = new Map(); this.main = new Set(); const put = (a, b) => (this.at.get(key(a)) || this.at.set(key(a), []).get(key(a))).push(b);
    for (const p of rails) for (let i = 2; i < p.length; i += 2) { const a = [p[i - 2], p[i - 1]], b = [p[i], p[i + 1]]; if (far(a, b) > 0.01) { put(a, b); put(b, a); } }
    for (const l of lines) for (let i = 1; i < l.p.length; i++) this.main.add(key(l.p[i - 1]) + '|' + key(l.p[i])).add(key(l.p[i]) + '|' + key(l.p[i - 1]));
  }
  // on from b, coming from a: the straightest way ahead, and the main line where there is a choice
  next(a, b) { const l = far(a, b) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; let best = null, bs = 0; for (const q of this.at.get(key(b)) || []) { const m = far(b, q), c = ((q[0] - b[0]) * ux + (q[1] - b[1]) * uz) / m, v = c + (this.main.has(key(b) + '|' + key(q)) ? 0.04 : 0); if (c > 0.86 && v > bs) { bs = v; best = q; } } return best; }
  on(list, room = 3200) { const seen = new Set(list.map(key)); let L = 0; while (L < room) { const q = this.next(list.at(-2), list.at(-1)); if (!q || seen.has(key(q))) break; L += far(q, list.at(-1)); seen.add(key(q)); list.push(q); } return list; }
  // the whole way through one track and on from both its ends. o: where that track starts on it
  route(p, flip) { let q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1]]); if (flip) q.reverse(); const n = q.length, back = this.on([...q].reverse()).slice(n).reverse(); q = [...back, ...this.on(q)]; const d = [0]; for (let i = 1; i < q.length; i++) d.push(d[i - 1] + far(q[i], q[i - 1])); return { p: q, d, L: d.at(-1), o: d[back.length] }; }
}

export class Trains {
  constructor(world, lines) { Object.assign(this, { world, lines, tracks: new Tracks(world.rails, lines), yard: new Grid(30), rakes: [], out: [], me: null }); }
  // used: [x, z, track, heading, metres along it, kind] for each vehicle in the yard. Finds the rakes and gives each its engine
  sort(used) {
    const W = this.world, by = new Map(); for (const u of used) (by.get(u[2]) || by.set(u[2], []).get(u[2])).push(u);
    for (const [w, list] of by) { list.sort((a, b) => a[4] - b[4]); let g = []; for (const u of list) { if (g.length && u[4] - g.at(-1)[4] > 26) { this.rakes.push({ w, u: g }); g = []; } g.push(u); } this.rakes.push({ w, u: g }); }
    for (const r of this.rakes) { r.cars = r.u.map(u => ({ x: u[0], z: u[1], h: u[3], s: u[4], k: u[5] })); for (const c of r.cars) this.yard.add(c, c.x, c.z); }
    for (const r of this.rakes) {
      const p = W.rails[r.w]; let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); const own = new Set(r.cars); let best = null;
      for (const flip of [false, true]) { const rt = this.tracks.route(p, flip), s = c => rt.o + (flip ? L - c.s : c.s), lead = Math.max(...r.cars.map(s)), run = this.clear(rt, lead + 12, rt.L - 4, own) - lead - 12; if (!best || run > best.run) best = { rt, run, s }; }
      if (best.run < RUN) { for (const c of r.cars) c.y = W.railH(c.x, c.z) + BED; continue; } r.free = true;
      const C = r.cars.map(c => [best.s(c), c]).sort((a, b) => b[0] - a[0]), s0 = C.length > 1 ? C[1][0] + 23.2 : C[0][0]; C[0][0] = s0; C[0][1].k = 'loco'; r.rt = best.rt; r.s = s0; r.cars = C.map(([s, c]) => Object.assign(c, { o: s0 - s })); r.run = best.run; this.set(r, s0);
    }
    for (const r of this.rakes) for (const c of r.cars) c.walls = W.addBoxWalls(c.x, c.z, 1.62, c.k === 'loco' ? 10 : 11.8, c.h, 4);
    this.yard.clear(); for (const r of this.rakes) for (const c of r.cars) this.yard.add(c, c.x, c.z); return this.rakes.flatMap(r => r.cars);
  }
  // put every vehicle of a train where it belongs with the engine at s, each on its two bogies
  set(T, s) { for (const c of T.cars) { const a = at(T.rt, s - c.o + 8.5), b = at(T.rt, s - c.o - 8.5), ya = this.world.railH(...a), yb = this.world.railH(...b); c.x = (a[0] + b[0]) / 2; c.z = (a[1] + b[1]) / 2; c.y = (ya + yb) / 2 + BED; c.h = Math.atan2(a[0] - b[0], a[1] - b[1]); c.pitch = -Math.atan2(ya - yb, far(a, b)); } }
  // how far along the route from a towards b it stays free of standing trains
  clear(rt, a, b, own) { const n = Math.sign(b - a) * 3; for (let s = a; (b - s) * n > 0; s += n) { const p = at(rt, s); let hit = false; this.yard.near(p[0], p[1], 14, c => { if (own.has(c)) return; const [x, z] = inside(c, p[0], p[1]); if (Math.abs(x) < 3.1 && Math.abs(z) < 12.4) hit = true; }); if (hit) return s - n * 2.5; } return b; }
  // does your way, from one end to the other, touch this line?
  cross(line) { const T = this.me; T.x_ ||= new Map(); if (!T.x_.has(line)) { let hit = false; for (let s = T.lo - T.end; s < T.hi + NOSE && !hit; s += 9) { const a = at(T.rt, s); hit = line.p.some(q => Math.abs(q[0] - a[0]) < 5 && Math.abs(q[1] - a[1]) < 5 && Math.hypot(q[0] - a[0], q[1] - a[1]) < 4.2); } T.x_.set(line, hit); } return T.x_.get(line); }
  busy(line) { return this.out.some(T => T.cars.some(c => line.p.some((q, i) => { if (!i) return false; const a = line.p[i - 1], l = far(a, q) || 1, t = clamp(((c.x - a[0]) * (q[0] - a[0]) + (c.z - a[1]) * (q[1] - a[1])) / (l * l)); return Math.hypot(c.x - a[0] - (q[0] - a[0]) * t, c.z - a[1] - (q[1] - a[1]) * t) < 3.6; }))); }
  // the drawing: rakes in the yard are fixed instances (mesh, i); one that has left is drawn here
  meshes(make) { this.draw_ = make; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.V = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1); this.none = new THREE.Vector3(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); }
  show(c, on) { this.M.compose(this.V.set(c.x, c.y, c.z), this.Q.setFromEuler(this.E.set(0, c.h, 0)), on ? this.one : this.none); c.mesh.setMatrixAt(c.i, this.M); c.mesh.instanceMatrix.needsUpdate = true; }
  solid(T, on) { const W = this.world; for (const c of T.cars) { if (on && !c.walls) { c.walls = W.addBoxWalls(c.x, c.z, 1.62, c.k === 'loco' ? 10 : 11.8, c.h, 4); this.yard.add(c, c.x, c.z); } else if (!on && c.walls) { for (const w of c.walls) W.walls.remove(w, Math.min(w.ax, w.bx), Math.min(w.az, w.bz), Math.max(w.ax, w.bx), Math.max(w.az, w.bz)); c.walls = null; this.yard.remove(c, c.x, c.z); } } }
  wake(r) {
    let T = r.out; this.solid(r, false); if (!T) { for (const c of r.cars) this.show(c, false); T = r.out = { type: 'train', T: ENGINE, r, rt: r.rt, cars: r.cars, s: r.s, v: 0, vx: 0, vz: 0, speed: 0, thr: 0, hp: 100, wait: 0 }; this.out.push(T); }
    const own = new Set(T.cars), end = T.cars.at(-1).o + (T.cars.length > 1 ? TAIL : NOSE); T.end = end; T.hi = Math.max(T.s, this.clear(T.rt, T.s + NOSE, T.rt.L - 4, own) - NOSE); T.lo = Math.min(T.s, this.clear(T.rt, T.s - end, 4, own) + end); T.v = 0; T.x_ = null; return T;
  }
  // back to its place in the yard once nobody can see either end of the move
  home(T) { const r = T.r; this.solid(T, false); this.out.splice(this.out.indexOf(T), 1); r.out = null; this.set(r, r.s); for (const c of r.cars) this.show(c, true); this.solid(r, true); }
  // the engine beside somebody on foot, or the coach
  beside(p) { let e = null, k = null, d = 9; for (const r of this.rakes) for (const c of r.cars) { if (Math.abs(c.x - p.x) > 14 || Math.abs(c.z - p.z) > 14 || Math.abs(p.y - c.y) > 2.2) continue; const [x, z] = inside(c, p.x, p.z); if (Math.abs(z) > 12.6 || Math.abs(x) > 3) continue; if (r.free && c === r.cars[0]) return { r, c }; if (Math.abs(x) < d) { d = Math.abs(x); k = { r, c, coach: true }; } } return e || k; }
  // late: the hint about a coach, for when nothing nearer has one
  tip(p, late) {
    if (p.st === 'train') { const T = this.me; if (T.wait > 0) return 'Hold on, another train is passing'; if (T.speed < 0.6) return T.s > T.hi - 2 && T.thr >= 0 ? 'End of the line   [S] Go back   [F] Get off' : T.s < T.lo + 2 && T.thr < 0 ? 'No room behind   [W] Go forward   [F] Get off' : '[F] Get off'; return T.red ? 'Red signal, braking' : ''; }
    if (p.st !== 'foot') return ''; const b = this.beside(p); if (!b) return ''; if (!b.coach) return '[F] Drive the train'; if (!late) return '';
    let e = b.r.cars[0]; if (!b.r.free) { let m = 1e9; for (const r of this.rakes) if (r.free) { const c = r.cars[0], d = Math.hypot(c.x - p.x, c.z - p.z); if (d < m) { m = d; e = c; } } }
    const d = Math.hypot(e.x - p.x, e.z - p.z), a = Math.atan2(e.x - p.x, -(e.z - p.z)); return `${b.r.free ? 'The engine is' : 'This one is shut in. An engine that can go is'} ${Math.round(d / 10) * 10} m ${['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(a / (Math.PI / 4)) + 8 & 7]}`;
  }
  // the engines you can drive, for the maps
  marks(out) { for (const r of this.rakes) if (r.free && r.out !== this.me) out.push({ x: r.cars[0].x, z: r.cars[0].z, s: 'en' }); }
  // ---- getting in: along the engine to the cab door, then up the steps
  board(p) { const b = this.beside(p); if (!b || b.coach) return false; const [x] = inside(b.c, p.x, p.z); p.low = false; p.st = 'cab'; p.speed = 0; p.en = { r: b.r, side: x < 0 ? -1 : 1, t: 0, up: false }; return true; }
  spot(c, side, out = OUT, z = DOOR) { const s = Math.sin(c.h), k = Math.cos(c.h); return { x: c.x + k * side * out + s * z, z: c.z - s * side * out + k * z }; }
  climbing(dt, p) {
    const E = p.en, c = E.r.cars[0], D = this.spot(c, E.side), k = Math.min(1, dt * 12); E.t += dt; p.speed = 0; p.bob = 0;
    if (!E.up) { const dx = D.x - p.x, dz = D.z - p.z, d = Math.hypot(dx, dz), go = Math.min(d, 4.6 * dt); if (d > 0.02) { p.x += dx / d * go; p.z += dz / d * go; } p.y = damp(p.y, this.world.groundY(p.x, p.z, p.y), 18, dt); p.h = dampAngle(p.h, d > 0.3 ? Math.atan2(dx, dz) : c.h - E.side * Math.PI / 2, 14, dt); p.ph += 4.6 * dt * 2.4; POSE.walk(p.pose, p.ph, 0.7, k); if (d < 0.12 || E.t > 6) { E.up = true; E.t = 0; E.x = p.x; E.y = p.y; E.z = p.z; } return; }
    const u = clamp(E.t / 0.95), e = u * u * (3 - 2 * u), q = this.spot(c, E.side, 0.75); p.h = dampAngle(p.h, c.h - E.side * Math.PI / 2, 14, dt); p.x = E.x + (q.x - E.x) * e; p.z = E.z + (q.z - E.z) * e; p.y = E.y + (c.y + 1.15 - E.y) * e; p.bob = POSE.climb(p.pose, u * 0.6, k) || 0;
    if (u >= 1) { const T = this.me = p.train = this.wake(E.r); T.side = E.side; T.wait = 0; p.st = 'train'; p.events.push({ t: 'cab' }); this.carry(p); }
  }
  carry(p) { const T = this.me, c = T.cars[0], q = this.spot(c, 0, 0, 4); T.x = c.x; T.z = c.z; T.y = c.y; T.h = c.h; T.fwd = T.v; T.speed = Math.abs(T.v); T.vx = Math.sin(c.h) * T.v; T.vz = Math.cos(c.h) * T.v; p.x = q.x; p.z = q.z; p.y = c.y; p.h = c.h; p.speed = T.speed; }
  // ---- driving. W pulls, S brakes and then backs up, Space is the emergency brake
  drive(dt, inp, p) {
    const T = this.me, f = T.wait > 0 ? 0 : inp.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']), hard = inp.down('Space'), v0 = T.v; T.thr = f; T.hard = hard && T.speed > 0.5; inp.back = f < 0; T.rest = T.v === 0 ? (T.rest || 0) + dt : 0;
    const slow = a => { T.v = Math.abs(T.v) <= a * dt ? 0 : T.v - Math.sign(T.v) * a * dt; }; if (hard) slow(HARD); else if (f && f * T.v < 0) slow(BRAKE); else if (f && (T.v || T.rest > 0.45)) T.v += f * PULL * (1 - (T.v / (f > 0 ? TOP : BACK)) ** 2) * dt; else slow(0.08);
    const room = T.v < 0 ? T.s - T.lo : T.hi - T.s, most = Math.sqrt(2 * CALM * Math.max(0, room)); T.red = Math.abs(T.v) > most - 0.3; if (Math.abs(T.v) > most) T.v = Math.sign(T.v) * (room < 0.4 ? 0 : most); T.s = clamp(T.s + T.v * dt, T.lo, T.hi); if (T.v && v0 === 0) p.events.push({ t: 'jerk' });
    this.set(T, T.s); this.carry(p); if (T.speed > 1.5) this.strike(T, p); if (inp.press('KeyH')) p.events.push({ t: 'whistle' }); if (inp.press('KeyF', 'Enter')) { if (T.speed < 0.6) this.off(p); else p.events.push({ t: 'moving' }); }
  }
  // whoever is on the track in front. World and people see to it that nobody is hurt near a place of worship
  strike(T, p) {
    const n = Math.sign(T.v), c = T.v > 0 ? T.cars[0] : T.cars.at(-1), L = c.k === 'loco' ? 10.3 : 12, sp = T.speed; p.peds.near(c.x, c.z, 14, q => { if (q.st === 'fall' || q.st === 'down' && q.hp <= 0 || Math.abs((q.y || 0) - c.y) > 2.2) return; const [x, z] = inside(c, q.x, q.z); if (Math.abs(x) < 1.75 && Math.abs(z) < L + 0.4 && z * n > 0) p.peds.hit(q, sp * 9, T.vx * 0.85 + Math.cos(c.h) * (x < 0 ? -3 : 3), T.vz * 0.85 - Math.sin(c.h) * (x < 0 ? -3 : 3), Math.min(5, 1.5 + sp * 0.2), T); });
    for (const v of p.fleet.live) { if (Math.abs(v.x - c.x) > 20 || Math.abs(v.z - c.z) > 20 || Math.abs(v.y - c.y) > 2.2) continue; const [x, z] = inside(c, v.x, v.z); if (Math.abs(x) < 1.6 + v.T.W / 2 && Math.abs(z) < L + v.T.W / 2) { if (v.hp > 0) { v.damage(sp * 9); p.events.push({ t: 'ram', v, sp }); } v.sleep = 0; v.vx = T.vx * 1.05 + Math.cos(c.h) * (x < 0 ? -2 : 2); v.vz = T.vz * 1.05 - Math.sin(c.h) * (x < 0 ? -2 : 2); } }
  }
  off(p, force) {
    const T = this.me; if (!T) return; const c = T.cars[0]; let q = null; for (const side of [T.side, -T.side]) { const a = this.spot(c, side), b = { ...a }; this.world.collide(b, 0.34, c.y); if (!q || far([a.x, a.z], [b.x, b.z]) < 0.2 && !q.ok) q = { ...a, side, ok: far([a.x, a.z], [b.x, b.z]) < 0.2 }; if (q.ok) break; }
    T.v = T.speed = T.vx = T.vz = 0; this.solid(T, true); this.me = p.train = null; p.speed = 0; p.vy = 0; p.ground = true; p.bob = 0; p.events.push({ t: 'down' }); if (force) { p.st = 'foot'; p.x = q.x; p.z = q.z; p.y = this.world.groundY(q.x, q.z, c.y); return; }
    const i = this.spot(c, q.side, 0.75); p.st = 'exit'; p.t = 0; p.en = { x0: i.x, y0: c.y + 1.15, z0: i.z, x1: q.x, z1: q.z, h: Math.atan2(q.x - i.x, q.z - i.z), len: 0.8 }; p.x = i.x; p.y = c.y + 1.15; p.z = i.z;
  }
  update(p) {
    for (const T of [...this.out]) if (T !== this.me && T.cars.every(c => Math.hypot(c.x - p.x, c.z - p.z) > 340)) { const x = T.cars.map(c => [c.x, c.z]); this.set(T.r, T.r.s); const near = T.cars.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 300); T.cars.forEach((c, i) => { [c.x, c.z] = x[i]; }); this.set(T, T.s); if (!near) this.home(T); }
    const n = {}; for (const T of this.out) for (const c of T.cars) { const m = this.draw_(c.k); n[c.k] ??= 0; if (n[c.k] >= m.instanceMatrix.count) continue; m.setMatrixAt(n[c.k]++, this.M.compose(this.V.set(c.x, c.y, c.z), this.Q.setFromEuler(this.E.set(c.pitch, c.h, 0)), this.one)); } this.draw_.each((k, m) => { if (m.count || n[k]) m.instanceMatrix.needsUpdate = true; m.count = n[k] || 0; });
  }
}
