// The auto-rickshaw men are on your side. Your brother drove a taxi and everybody at the stands knew him, so as soon as
// the police come for you, the men of every auto nearby get out and go for them: three in five with a gun, the others
// with a knife or their bare hands. The officers fight back, and any of them can die.
// Only when the police are really coming, never at a place of worship, a memorial or a government gate, and never in a mission.
import { clamp, damp, dampAngle, pick } from '../core/util.js';
import { POSE } from '../entities/human.js';
import { makeLook } from '../entities/peds.js';
import { gunHold, facing, POLICE } from '../entities/weapons.js';
import { puncture, dent } from '../entities/damage.js';

const R = Math.random, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), MOST = 14, HIRE = 22, NEAR = 45, COMING = 55, SEE = 60, HP = 60;
const DECK = ['pistol', 'knife', 'katta', null, 'pistol']; // what they bring, dealt in turn: 60% guns
const GUN = { pistol: { dmg: 21, far: 24, rest: 1.2, more: 1.1 }, katta: { dmg: 34, far: 15, rest: 2.4, more: 1.2 } }, KNIFE = { dmg: 30, reach: 1.25, pace: 2.1 }, FIST = { dmg: 14, reach: 1.1, pace: 2.5 };
const COME = ['Apna ladka hai! Nikaalo saamaan!', 'Oye, bhai ko akela samjha hai kya?', 'Auto stand waale sab bahar aao!'], GO = ['Tu nikal, bhai! Hum dekhte hain!', 'Bhaag, bhai! Peeche mat dekhna!'], BYE = ['Khayal rakhna, bhai.', 'Phir milenge, bhai.'];

export class Autowale {
  constructor(G) { this.G = G; this.men = []; this.cars = []; this.foes = []; this.wait = 0; this.look = 0; this.quiet = 0; this.t = 0; this.shots = 0; this.blows = 0; this.count = 0; this.deal = 0; this.hired = 0; }
  get ok() { const G = this.G, P = G.player; return P.hp > 0 && !G.ending && !G.metro.on && !G.story.mute && !G.missions.run && !P.train && !G.shopping.inside; }
  calm(x, z) { const W = this.G.world; return W.holy.within(x, z, 45) || W.holy.peace(x, z) || W.gov.within(x, z, 25); }
  // officers who are after you, on foot or at the wheel. Not the guards at a gate, and nobody at a place of worship
  law(x, z, r) { const G = this.G, L = []; for (const q of G.peds.list) if (q.kind === 'cop' && q.ctl && q.st === 'chase' && q.hp > 0 && Math.hypot(q.x - x, q.z - z) < r && !this.calm(q.x, q.z)) L.push(q); for (const v of G.fleet.live) if (v.ai?.k === 'cop' && v.driver && v.hp > 0 && Math.hypot(v.x - x, v.z - z) < r && !this.calm(v.x, v.z)) L.push(v); return L; }
  // every auto about with somebody in it, waiting at a stand or in the traffic. Nobody in a turban is cast as a gunman
  autos() {
    const G = this.G, P = G.player, F = G.fleet, W = G.world, L = [], look = q => { const who = q.driver || q.occ; if (q.type !== 'auto' || !who || who === P || who.hat && who.hat !== 'cap' || q === P.veh || q === P.lift || q.keep || (q.hp ?? 100) <= 40 || L.includes(q)) return; const D = far(q, P); if (D < NEAR && !this.calm(q.x, q.z) && (D < 14 || W.sees(q.x, q.z, P.x, P.z))) L.push(q); };
    for (const v of F.live) if (v.ai?.k === 'civ' || v.occ) look(v); F.grid.near(P.x, P.z, NEAR, q => { if (F.parked.has(q)) look(q); }); return L.sort((a, b) => far(a, P) - far(b, P));
  }
  // call them out: every driver first, then a second man from the nearest ones while there is room
  call() {
    const F = this.G.fleet, room = () => Math.min(MOST - this.men.length, HIRE - this.hired) - this.cars.reduce((n, c) => n + (c.out ? 0 : c.n), 0); let L = this.autos().slice(0, Math.max(0, room())); if (!L.length) return 0;
    const add = L.map(q => { const v = F.parked.has(q) ? F.wake(q) : q; v.keep = true; const c = { v, stand: !!v.occ, out: false, t: 0, d: R() * 0.9, n: 1 }; this.cars.push(c); return c; }); for (const c of add) if (room() > 0) c.n = 2; return add.length;
  }

