// Things that happen in the street by themselves: two men come to blows, somebody snatches a phone, a hothead picks on you,
// boys race their bikes, two drivers get out to shout at each other, and one man is simply too happy.
// Kept on a short lead: one at a time, with a good minute between them, and nothing at all during a mission, a chase or a
// scene, when you are hurt, or anywhere near a place of worship, a memorial or a government gate. Nobody is killed by it.
import { clamp, damp, dampAngle, pick } from '../core/util.js';
import { POSE } from '../entities/human.js';
import { makeLook } from '../entities/peds.js';

const R = Math.random, between = (a, b) => a + R() * (b - a), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const HOLY = 45, GOV = 30, REST = [60, 105];
const LINES = {
  bump: ['Dekh ke nahi chal sakta kya?', 'Oye, andha hai kya?', 'Dhakka kisko maara?'], big: ['Tu jaanta nahi main kaun hoon!', 'Haath laga ke dikha!', 'Chal nikal yahan se!'],
  stare: ['Kya ghoor raha hai, bhai?', 'Itni jagah hai, mere raaste mein hi aana tha?', 'Oye hero, side ho ja!'], fine: ['Haan haan, chal nikal.', 'Theek hai, jaane de.'], enough: ['Bas, bas! Ho gaya.', 'Chhod, tera din kharab hai.'],
  dent: ['Bhai, peeche se kaise thok di?', 'Nayi gaadi hai yaar!', 'Brake naam ki cheez suni hai?'], back: ['Tu achanak ruka kyun?', 'Lag kahan gayi? Dikha!', 'Side de deta toh kya jaata?'], joy: ['Meri naukri lag gayi! Naukri lag gayi!', 'Shaadi fix ho gayi, bhai log!']
};

export class Wild {
  constructor(G) { this.G = G; this.wait = 40; this.cast = []; this.run = null; this.name = ''; this.last = ''; this.count = 0; this.on = true; }
  // ---------------------------------------------------------------- when and where
  calm(x, z) { const W = this.G.world; return !W.holy.within(x, z, HOLY) && !W.gov.within(x, z, GOV); }
  get free() { const G = this.G, P = G.player; return this.on && !G.missions.run && !G.police.stars && !G.ending && !G.metro.on && !G.story.mute && !P.call && !P.train && P.hp > 50 && P.st !== 'fall' && !G.gang.men.length && this.calm(P.x, P.z); }
  ahead(q) { const P = this.G.player, y = this.G.rig.yaw, d = far(P, q) || 1; return ((q.x - P.x) * Math.sin(y) + (q.z - P.z) * Math.cos(y)) / d; }
  // ordinary men who are walking or standing about, in front of you and in sight. Women and anybody dressed for worship are left out of the fights
  men(a, b, any) { const { peds, player: P, world: W } = this.G; return peds.list.filter(q => { if (q.ctl || q.story || q.foe || q.keep || q.home || q.hp < 60 || q.kind === 'cop' || q.y > 1 || q.hat && q.hat !== 'cap' || !(any ? q.kind === 'man' || q.kind === 'woman' : q.kind === 'man') || !['walk', 'idle', 'phone', 'talk'].includes(q.st)) return false; const d = far(q, P); return d > a && d < b && this.ahead(q) > 0.35 && this.calm(q.x, q.z) && W.roadSD(q.x, q.z) > 1 && W.sees(P.x, P.z, q.x, q.z); }); }
  say(who, k, p) { const { hud, player: P } = this.G; if (!p || far(p, P) < 24 && !(hud.subT > 0)) hud.say(who, pick(LINES[k]), 2.6); }

