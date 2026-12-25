// Jobs around Connaught Place. Each one is a generator: it yields until its condition is met.
import * as THREE from 'three';
import { U } from '../world/shared.js';
import { clamp, wrap, lerp } from '../core/util.js';
import { makeLook } from '../entities/peds.js';
import { rgb } from '../entities/human.js';
import { rupees } from './hud.js';

const GOLD = '#ffc53d';
export class Missions {
  constructor(G) {
    this.G = G; this.run = null; this.done = new Set(); this.props = []; this.goal = null; this.t = 0; this.fare = null; const W = G.world, P = W.places, near = (x, z, road) => this.spot(x, z, road);
    const g = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0); this.mk = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(GOLD) }, uTime: U.uTime, uNight: U.uNight }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uTime,uNight; void main(){ float a=pow(1.-vUv.y,2.2); a*=.75+.25*sin(vUv.y*18.-uTime*4.); a+=smoothstep(.06,.0,vUv.y)*1.2; gl_FragColor=vec4(uC*a*mix(1.5,.75,uNight),1.); }' })); m.visible = false; m.renderOrder = 4; G.scene.add(m); return m; });
    const c = near(33.5, 112.4), s = near(-40, 84); // On the footpath beside the Inner Circle SUVs.
    this.jobs = [
      { id: 'parcel', name: 'The Parcel', by: 'Sharma ji', at: near(190, -78), pay: 1500, fn: () => this.parcel() },
      { id: 'race', name: 'Inner Circle Sprint', by: 'Bittu', at: this.ring(-1.2, 1), veh: true, pay: 1000, fn: () => this.race() },
      { id: 'chai', name: 'Cutting Chai', by: 'Ramu kaka', at: s, pay: 500, fn: () => this.chai() },
      { id: 'getaway', name: 'Lose the Sirens', by: 'Pinky', at: near(P.regal[0] - 18, P.regal[1] + 24), pay: 2000, fn: () => this.getaway() },
    ]; this.home = c;
  }
  spot(x, z, road) { const W = this.G.world; for (let r = 0; r < 70; r += 1) for (let a = 0; a < 6.28; a += r ? 1.6 / r : 7) { const p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }, sd = W.roadSD(p.x, p.z); if (W.holy.within(p.x, p.z, road ? 8 : 24) || W.gov.within(p.x, p.z, 2.5)) continue; if (road ? sd < -1.3 && sd > -3.4 : sd > 1.2 && sd < 5 && W.buildSD(p.x, p.z) > 1.4) { const q = { ...p }; if (!W.collide(q, 0.6)) return p; } } return { x, z }; }
  ring(a, off = 0) { const R = this.R ||= (() => { const p = this.G.world.roads.find(r => r.n === 'Inner Circle').p; let s = 0; for (let i = 0; i < p.length; i += 2) s += Math.hypot(p[i], p[i + 1]); return s / (p.length / 2); })(); return { x: Math.cos(a) * (R + off), z: Math.sin(a) * (R + off) }; }

  // ---- building blocks
  start(job) { this.G.hud.banner(job.name, job.by ? `for ${job.by}` : ''); this.G.audio.ok(); this.job = job; this.run = job.fn(); this.goal = null; }
  stop() { this.run = null; this.goal = null; this.G.timer = ''; this.G.hud.task(''); for (const f of this.props) f(); this.props = []; this.job = null; this.cool = 3; }
  fail(why) { if (!this.run) return; this.G.hud.banner('Job failed', why, 'bad'); this.G.audio.bad(); this.stop(); }
  pass(pay, note = '') { const j = this.job; this.G.player.money += pay; if (j?.id) this.done.add(j.id); this.G.hud.banner('Job complete', `${rupees(pay)} ${note}`, 'good'); this.G.audio.ok(); this.stop(); this.G.save(); }
  person(x, z, h, kind, st = 'idle', o = {}) { const p = this.G.peds.add(x, z, h, makeLook(kind), { st, stay: true, keep: true, ...o }); this.props.push(() => { p.keep = false; p.stay = false; }); return p; }
  car(type, x, z, h, col) { const v = this.G.fleet.spawn(type, x, z, h, col && rgb(col)); v.keep = true; this.props.push(() => { if (v !== this.G.player.veh) v.keep = false; }); return v; }
  *wait(s) { for (let t = 0; t < s; t += this.dt) yield; }
  *say(who, text, s = 0) { s ||= 1.6 + text.length * 0.05; this.G.hud.say(who, text, s + 0.3); yield* this.wait(s); }
  // until the player reaches a place; slow=true means they must stop there
  *reach(p, text, { r = 3, veh = null, foot = false, slow = false, limit = 0, note = '' } = {}) {
    let left = limit; const P = this.G.player; for (;;) { const need = veh && P.veh !== veh; this.goal = need ? { x: veh.x, z: veh.z, r: 2.6 } : { ...p, r }; this.G.hud.task(need ? 'Get back in the vehicle' : foot && P.veh ? text + ' (on foot)' : text); if (veh && veh.hp <= 0) { this.fail('The vehicle was wrecked'); return false; } if (limit) { left -= this.dt; this.G.timer = clock(left); if (left <= 0) { this.fail(note || 'Too slow'); return false; } if (left < 10 && Math.ceil(left) !== Math.ceil(left + this.dt)) this.G.audio.tick(); }
      if (!need && Math.hypot(P.x - p.x, P.z - p.z) < r + (P.veh ? 1.5 : 0.4) && (!foot || !P.veh) && (!slow || P.speed < 2.5)) { this.goal = null; this.G.timer = ''; this.G.audio.coin(); this.left = left; return true; } yield; }
  }

  // ---- jobs
  *parcel() {
    const G = this.G, P = G.world.places, at = this.jobs[0].at; this.person(at.x + 1.4, at.z, -1.5, 'kurta', 'talk'); yield* this.say('Sharma ji', 'You drive? Good. A packet is waiting at Statesman House.'); yield* this.say('Sharma ji', 'Take any vehicle. Do not open the packet.');
    const a = this.spot(P.statesman[0] - 26, P.statesman[1] - 14); if (!(yield* this.reach(a, 'Go to Statesman House on Barakhamba Road', { r: 3.4 }))) return; const m = this.person(a.x + 1.6, a.z + 0.6, -1.8, 'man', 'phone'); yield* this.say('Office boy', 'Here. And you did not see me.'); m.st = 'walk'; m.stay = false; yield* this.wait(1.5);
    G.police.set(2); yield* this.say('Sharma ji', 'Someone talked! Lose the police, then bring it to Palika.', 4); while (G.police.stars) { G.hud.task('Lose the police'); this.goal = null; yield; }
    const b = this.spot(P.palika[0], P.palika[1] - 24); if (!(yield* this.reach(b, 'Take the packet to Palika Bazaar', { r: 3, foot: true, limit: 240, note: 'The buyer left' }))) return; this.person(b.x, b.z + 1.6, 3.1, 'kurta', 'talk'); yield* this.say('Buyer', 'Finally. The best samosa masala in Dilli.'); yield* this.say('Buyer', 'What did you think it was?', 2.4); this.pass(1500);
  }
  *race() {
    const G = this.G, P = G.player, me = P.veh; if (!me) { this.stop(); return; } const col = ['#b3202c', '#e0a81c', '#1f4e9c'], types = ['swift', 'baleno', 'dzire'], rivals = types.map((t, i) => { const a = -1.2 - 0.055 * (i + 1) - 0.03, o = this.ring(a, i % 2 ? 2.4 : -2.2), v = this.car(t, o.x, o.z, Math.atan2(-Math.sin(a), Math.cos(a)), col[i]); v.driver = makeLook('man'); v.ai = { k: 'race' }; v.ang = a; v.lap = 0; v.pace = 15.6 + i * 1.1; v.off = v.off; v.line = i % 2 ? 2.2 : -2.0; return v; });
    G.traffic.target = 14; this.props.push(() => { G.traffic.target = G.traffic.base; for (const v of rivals) { v.ai = null; v.driver = null; v.keep = false; } }); yield* this.say('Bittu', 'Three laps of the Inner Circle, clockwise. Winner takes all.', 3); for (const n of ['3', '2', '1']) { G.hud.message(n, 0.9); G.audio.tick(); if (P.veh) { P.veh.vx *= 0.2; P.veh.vz *= 0.2; } yield* this.wait(1); } G.hud.message('GO!', 1.2); G.audio.ok();
    let k = 0, t = 0; const N = 8, LAPS = 3, prog = v => v.prog; const cp = i => this.ring(-1.2 + (i + 1) / N * Math.PI * 2); rivals.forEach(v => { v.prog = -0.02; v.last = Math.atan2(v.z, v.x); });
    for (;;) { t += this.dt; if (P.veh !== me) { this.out = (this.out || 0) + this.dt; G.hud.task('Get back in your vehicle'); if (this.out > 12) { this.out = 0; this.fail('You left the race'); return; } } else this.out = 0; if (me.hp <= 0) { this.fail('Your vehicle is finished'); return; }
      for (const v of rivals) { const a = Math.atan2(v.z, v.x); v.prog += wrap(a - v.last) / (Math.PI * 2); v.last = a; const L = (7 + v.speed * 0.55) / this.R, q = this.ring(a + L, v.line), e = wrap(Math.atan2(q.x - v.x, q.z - v.z) - v.h), gap = (k / N) - v.prog, want = v.prog > LAPS ? 4 : v.pace + clamp(gap * 14, -3.5, 4); v.steer = clamp(e * 2.2 / (v.T.steer * lerp(1, 0.17, clamp(v.speed / 27))), -1, 1); if (v.speed < 0.7 && t > 3) { v.jam = (v.jam || 0) + this.dt; if (v.jam > 1.5) { v.back = 1.2; v.jam = 0; v.line = -v.line; } } if (v.back > 0) { v.back -= this.dt; v.thr = -1; v.steer *= -1; } else v.thr = clamp((want - v.fwd) * 0.7, -1, 1); }
      const c = cp(k); this.goal = { ...c, r: 6, race: true }; if (Math.hypot(P.x - c.x, P.z - c.z) < 11) { k++; G.audio.coin(); } const mine = k / N + 0.001, pos = 1 + rivals.filter(v => prog(v) > mine + 0.02).length; G.hud.task(`Lap ${Math.min(LAPS, Math.floor(k / N) + 1)} of ${LAPS}   Position ${pos} of 4`); G.timer = clock(t);
      if (k >= N * LAPS) { const place = 1 + rivals.filter(v => prog(v) >= LAPS).length; if (place === 1) this.pass(1000 + Math.max(0, 150 - t | 0) * 10, 'First place'); else this.fail(`You finished ${['', '', 'second', 'third', 'last'][place]}`); return; } yield; }
  }
  *chai() {
    const G = this.G, at = this.jobs[2].at; this.person(at.x + 1.3, at.z, -1.5, 'kurta', 'talk'); yield* this.say('Ramu kaka', 'Five offices, five hot chais. Cold chai means no money.'); const tg = [[-150, 60], [-60, -150], [120, -110], [165, 50], [60, 165]].map(p => this.spot(...p)); let left = 170, tips = 0;
    for (let i = 0; i < tg.length; i++) { const c = this.person(tg[i].x + 1.2, tg[i].z, -1.5, ['man', 'woman', 'man', 'saree', 'kurta'][i], 'idle'); if (!(yield* this.reach(tg[i], `Deliver chai ${i + 1} of 5`, { r: 2.6, limit: left, note: 'The chai went cold', slow: true }))) return; left = this.left + 8; tips += 40; G.hud.message(['Garam hai!', 'Perfect timing', 'Shabash', 'Thank you ji', 'Best chai in CP'][i], 1.6); c.st = 'talk'; } this.pass(500 + tips + Math.round(left) * 4, 'with tips');
  }
  *getaway() {
    const G = this.G, at = this.jobs[3].at, r = this.spot(at.x, at.z, true); const v = this.car('creta', r.x, r.z, 0, '#101114'); const o = {}; G.world.roadGrad(r.x, r.z, o); v.h = Math.atan2(-o.z, o.x); yield* this.say('Pinky', 'Black Creta by the kerb. Bring it to Agrasen ki Baoli in one piece.'); yield* this.say('Pinky', 'One small thing. It belongs to an inspector.', 2.6); while (G.player.veh !== v) { this.goal = { x: v.x, z: v.z, r: 2.6 }; G.hud.task('Get in the black SUV'); if (v.hp <= 0) { this.fail('The SUV was wrecked'); return; } yield; }
    G.police.set(3); while (G.police.stars) { this.goal = G.player.veh === v ? null : { x: v.x, z: v.z, r: 2.6 }; G.hud.task(G.player.veh === v ? 'Lose the police' : 'Get back in the SUV'); if (v.hp <= 0) { this.fail('The SUV was wrecked'); return; } yield; }
    const P = G.world.places, d = this.spot(P.baoli[0], P.baoli[1] - 36, true); if (!(yield* this.reach(d, 'Park the SUV near Agrasen ki Baoli', { veh: v, slow: true, r: 4 }))) return; this.pass(1200 + Math.round(v.hp) * 10, `with the SUV at ${Math.round(v.hp)}%`);
  }
  // Auto-rickshaw work: fares keep coming while you stay in the auto
  *fares() {
    const G = this.G, P = G.player, W = G.world, v = P.veh; let n = 0; G.hud.message('Auto duty on. Pick up the passenger.', 3); this.props.push(() => { v.pass = null; });
    for (;;) { let a; for (let i = 0; i < 40; i++) { const an = Math.random() * 6.283, d = 50 + Math.random() * 110; a = this.spot(clamp(v.x + Math.cos(an) * d, -900, 900), clamp(v.z + Math.sin(an) * d, -800, 900)); if (W.roadSD(a.x, a.z) < 3.4) break; } const who = this.person(a.x, a.z, 0, undefined, 'idle'); W.roadGrad(a.x, a.z, this._o ||= {}); who.h = Math.atan2(-this._o.x, -this._o.z);
      for (;;) { const D = Math.hypot(v.x - who.x, v.z - who.z); this.goal = { x: who.x, z: who.z, r: 1.6 }; G.hud.task('Pick up the passenger'); if (P.veh !== v || v.hp <= 0 || who.hp <= 0) { this.fail(who.hp <= 0 ? 'The passenger was hurt' : 'You left the auto'); return; } if (D < 6.5 && v.speed < 1.2) break; yield; }
      const look = { kind: who.kind, av: who.av, skin: who.skin, top: who.top, bot: who.bot, hat: who.hat, hatCol: who.hatCol, scale: who.scale }; G.peds.list.splice(G.peds.list.indexOf(who), 1); v.pass = [look, null]; G.audio.door(); const names = Object.entries({ jantar: 'Jantar Mantar', hanuman: 'Hanuman Mandir', statesman: 'Statesman House', regal: 'Regal', palika: 'Palika Bazaar', baoli: 'Agrasen ki Baoli', lic: 'Jeevan Bharati', imperial: 'the Imperial Hotel', minto: 'Minto Bridge', bangla: 'Bangla Sahib' }).filter(([k]) => { const q = W.places[k]; return q && Math.hypot(q[0] - v.x, q[1] - v.z) > 220; }), [key, name] = names[Math.random() * names.length | 0], d = this.spot(...W.places[key], true), path = G.traffic.route(v.x, v.z, d.x, d.z); let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      G.hud.say('Passenger', ['Bhaiya, ' + name + ' chaloge?', name + '. By meter, please.', 'Quickly to ' + name + ', I am late.'][Math.random() * 3 | 0], 4); if (!(yield* this.reach(d, `Drive to ${name}`, { veh: v, slow: true, r: 4.5, limit: 25 + L / 6.5, note: 'The passenger got out' }))) return; const pay = Math.round((40 + L * 0.16 + this.left * 1.2 + n * 10) / 5) * 5; n++; P.money += pay; v.pass = null; G.audio.coin(); G.hud.message(`Fare ${rupees(pay)}   Trips ${n}`, 3); const s = this.spot(v.x, v.z), q = G.peds.add(s.x, s.z, v.h, makeLook(), { st: 'walk' }); Object.assign(q, look); G.save(); yield* this.wait(1.2); }
  }
  update(dt) {
    this.dt = dt; this.t += dt; this.cool = (this.cool || 0) - dt; const G = this.G, P = G.player; if (this.run) { const r = this.run.next(); if (r.done && this.run && this.job) this.stop(); }
    const M = G.marks = []; let i = 0; const show = (x, z, r, h, c) => { if (i >= this.mk.length) return; const m = this.mk[i++]; m.visible = true; m.position.set(x, G.world.groundY(x, z) + 0.01, z); m.scale.set(r, h, r); m.material.uniforms.uC.value.set(c); };
    let tip = ''; if (this.run) { if (this.goal) { M.push({ x: this.goal.x, z: this.goal.z, c: GOLD, r: 10, pin: true }); show(this.goal.x, this.goal.z, this.goal.r, this.goal.race ? 7 : 2.4, GOLD); } if (G.input.press('KeyT') && this.job && !this.job.id) { this.G.hud.message('Auto duty off', 2); this.stop(); } }
    else { for (const j of this.jobs) { M.push({ x: j.at.x, z: j.at.z, c: this.done.has(j.id) ? '#b9a06a' : GOLD, r: 10, s: 'di', pin: true }); const D = Math.hypot(j.at.x - P.x, j.at.z - P.z); if (D < 160) show(j.at.x, j.at.z, j.veh ? 3.2 : 1.3, 2.2, GOLD); if (D < (j.veh ? 4.5 : P.veh ? 3.6 : 1.8) && this.cool <= 0 && !G.police.stars && P.hp > 0) { if (j.veh && !P.veh) tip = `${j.name}: come back with a vehicle`; else if (P.speed < 6) { tip = `[E] ${j.name}`; if (G.input.press('KeyE')) this.start(j); } } }
      if (!tip && P.veh?.type === 'auto' && P.st === 'drive') { tip = '[T] Start auto duty'; if (G.input.press('KeyT')) { this.job = { name: 'Auto duty' }; this.run = this.fares(); } } }
    for (; i < this.mk.length; i++) this.mk[i].visible = false; this.tip = tip; if (G.way) M.push({ x: G.way.x, z: G.way.z, c: '#3dd6a3', r: 9, pin: true });
  }
}
const clock = t => { t = Math.max(0, t); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