  update(dt) {
    const G = this.G, P = G.player; this.wait -= dt; if (this.cars.length) return this.fight(dt); if (this.wait > 0 || (this.look -= dt) > 0) return; this.look = 0.25;
    if (!G.police.stars || G.police.off || !this.ok || P.aboard && P.aboard.speed > 7 || this.calm(P.x, P.z) || !this.law(P.x, P.z, COMING).some(q => far(q, P) < 28 || G.world.sees(q.x, q.z, P.x, P.z))) return;
    this.hired = 0; if (!this.call()) return; this.t = this.quiet = 0; this.count++; G.hud.say('Auto-wala', pick(COME), 2.8); G.hud.message('The auto men are with you. Get away!', 3.4);
  }
  // out on both sides, and whoever was riding in the back runs
  alight(c) {
    const G = this.G, v = c.v, s = Math.sin(v.h), k = Math.cos(v.h), who = v.driver || v.occ; c.out = true; v.driver = v.occ = null; v.ai = null; v.thr = 0; v.hand = 1; const at = o => { const q = { x: v.x + k * o, z: v.z - s * o }; G.world.collide(q, 0.34, 0.2); return q; };
    (v.pass || []).forEach((h, i) => { if (!h) return; const q = at((i % 2 ? 1 : -1) * 1.5), p = G.peds.add(q.x - s * 0.8, q.z - k * 0.8, v.h, h, { st: 'flee' }); p.st = 'flee'; p.t = 9; p.fx = v.x; p.fz = v.z; }); v.pass = null;
    [who, makeLook('driver')].slice(0, c.n).forEach((h, i) => { const side = i ? 1 : -1, q = at(side * (v.T.W / 2 + 0.6)), p = G.peds.add(q.x, q.z, v.h + side * Math.PI / 2, h, { st: 'idle' }); Object.assign(p, { hp: HP, mine: HP, keep: true, stay: false, arm: DECK[this.deal++ % DECK.length], side, auto: v, cd: 0.4 + R() * 0.7, los: 0, aim: null, pal: true, pt: 9, by: null }); this.hired++; p.ctl = (a, dt) => this.act(a, dt); this.men.push(p); }); G.audio.rack?.();
  }
  fight(dt) {
    const G = this.G, P = G.player; this.t += dt; for (const c of this.cars) if (!c.out) { const v = c.v; c.t += dt; if (c.t < c.d) continue; if (v.driver === P || v.hp <= 0) { c.out = true; continue; } if (v.ai?.k === 'civ') { v.ai.board = 1; v.ai.panic = 0; } if (v.speed < 0.7 || c.t > 3) this.alight(c); }
    if ((this.look -= dt) < 0) { this.look = 0.2; this.foes = this.law(P.x, P.z, SEE + 10); if (!this.back && this.ok && this.foes.length && (this.more = (this.more || 0) - 0.2) < 0) { this.more = 0.8; this.call(); } } // whoever drives up later joins in
    this.men = this.men.filter(p => { if (!G.peds.list.includes(p)) return false; if (p.hp <= 0) { this.free(p, false); return false; } if (p.hp < p.mine) { if (p.by?.T && p.by.driver !== P) p.mine = p.hp; else { this.free(p, true); return false; } } /* you hurt him: he has had enough. A police car that knocks him down does not stop him */ p.by = null; if (far(p, P) < 90) G.marks.push({ x: p.x, z: p.z, c: '#ffd23f', r: 6 }); return true; });
    this.quiet = this.foes.length && this.ok ? 0 : this.quiet + dt; if (!this.told && this.t > 4 && far(P, this.cars[0].v) < 30) { this.told = true; G.hud.say('Auto-wala', pick(GO), 2.8); }
    if (this.cars.every(c => c.out) && (!this.men.length || this.quiet > 3.5 || this.t > 100 || !this.ok && P.hp > 0)) this.back = true; if (this.back) this.home(dt);
  }
  // it is over: into the auto again, and away
  home(dt) {
    const G = this.G; this.h = (this.h || 0) + dt; for (const p of this.men) { p.hold = null; p.arm = null; } const left = this.men.filter(p => !p.home); if (left.length && this.h < 14) return; if (this.men.some(p => far(p, G.player) < 20)) G.hud.say('Auto-wala', pick(BYE), 2.4);
    for (const c of this.cars) { const v = c.v, crew = this.men.filter(p => p.auto === v && p.home); if (v.driver || v.hp <= 0 || !G.fleet.live.includes(v)) continue; v.keep = false; v.hand = 0; if (!crew.length) continue; const L = G.peds.list; for (const p of crew) { L.splice(L.indexOf(p), 1); p.ctl = null; } if (c.stand) v.occ = crew[0]; else { v.driver = crew[0]; v.ai = { k: 'civ', d: G.traffic.D[0], s: 0, lane: 0, next: null, spd: 1, stuck: 0, ghost: 0, rev: 0, horn: 9, panic: 0 }; G.traffic.rejoin(v); } this.men = this.men.filter(p => !crew.includes(p)); }
    for (const p of this.men) this.free(p, false); this.men = []; this.cars = []; this.foes = []; this.back = this.told = false; this.h = 0; this.wait = 6;
  }
  free(p, run) { p.ctl = p.hold = p.arm = null; p.keep = p.pal = false; if (p.hp <= 0 || p.st === 'fall' || p.st === 'down' || p.st === 'rise') return; p.st = run ? 'flee' : 'walk'; p.t = 8; p.fx = p.x - Math.sin(p.h); p.fz = p.z - Math.cos(p.h); }