  // ---------------------------------------------------------------- moving the people in it
  hire(p) { p.keep = true; p.stay = false; p.do = { k: 'stand' }; p.pt = 9; p.mine = p.hp; p.ctl = (q, dt) => this.act(q, dt); this.cast.push(p); return p; }
  act(p, dt) {
    const A = p.do, T = performance.now() / 1000 + p.seed, k = Math.min(1, dt * 7), W = this.G.world, up = (v, r = 9) => { p.pose.up = damp(p.pose.up || 0, v, r, dt); }; p.pt += dt * 2.5; p.bob = 0;
    if (p.pt < 1) { p.pose.up = 0; p.y = W.groundY(p.x, p.z, p.y); POSE.punch(p.pose, p.pt, p.right); if (A.at) p.h = dampAngle(p.h, to(p, A.at), 12, dt); return; }
    if (A.k === 'go') { const d = Math.hypot(A.x - p.x, A.z - p.z); up(0); if (d > (A.r ?? 0.5)) { if (p.block > 0.8) { p.block = 0; A.off = (R() - 0.5) * 2; A.offT = 0.7; } A.offT = (A.offT || 0) - dt; this.G.peds.move(p, Math.atan2(A.x - p.x, A.z - p.z) + (A.offT > 0 ? A.off : 0), A.sp || 1.6, dt); return; } p.there = true; }
    if (A.at) p.h = dampAngle(p.h, to(p, A.at), 9, dt); p.y = W.groundY(p.x, p.z, p.y); if (A.k === 'shout') { up(0.5 + 0.42 * Math.sin(T * 6.5)); POSE.talk(p.pose, T * 1.5, k); } else if (A.k === 'film') { up(0); POSE.phone(p.pose, T, k); } else if (A.k === 'fists') { up(0); p.bob = POSE.ready(p.pose, T, k) || 0; } else if (A.k === 'dance') { up(0.55 + 0.45 * Math.sin(T * 5.2)); p.h += dt * 2.4 * Math.sin(T * 0.9); p.bob = POSE.ready(p.pose, T * 2.1, k) || 0; p.y += Math.max(0, Math.sin(T * 9)) * 0.07; } else { up(0); POSE.idle(p.pose, T, k); }
  }
  go(p, q, sp, r) { p.there = false; p.do = { k: 'go', x: q.x, z: q.z, sp, r, at: q.at }; }
  // let somebody go: they walk off, or run from a place
  drop(p, st = 'walk', x = 0, z = 0) { const i = this.cast.indexOf(p); if (i < 0) return; this.cast.splice(i, 1); p.ctl = p.do = null; p.keep = false; p.thief = false; p.pose.up = 0; if (p.st === 'fall' || p.st === 'down' || p.st === 'rise') return; p.st = st; p.t = st === 'flee' ? 7 : 10; p.fx = x; p.fz = z; p.pref = 2 + R() * 3; }
  end(run) { const P = this.G.player; for (const p of [...this.cast]) this.drop(p, run ? 'flee' : 'walk', P.x, P.z); this.off?.(); this.off = null; this.run = null; this.name = ''; this.wait = between(...REST); }
  // the punch that lands: a stagger, or down for a moment. Nobody loses their life in this
  blow(a, b, fell) { const { audio, player: P, peds } = this.G, s = Math.sin(a.h), c = Math.cos(a.h), D = far(b, P); if (D < 26) audio.punch(true); if (fell) { peds.hit(b, 0, s * 2.6, c * 2.6, 1.5, null); b.sore = false; } else { b.hp = Math.max(25, b.hp - 5); peds.stagger(b, s * 1.6, c * 1.6); } b.mine = b.hp; }

  // ---------------------------------------------------------------- every tick
  update(dt) {
    const G = this.G, W = G.weapons; this.dt = dt; const shots = W.shots + G.nades.count;
    if (this.run) {
      // you have stepped in, a car has gone through it, or somebody is shooting: it is over
      const hit = this.cast.some(p => p.hp < p.mine || !G.peds.list.includes(p)); if (!this.free || hit && !this.own || shots !== this.shots) return this.end(shots !== this.shots || hit || G.police.stars > 0); if (this.run.next().done) this.end(false); return;
    }
    this.shots = shots; if (!this.free) { this.wait = Math.max(this.wait, 12); return; } if ((this.wait -= dt) > 0) return; const car = G.player.veh, all = car ? ['racers', 'rage', 'racers', 'fight', 'joy'] : ['fight', 'thief', 'hothead', 'racers', 'rage', 'joy', 'thief'], k = pick(all.filter(q => q !== this.last)); if (!this.start(k)) this.wait = 2.5;
  }
  start(k) { const g = this[k](); if (!g) return false; this.own = false; this.run = g; this.name = this.last = k; this.count++; this.shots = this.G.weapons.shots + this.G.nades.count; return true; }

