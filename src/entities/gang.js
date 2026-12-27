// Nazar's men: the people who fight back. On foot they come as a group but take turns, so every blow can be seen
// coming, blocked or stepped away from. On motorcycles they ride up beside you, in cars they push, and in tow trucks they
// work until somebody disturbs them. Near a place of worship nobody fights: they stand and wait.
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp, wrap } from '../core/util.js';
import { makeLook } from './peds.js';
import { POSE, rgb } from './human.js';
import { dent } from './damage.js';
import { TYPES } from './vehicleModels.js';

const R = Math.random, TURNS = 2, NAVY = [...rgb('#22365e'), 0.95], SLATE = [...rgb('#1c222d'), 0.95], CAP = rgb('#16243f');
export const nazarMan = (o = {}) => ({ ...makeLook('man'), av: R() < 0.5 ? 'm08' : 'm14', top: NAVY, bot: SLATE, hat: R() < 0.55 ? 'cap' : null, hatCol: CAP, scale: 0.98 + R() * 0.06, ...o });

export class Gang {
  constructor(G) {
    this.G = G; this.men = []; this.rides = []; this.sticks = []; this.tip = ''; this.size = 0;
    // a small arrow over each of them, green to red with what he has left
    const g = new THREE.ConeGeometry(0.085, 0.17, 4).rotateX(Math.PI); this.mk = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), 16); this.mk.setColorAt(0, new THREE.Color()); this.mk.frustumCulled = false; this.mk.count = 0; this.mk.renderOrder = 5; G.scene.add(this.mk); this.M = new THREE.Matrix4(); this.C = new THREE.Color();
  }
  // o: { hp, arm, hit: what a blow costs you, boss, name }
  man(x, z, h, look, o = {}) { if (look?.arm !== undefined && o.arm === undefined) o = { ...o, arm: look.arm }; const arm = o.arm === undefined ? (R() < 0.6 ? 'lathi' : null) : o.arm, hp = o.hp || 80; const p = this.G.peds.add(x, z, h, look || nazarMan(), { st: 'foe', foe: true, keep: true, hit: arm ? 9 : 6, cd: 0.4 + R() * 0.8, wind: 0, pt: 9, stun: 0, side: R() < 0.5 ? 1 : -1, wt: 0, ...o, arm, hp, max: hp }); p.ctl = (p, dt) => this.think(p, dt); this.men.push(p); this.size = Math.max(this.size, this.up().length); return p; }
  up() { return this.men.filter(p => p.hp > 0 && !p.beat); }
  get left() { return this.up().length + this.rides.filter(v => v.driver).length; }
  clear() {
    const T = this.G.traffic; for (const p of this.men) { p.keep = false; p.foe = false; p.ctl = null; p.arm = null; if (!['fall', 'down', 'rise'].includes(p.st)) { p.st = 'walk'; p.t = 8; } } for (const v of this.rides) { v.gang = null; v.hazard = false; v.keep = v === this.G.player.veh; if (v.driver && v.driver !== this.G.player) { v.ai = { k: 'civ', d: T.D[0], s: 0, lane: 0, next: null, spd: 1, stuck: 0, ghost: 0, rev: 0, horn: 9, panic: 0 }; T.rejoin(v); } } this.men = []; this.rides = []; this.sticks = []; this.size = 0; this.G.player.foe = null; this.G.fleet.cargo.length = 0; this.tip = '';
  }
  // how far a point is from the side of a vehicle
  gap(v, x, z) { const s = Math.sin(v.h), c = Math.cos(v.h), dx = x - v.x, dz = z - v.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - v.T.W / 2), Math.max(0, Math.abs(dx * s + dz * c) - v.T.L / 2)); }

  // a car stands between the two of you: the corner to walk to, by the shorter way round. Null if the way is clear
  round(p, P) {
    const F = this.G.fleet, near = [], look = v => { const R_ = v.T?.L || TYPES[v.type].L; if (v !== P.aboard && Math.hypot(v.x - p.x, v.z - p.z) < R_ / 2 + 3) near.push(v); }; for (const v of F.live) look(v); F.grid.near(p.x, p.z, 7, q => { if (F.parked.has(q)) look(q); });
    for (const v of near) {
      const T = v.T || TYPES[v.type], s = Math.sin(v.h), c = Math.cos(v.h), hw = T.W / 2 + 0.24, hl = T.L / 2 + 0.24, to = q => { const x = q.x - v.x, z = q.z - v.z; return [x * c - z * s, x * s + z * c]; }, A = to(p), B = to(P);
      const hits = (a, b) => { let t0 = 0, t1 = 1; for (const [i, w] of [[0, hw], [1, hl]]) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-5) { if (Math.abs(a[i]) >= w) return false; continue; } const u = (-w - a[i]) / d, q = (w - a[i]) / d; t0 = Math.max(t0, Math.min(u, q)); t1 = Math.min(t1, Math.max(u, q)); } return t0 < t1 - 1e-3; }; if (!hits(A, B)) continue;
      let best = null, bs = 1e9; for (const x of [1, -1]) for (const y of [1, -1]) { const C = [x * (hw + 0.22), y * (hl + 0.22)], d = Math.hypot(C[0] - A[0], C[1] - A[1]); if (d < 0.35 || hits(A, C)) continue; const g = d + Math.hypot(C[0] - B[0], C[1] - B[1]) + (hits(C, B) ? 2.5 : 0) + (p.via === x * 2 + y ? -0.8 : 0); if (g < bs) { bs = g; best = [C, x * 2 + y]; } }
      if (best) { p.via = best[1]; const [l, f] = best[0]; return { x: v.x + c * l + s * f, z: v.z - s * l + c * f }; }
    }
    p.via = 0; return null;
  }

  // ---------------------------------------------------------------- on foot
  think(p, dt) {
    const G = this.G, P = G.player, W = G.world, T = performance.now() / 1000 + p.seed, k = Math.min(1, dt * 11); p.st = 'foe'; p.cd -= dt; p.bob = 0; p.y = damp(p.y, W.groundY(p.x, p.z, p.y), 14, dt); if (p.boss && p.hp <= 1 && !p.beat) p.beat = 1;
    if (p.beat) { p.bob = POSE.kneel(p.pose, Math.min(1, dt * 5), p.beat > 1 ? 1 : 0); return; }
    const dx = P.x - p.x, dz = P.z - p.z, D = Math.hypot(dx, dz) || 1, h = Math.atan2(dx, dz), v = P.aboard;
    if (p.stun > 0) { p.stun -= dt; p.wind = 0; const f = Math.exp(-dt * 7); p.x += p.px * dt; p.z += p.pz * dt; p.px *= f; p.pz *= f; W.collide(p, 0.32, p.y); p.bob = 0; POSE.reel(p.pose, 1 - p.stun / p.stunT, Math.min(1, dt * 20)); return; }
    if (p.tired > 0) { p.tired -= dt; p.wind = 0; p.h = dampAngle(p.h, h, 2, dt); POSE.tired(p.pose, T, Math.min(1, dt * 9)); return; } p.press = Math.max(0, (p.press || 0) - dt * 0.8);
    if (p.shut > 0) { p.shut -= dt; p.h = dampAngle(p.h, h, 9, dt); p.bob = POSE.guard(p.pose, Math.min(1, dt * 24)); if (p.shut <= 0 && p.back) { p.back = false; p.W = p.arm ? 0.80 : 0.58; p.wind = p.W; p.did = false; p.hand = !p.hand; } return; }
    if (G.story.mute || G.ending || P.hp <= 0 || W.holy.peace(p.x, p.z) || W.holy.peace(P.x, P.z)) { p.wind = 0; p.h = dampAngle(p.h, h, 5, dt); if (!G.story.mute && D < 3 && P.hp > 0) G.peds.move(p, h + Math.PI, 1.4, dt, h); else POSE.idle(p.pose, T, k * 0.5); return; }
    const reach = p.arm ? 1.5 : 1.08, near = v ? this.gap(v, p.x, p.z) + 0.55 : D;
    if (p.wind > 0) { // the arm is already up: he can still be hit, or stepped away from
      p.wind -= dt; const t = 1 - p.wind / p.W; p.h = dampAngle(p.h, h, t < 0.4 ? 10 : 1.5, dt); if (t < 0.5 && near > reach - 0.3) { p.x += Math.sin(p.h) * 1.9 * dt; p.z += Math.cos(p.h) * 1.9 * dt; W.collide(p, 0.32, p.y); G.fleet.block(p, 0.32); } p.arm ? POSE.swing(p.pose, t, Math.min(1, dt * 30)) : POSE.punch(p.pose, t, p.hand); if (!p.did && t > (p.arm ? 0.54 : 0.5)) { p.did = true; this.strike(p, near, v, reach); } if (p.wind <= 0) { p.cd = (0.5 + R() * 0.9) * (p.boss ? 0.7 : 1); p.wt = p.boss ? 0 : 1.2 + R(); p.go = false; } return;
    }
    if (p.block > 0.4) { p.block = 0; p.off = (R() - 0.5) * 2.6; p.side = -p.side; } p.off = (p.off || 0) * Math.max(0, 1 - dt * 1.4); p.wt = Math.max(0, p.wt - dt);
    if (p.go || near > 5.5) {
      const way = !v && (near > reach - 0.2 || p.via) && this.round(p, P); if (way) { p.off = 0; G.peds.move(p, Math.atan2(way.x - p.x, way.z - p.z), near > 4 ? 5.15 : 3.3, dt); } else if (near > reach - 0.2) G.peds.move(p, h + p.off, near > 4 ? 5.15 : 3.3, dt); else if (p.cd <= 0) { p.heavy = p.boss && (p.n = (p.n || 0) + 1) % 3 === 0; p.W = p.heavy ? 1.25 : p.arm ? 0.86 : 0.62; p.wind = p.W; p.did = false; p.hand = !p.hand; if (p.heavy) G.audio.grunt(1, 0.72); } else { p.h = dampAngle(p.h, h, 9, dt); POSE.ready(p.pose, T, k, p.arm); }
    } else { // not his turn: keep a ring round you, always facing in
      const a = Math.atan2(p.x - P.x, p.z - P.z) + p.side * 0.45, r = 2.75, tx = P.x + Math.sin(a) * r, tz = P.z + Math.cos(a) * r, d = Math.hypot(tx - p.x, tz - p.z); if (d > 0.3) G.peds.move(p, Math.atan2(tx - p.x, tz - p.z), 1.35, dt, h); else { p.h = dampAngle(p.h, h, 9, dt); POSE.ready(p.pose, T, k, p.arm); } if (R() < dt * 0.25) p.side = -p.side;
    }
  }
  // his blow lands, or does not
  strike(p, near, v, reach) {
    const G = this.G, P = G.player, A = G.audio, k = p.hit * (p.heavy ? 1.7 : 1); p.took = 0; A.whoosh(p.arm ? 1 : 0.6); const spent = (a, b) => { if (p.boss) p.tired = p.heavy ? b : a; }; /* a big man gets his breath back after every swing, and that is your chance */ if (near > reach + 0.4) return spent(1.25, 2);
    if (v) { if (v.T.bike) { P.hurt(k * 0.7, 'gang'); A.stick(true); } else { v.damage(k * 0.32, 10); const s = Math.sin(v.h), c = Math.cos(v.h), dx = p.x - v.x, dz = p.z - v.z; dent(v, dx * c - dz * s, dx * s + dz * c, 2.4); A.thud(); } G.rig.kick(0.14); return; }
    if (P.st !== 'foot' && P.st !== 'enter' && P.st !== 'exit') return; const to = Math.atan2(p.x - P.x, p.z - P.z), s = Math.sin(p.h), c = Math.cos(p.h); if (Math.abs(wrap(to + Math.PI - p.h)) > 1) return spent(1.25, 2);
    if (P.guard && Math.abs(wrap(to - P.h)) < 1.35) { if (P.guardT < 0.32) { this.stagger(p, p.boss ? 1.5 : 1.25, -s * 2.2, -c * 2.2); p.wind = 0; p.go = false; P.pt = 9; A.parry(); G.rig.kick(0.16); G.fx.sparks(p.x - s * 0.5, p.z - c * 0.5, p.arm === 'paana' ? 9 : 3, 1.35); this.parries = (this.parries || 0) + 1; } else { P.hurt(k * (p.heavy ? 0.4 : 0.14), 'gang'); A.block(); G.rig.kick(0.1); P.x += s * 0.12; P.z += c * 0.12; spent(0.9, 1.6); } return; }
    P.hurt(k, 'gang'); P.reel = 0.3; p.arm ? A.stick(true) : A.punch(true); G.rig.kick(0.3); if (R() < 0.4) A.grunt(0.7, 1); if (p.heavy && P.hp > 0) P.tumble(s * 3.4, c * 3.4, 2);
  }
  stagger(p, t, px, pz) { p.stun = p.stunT = t; p.px = px; p.pz = pz; }
  // your blow lands on one of them
  struck(p) {
    const G = this.G, P = G.player, A = G.audio, arm = P.arm, s = Math.sin(P.h), c = Math.cos(P.h), last = P.combo % 4 === 3, open = p.stun > (p.boss ? 0.05 : 0.5); if (p.beat) return;
    if (p.boss && !open && !(p.tired > 0)) { // he sees that one coming. Keep hammering at him and he swings back
      p.hp -= arm ? 5 : 2; A.block(); G.fx.sparks(p.x - s * 0.45, p.z - c * 0.45, 3, 1.35); G.rig.kick(0.06); P.pt = Math.min(P.pt, 0.2); if (!(p.wind > 0)) { p.shut = 0.45; p.press = (p.press || 0) + 1; if (p.press >= 2.4) { p.press = 0; p.shut = 0; p.heavy = true; p.W = 1.05; p.wind = p.W; p.did = false; A.grunt(1, 0.72); } } if ((this.shuts = (this.shuts || 0) + 1) % 5 === 2) G.hud.message('He is guarding. Let him swing first, then hit him', 2.6); if (p.hp <= 1) p.hp = 1; return; }
    if (!p.boss && !open && p.shut > 0) { p.hp = Math.max(1, p.hp - (arm ? 8 : 3)); A.block(); G.rig.kick(0.05); P.pt = Math.min(P.pt, 0.3); return; } /* he has covered up */
    p.hp -= (arm ? 24 : 14) * (p.tired > 0 ? 1.25 : 1) * (last ? 1.45 : 1) * (open ? 1.5 : 1); arm ? A.stick(true) : A.punch(true); if (R() < 0.6) A.grunt(0.8, 1.1); G.rig.kick(last || arm ? 0.2 : 0.12); G.fx.dust(p.x - s * 0.2, p.z - c * 0.2, 2, [0.5, 0.46, 0.4], 1.4);
    if (P.weapon.stick && --P.armN <= 0) { P.arm = null; A.crack(); G.hud.message('The stick broke', 2); } if (p.boss) { if (p.hp <= 1) { p.hp = 1; p.beat = 1; p.wind = 0; this.drop(p); return; } p.x += s * 0.07; p.z += c * 0.07; if ((p.took = (p.took || 0) + 1) >= 3) { p.took = 0; p.stun = p.tired = 0; p.shut = 0.7; p.cd = 0.25; P.x -= s * 0.35; P.z -= c * 0.35; P.pt = Math.min(P.pt, 0.1); A.whoosh(0.7); A.grunt(1, 0.8); } return; } /* three good ones, then he shoves you off and his guard is up again */
    if (p.hp <= 0 || last && !open) { G.peds.hit(p, 0, s * 3, c * 3, 1.6, null); p.hp = Math.max(0, p.hp); p.wind = 0; if (R() < 0.7 || p.hp <= 0) this.drop(p); } else if (!(p.wind > 0 && p.wind < p.W * 0.80)) { if (!open && (p.took = (p.took || 0) + 1) >= 2) { p.took = 0; p.stun = p.wind = 0; p.shut = 0.5; p.back = true; } else this.stagger(p, Math.max(p.stun, 0.4), s * 2.4, c * 2.4); } /* two in a row and he covers up, then comes back at you: a well-timed block is what opens him. Also, too late to stop an arm that is already coming down */
  }
  // whatever he was holding falls where he falls, and anybody can pick it up
  drop(p) { if (!p.arm) return; const a = R() * 6.28; this.sticks.push({ arm: p.arm, x: p.x + Math.sin(a) * 0.5, z: p.z + Math.cos(a) * 0.5, h: R() * 6.28, y: 1.1, vy: 0, t: 40 }); p.arm = null; p.hit = 6; if (this.sticks.length > 8) this.sticks.shift(); }

  // ---------------------------------------------------------------- on wheels
  // style: bike (rides beside you and swings), ram (pushes you), work (tow trucks), or a function of its own
  ride(type, x, z, h, o = {}) { const G = this.G, v = G.fleet.spawn(type, x, z, h, o.col && rgb(o.col)); v.keep = true; v.gang = true; v.driver = nazarMan(o.driver); v.crew = o.crew ?? 1; if (v.T.bike) v.pass = [nazarMan({ arm: 'lathi', hat: 'cap' })]; v.ai = { k: 'gang', style: o.style || (v.T.bike ? 'bike' : 'ram'), rt: 0, path: null, side: o.side || (R() < 0.5 ? 1 : -1), sw: 0.6, t: 0, cut: 7 + R() * 4, home: { x, z } }; this.rides.push(v); return v; }
  drive(v, dt) {
    const G = this.G, P = G.player, me = P.aboard, A = v.ai, pol = G.police, W = G.world, dx = v.x - P.x, dz = v.z - P.z, D = Math.hypot(dx, dz); A.t += dt; if (typeof A.style === 'function') return A.style(v, dt, D); if (A.style === 'work') return this.work(v, dt, D);
    if (G.story.mute || P.hp <= 0) { v.thr = v.speed > 1 ? -0.6 : 0; v.steer = 0; return; } const calm = W.holy.peace(P.x, P.z), sees = D < 46 && W.sees(v.x, v.z, P.x, P.z); if (!me && !calm && sees && D < 15 && v.speed < 5) return this.dismount(v); if (me && me.speed < 1.2 && sees && D < 9) { A.wait = (A.wait || 0) + dt; if (A.wait > 2.6 && !calm) return this.dismount(v); } else A.wait = 0;
    if (!me || !sees || D > 32 || calm) { if ((A.rt -= dt) < 0 || !A.path) { A.rt = 1.5 + R(); A.path = pol.plan(v.x, v.z, P); } const q = pol.thread(v, A, clamp((me?.speed || 0) + 9, 13, v.T.top * 0.94), me, dt); return pol.wheel(v, A, q.x, q.z, (!me || calm) && D < 26 ? Math.min(q.want, Math.max(0, (D - (calm ? 20 : 9)) * 0.8)) : q.want, dt); }
    // beside you: run parallel, a little ahead of where you are, and close in
    const s = Math.sin(me.h), c = Math.cos(me.h), lx = dx * c - dz * s, lz = dx * s + dz * c, bike = v.T.bike, side = (me.T.W + v.T.W) / 2 + (bike ? 0.5 : -0.5); let at = A.side * side, on = 0.25, want; if (bike && Math.abs(lz) > 4.5) at = A.side * (side + 1); A.cut -= dt; if (A.cut < 0) { on = 8; if (lz > 1) at = 0; if (lz > 6.2 || A.cut < -4) { A.brk = 0.9; A.cut = 8 + R() * 5; A.side = R() < 0.6 ? A.side : -A.side; } }
    want = me.fwd + clamp((on - lz) * 0.95, -6, 8.5); if (A.brk > 0) { A.brk -= dt; at = 0; want = me.fwd * 0.45; } const L = lz + 5 + v.speed * 0.42, X = me.x + s * L + c * at, Z = me.z + c * L - s * at; if (W.roadSD(X, Z) > -0.25 && (A.flip = (A.flip || 0) + dt) > 0.35) { A.flip = 0; A.side = -A.side; } pol.wheel(v, A, X, Z, Math.max(3, want), dt);
    const h = v.pass?.[0]; if (!h) return; if (h.sw > 0) { const was = h.sw; h.sw += dt / 0.72; if (was < 0.55 && h.sw >= 0.55) { G.audio.whoosh(1); if (this.gap(me, v.x, v.z) < 1.25) this.whack(me, v); } if (h.sw >= 1) h.sw = 0; } else if (Math.abs(lz) < 1.9 && this.gap(me, v.x, v.z) < 1.2 && (A.sw -= dt) < 0) { A.sw = 0.9 + R() * 0.8; h.sw = 0.01; }
  }
  whack(me, v) { const G = this.G, s = Math.sin(me.h), c = Math.cos(me.h), dx = v.x - me.x, dz = v.z - me.z; if (me.T.bike) { G.player.hurt(7, 'gang'); G.audio.stick(true); } else { me.damage(6, 3); dent(me, dx * c - dz * s, dx * s + dz * c, 2.6); G.audio.thud(); G.audio.glass(0.4); G.fx.glass(me.x + dx * 0.4, me.z + dz * 0.4, 5); } G.rig.kick(0.22); this.hits = (this.hits || 0) + 1; }
  // knocked off: whoever was on it goes flying, and may get up again
  spill(v) { this.fell = (this.fell || 0) + 1; const out = [v.driver, ...(v.pass || [])].filter(q => q && q !== this.G.player); v.driver = null; v.pass = null; v.ai = null; v.thr = 0; v.keep = false; v.gang = null; this.rides = this.rides.filter(q => q !== v); out.forEach((q, i) => { const p = this.man(v.x - Math.sin(v.h) * i * 0.7, v.z - Math.cos(v.h) * i * 0.7, v.h, q, {}); Object.assign(p, { st: 'fall', t: 0, landed: false, thrown: false, tilt: -0.5, vx: v.vx * 0.75 + (R() - 0.5) * 3, vz: v.vz * 0.75 + (R() - 0.5) * 3, vy: 2.2 + R(), y: v.y + 0.55, hp: 34 }); this.G.audio.grunt(1 / (1 + Math.hypot(p.x - this.G.player.x, p.z - this.G.player.z) * 0.06), 1.2); }); }
  // out through both doors
  dismount(v) { const W = this.G.world, s = Math.sin(v.h), c = Math.cos(v.h), out = [v.driver, ...(v.pass || [])].filter(q => q && q !== this.G.player); while (out.length < v.crew) out.push(nazarMan()); v.driver = null; v.pass = null; v.ai = null; v.thr = 0; v.hand = 1; v.keep = false; v.gang = null; this.rides = this.rides.filter(q => q !== v); const men = out.map((q, i) => { const side = i % 2 ? 1 : -1, o = side * (v.T.W / 2 + 0.5), f = v.T.seat[2] - (i >> 1) * 0.9, a = { x: v.x + c * o + s * f, z: v.z - s * o + c * f }; W.collide(a, 0.34, 0.2); return this.man(a.x, a.z, v.h + side * Math.PI / 2, q, {}); }); if (v.T.doors) this.G.fleet.open(v, 2); return men; }

  // a tow truck on its rounds: drive somewhere near, stop with the lights blinking, move on. Hit it and it runs
  work(v, dt, D) {
    const G = this.G, P = G.player, A = v.ai, pol = G.police; if (A.alarm > 0) A.alarm -= dt; const go = far => { const T = G.traffic; A.roads ||= T.D.filter(d => d.w > 5.5 && !d.anti && d.len > 12 && d.p.some(p => Math.hypot(p[0] - A.home.x, p[1] - A.home.z) < 230)); let best = null, bs = -1e9; for (let i = 0; i < 9 && A.roads.length; i++) { const d = A.roads[R() * A.roads.length | 0], o = T.at(d, d.len * (0.2 + R() * 0.6), {}); if (G.world.holy.within(o.x, o.z, 40) || G.world.gov.within(o.x, o.z, 12)) continue; const sc = far ? Math.hypot(o.x - P.x, o.z - P.z) - Math.hypot(o.x - v.x, o.z - v.z) * 0.35 : R() * 60 - Math.abs(Math.hypot(o.x - v.x, o.z - v.z) - 110); if (sc > bs) { bs = sc; best = { x: o.x, z: o.z }; } } A.goal = best || A.home; A.path = pol.plan(v.x, v.z, A.goal); };
    if (!A.goal) go(); const d = Math.hypot(A.goal.x - v.x, A.goal.z - v.z), run = A.alarm > 0; if (run && !A.was) go(true); A.was = run; v.hazard = !run && A.rest > 0; if (A.rest > 0 && !run) { A.rest -= dt; v.thr = 0; v.steer = 0; v.hand = v.speed < 3 ? 1 : 0; if (v.speed > 0.5) v.thr = -0.5; if (A.rest <= 0) go(); return; } v.hand = 0; if (d < 13) { if (run) go(true); else { A.rest = 6 + R() * 6; return; } } if ((A.rt -= dt) < 0) { A.rt = 4; A.path = pol.plan(v.x, v.z, A.goal); }
    const q = pol.thread(v, A, run ? 14.5 : 7.5, null, dt); pol.wheel(v, A, q.x, q.z, q.want, dt); if (run && v.speed < 1 && D < 16) { if ((A.stuck = (A.stuck || 0) + dt) > 1.8) this.dismount(v); } else A.stuck = 0;
  }

  // ---------------------------------------------------------------- every tick
  update(dt) {
    const G = this.G, P = G.player, F = G.fleet, L = G.peds.list; this.tip = ''; if (P.hp <= 0) P.arm = null;
    for (const e of F.events) { const v = e.v; if (v.gang && v.ai?.style === 'work' && (e.by === P.veh && P.veh)) v.ai.alarm = 22; if (v.gang && v.T.bike && v.driver && e.dv > (e.by && e.by === P.veh ? 2.6 : 9)) v.spill = true; }
    for (const v of [...this.rides]) { if (v.driver === P) { v.gang = null; v.ai = null; this.rides.splice(this.rides.indexOf(v), 1); continue; } if (!v.driver || !F.live.includes(v)) { this.rides = this.rides.filter(q => q !== v); continue; } if (v.spill) { this.spill(v); continue; } if (v.hp <= 0) { v.T.bike ? this.spill(v) : this.dismount(v); continue; } if (v.ai) { const D = Math.hypot(v.x - P.x, v.z - P.z); if (v.ai && (v.ai.style === 'bike' || v.ai.style === 'ram')) { v.ai.far = D > 150 ? (v.ai.far || 0) + dt : 0; if (v.ai.far > 5) { this.rides = this.rides.filter(q => q !== v); F.remove(v); this.shook = (this.shook || 0) + 1; continue; } } this.drive(v, dt); } }
    if (this.men.length) { this.men = this.men.filter(p => L.includes(p)); for (const p of this.men) if (p.hp <= 0 && !p.done) { p.done = true; p.keep = false; this.drop(p); } const up = this.up(), D = p => Math.hypot(p.x - P.x, p.z - P.z); let busy = up.filter(p => p.wind > 0).length; const wait = up.filter(p => !(p.wind > 0) && p.st === 'foe' && !(p.stun > 0)).sort((a, b) => D(a) + a.wt * 3 - (a.boss ? 3 : 0) - D(b) - b.wt * 3 + (b.boss ? 3 : 0)); for (const p of wait) { p.go = busy < TURNS && p.wt <= 0; if (p.go) busy++; }
      // the last one standing has second thoughts, and nobody runs after a car for ever
      if (!this.told && !P.aboard && up.some(p => D(p) < 9)) { this.told = true; G.hud.guide([['Click', 'punch'], ['Right click', 'block, or K'], ['', 'block just before a blow lands and he stumbles'], ['E', 'pick up a dropped stick'], ['Shift', 'run for it']]); }
      for (const p of up) { const far = D(p) > (P.aboard ? 48 : 75); p.lost = far ? (p.lost || 0) + dt : 0; if (p.boss || p.st !== 'foe') continue; if (p.lost > 3 || this.size >= 3 && up.length === 1 && !this.rides.length && p.hp < p.max * 0.5) { this.drop(p); Object.assign(p, { foe: false, ctl: null, keep: false, st: 'flee', t: 9, fx: P.x, fz: P.z, stay: false }); this.men = this.men.filter(q => q !== p); } } P.foe = up.filter(p => !['fall', 'down', 'rise'].includes(p.st)).sort((a, b) => D(a) - D(b))[0] || null; if (P.foe && D(P.foe) > 6) P.foe = null; if (!this.up().length) this.size = 0; } else P.foe = null;
    for (const q of this.sticks) { q.t -= dt; if (q.y > 0) { q.vy -= 9.8 * dt; q.y += q.vy * dt; if (q.y <= 0) { q.y = 0; G.audio.clatter(q.arm === 'paana', Math.hypot(q.x - P.x, q.z - P.z)); } } } this.sticks = this.sticks.filter(q => q.t > 0); if (P.st === 'foot' && !P.arm && !G.story.mute) { const q = this.sticks.find(q => q.y <= 0 && Math.hypot(q.x - P.x, q.z - P.z) < 1.5); if (q) { this.tip = q.arm === 'paana' ? '[E] Pick up the spanner' : '[E] Pick up the stick'; if (G.input.press('KeyE')) { P.arm = q.arm; P.armN = q.arm === 'paana' ? 24 : 14; this.sticks.splice(this.sticks.indexOf(q), 1); G.audio.cloth?.(); this.tip = ''; } } }
    for (const c of F.cargo) this.carry(c, dt);
  }
  // cars riding on the back of a truck, and what happens when one is let go
  load(v, type, at, col) { const c = this.G.fleet.passenger(type, col); c.on = v; c.at = [...at]; this.G.fleet.cargo.push(c); return c; }
  carry(c, dt) {
    const v = c.on, s = Math.sin(v.h), k = Math.cos(v.h), [x, y, z, h = 0] = c.at; if (c.slide) { c.at[2] -= (c.pace = Math.min(9, (c.pace || 0.5) + dt * 11)) * dt; c.at[1] -= Math.max(0, -c.at[2] - v.T.L / 2 + 1) * dt * 0.8; } c.x = v.x + s * z + k * x; c.z = v.z + k * z - s * x; c.y = v.y + y + Math.sin(-v.pitch) * z; c.h = v.h + h; c.pitch = v.pitch - (c.slide ? clamp((-z - v.T.L / 2 + 2.2) / 3, 0, 0.42) : 0); c.roll = v.roll;
    if (c.slide && z < -v.T.L / 2 - c.T.L * 0.42) { const F = this.G.fleet; F.cargo.splice(F.cargo.indexOf(c), 1); Object.assign(c, { on: null, from: v, vx: v.vx * 0.42 - s * 1.5, vz: v.vz * 0.42 - k * 1.5, vy: -0.4, air: true, w: (R() - 0.5) * 3.4, hp: 55, keep: true, thrown: 30, sleep: 0 }); c.vp = -1.2; F.live.push(c); return c; }
  }
  letGo(c) { c.slide = true; this.G.audio.release(Math.hypot(c.x - this.G.player.x, c.z - this.G.player.z)); }

  marks(M) { for (const p of this.up()) M.push({ x: p.x, z: p.z, c: '#ff5a4f', r: 6 }); for (const v of this.rides) if (v.mark !== false) M.push({ x: v.x, z: v.z, c: v.mark || '#ff5a4f', r: v.mark ? 9 : 7, pin: !!v.mark, s: v.mark ? 'sq' : undefined }); }
  draw(crowd) {
    const G = this.G; for (const q of this.sticks) crowd.prop(q.arm, q.x, G.world.groundY(q.x, q.z) + 0.025 + q.y, q.z, q.h, Math.PI / 2 + q.y * 1.2); let n = 0; if (!G.story.mute) for (const p of this.up()) { if (n >= 16 || p.st === 'fall' || p.st === 'down' || Math.hypot(p.x - G.player.x, p.z - G.player.z) > 32) continue; const k = p.hp / p.max; this.mk.setMatrixAt(n, this.M.makeRotationY(performance.now() * 0.002).setPosition(p.x, p.y + 1.98 * (p.scale || 1), p.z)); this.mk.setColorAt(n++, this.C.setRGB(k > 0.5 ? (1 - k) * 2.2 : 1.1, k > 0.5 ? 0.85 : k * 1.7, 0.08)); } this.mk.count = n; this.mk.visible = n > 0; if (n) { this.mk.instanceMatrix.needsUpdate = true; this.mk.instanceColor.needsUpdate = true; }
  }
}