  // ---------------------------------------------------------------- one of the men
  // run there, round any vehicle in between, and to one side for a moment if something is in the way
  go(p, x, z, sp, dt) {
    if ((p.wayT = (p.wayT || 0) - dt) < 0) { p.wayT = 0.1; p.way = this.G.gang.round(p, { x, z }); } const t = p.way || { x, z }; if (p.block > 0.45) { p.block = 0; p.off = (R() < 0.5 ? -1 : 1) * (0.9 + R() * 0.9); p.offT = 0.6; } p.offT = (p.offT || 0) - dt; this.G.peds.move(p, Math.atan2(t.x - p.x, t.z - p.z) + (p.offT > 0 ? p.off : 0), sp, dt);
  }
  // one of the others already has hold of him: no shooting into that
  held(q, p) { return !q.T && this.men.some(o => o !== p && !GUN[o.arm] && o.hp > 0 && o.st === 'idle' && far(o, q) < 1.9); }
  // whom to go for: the nearest, those beside you first, and not all of them the same man
  choose(p) { const G = this.G, P = G.player; let bs = 1e9; p.aim = null; for (const q of this.foes) { if (q.hp <= 0 || q.T && !q.driver) continue; const D = far(p, q), fast = q.T && q.speed > 4, sees = G.world.sees(p.x, p.z, q.x, q.z), s = D + (q.T ? (GUN[p.arm] ? 7 : fast ? 60 : 16) : 0) + (sees ? 0 : 12) - (far(q, P) < 5 ? 5 : 0) + (GUN[p.arm] && this.held(q, p) ? 14 : 0) + this.men.reduce((n, o) => n + (o !== p && o.aim === q ? 2.5 : 0), 0) - (p.last === q ? 3 : 0); if (s < bs) { bs = s; p.aim = q; p.sees = sees; } } p.last = p.aim; }
  act(p, dt) {
    const G = this.G, W = G.world, P = G.player, v = p.auto, T = performance.now() / 1000 + p.seed, k = Math.min(1, dt * 8), gun = GUN[p.arm]; p.bob = 0; p.cd -= dt; if (p.st !== 'idle') p.st = 'idle'; p.pose.up = damp(p.pose.up || 0, 0, 9, dt);
    if (this.back) { const o = p.side * (v.T.W / 2 + 0.55), x = v.x + Math.cos(v.h) * o, z = v.z - Math.sin(v.h) * o, D = Math.hypot(x - p.x, z - p.z); if (D > 0.7 && !p.home) { if (D < 3 && p.block > 0.4) { p.home = true; return; } this.go(p, x, z, D > 5 ? 4.6 : 2.6, dt); return; } p.home = true; p.y = W.groundY(p.x, p.z, p.y); POSE.idle(p.pose, T, k); return; }
    if ((p.los -= dt) < 0) { p.los = 0.3 + R() * 0.1; this.choose(p); } const q = p.aim; if (!q || q.hp <= 0) { p.hold = null; p.y = W.groundY(p.x, p.z, p.y); p.bob = POSE.ready(p.pose, T, k, p.arm) || 0; return; }
    gun ? this.shooter(p, q, gun, T, k, dt) : this.brawler(p, q, T, k, dt);
  }
  // a gun: close in until he is in range and in sight, shoot from the corner of the auto if it is handy, and keep shifting about
  shooter(p, q, gun, T, k, dt) {
    const G = this.G, W = G.world, v = p.auto, D = far(p, q), a = Math.atan2(q.x - p.x, q.z - p.z); if (D > gun.far || !p.sees) { p.hold = null; p.set = 0; p.spot = null; this.go(p, q.x, q.z, 5, dt); return; }
    if (!(p.set > 0)) { p.set = 2.4 + R() * 2.2; p.block = 0; p.t0 = 0; p.side = R() < 0.3 ? -p.side : p.side; if (far(p, v) < 7 && far(v, q) > 6) { const b = Math.atan2(q.x - v.x, q.z - v.z), t = b - v.h, e = Math.abs(Math.cos(t)) * v.T.W / 2 + Math.abs(Math.sin(t)) * v.T.L / 2 + 0.5; p.spot = { x: v.x + Math.cos(b) * e * p.side - Math.sin(b) * 0.3, z: v.z - Math.sin(b) * e * p.side - Math.cos(b) * 0.3 }; } else { const o = p.side * (0.9 + R() * 1.6), f = D < 5 ? -1.4 : D > 14 ? 1.6 : 0; p.spot = { x: p.x + Math.cos(a) * o + Math.sin(a) * f, z: p.z - Math.sin(a) * o + Math.cos(a) * f }; } }
    if (p.spot) { const dx = p.spot.x - p.x, dz = p.spot.z - p.z, d = Math.hypot(dx, dz); if (d > 0.6 && !(p.block > 0.4) && (p.t0 += dt) < 2) { p.hold = null; if (d > 2.5) this.go(p, p.spot.x, p.spot.z, 4.2, dt); else G.peds.move(p, Math.atan2(dx, dz), 2.6, dt, a); return; } p.spot = null; p.block = 0; }
    p.set -= dt; const y = q.T ? q.y + q.T.H * 0.5 : q.y + 1.2, off = facing(p, q.x, q.z, 11, dt); p.y = W.groundY(p.x, p.z, p.y); p.hold = gunHold(p.gh ||= {}, Math.atan2(y - p.y - 1.42, D), p.arm === 'katta'); p.bob = POSE.idle(p.pose, T, k); if (off < 0.18 && p.cd < 0 && !this.held(q, p)) this.fire(p, q, y, D, gun);
  }
  // a knife or bare hands: run in and hit him. At a car that is moving there is nothing to hit, so he waits beside you
  brawler(p, q, T, k, dt) {
    const G = this.G, W = G.world, P = G.player, K = p.arm ? KNIFE : FIST, car = !!q.T, gap = car ? G.gang.gap(q, p.x, p.z) + 0.55 : far(p, q), h = Math.atan2(q.x - p.x, q.z - p.z); p.hold = null; p.pt += dt * K.pace;
    if (p.pt < 1) { p.h = dampAngle(p.h, h, p.pt < 0.5 ? 14 : 3, dt); if (p.pt < 0.5 && gap > K.reach - 0.35) { p.x += Math.sin(p.h) * 2.2 * dt; p.z += Math.cos(p.h) * 2.2 * dt; W.collide(p, 0.32, p.y); G.fleet.block(p, 0.32); } p.y = W.groundY(p.x, p.z, p.y); p.bob = POSE.punch(p.pose, p.pt, p.arm ? true : p.right); if (!p.did && p.pt > 0.45) { p.did = true; this.blow(p, q, gap, K); } return; }
    if (car && q.speed > 3.5) { const b = p.seed * 2.4, x = P.x + Math.sin(b) * 3, z = P.z + Math.cos(b) * 3; if (Math.hypot(x - p.x, z - p.z) > 1) { this.go(p, x, z, 4.6, dt); return; } p.h = dampAngle(p.h, h, 9, dt); p.y = W.groundY(p.x, p.z, p.y); p.bob = POSE.ready(p.pose, T, k, p.arm) || 0; return; }
    if (gap > K.reach - 0.1) { this.go(p, q.x, q.z, gap > 3 ? 5.4 : 3.8, dt); return; }
    p.h = dampAngle(p.h, h, 12, dt); p.y = W.groundY(p.x, p.z, p.y); p.bob = POSE.ready(p.pose, T, k, p.arm) || 0; if (p.cd < 0) { p.pt = 0; p.did = false; p.right = !p.right; p.cd = 0.75 + R() * 0.6; }
  }
  blow(p, q, gap, K) {
    const G = this.G, A = G.audio, loud = far(p, G.player) < 22, d = { x: Math.sin(p.h), y: 0, z: Math.cos(p.h) }; this.blows++; if (gap > K.reach + 0.35 || this.calm(q.x, q.z)) { if (loud) A.whoosh(0.5); return; }
    if (q.T) { if (loud) p.arm ? A.slash(true) : A.thud(); const s = Math.sin(q.h), c = Math.cos(q.h), dx = p.x - q.x, dz = p.z - q.z; if (p.arm) { if (R() < 0.5 && puncture(q, R() * 4 | 0)) A.puncture(far(q, G.player)); } else { dent(q, dx * c - dz * s, dx * s + dz * c, 1.6); if (q.hp > 25) q.damage(2); } this.rouse(q, p); return; }
    if (loud) p.arm ? A.slash(true) : A.punch(true); q.rival = p; this.wound(q, K.dmg, d, { x: q.x - d.x * 0.15, y: q.y + 1.25, z: q.z - d.z * 0.15 }, !p.arm);
  }
  // attacked in their car, they get out and fight back
  rouse(q, p) { const G = this.G; if (!(q.ai?.n > 0) || q.speed > 6) return; G.police.deploy(q); for (const o of G.peds.list) if (o.car === q && !o.rival) o.rival = p; }
  fire(p, q, y, D, gun) {
    const G = this.G, A = G.weapons, car = !!q.T, m = p.tip && Math.hypot(p.tip[0] - p.x, p.tip[2] - p.z) < 1.2 ? p.tip : [p.x + Math.sin(p.h) * 0.7, p.y + 1.42, p.z + Math.cos(p.h) * 0.7], to = (sx, sy) => { const c = Math.cos(p.h), s = Math.sin(p.h), dx = q.x + c * sx - m[0], dy = y + sy - m[1], dz = q.z - s * sx - m[2], L = Math.hypot(dx, dy, dz) || 1; return { x: dx / L, y: dy / L, z: dz / L }; }, O = { x: m[0], y: m[1], z: m[2] }, mine = h => h.k === 'man' ? h.a === q || h.a.kind === 'cop' && h.a.ctl : h.k === 'car' && h.a.live && h.a.v.type === 'police';
    const P = G.player, ax = Math.sin(p.h), az = Math.cos(p.h), f = (P.x - p.x) * ax + (P.z - p.z) * az, you = !P.aboard && f > 0 && f < D + 1 && Math.abs((P.x - p.x) * az - (P.z - p.z) * ax) < 0.6, clear = A.cast(O, to(0, 0), 60); if (you || !mine(clear)) { p.cd = 0.4; p.set = 0; p.side = R() < 0.5 ? -p.side : p.side; return; } /* never through you, a friend or a passer-by */ p.cd = gun.rest + R() * gun.more; const hit = R() < clamp(0.78 - D * 0.013, 0.22, 0.7), d = hit ? to((R() - 0.5) * (car ? 1.2 : 0.2), car ? (R() - 0.6) * 0.7 : 0) : to((0.6 + R() * 0.7) * (R() < 0.5 ? -1 : 1), R() * 0.8), h = A.cast(O, d, 60), away = far(p, G.player); this.shots++;
    G.audio.shot(p.arm, away); A.flash(m, d, p.arm); A.trail(m, h); if ((this.scare = (this.scare || 0) + 1) % 4 === 1) A.panic(p.x, p.z); if (h.k === 'man' && mine(h)) this.wound(h.a, gun.dmg, d, h); else if (h.k === 'car' && mine(h)) this.dent(h, d); else if (h.k === 'wall' || h.k === 'ground') { G.fx.dust(h.x - d.x * 0.1, h.z - d.z * 0.1, 3, [0.5, 0.45, 0.38], h.y); G.audio.chip(far(h, G.player)); }
    if (!car && !q.rival && q.hp > 0) q.rival = p; if (car && D < 32) this.rouse(q, p);
  }
  spray(at, d) { for (let i = 0; i < 4; i++) this.G.fx.emit(at.x, at.y, at.z, d.x * 1.5 + (R() - 0.5) * 1.4, R() * 1.1, d.z * 1.5 + (R() - 0.5) * 1.4, 0.25 + R() * 0.2, 0.035, 0.05, [0.22, 0.012, 0.010], 0.8, 7); }
  wound(q, dmg, d, at, dry) { const G = this.G; if (this.calm(q.x, q.z)) return; q.hp -= dmg; if (!dry) { this.spray(at, d); if (far(q, G.player) < 30) G.audio.hitBody(); } if (q.hp <= 0) { G.peds.hit(q, 0, d.x * 2.2, d.z * 2.2, 0.9, null); q.hp = 0; q.hold = null; } else G.peds.stagger(q, d.x * 1.8, d.z * 1.8); }
  dent({ a, b, x, y, z }, d) { const G = this.G, v = a.v, D = far(v, G.player), { O, D: q } = a; G.fx.sparks(x, z, 3, y); G.audio.ping(D); G.weapons.mark(v, O[0] + q[0] * b.t, O[1] + q[1] * b.t, O[2] + q[2] * b.t, b, { x, y, z }, D); if (R() < 0.16 && puncture(v, R() * 4 | 0)) G.audio.puncture(D); if (v.hp > 25 || D > 14) v.damage(5); } // not set alight in your face
  // an officer has shot back at one of them, or used the lathi
  struck({ p, q, hit, D, stick }) {
    if (stick) { const G = this.G, d = { x: Math.sin(p.h), y: 0, z: Math.cos(p.h) }; if (far(p, G.player) < 22) G.audio.stick(far(p, q) < 1.75); if (far(p, q) < 1.75 && !this.calm(q.x, q.z)) { q.mine -= 16 * POLICE; this.wound(q, 16 * POLICE, d, q, true); } return; }
    const G = this.G, A = G.weapons, m = p.tip && Math.hypot(p.tip[0] - p.x, p.tip[2] - p.z) < 1.2 ? p.tip : [p.x + Math.sin(p.h) * 0.7, p.y + 1.42, p.z + Math.cos(p.h) * 0.7], a = Math.atan2(q.x - m[0], q.z - m[2]), o = hit ? 0 : (0.5 + R() * 0.7) * (R() < 0.5 ? -1 : 1), dx = q.x + Math.cos(a) * o - m[0], dy = q.y + 1.2 + (hit ? 0 : R() * 0.6) - m[1], dz = q.z - Math.sin(a) * o - m[2], L = Math.hypot(dx, dy, dz) || 1, d = { x: dx / L, y: dy / L, z: dz / L }; G.audio.shot('pistol', far(p, G.player)); A.flash(m, d, 'pistol'); A.panic(p.x, p.z);
    const h = A.cast({ x: m[0], y: m[1], z: m[2] }, d, 60); A.trail(m, h); if (hit && h.k === 'man' && h.a === q && !this.calm(q.x, q.z)) { q.mine -= 21 * POLICE; this.wound(q, 21 * POLICE, d, h); } else if (h.k === 'wall' || h.k === 'ground') G.fx.dust(h.x - d.x * 0.1, h.z - d.z * 0.1, 3, [0.5, 0.45, 0.38], h.y); else if (h.k === 'car') { G.fx.sparks(h.x, h.z, 3, h.y); G.audio.ping(far(h, G.player)); }
  }
}