  // ---------------------------------------------------------------- what happens
  // two men walk into each other, argue, and swing; others stop to film it on their phones
  fight() {
    const M = this.men(9, 34); let a = null, b = null, bd = 13; for (const p of M) for (const q of M) if (p !== q) { const d = far(p, q); if (d < bd) { bd = d; a = p; b = q; } } if (!a) return null; const me = this; return (function* () {
      const G = me.G; me.hire(a); me.hire(b); let t = 0; while (far(a, b) > 1.15 && (t += me.dt) < 11) { me.go(a, b, 1.5, 0.2); me.go(b, a, 1.5, 0.2); yield; } if (far(a, b) > 1.6) return; a.do = { k: 'shout', at: b }; b.do = { k: 'shout', at: a }; me.say('Man', 'bump', a);
      const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, crowd = me.men(0, 40, true).filter(p => p !== a && p !== b && far(p, mid) < 15).slice(0, 5).map((p, i) => { me.hire(p); const h = to(mid, p) + (i - 2) * 0.25; me.go(p, { x: mid.x + Math.sin(h) * 3.3, z: mid.z + Math.cos(h) * 3.3, at: mid }, 2, 0.6); return p; }), ring = () => { for (const p of crowd) if (p.there && p.do.k === 'go') p.do = { k: 'film', at: mid }; };
      for (t = 0; t < 3.4; t += me.dt) { ring(); if (t > 1.8 && !me.back) { me.back = true; me.say('Man', 'big', b); } yield; } me.back = false; a.do = { k: 'fists', at: b }; b.do = { k: 'fists', at: a };
      const n = 4 + (R() * 4 | 0); let who = R() < 0.5 ? a : b; for (let i = 0; i <= n; i++) { for (t = between(0.5, 1.05); t > 0; t -= me.dt) { ring(); const d = far(a, b); if (d > 1.3) { const p = who; p.h = to(p, p === a ? b : a); if (!(p.flinch > 0)) G.peds.move(p, p.h, 2, me.dt); } yield; } const o = who === a ? b : a; who.pt = 0; who.right = i % 2 === 0; while (who.pt < 0.4) yield; if (far(who, o) < 1.8) me.blow(who, o, i === n); if (i === n) break; if (R() < 0.7) who = o; }
      const o = who === a ? b : a; who.do = { k: 'shout', at: o }; me.say('Man', 'enough', who); for (t = 0; t < 2.4; t += me.dt) { ring(); yield; } me.drop(who, 'flee', o.x, o.z); for (t = 0; t < 2; t += me.dt) yield;
    })();
  }
  // a phone goes. The thief runs, slower than you can: knock him down and the owner thanks you
  thief() {
    const M = this.men(8, 34, true), T = pick(M.filter(q => q.kind === 'man')); if (!T) return null; const V = M.filter(q => q !== T && far(q, T) < 15).sort((p, q) => far(p, T) - far(q, T))[0]; if (!V) return null; const me = this; return (function* () {
      const G = me.G, P = G.player; me.hire(V); me.hire(T); V.do = { k: 'film' }; let t = 0; while (far(T, V) > 1 && (t += me.dt) < 7) { me.go(T, V, 4.4, 0.2); yield; } if (far(T, V) > 1.5) return;
      G.peds.stagger(V, Math.sin(T.h) * 1.8, Math.cos(T.h) * 1.8); if (far(V, P) < 40) G.audio.yell(1 / (1 + far(V, P) * 0.06)); T.thief = true; me.own = true; const a = to(V, T), at = { x: V.x, z: V.z }; T.ctl = null; T.st = 'flee'; T.t = 40; T.fx = V.x - Math.sin(a); T.fz = V.z - Math.cos(a); T.off = 0; if (!(G.hud.subT > 0)) G.hud.say(V.kind === 'woman' ? 'Woman' : 'Man', 'Chor! Chor! Mera phone le gaya!', 3.2); G.hud.message('Stop the thief: he is the orange dot', 3.4);
      for (t = 0; t < 32; t += me.dt) {
        if (!G.peds.list.includes(T) || far(T, P) > 95) break; G.marks.push({ x: T.x, z: T.z, c: '#ff9d3c', r: 8 }); V.do = t < 6 ? { k: 'shout', at: T } : { k: 'stand', at: T };
        if (T.st === 'fall' || T.st === 'down') { const by = T.hp < T.mine || far(T, P) < 4; T.thief = false; if (!by) break; const sum = 1500 + (R() * 11 | 0) * 100; P.money += sum; G.audio.coin(); G.hud.message(`You stopped the thief. +₹${sum.toLocaleString('en-IN')}`, 3); G.hud.say('Owner', 'Bahut shukriya, bhai! Yeh rakh lo.', 3); for (t = 0; t < 3; t += me.dt) yield; return; }
        if (T.st !== 'flee' && T.st !== 'dive' && !(T.flinch > 0)) { T.st = 'flee'; T.t = 20; T.fx = at.x; T.fz = at.z; } yield; }
    })();
  }
  // somebody wants a quarrel with you. Walk away and it is over; stay and he swings, but he stops long before you are in danger
  hothead() {
    const G = this.G, P = G.player, p = !P.veh && P.st === 'foot' && P.hp > 70 && pick(this.men(7, 24)); if (!p) return null; const me = this; return (function* () {
      me.hire(p); let t = 0; while (far(p, P) > 1.5) { if ((t += me.dt) > 12 || P.veh || far(p, P) > 34) return; me.go(p, P, 2.3, 0.4); yield; } p.do = { k: 'shout', at: P }; me.say('Man', 'stare', p); for (t = 0; t < 3.6; t += me.dt) { if (far(p, P) > 5) { me.say('Man', 'fine', p); return; } yield; }
      me.own = true; const hp = P.hp; for (t = 0; t < 14; t += me.dt) { if (p.st === 'fall' || p.st === 'down' || p.hp < 25) return; if (P.veh || far(p, P) > 8 || P.hp < Math.max(45, hp - 25)) { me.say('Man', 'enough', p); return; } p.do = { k: 'fists', at: P }; if (far(p, P) > 1.2) me.go(p, P, 3, 0.2); else if (p.pt > 2.8 && !(p.flinch > 0)) { p.pt = 0; p.right = !p.right; p.did = false; } if (p.pt > 0.35 && p.pt < 1 && !p.did) { p.did = true; if (far(p, P) < 1.7) { if (P.guard) G.audio.block(); else { P.hurt(5, 'fight'); G.audio.punch(true); G.rig.kick(0.15); } } } yield; }
      me.say('Man', 'enough', p);
    })();
  }
  // three boys on bikes, coming down your road much too fast
  racers() {
    const G = this.G, P = G.player, T = G.traffic, goal = T.target > 1 && T.guide(P.x, P.z); if (!goal || Math.hypot(goal.x - P.x, goal.z - P.z) > 60) return null; const L = []; for (let i = 0; i < 3; i++) { const v = T.spawnOne(P, G.rig.yaw, 60, 160, pick(['bike', 'bike', 'activa']), goal); if (v) L.push(v); } if (!L.length) return null; for (const v of L) { v.keep = true; v.pass = null; v.ai.to = goal; v.ai.next = null; v.ai.spd = 1.45; Object.assign(v.ai.K, { nerve: 1, jump: 1, cap: 19, side: 0.12, slew: 3.2 }); v.ai.wrong = false; }
    this.off = () => { for (const v of L) { if (v !== P.veh) v.keep = false; if (v.ai?.k === 'civ') { v.ai.to = null; v.ai.next = null; v.ai.spd = 1; v.ai.panic = 0; T.temper(v); } } }; const me = this; return (function* () { for (let t = 0; t < 45; t += me.dt) { let on = 0; for (const v of L) { if (v.ai?.k !== 'civ' || !v.driver || !v.ai.to) continue; v.ai.panic = 2; v.ai.halt = 0; v.ai.fare = 90; if ((v.rh = (v.rh || R() * 2) - me.dt) < 0) { v.rh = between(0.8, 2.4); T.honks.push(v); } if (Math.hypot(v.x - P.x, v.z - P.z) < 12) v.by = true; if (v.by && Math.hypot(v.x - P.x, v.z - P.z) > 60) continue; on++; } if (!on) return; yield; } })();
  }
  // two cars stop and one driver gets out to have a word with the other. Twenty seconds and the road is clear again
  rage() {
    const G = this.G, { fleet: F, player: P, world: W, peds } = G, C = F.live.filter(v => v.ai?.k === 'civ' && v.driver && v !== P.veh && v !== P.lift && !v.keep && v.T.doors && v.T.L < 6 && v.hp > 60 && !v.ai.to && far(v, P) < 60 && far(v, P) > 8 && this.ahead(v) > 0.2 && this.calm(v.x, v.z)); let a = null, b = null; for (const v of C) for (const q of C) if (v !== q) { const s = Math.sin(v.h), c = Math.cos(v.h), dx = q.x - v.x, dz = q.z - v.z, l = dx * s + dz * c; if (l < -4 && l > -24 && Math.abs(dx * c - dz * s) < 3 && Math.cos(q.h - v.h) > 0.75) { a = v; b = q; } } if (!a || !W.sees(P.x, P.z, a.x, a.z)) return null;
    for (const v of [a, b]) v.keep = true; let man = null; const seat = () => { if (!man) return; const i = peds.list.indexOf(man); if (a.driver || a.hp <= 0 || !F.live.includes(a) || i < 0 || man.st === 'fall' || man.st === 'down' || man.st === 'rise') return; if (this.cast.includes(man)) this.drop(man); peds.list.splice(i, 1); a.driver = man; man.ctl = null; man = null; }; this.off = () => { seat(); for (const v of [a, b]) { if (v !== P.veh) v.keep = false; if (v.ai?.k === 'civ') v.ai.board = Math.min(v.ai.board || 0, 0.6); v.hazard = false; } if (man && !a.driver && a !== P.veh) a.ai = null; };
    const me = this, stay = () => { for (const v of [a, b]) if (v.ai?.k === 'civ') v.ai.board = Math.max(v.ai.board || 0, 1); }, gone = () => a.driver || a.hp <= 0 || !b.driver || b.driver === P; return (function* () {
      let t = 0; while (a.speed > 0.4 || b.speed > 0.4) { stay(); if ((t += me.dt) > 5) return; yield; } if (!a.driver || a.driver === P || !b.driver || b.driver === P) return; const D = P.door(a, 0.4), who = a.driver; if (W.buildSD(D.x, D.z) < 0.5) return; a.driver = null; man = me.hire(peds.add(D.x, D.z, a.h + Math.PI, who.pose ? who : makeLook('man'), { st: 'idle' })); man.hp = man.mine = 60; F.open(a, 1.2); a.hazard = true;
      const E = P.door(b, 0.55); me.go(man, E, 1.9, 0.5); for (t = 0; !man.there && t < 7; t += me.dt) { stay(); if (gone()) return; yield; } man.do = { k: 'shout', at: { x: b.x, z: b.z } }; me.say('Driver', 'dent', man); T2: for (t = 0; t < 6.5; t += me.dt) { stay(); if (gone()) break T2; if (t > 3 && !me.back) { me.back = true; me.say('Other driver', 'back', man); G.traffic.honks.push(b); } yield; } me.back = false;
      me.go(man, P.door(a, 0.4), 2, 0.6); for (t = 0; !man.there && t < 8; t += me.dt) { stay(); if (gone()) return; yield; } F.open(a, 0.8); for (t = 0; t < 0.6; t += me.dt) { stay(); yield; }
    })();
  }
  // good news, and the whole road has to hear it. Go up to him and he shares it
  joy() {
    const { player: P, world: W, hud, audio } = this.G, p = pick(this.men(9, 30)); if (!p) return null; const me = this; return (function* () {
      me.hire(p); const g = W.roadGrad(p.x, p.z, {}), sd = W.roadSD(p.x, p.z), q = { x: p.x - g.x * (sd - 0.7), z: p.z - g.z * (sd - 0.7) }; me.go(p, q, 2.6, 0.5); let t = 0; while (!p.there && (t += me.dt) < 6) yield; p.do = { k: 'dance' }; let paid = false; me.say('Happy man', 'joy', p);
      for (t = 0; t < 17; t += me.dt) { if (t > 8 && !me.back) { me.back = true; me.say('Happy man', 'joy', p); } if (!paid && !P.veh && far(p, P) < 2.2) { paid = true; P.money += 200; audio.coin(); hud.say('Happy man', 'Lo bhai, mithai khao!', 3); hud.message('+₹200', 2); } yield; } me.back = false;
    })();
  }
}
