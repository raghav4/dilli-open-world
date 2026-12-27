// The mission engine, and auto-rickshaw duty. A mission is a generator: it yields until its condition is met.
// The story's own missions are in act1.js and act2.js.
import * as THREE from 'three';
import { U } from '../world/shared.js';
import { clamp, wrap, lerp } from '../core/util.js';
import { makeLook } from '../entities/peds.js';
import { rgb } from '../entities/human.js';
import { rupees } from './hud.js';
import { plateFor } from '../entities/plates.js';
import { Story, CLOCK } from './story.js';
import { act1 } from './act1.js';
import { act2 } from './act2.js';

const GOLD = '#ffc53d';
export class Missions {
  constructor(G) {
    this.G = G; this.run = null; this.done = new Set(); this.props = []; this.goal = null; this.t = 0; this.fare = null; const W = G.world, P = W.places, near = (x, z, road) => this.spot(x, z, road);
    const g = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0); this.mk = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(GOLD) }, uTime: U.uTime, uNight: U.uNight }, vertexShader: 'varying vec2 vUv; varying float vF,vD; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vec3 e=cameraPosition-w.xyz; vF=abs(dot(normalize(vec3(position.x,0.,position.z)),normalize(vec3(e.x,0.,e.z)))); vD=distance(cameraPosition.xz,modelMatrix[3].xz); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 vUv; varying float vF,vD; uniform vec3 uC; uniform float uTime,uNight; void main(){ float a=pow(clamp(1.-vUv.y,0.,1.),2.2); a*=.75+.25*sin(vUv.y*18.-uTime*4.); a*=smoothstep(0.,.75,vF)*mix(.16,1.,smoothstep(5.,14.,vD)); /* no hard sides, and faint once you stand in it */ a+=smoothstep(.06,.0,vUv.y)*1.2; gl_FragColor=vec4(uC*a*mix(1.5,.75,uNight),1.); }' })); m.visible = false; m.renderOrder = 4; G.scene.add(m); return m; });
    this.home = near(33.5, 112.4); // on the footpath beside the Inner Circle SUVs
    this.story = G.story = new Story(G); this.again = null; this.watch = null; this.L = {}; this.jobs = [...act1(this), ...act2(this)];
  }
  spot(x, z, road) { const W = this.G.world; for (let r = 0; r < 70; r += 1) for (let a = 0; a < 6.28; a += r ? 1.6 / r : 7) { const p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }, sd = W.roadSD(p.x, p.z); if (W.holy.within(p.x, p.z, road ? 8 : 24) || W.gov.within(p.x, p.z, 2.5)) continue; if (road ? sd < -1.3 && sd > -3.4 : sd > 1.2 && sd < 5 && W.buildSD(p.x, p.z) > 1.4) { const q = { ...p }; if (!W.collide(q, 0.6)) return p; } } return { x, z }; }
  ring(a, off = 0) { const R = this.R ||= (() => { const p = this.G.world.roads.find(r => r.n === 'Inner Circle').p; let s = 0; for (let i = 0; i < p.length; i += 2) s += Math.hypot(p[i], p[i + 1]); return s / (p.length / 2); })(); return { x: Math.cos(a) * (R + off), z: Math.sin(a) * (R + off) }; }

  // ---- running a mission. It is a list of steps, [what to call it, generator, options]. Every step starts with a
  // snapshot of where you are, so a failure goes back to the last step and not to the beginning.
  start(job, from, snap) {
    const T = this.story, cur = job.ch === T.ch; from ??= cur ? T.step : 0; snap ??= cur && from ? T.snap : null; T.hang(); this.again = null; if (cur) T.queue.length = 0; this.G.audio.ok(); this.job = job; this.goal = null; if (!snap && !job.quiet) T.card(job.hi, job.name, job.by ? 'for ' + job.by : job.sub || ''); this.run = this.play(job, from, snap);
  }
  *play(job, from, snap) {
    const T = this.story, cur = job.ch !== undefined && job.ch === T.ch, S = { ...(snap?.S || {}) }; this.L = {};
    for (let i = from; i < job.steps.length; i++) { const [name, fn, o = {}] = job.steps[i], back = i === from && snap; if (back) yield* this.restore(snap, o); else { if (i === from && job.hour) yield* this.dayTo(...job.hour); snap = this.shotOf(S); } this.here = { job, step: i, snap, name }; if (cur) { T.step = i; T.snap = snap; if (i) this.G.save(); } const r = yield* fn(S, this.L, !!back); if (r === false || !this.run) return; }
    this.pass(Math.round(S.pay ?? job.pay ?? 0), S.note || '');
  }
  shotOf(S) { const G = this.G, P = G.player, v = P.veh; return { x: P.x, z: P.z, h: P.h, hour: G.hour, S: { ...S }, veh: v && { type: v.type, h: v.h, x: v.x, z: v.z, col: [...v.col], pl: v.pl?.text, kind: v.pl?.kind, hp: v.hp, fuel: v.fuel, own: v === this.L.v } }; }
  *restore(s, o) {
    const G = this.G, P = G.player, T = this.story; yield* T.black(true, 0.75); G.police.clear(); if (P.veh) P.leave(true); G.place(s.x, s.z, s.h); P.hp = 100; P.hurtT = 0; G.hour = o.latest ? Math.min(s.hour, o.latest) : s.hour; G.populate(); const V = s.veh;
    if (V) { const v = this.car(V.type, V.x, V.z, V.h); v.col = V.col; if (V.pl) v.pl = plateFor(V.pl, V.kind); v.hp = Math.max(65, V.hp); if (V.fuel !== undefined) v.fuel = Math.max(0.3, V.fuel); if (V.own) this.L.v = v; this.seat(v); } G.sky.set(G.hour, true); yield* T.black(false, 0.3);
  }
  seat(v) { const P = this.G.player; Object.assign(P, { veh: v, st: 'drive', x: v.x, z: v.z, h: v.h, low: false }); v.driver = P; v.hand = 0; v.sleep = 0; this.G.rig.yaw = v.h; this.G.rig.first = true; }
  // the story keeps its own hours: jump ahead when it is the wrong time of day
  *dayTo(a, b) { const G = this.G; if (G.hour >= a && G.hour <= b) return; yield* this.story.black(true, 0.75); G.hour = a; G.sky.set(a, true); G.populate(); G.hud.message(CLOCK(a), 3); yield* this.story.black(false, 0.3); }
  stop() { const T = this.story; this.run = null; this.goal = null; this.watch = null; this.prompt = ''; this.G.timer = ''; this.G.hud.task(''); for (const f of this.props) f(); this.props = []; this.job = null; this.L = {}; this.cool = 3; T.cut(); T.hang(); T.eye(null); T.pages(0); this.G.gang.clear(); this.G.hud.boss(null); this.G.hud.fade.classList.remove('on'); }
  fail(why) { if (!this.run) return; const h = this.job?.steps && this.here; this.G.hud.banner(h ? this.job.name : 'Job failed', why, 'bad'); this.G.audio.bad(); this.stop(); this.again = h || null; this.cool = 1.6; }
  pass(pay, note = '') { const j = this.job, T = this.story; this.G.player.money += pay; if (j?.id) this.done.add(j.id); if (!j.still) this.G.hud.banner(j?.steps ? j.name : 'Job complete', [pay ? rupees(pay) : '', note].filter(Boolean).join(' '), 'good'); this.G.audio.ok(); this.stop(); if (j?.ch !== undefined && j.ch === T.ch) { T.ch++; T.step = 0; T.snap = null; j.after?.(); } this.G.save(); }
  person(x, z, h, kind, st = 'idle', o = {}) { this.clear(x, z, 2.6); const L = this.G.peds.list; for (let i = L.length - 1; i >= 0; i--) if (!L[i].keep && Math.hypot(L[i].x - x, L[i].z - z) < 1.6) L.splice(i, 1); const p = this.G.peds.add(x, z, h, typeof kind === 'object' ? kind : makeLook(kind), { st, stay: true, keep: true, story: true, ...o }); this.props.push(() => { p.keep = false; p.ctl = null; if (!o.waits) p.stay = false; }); return p; }
  // no parked cars in the way of what is about to happen here
  clear(x, z, r, live) { const F = this.G.fleet, me = this.G.player.veh, by = q => Math.hypot(q.x - x, q.z - z) < r; for (const p of [...F.parked]) if (by(p) && !p.locked && p !== this.G.nazar.rec) F.unpark(p); if (live) F.live = F.live.filter(q => q === me || q.keep || !by(q)); }
  car(type, x, z, h, col) { this.clear(x, z, 4.6, true); const v = this.G.fleet.spawn(type, x, z, h, col && rgb(col)); v.keep = true; this.props.push(() => { if (v !== this.G.player.veh) v.keep = false; }); return v; }
  // two things at once, such as a drive and a phone call. It ends when the first one does
  *along(main, side) { let s = false; for (;;) { if (!s) s = side.next().done; const r = main.next(); if (r.done) { if (!s) this.story.hang(); return r.value; } yield; } }
  *wait(s) { for (let t = 0; t < s; t += this.dt) yield; }
  *say(who, text, s = 0) { s ||= 1.6 + text.length * 0.05; this.G.hud.say(who, text, s + 0.3); yield* this.wait(s); }
  // until the player reaches a place; slow=true means they must stop there
  *reach(p, text, { r = 3, veh = null, foot = false, slow = false, limit = 0, note = '' } = {}) {
    let left = limit; const P = this.G.player; if (Math.hypot(P.x - p.x, P.z - p.z) > 30) this.clear(p.x, p.z, veh ? 7 : 5); for (;;) { const need = veh && P.veh !== veh; this.goal = need ? { x: veh.x, z: veh.z, r: 2.6 } : { ...p, r }; this.G.hud.task(need ? 'Get back in the vehicle' : foot && P.veh ? text + ' (on foot)' : text); if (veh && veh.hp <= 0) { this.fail('The vehicle was wrecked'); return false; } if (limit) { left -= this.dt; this.G.timer = clock(left); if (left <= 0) { this.fail(note || 'Too slow'); return false; } if (left < 10 && Math.ceil(left) !== Math.ceil(left + this.dt)) this.G.audio.tick(); }
      if (!need && !this.G.metro.on && Math.hypot(P.x - p.x, P.z - p.z) < r + (P.veh ? 1.5 : 0.4) && (!foot || !P.veh) && (!slow || P.speed < 2.5)) { this.goal = null; this.G.timer = ''; this.G.audio.coin(); this.left = left; return true; } yield; }
  }

  // Auto-rickshaw work: fares keep coming while you stay in the auto
  *fares() {
    const G = this.G, P = G.player, W = G.world, v = P.veh; let n = 0; G.hud.message('Auto duty on. Pick up the passenger.', 3); this.props.push(() => { v.pass = null; });
    for (;;) { let a; for (let i = 0; i < 40; i++) { const an = Math.random() * 6.283, d = 50 + Math.random() * 110; a = this.spot(clamp(v.x + Math.cos(an) * d, -900, 900), clamp(v.z + Math.sin(an) * d, -800, 900)); if (W.roadSD(a.x, a.z) < 3.4) break; } const who = this.person(a.x, a.z, 0, undefined, 'idle'); W.roadGrad(a.x, a.z, this._o ||= {}); who.h = Math.atan2(-this._o.x, -this._o.z);
      for (;;) { const D = Math.hypot(v.x - who.x, v.z - who.z); this.goal = { x: who.x, z: who.z, r: 1.6 }; G.hud.task('Pick up the passenger'); if (P.veh !== v || v.hp <= 0 || who.hp <= 0) { this.fail(who.hp <= 0 ? 'The passenger was hurt' : 'You left the auto'); return; } if (D < 6.5 && v.speed < 1.2) break; yield; }
      const look = { kind: who.kind, av: who.av, skin: who.skin, top: who.top, bot: who.bot, hat: who.hat, hatCol: who.hatCol, scale: who.scale }; G.peds.list.splice(G.peds.list.indexOf(who), 1); v.pass = [look, null]; G.audio.door(); const names = Object.entries({ jantar: 'Jantar Mantar', hanuman: 'Hanuman Mandir', statesman: 'Statesman House', regal: 'Regal', palika: 'Palika Bazaar', baoli: 'Agrasen ki Baoli', lic: 'Jeevan Bharati', imperial: 'the Imperial Hotel', minto: 'Minto Bridge', bangla: 'Bangla Sahib' }).filter(([k]) => { const q = W.places[k]; return q && Math.hypot(q[0] - v.x, q[1] - v.z) > 220; }), [key, name] = names[Math.random() * names.length | 0], d = this.spot(...W.places[key], true), path = G.traffic.route(v.x, v.z, d.x, d.z); let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      G.hud.say('Passenger', ['Bhaiya, ' + name + ' chaloge?', name + '. By meter, please.', 'Quickly to ' + name + ', I am late.'][Math.random() * 3 | 0], 4); if (!(yield* this.reach(d, `Drive to ${name}`, { veh: v, slow: true, r: 4.5, limit: 25 + L / 6.5, note: 'The passenger got out' }))) return; const pay = Math.round((40 + L * 0.16 + this.left * 1.2 + n * 10) / 5) * 5; n++; P.money += pay; v.pass = null; G.audio.coin(); G.hud.message(`Fare ${rupees(pay)}   Trips ${n}`, 3); const s = this.spot(v.x, v.z), q = G.peds.add(s.x, s.z, v.h, makeLook(), { st: 'walk' }); Object.assign(q, look); G.save(); yield* this.wait(1.2); }
  }
  // under: the player is in the Metro, where the street above rests but the story goes on
  update(dt, under) {
    this.dt = dt; this.t += dt; this.cool = (this.cool || 0) - dt; const G = this.G, P = G.player, T = this.story; T.update(dt); if (this.run) { this.watch?.(dt); if (this.run) { const r = this.run.next(); if (r.done && this.run && this.job) this.stop(); } }
    const M = G.marks = []; this.tip = ''; if (under) return; let i = 0; const show = (x, z, r, h, c) => { if (i >= this.mk.length) return; const m = this.mk[i++]; m.visible = true; m.position.set(x, G.world.groundY(x, z) + 0.01, z); m.scale.set(r, h, r); m.material.uniforms.uC.value.set(c); };
    let tip = ''; if (this.run) { if (this.goal) { M.push({ x: this.goal.x, z: this.goal.z, c: GOLD, r: 10, pin: true }); if (!T.mute) show(this.goal.x, this.goal.z, this.goal.r, this.goal.race ? 7 : 2.4, GOLD); } if (this.run && G.input.press('KeyT') && this.job && !this.job.id) { this.G.hud.message('Auto duty off', 2); this.stop(); } }
    else if (this.again) { const a = this.again; if (this.cool <= 0 && P.hp > 0 && !G.ending) { tip = `[E] Try again from ${a.name}   [Q] Leave it`; if (G.input.press('KeyE')) this.start(a.job, a.step, a.snap); else if (G.input.press('KeyQ')) { this.again = null; this.cool = 0.5; } } }
    else { for (const j of this.jobs) { const cur = j.ch === T.ch && j.ch !== undefined; if (j.when ? !j.when() : !cur && !(j.replay && (T.ch > j.ch || this.done.has(j.id)))) continue; M.push({ x: j.at.x, z: j.at.z, c: cur || j.when ? GOLD : '#b9a06a', r: cur ? 11 : 8, s: 'di', pin: cur }); const D = Math.hypot(j.at.x - P.x, j.at.z - P.z); if (D < 160) show(j.at.x, j.at.z, j.veh ? 3.2 : 1.3, cur ? 2.4 : 1.4, cur ? GOLD : '#8a7440'); if (D < (j.veh ? 4.5 : P.veh ? 3.6 : 1.8) && this.cool <= 0 && !G.police.stars && P.hp > 0) { if (j.veh && !P.veh) tip = `${j.name}: come back with a vehicle`; else if (P.speed < 6) { tip = j.tip || `[E] ${j.name}` + (cur && T.step ? `, from ${j.steps[T.step][0]}` : ''); if (G.input.press('KeyE')) { this.start(j); break; } } } }
      if (!tip && !this.run && P.veh?.type === 'auto' && P.st === 'drive') { tip = '[T] Start auto duty'; if (G.input.press('KeyT')) { this.job = { name: 'Auto duty' }; this.run = this.fares(); } } }
    if (G.way && !T.mute && Math.hypot(G.way.x - P.x, G.way.z - P.z) < 160) show(G.way.x, G.way.z, 1.4, 2.6, '#3dd6a3'); for (; i < this.mk.length; i++) this.mk[i].visible = false; this.tip = this.run ? this.prompt || '' : tip; G.gang.marks(M); if (G.way) M.push({ x: G.way.x, z: G.way.z, c: '#3dd6a3', r: 9, pin: true });
  }
}
export const clock = t => { t = Math.max(0, t); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
