// Every vehicle in the city: parked ones (cheap records) and live ones (simulated), how they
// move, how they hit things, and how they are drawn.
import { fitLamps, Halos, STROBE, LIT } from './lamps.js';
import * as THREE from 'three';
import { city, cityDepth, U } from '../world/shared.js';
import { TYPES, wheel } from './vehicleModels.js';
import { Grid, clamp, lerp, damp, rng, pick } from '../core/util.js';
import { rgb } from './human.js';
import { Plates, newPlate, SHAPES } from './plates.js';
import { dent, dentAt, scuffs, HOLES, DENT_PARS, DENT_POS, DENT_COLOR, DENT_NORMAL, GLASS_COLOR } from './damage.js';
import { Stepneys, SPARE } from './stepney.js';
import { tankBadge } from './classic350.js';
import { busSigns } from './bus.js';
import { towSigns } from './towTrucks.js';
import { makeLook } from './peds.js';
import { Debris, rimGeo, rubberGeo } from './wrecks.js';
import { Flames, burn } from './flames.js';
import { Airbags, age, fires } from './airbags.js';
import { cutDoors, DOOR_PARS, DOOR_NORMAL, DOOR_POS } from './doors.js';
const MARKS = ['holes', 'shot', 'flats', 'flatP', 'flatR', 'flatS', 'flatX', 'flatN']; // what a vehicle keeps when it is parked and woken again
const WHOLE = new Float32Array(6), SOOTY = [0.02, 0.018, 0.016], BURNT = 2;
// a burnt-out shell: soot, bare steel already rusting and pale ash on whatever faces up; nothing shines or lights
const CHAR = 'if(vSt.w>1.75){ vec2 cq=vLp.zy+vLp.xx*.37; float c1=texture2D(uNoise,cq*.21).r, c2=texture2D(uNoise,cq*1.3+.4).g, up=smoothstep(.35,.9,vNo.y); diffuseColor.rgb=mix(vec3(.013,.012,.012),vec3(.085,.036,.017),smoothstep(.42,.80,c1*.6+c2*.4)*.75); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.125,.12),up*smoothstep(.45,.75,c2)*.55); kDust=1.; kOut=1.; }';

// Shares follow the best-seller lists, with extra weight on the Wagon R and Dzire that fill Delhi's cab fleets
const MIX = [['wagonr', .065], ['dzire', .06], ['baleno', .04], ['swift', .045], ['i10', .035], ['creta', .03], ['thar', .035], ['legender', .02], ['brezza', .03], ['ertiga', .035], ['punch', .03], ['auto', .19], ['erick', .10], ['bike', .11], ['activa', .10], ['ola', .025], ['taxi', .02], ['truck', .03]];
const PMIX = [['wagonr', .135], ['dzire', .13], ['legender', .015], ['baleno', .09], ['swift', .10], ['i10', .09], ['creta', .07], ['brezza', .065], ['ertiga', .055], ['punch', .06], ['bike', .04], ['activa', .05], ['ola', .02], ['auto', .05], ['erick', .02], ['truck', .03]];
export const pickType = (r, m = MIX) => { let v = r(); for (const [t, w] of m) if ((v -= w) < 0) return t; return m[0][0]; };
let uid = 1;

export class Vehicle {
  constructor(type, x, z, h, col, pl) { const T = TYPES[type]; Object.assign(this, { id: uid++, pl, type, T, x, z, h, vx: 0, vz: 0, w: 0, steer: 0, thr: 0, hand: 0, hp: 100, col, y: 0, pitch: 0, roll: 0, vp: 0, vr: 0, spin: 0, driver: null, ai: null, brake: false, siren: 0, sleep: 0, slip: 0, hitT: 0, lastHit: 0, smoke: 0, lean: 0 }); this.I = T.m * (T.L * T.L + T.W * T.W) / 12; const rw = T.wheels.filter(w => !w[3]); this.lr = -rw.reduce((s, w) => s + w[2], 0) / rw.length; /* centre to back axle */ this.pivot = 1; const r = T.W / 2, n = Math.max(1, Math.ceil((T.L - T.W) / (T.W * 0.8))) + 1; this.r = Math.max(0.36, r); this.off = n < 2 || T.L <= T.W ? [0] : Array.from({ length: n }, (_, i) => -(T.L / 2 - this.r) + (T.L - 2 * this.r) * i / (n - 1)); }
  damage(amount, floor = 0) { this.hp = Math.max(floor, this.hp - amount * (this.T.damageTaken ?? 1)); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return this.vx * Math.sin(this.h) + this.vz * Math.cos(this.h); }
}

// White over a red band over blue, the band stepping down towards the front wheel, with a yellow line low on the bumpers.
// p is in metres on the model: x side, y up, z forward. Returns x < 0 to leave the paint alone.
const POLICE_PAINT = `vec3 policePaint(vec3 p){ float t=p.z<-.35?.905:p.z>.62?.52:mix(.905,.52,(p.z+.35)/.97), b=t-.135; if(p.z>1.62) return p.y>.40&&p.y<.445?vec3(.80,.42,.02):vec3(-1.);
  if(p.z<-2.02) return p.y>.40&&p.y<.45?vec3(.80,.42,.02):p.y>.62&&p.y<.71?vec3(.52,.012,.018):vec3(-1.);
  if(p.y<b) return p.y>.40&&p.y<.44&&p.z<-1.72?vec3(.80,.42,.02):vec3(.012,.030,.225); if(p.y<t){ float s=p.z+1.05-(p.y-b)*.35; for(int i=0;i<3;i++) if(abs(s-float(i)*.055)<.014) return vec3(.78); return vec3(.52,.012,.018); } return vec3(-1.); } `;
export class Fleet {
  constructor(world, scene) {
    this.world = world; this.live = []; this.cargo = []; this.debris = new Debris(); this.events = []; this.doors = []; this.r = rng(4711); this.grid = new Grid(16); this.parked = new Set();
    // auto and e-rickshaw stands: a line of each along the kerb on either side of every metro gate
    this.stands = []; const o = {}; for (const m of world.metro) for (const [dir, type, n] of [[1, 'auto', 6], [-1, 'erick', 4]]) { const p = { x: m[0], z: m[1] }, hug = () => { for (let k = 0; k < 8; k++) { const d = world.roadSD(p.x, p.z) - 1.25; if (Math.abs(d) < 0.08) break; world.roadGrad(p.x, p.z, o); p.x -= o.x * d * 0.8; p.z -= o.z * d * 0.8; } world.roadGrad(p.x, p.z, o); }; hug(); let left = n, tries = 0; while (left && tries++ < 26) { const st = tries === 1 ? 5.5 : 1.55; p.x += -o.z * dir * st; p.z += o.x * dir * st; hug(); if (tries > 1 && tries % 2) continue; const q = { ...p }; if (world.metro.some(g => { const dx = p.x - g[0], dz = p.z - g[1], a = dx * Math.cos(g[2]) - dz * Math.sin(g[2]), b = dx * Math.sin(g[2]) + dz * Math.cos(g[2]); return Math.abs(a) < 3.6 && b > -5 && b < 9.5; }) || world.collide(q, 1.15, 0.5) || world.buildSD(p.x, p.z) < 2 || Math.abs(world.roadSD(p.x, p.z) - 1.25) > 0.3 || world.crossings.some(c => Math.hypot(c[0] - p.x, c[1] - p.z) < 4.5) || this.stands.some(s => Math.hypot(s[0] - p.x, s[1] - p.z) < 3)) continue; const h = Math.atan2(-o.z, o.x); this.stands.push([p.x, p.z, h, type]); left--; } }
    world.parked = world.parked.filter(p => !this.stands.some(s => Math.hypot(s[0] - p[0], s[1] - p[1]) < 4.2)); for (const [x, z, h, type] of this.stands) this.park({ type, x, z, h: h + (this.r() - 0.5) * 0.14, col: rgb(pick(TYPES[type].cols, this.r)), occ: this.r() < 0.62 ? makeLook('driver') : null });
    // Reserve three bays on the north service road even when the map is rebuilt.
    const heading = Math.atan2(41.73, 27.82);
    const statesman = [
      { type: 'porsche911', x: 289.29, z: 223.80, h: -2.16, seed: 911 },
      { type: 'temerario', x: 294.53, z: 227.29, h: heading, seed: 920 },
      { type: 'defender', x: 300.35, z: 231.17, h: heading, seed: 635 },
    ];
    for (const { seed, ...car } of statesman)
      this.park({ ...car, col: rgb(TYPES[car.type].cols[0]), pl: newPlate(car.type, rng(seed)) });
    for (const [x, z, heading] of world.parked) {
      if (statesman.some(car => Math.hypot(x - car.x, z - car.z) < 5.4)) continue;
      const type = pickType(this.r, PMIX);
      const h = heading + (this.r() < 0.5 ? Math.PI : 0) + (this.r() - 0.5) * 0.06;
      this.park({ type, x, z, h, col: this.paint(type) });
    }
    // Inner Circle, on the Central Park side of the kerb beside the starting point.
    for (const [type, x, z, h] of [['thar', 35.47, 115.27, -1.25], ['legender', 45.36, 111.74, -1.15]]) {
      if (world.holy.peace(x, z) || world.holy.within(x, z, 2.3, true) || world.gov.within(x, z, 2.8) ||
          world.collide({ x, z }, 1.1, 0.5, { car: true }) ||
          [...this.parked].some(p => Math.hypot(p.x - x, p.z - z) < 4.5)) continue;
      this.park({ type, x, z, h, col: this.paint(type), pl: newPlate(type, this.r) });
    }
    this.build(scene); this.night = 0;
  }
  typeOf(rec) { return TYPES[rec.type]; }
  // give it a number plate; cabs carry yellow plates and are almost always white
  paint(type) { return rgb(pick(TYPES[type].cols, this.r)); }
  plate(rec) { if (!rec.pl) { rec.pl = newPlate(rec.type, this.r); if (rec.pl.cab) rec.col = rgb('#dadad5'); if (!rec.dm && rec.type !== 'police' && rec.type !== 'thar' && this.r() < 0.4) rec.dm = scuffs(this.r); } return rec; }
  park(rec) { if (rec.type === 'police' || rec.type === 'thar' || rec.occ) this.plate(rec); /* the rest get theirs when first seen */ rec.w = TYPES[rec.type].W; this.parked.add(rec); rec.box = [rec.x - 2, rec.z - 2, rec.x + 2, rec.z + 2]; this.grid.add(rec, ...rec.box); return rec; }
  unpark(rec) { this.parked.delete(rec); this.grid.remove(rec, ...rec.box); }
  wake(rec) { this.unpark(rec); this.plate(rec); const v = new Vehicle(rec.type, rec.x, rec.z, rec.h, rec.col, rec.pl); v.hp = rec.hp ?? 100; v.dm = rec.dm; v.occ = rec.occ; v.mine = rec.mine; v.fuel = rec.fuel; for (const k of MARKS) if (rec[k]) v[k] = rec[k]; this.live.push(v); return v; }
  spawn(type, x, z, h, col) { const v = new Vehicle(type, x, z, h, col || rgb(pick(TYPES[type].cols, this.r))); v.y = this.world.groundY(x, z); if (col) do v.pl = newPlate(type, this.r); while (v.pl.cab); this.plate(v); this.live.push(v); return v; }
  // one that is not on the road yet: it rides on the back of something
  passenger(type, col) { const v = new Vehicle(type, 0, 0, 0, col || this.paint(type)); this.plate(v); v.hp = 60; return v; }
  // off the ground: thrown from a truck, until it comes down
  fly(v, dt) {
    v.vy -= 9.8 * dt; v.y += v.vy * dt; v.x += v.vx * dt; v.z += v.vz * dt; v.h += v.w * dt; v.pitch += v.vp * dt; v.roll += v.vr * dt; v.spin += v.fwd * dt; this.walls(v); const g = this.world.groundY(v.x, v.z, v.y); if (v.y > g || v.vy > 0) return;
    const hit = -v.vy; v.y = g; v.vy = hit > 2.4 ? hit * 0.24 : 0; v.air = v.vy > 0; v.vp = clamp(-v.pitch * 7, -3, 3); v.vr = (this.r() - 0.5) * 2; if (hit > 1.2) this.events.push({ t: 'crash', v, by: null, dv: 3 + hit, x: v.x, z: v.z });
  }
  remove(v) { const i = this.live.indexOf(v); if (i >= 0) this.live.splice(i, 1); }
  settle(v) { const was = {}; for (const k of MARKS) if (v[k]) was[k] = v[k]; this.remove(v); this.park({ ...was, type: v.type, x: v.x, z: v.z, h: v.h, col: v.col, hp: v.hp, pl: v.pl, dm: v.dm, occ: v.occ, mine: v.mine, fuel: v.fuel }); }

  // doors: open one, for a while if hold is given; the swing itself happens in update()
  open(v, hold = 0) { if (!v.T.doors) return false; if (!v.doorTo) this.doors.push({ v, t: 'open' }); v.doorTo = 1; v.hold = hold; return true; }
  shut(v) { v.doorTo = 0; v.hold = 0; }

  // ---------------------------------------------------------------- physics
  step(v, dt) {
    if (v.air) return this.fly(v, dt);
    const T = v.T, W = this.world, sh = Math.sin(v.h), ch = Math.cos(v.h); let f = v.vx * sh + v.vz * ch, l = v.vx * ch - v.vz * sh; const sp = Math.abs(f), dead = v.hp <= 0;
    if (v.sleep > 1.5 && !v.driver && v.speed < 0.05) return; if (v.speed < 0.08 && !v.driver) v.sleep += dt; else v.sleep = 0;
    const sd = W.roadSD(v.x, v.z), soft = sd > 0.5 && W.grassSD(v.x, v.z) < 0 ? 1 : 0, thr = dead ? 0 : v.thr, wear = lerp(0.55, 1, clamp(v.hp / 45)); /* lamps: any brake, the hand brake, or a foot resting on it at a stop */ v.brake = !dead && !!v.driver && (!!v.hand || thr === 0 && sp < 0.6); v.rev = !dead && !!v.driver && (thr < 0 && f <= 0.5 || thr === 0 && f < -0.6); let a = 0;
    v.freeRev = !!(T.freeRev && v.hand && thr > 0 && sp < 0.5);
    if (v.freeRev) f = 0;
    else if (thr > 0) { if (f < -0.5) { a = 11; v.brake = true; } else if (T.power) a = thr * wear * Math.min(T.acc, T.power / Math.max(1, sp)); else a = thr * T.acc * wear * Math.max(0, 1 - Math.pow(f / T.top, 2)) * (sp < 6 ? 1.15 : 1); } else if (thr < 0) { if (f > 0.5) { a = thr * (T.braking ?? 10.5); v.brake = true; } else a = thr * T.acc * 0.62 * Math.max(0, 1 - Math.pow(f / 8, 2)); }
    // With a power curve use rolling resistance and aerodynamic drag,
    // balanced against available wheel power at the advertised top speed.
    const drag = T.power ? Math.min(sp, 1) * 0.10 + (T.power / T.top - 0.10) * (sp / T.top) ** 2 : sp * (0.055 + 0.0011 * sp);
    if (v.flatN) a -= Math.sign(f) * Math.min(sp, 1) * v.flatN * (0.5 + 0.0045 * sp * sp); // on the rim
    a -= Math.sign(f) * drag + (thr === 0 ? Math.sign(f) * Math.min(1.1, sp * 2) : 0) + soft * f * (T.offroad ? 0.18 : 0.35); if (!v.driver) a -= Math.sign(f) * Math.min(2.4, sp * 4); if (v.hand) a -= Math.sign(f) * Math.min(7.5, sp * 6); f += a * dt;
    // turning: tyres can only push sideways so hard
    const me = v.driver?.isPlayer, max = T.steer * lerp(1, 0.17, clamp(sp / 27)), grip = T.grip * (soft ? (T.offroad ? 0.9 : 0.72) : 1) * (v.flatN ? Math.max(0.6, 1 - v.flatN * 0.13) : 1), lim = grip * (me ? 1 : 1.12) / Math.max(2, sp), bent = me && v.dm ? v.dm[0] - v.dm[1] : 0, pull = Math.sign(bent) * Math.max(0, Math.abs(bent) - 0.35) * 0.02 * clamp(sp / 7) + (me && v.flatN ? (v.flatX || 0) * 0.006 * clamp(sp / 9) : 0), /* a badly bent corner drags to its side; full lock is as much as the tyres can hold, so a tap is a small turn */ want = clamp(v.steer, -1, 1) * (me ? Math.min(max, Math.atan(lim * T.wb / Math.max(2, sp))) : max) + pull; let tw = f * Math.tan(want) / T.wb; tw = clamp(tw, -lim, lim); if (v.hand && sp > 5) tw *= 1.6; /* the car turns about its back axle, so its middle moves sideways; pivoting on the middle would swing the tail out */ v.pivot = damp(v.pivot, v.hand && sp > 5 ? 0.2 : lerp(1, 0.55, clamp(sp / 28)), 5, dt); l -= v.w * v.lr * v.pivot; v.w += (tw - v.w) * Math.min(1, dt * (v.hand ? 4.5 : me ? 7.5 : 9)); const la = v.w * v.lr * v.pivot; v.wheel = damp(v.wheel || 0, want, 12, dt);
    const g = (v.hand ? 0.36 : 1) * grip * 1.25 * dt; v.slip = Math.abs(l); l -= clamp(l * (v.hand ? 0.05 : 0.28) + Math.sign(l) * Math.min(Math.abs(l), g * 0.55), -g, g); if (Math.abs(l) < 0.02) l = 0; l += la; f -= v.w * la * dt;
    v.vx = sh * f + ch * l; v.vz = ch * f - sh * l; v.h += v.w * dt; v.x += v.vx * dt; v.z += v.vz * dt; v.spin += f * dt; v.acc = damp(v.acc || 0, a, 8, dt); v.hitT = Math.max(0, v.hitT - dt);
    this.walls(v);
    // ride height, nose dive and body roll, with wheels following the kerbs
    const e = T.wb * 0.45, w2 = T.W * 0.35, gy = (fx, lx) => W.groundY(v.x + sh * fx + ch * lx, v.z + ch * fx - sh * lx, v.y), yf = (gy(e, w2) + gy(e, -w2)) / 2, yb = (gy(-e, w2) + gy(-e, -w2)) / 2, yl = (gy(e, w2) + gy(-e, w2)) / 2, yr = (gy(e, -w2) + gy(-e, -w2)) / 2; const k = clamp(sp / 5 + 0.25);
    v.y = damp(v.y, (yf + yb) / 2, 14, dt); const tp = -(yf - yb) / (2 * e) - clamp(v.acc, -11, 8) * 0.0042 * (T.bike ? 0.4 : 1), lat = f * v.w, tr = (yl - yr) / (2 * w2) * (T.bike ? 0 : 1) + (T.bike ? 0 : clamp(lat, -11, 11) * 0.0052 * (T.H / 1.5)); v.vp += ((tp - v.pitch) * 130 - v.vp * 13) * dt; v.vr += ((tr - v.roll) * 110 - v.vr * 11) * dt; v.pitch += v.vp * dt; v.roll += v.vr * dt; v.lean = damp(v.lean, T.bike ? clamp(Math.atan(lat / 9.8), -0.75, 0.75) : 0, 7, dt); if (T.bike && !v.driver) v.lean = damp(v.lean, 0.2, 6, dt);
    if (soft && sp > 4 || sd > 0.3 && sp > 6) { v.vp += (this.r() - 0.5) * sp * 0.05; v.vr += (this.r() - 0.5) * sp * 0.05; }
  }
  walls(v) {
    const p = this._p ||= { x: 0, z: 0 }, o = this._o ||= {}; for (const d of v.off) {
      const rx = Math.sin(v.h) * d, rz = Math.cos(v.h) * d; p.x = v.x + rx; p.z = v.z + rz; o.post = o.wall = null; o.edge = false; o.holy = o.gov = null; o.car = true; if (!this.world.collide(p, v.r, 0.25 + Math.max(0.15, v.y), o)) continue;
      const dx = p.x - v.x - rx, dz = p.z - v.z - rz, D = Math.hypot(dx, dz); if (D < 1e-5) continue; v.x += dx; v.z += dz; const nx = dx / D, nz = dz / D, cx = rx - nx * v.r, cz = rz - nz * v.r, vx = v.vx + v.w * cz, vz = v.vz - v.w * cx, vn = vx * nx + vz * nz; if ((o.gov || o.wall?.gov) && v.driver?.isPlayer) v.gov = { e: o.gov || o.wall.gov, v: Math.max(-vn, v.gov?.v || 0) }; if (vn >= 0) continue; if (o.holy) { v.vx -= nx * vn; v.vz -= nz * vn; v.vx *= 0.9; v.vz *= 0.9; v.w *= 0.6; continue; } // eased to a stop outside a place of worship: no crash, no damage
      const prop = o.post?.o || o.wall?.o; if (prop?.K && this.world.breaks.hit(prop, v, -vn, -nx, -nz)) { const k = prop.K.weight / (prop.K.weight + v.T.m) * 1.6; v.vx -= nx * vn * k; v.vz -= nz * vn * k; v.w *= 0.94; this.hurt(v, prop.K.pole ? -vn * 0.4 : Math.min(3, -vn * 0.22), null, v.x + cx, v.z + cz); continue; } // it gives way and the car goes on
      const rn = cz * nx - cx * nz, j = -(1.22) * vn / (1 / v.T.m + rn * rn / v.I); v.vx += nx * j / v.T.m; v.vz += nz * j / v.T.m; v.w += rn * j / v.I * 0.7; const tx = vx - vn * nx, tz = vz - vn * nz, fr = Math.min(0.35, 0.06 + Math.abs(vn) * 0.02); v.vx -= tx * fr; v.vz -= tz * fr; v.w *= 0.9; this.hurt(v, Math.abs(vn), null, v.x + cx, v.z + cz); }
  }
  hurt(v, dv, by, x, z) {
    if (v.ai?.k === 'civ' && (!by || by.ai?.k === 'civ')) dv *= 0.45;
    // Nazar's trucks take their knocks from you, not from the kerb, and give fewer back
    if (v.gang && !by?.driver?.isPlayer) dv *= 0.3; else if (v.driver?.isPlayer && by?.gang) dv *= by.T.bike ? 0.5 : 0.6;
    if (v.ai?.k === 'cop' && by?.driver?.isPlayer !== true) dv *= 0.4;
    if (dv < 1.2) return;
    const holy = this.world.holy;
    if (holy.peace(x, z) || holy.peace(v.x, v.z) || (by && holy.peace(by.x, by.z))) return;
    // Keep the actual collision speed for the camera, audio and occupants.
    // Only body damage changes, with the largest boost at the front bumper.
    let impact = 1;
    if (by?.T.impact) {
      const forward = (x - by.x) * Math.sin(by.h) + (z - by.z) * Math.cos(by.h);
      impact = lerp(1, by.T.impact, clamp(forward / (by.T.L * 0.4)));
    }
    const s = Math.sin(v.h), c = Math.cos(v.h), dx = x - v.x, dz = z - v.z;
    const absorbed = dv < (v.T.damageThreshold ?? 0);
    if (!absorbed) dent(v, dx * c - dz * s, dx * s + dz * c, dv * Math.sqrt(impact));
    if (dv < 1.6) return;
    if (!absorbed) v.damage(Math.pow(dv, 1.45) * 0.62 * impact);
    v.lastHit = 0; if (fires(v, dv)) this.airbag(v);
    if (v.hitT <= 0 || dv > 7) { v.hitT = 0.25; this.events.push({ t: 'crash', v, by, dv, x, z }); }
  }
  airbag(v) { v.bag = { t: 0 }; this.bangs.push(v); }
  pair(a, b) {
    if ((a.air || b.air) && (Math.abs(a.y - b.y) > 1.1 || a.from === b || b.from === a)) return false;
    const dx = b.x - a.x, dz = b.z - a.z, R = (a.T.L + b.T.L) / 2 + 0.5; if (dx * dx + dz * dz > R * R) return false; let best = 0, B = null; const sa = Math.sin(a.h), ca = Math.cos(a.h), sb = Math.sin(b.h), cb = Math.cos(b.h);
    for (const p of a.off) for (const q of b.off) { const ex = b.x + sb * q - a.x - sa * p, ez = b.z + cb * q - a.z - ca * p, d = Math.hypot(ex, ez), pen = a.r + b.r - d; if (pen > best) { best = pen; B = [p, q, ex / (d || 1), ez / (d || 1)]; } } if (!B) return false;
    const [p, , nx, nz] = B, ma = a.T.m, mb = b.T.m, t = mb / (ma + mb); a.x -= nx * best * t; a.z -= nz * best * t; b.x += nx * best * (1 - t); b.z += nz * best * (1 - t); const X = a.x + sa * p + nx * a.r, Z = a.z + ca * p + nz * a.r, ax = X - a.x, az = Z - a.z, bx = X - b.x, bz = Z - b.z; const vx = b.vx + b.w * bz - a.vx - a.w * az, vz = b.vz - b.w * bx - a.vz + a.w * ax, vn = vx * nx + vz * nz; if (vn >= 0) return true;
    const ra = az * nx - ax * nz, rb = bz * nx - bx * nz, j = -1.28 * vn / (1 / ma + 1 / mb + ra * ra / a.I + rb * rb / b.I); a.vx -= nx * j / ma; a.vz -= nz * j / ma; a.w -= ra * j / a.I * 0.8; b.vx += nx * j / mb; b.vz += nz * j / mb; b.w += rb * j / b.I * 0.8; b.sleep = a.sleep = 0; const dv = Math.abs(vn); this.hurt(a, dv * t * 1.5, b, X, Z); this.hurt(b, dv * (1 - t) * 1.5, a, X, Z); return true;
  }
  update(dt, focus) {
    this.debris.update(dt, this.world); for (const v of this.live) { burn(v, dt, this.world); age(v, dt); }
    const n = Math.max(1, Math.ceil(dt / 0.0125)), h = dt / n; for (let i = 0; i < n; i++) { for (const v of this.live) this.step(v, h);
      for (let a = 0; a < this.live.length; a++) { const A = this.live[a]; for (let b = a + 1; b < this.live.length; b++) { const B = this.live[b]; if (A.sleep > 1.5 && B.sleep > 1.5) continue; this.pair(A, B); } if (A.sleep <= 1.5) { const R = A.T.L / 2 + 3; let hit = null; this.grid.near(A.x, A.z, R, q => { if (hit || !this.parked.has(q)) return; if (Math.hypot(q.x - A.x, q.z - A.z) < A.T.L / 2 + TYPES[q.type].L / 2) { const g = this._g ||= {}; g.v = g.v || new Vehicle('wagonr', 0, 0, 0, [1, 1, 1]); const T = TYPES[q.type]; let near = false; const m = Math.max(0.36, T.W / 2), L = T.L / 2 - m; for (const d of A.off) { const px = A.x + Math.sin(A.h) * d - q.x, pz = A.z + Math.cos(A.h) * d - q.z, u = clamp(px * Math.sin(q.h) + pz * Math.cos(q.h), -L, L); if (Math.hypot(px - Math.sin(q.h) * u, pz - Math.cos(q.h) * u) < A.r + m) near = true; } if (near) hit = q; } }); if (hit) this.wake(hit); } } }
    for (const v of this.live) { if (v.hold > 0 && (v.hold -= dt) <= 0) this.shut(v); const to = v.doorTo || 0, d = v.door || 0; if (d === to) continue; v.door = d < to ? Math.min(to, d + dt / (v.T.L > 7 ? 0.5 : 0.24)) : Math.max(to, d - dt / (v.T.L > 7 ? 0.5 : 0.20)); if (!v.door) this.doors.push({ v, t: 'shut' }); }
    if (focus) for (let i = this.live.length - 1; i >= 0; i--) { const v = this.live[i]; if (!v.driver && !v.keep && v.sleep > 6 && v.hp > 0 && v.bail === undefined && !v.door) { v.sleep = 0; this.settle(v); } else if (!v.driver && !v.keep && Math.hypot(v.x - focus.x, v.z - focus.z) > 260) this.remove(v); }
  }
  // closest vehicle a person could get into
  nearest(x, z, R = 3.6) { let best = null, d = R; const T = (rec, live) => { const L = TYPES[rec.type], s = Math.sin(rec.h), c = Math.cos(rec.h), px = x - rec.x, pz = z - rec.z, f = clamp(px * s + pz * c, -L.L / 2, L.L / 2), l = clamp(px * c - pz * s, -L.W / 2, L.W / 2), q = Math.hypot(px - s * f - c * l, pz - c * f + s * l); if (q < d) { d = q; best = { rec, live }; } }; for (const v of this.live) if (v.hp > 0) T(v, true); this.grid.near(x, z, R + 6, r => { if (this.parked.has(r)) T(r, false); }); return best; }
  // push a walking person out of vehicles; returns the vehicle touched
  block(p, r) { let hit = null; const T = rec => { const L = TYPES[rec.type], s = Math.sin(rec.h), c = Math.cos(rec.h), px = p.x - rec.x, pz = p.z - rec.z, hl = L.L / 2, hw = L.W / 2; if (px * px + pz * pz > (hl + r + .5) * (hl + r + .5)) return; const f = px * s + pz * c, l = px * c - pz * s, cf = clamp(f, -hl, hl), cl = clamp(l, -hw, hw); let ex = f - cf, el = l - cl, d = Math.hypot(ex, el); if (d >= r) return; if (d < 1e-4) { const a = hl - Math.abs(f), b = hw - Math.abs(l); if (a < b) { ex = Math.sign(f) || 1; el = 0; d = -a; } else { ex = 0; el = Math.sign(l) || 1; d = -b; } } else { ex /= d; el /= d; } const k = r - d; p.x += (s * ex + c * el) * k; p.z += (c * ex - s * el) * k; hit = rec; }; for (const v of this.live) T(v); this.grid.near(p.x, p.z, r + 4, q => { if (this.parked.has(q)) T(q); }); return hit; }

  // ---------------------------------------------------------------- drawing
  build(scene) {
    const vars = 'attribute vec3 aCol,iCol; attribute vec4 aMat,iSt; varying vec3 vKc,vLp; varying vec4 vKm,vSt;', mat = city(new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }), {
      vPars: vars + DENT_PARS + DOOR_PARS, vNormal: DOOR_NORMAL, vPos: 'vKc=mix(aCol,aCol*iCol,aMat.x); vKm=aMat; vSt=iSt; vLp=position;' + DENT_POS + DOOR_POS, fPars: 'varying vec3 vKc,vLp; varying vec4 vKm,vSt;',
      fColor: `diffuseColor.rgb=vKc; if(floor(vKm.w+.5)==9.){ vec3 lv=policePaint(vLp); if(lv.x>=0.) diffuseColor.rgb=lv; } { float dn=texture2D(uNoise,vLp.zy*.23+vSt.w).r*.6+texture2D(uNoise,vLp.zy*.9+vSt.w).g*.4; float low=smoothstep(1.0,.25,vLp.y); float dust=clamp(vSt.w*(.08+low*.52)*smoothstep(.25,.75,dn+low*.25)+smoothstep(.6,1.,vLp.y*.2+dn*.55)*.12*vSt.w,0.,.8); if(vKm.w<.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.255,.19),dust); vDu=dust; }`.replace('vDu=dust;', 'kDust=dust;') + DENT_COLOR + CHAR, fRough: 'roughnessFactor=mix(mix(vKm.y,.62,kScr),.95,kDust);', fNormal: 'metalnessFactor=vKm.z*(1.-kDust);' + DENT_NORMAL, fLight: 'material.clearcoat=vKm.x*(1.-kDust)*mix(.9,.09,smoothstep(.45,.64,vKm.y))*(1.-kScr); if(vDm>.012) clearcoatNormal=normal;',
      fEmis: `if(kOut<.5){ float e=floor(vKm.w+.5); if((e==1.||e==2.)&&vSt.z<-.5) totalEmissiveRadiance+=vec3(1.,.30,.015)*3.4*step(.5,fract(uTime*1.4+vSt.w)); if(e==1.) totalEmissiveRadiance+=vec3(1.,.93,.80)*vSt.x*7.; else if(e==2.) totalEmissiveRadiance+=vec3(1.,.004,.002)*(vSt.x*.35+step(.5,mod(vSt.y+.01,2.))*mix(1.9,1.5,uNight)); else if(e==8.) totalEmissiveRadiance+=vec3(1.,.95,.85)*step(1.5,vSt.y)*3.; else if(e==3.||e==4.){ ${STROBE} if(vSt.z>.5) totalEmissiveRadiance+=e==3.?vec3(1.,.01,.006)*sR*4.5:vec3(.02,.10,1.)*sB*6.; } else if(e==5.) totalEmissiveRadiance+=vec3(1.,.42,.05)*(1.1+uNight*1.4); else if(e==6.) totalEmissiveRadiance+=vKc*uNight*1.6; }` });
    const obc = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { obc(s, r); s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replaceAll('directionalLightShadows[ i ].shadowNormalBias', '(directionalLightShadows[ i ].shadowNormalBias*2.4)')); /* smooth panels in low sun need more room before they shade themselves */ s.fragmentShader = s.fragmentShader.replace('varying vec3 vKc,vLp;', POLICE_PAINT + 'varying vec3 vKc,vLp; float kDust=0.,kScr=0.,kOut=0.; varying float vDm,vGd; varying vec3 vNo;'); };
    const depth = cityDepth({ vPars: 'attribute vec4 iDa,iDb; varying float vDm,vGd; varying vec3 vNo;' + DOOR_PARS, vPos: DENT_POS + DOOR_POS });
    const gm = city(new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03 }), { vPars: vars + DENT_PARS + DOOR_PARS, vNormal: DOOR_NORMAL, vPos: 'vKc=aCol; vKm=aMat; vSt=iSt; vLp=position;' + DENT_POS + DOOR_POS, fPars: 'varying vec3 vKc,vLp; varying vec4 vKm,vSt; varying float vDm,vGd; varying vec3 vNo;', fColor: 'if(vSt.w>1.75) discard; float gd=texture2D(uNoise,vLp.zy*.5+vSt.w).r; gd=smoothstep(.45,.85,gd)*vSt.w*.35; diffuseColor.rgb=mix(vec3(.012,.018,.017),vec3(.30,.26,.20),gd);' + GLASS_COLOR, fRough: 'roughnessFactor=.04+gd*.6+kCr*.5;' }), gbc = gm.onBeforeCompile;
    gm.onBeforeCompile = (s, r) => { gbc(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float gf=kCr*.8+pow(1.-min(1.,abs(dot(normal,normalize(vViewPosition)))),4.); diffuseColor.a=clamp(.60+gd*.4+gf*.4+dot(outgoingLight,vec3(.30)),0.,.97);\n#include <opaque_fragment>'); };
    const split = g => { const M = g.attributes.aMat.array, take = w => { const q = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'aCol', 'aMat', 'aDr']) { const A = g.attributes[n]; if (!A) continue; const z = A.itemSize, o = []; for (let i = 0; i < A.count; i += 3) if ((Math.abs(M[i * 4 + 3] - 7) < 0.5) === w) for (let j = i * z; j < (i + 3) * z; j++) o.push(A.array[j]); q.setAttribute(n, new THREE.Float32BufferAttribute(o, z)); } return q; }; return [take(false), take(true)]; };
    this.mesh = {}; const make = (geo, cap, m = mat) => { const o = new THREE.InstancedMesh(geo, m, cap); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.count = 0; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const c = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), s = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); c.setUsage(THREE.DynamicDrawUsage); s.setUsage(THREE.DynamicDrawUsage); const da = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), db = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); da.setUsage(THREE.DynamicDrawUsage); db.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iDa', da); geo.setAttribute('iDb', db); const op = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); op.setUsage(THREE.DynamicDrawUsage); if (geo.attributes.aDr) geo.setAttribute('iOp', op); o.customDepthMaterial = depth; geo.setAttribute('iCol', c); geo.setAttribute('iSt', s); scene.add(o); return { o, c, s, da, db, op, n: 0, cap }; };
    this.eye = { R: 330, k: 1 }; // how far vehicles are drawn, and how far their fine detail (doors, spokes, plates) reaches; set by the graphics level
    this.lamps = {}; this.halo = new Halos(scene); this.fire = new Flames(scene); this.bags = new Airbags(scene); this.bangs = []; for (const t in TYPES) { const kn = TYPES[t].make(true), kf = TYPES[t].make(false); this.lamps[t] = fitLamps(kn, kf, TYPES[t]); if (t === 'police') for (const k of [kn, kf]) for (let i = 0; i < k.m.length; i += 4) if (k.m[i] === 1 && k.m[i + 3] === 0) k.m[i + 3] = LIT.livery; const [body, glass] = split(TYPES[t].doors ? cutDoors(kn.geo(), TYPES[t].doors()) : kn.geo()), near = make(body, 70), far = make(kf.geo(), 220); for (const n of ['iCol', 'iSt', 'iDa', 'iDb', 'iOp']) if (body.attributes[n]) glass.setAttribute(n, body.attributes[n]); const g = near.g = new THREE.InstancedMesh(glass, gm, 1); g.instanceMatrix = near.o.instanceMatrix; g.count = 0; g.frustumCulled = false; g.receiveShadow = true; g.renderOrder = 4; scene.add(g); this.mesh[t] = [near, far]; }
    this.wh = Array.from({ length: 1 + Math.max(...Object.values(TYPES).map(t => t.wt || 0)) }, (_, s) => [make(wheel(true, s).geo(), 300), make(wheel(false, s).geo(), 900)]); this.rim = [make(rimGeo(true).geo(), 80), make(rimGeo(false).geo(), 160)]; this.rub = make(rubberGeo().geo(), 80); this.plates = new Plates(scene); this.spares = new Stepneys(scene);
    // pools of light on the road in front of headlights
    const pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.pool = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -24, uniforms: { uK: { value: 0 }, uNoise: U.uNoise }, vertexShader: 'varying vec2 vUv,vW; varying float vD; void main(){ vUv=uv; vW=(instanceMatrix*vec4(position,1.)).xz; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); vD=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 vUv,vW; varying float vD; uniform float uK; uniform sampler2D uNoise; void main(){ float y=vUv.y, x=(vUv.x-.5)*2.; float w=mix(.95,.28,y); float a=exp(-x*x/(w*w)*3.2)*smoothstep(0.,.16,1.-y)*exp(-(1.-y)*2.6)*1.; gl_FragColor=vec4(vec3(1.,.88,.68)*a*uK*(.45+.65*texture2D(uNoise,vW*.31).g+.35*texture2D(uNoise,vW*2.1).r)*exp(-vD*.008),1.); }' }), 160); this.pool.frustumCulled = false; this.pool.count = 0; this.pool.renderOrder = 3; scene.add(this.pool);
    { // lettering on both sides of the police car: big outlined POLICE over the stripes, the emergency number on the front door
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.textBaseline = 'middle'; g.lineJoin = 'round'; [0, 1].forEach(i => { const y = i * 256, L = i ? 40 : 424, R = i ? 700 : 60; g.textAlign = 'left'; g.font = '900 168px "Arial Black","Helvetica Neue",Arial'; g.lineWidth = 26; g.strokeStyle = '#c4141d'; g.strokeText('POLICE', L + 14, y + 140, 540); g.fillStyle = '#ffffff'; g.fillText('POLICE', L + 14, y + 140, 540); g.fillStyle = '#c4141d'; g.textAlign = 'center'; g.font = '900 64px "Helvetica Neue",Arial'; g.fillText('DIAL', R + 128, y + 74, 200); g.font = '900 104px "Helvetica Neue",Arial'; g.fillText('112', R + 128, y + 156, 220); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const w = 1.78, h = 0.40, G = new THREE.BufferGeometry(), p = [], n = [], u = []; for (const s of [1, -1]) { const x = 0.884 * s, v0 = s > 0 ? 0.5 : 0, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [[x, 0.755 + b * h / 2, -0.02 - s * a * w / 2], [(a + 1) / 2, v0 + (b + 1) / 4]]); for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...q[k][0]); n.push(s, 0, 0); u.push(...q[k][1]); } } G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      this.badge = new THREE.InstancedMesh(G, city(new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, roughness: 0.4 })), 30); this.badge.frustumCulled = false; this.badge.count = 0; scene.add(this.badge); }
    { const b = busSigns(); this.signs = new THREE.InstancedMesh(b.geo, city(new THREE.MeshStandardMaterial({ map: b.map, transparent: true, alphaTest: 0.35, roughness: 0.5 }), { fEmis: 'if(vMapUv.y>.5) totalEmissiveRadiance+=diffuseColor.rgb*1.3;' }), 24); this.signs.frustumCulled = false; this.signs.count = 0; scene.add(this.signs); }
    this.naz = {}; for (const t of ['crane', 'carrier']) { const b = towSigns(t), o = this.naz[t] = new THREE.InstancedMesh(b.geo, city(new THREE.MeshStandardMaterial({ map: b.map, transparent: true, alphaTest: 0.4, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })), 12); o.frustumCulled = false; o.count = 0; scene.add(o); }
    { const b = tankBadge(); this.tank = new THREE.InstancedMesh(b.geo, city(new THREE.MeshStandardMaterial({ map: b.map, transparent: true, alphaTest: 0.45, roughness: 0.32 })), 60); this.tank.frustumCulled = false; this.tank.count = 0; scene.add(this.tank); }
    { // a bullet hole: black in the middle, bare metal and chipped paint round it
      const p = [0, 0, 0], c = [0.004, 0.004, 0.005], ix = [], R = [[0.40, 0.004], [0.46, 0.42], [0.72, 0.30], [1, 0.16]]; R.forEach(([r, g], k) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, q = r * (k > 1 ? 1 + 0.22 * Math.sin(i * 4.1 + k) : 1); p.push(Math.cos(a) * q, Math.sin(a) * q, k === 1 ? 0.12 : 0); c.push(g, g, g * 1.02); const n = 1 + k * 9 + i, m = 1 + k * 9 + (i + 1) % 9; k ? ix.push(n - 9, n, m, n - 9, m, m - 9) : ix.push(0, n, m); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
      this.holes = new THREE.InstancedMesh(g, city(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })), HOLES * 12); this.holes.frustumCulled = false; this.holes.count = 0; this.holes.visible = false; scene.add(this.holes); }
    this.M = new THREE.Matrix4(); this.N = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.P = new THREE.Vector3(); this.S = new THREE.Vector3(1, 1, 1); this.one = new THREE.Vector3(1, 1, 1); this.ez = new THREE.Vector3(0, 0, 1); this.fr = new THREE.Frustum(); this.fm = new THREE.Matrix4(); this.sp = new THREE.Sphere(new THREE.Vector3(), 4);
  }
  // Where a bullet meets the bodywork: the ray is in the vehicle's own frame. n points back out, glass tells a window from metal
  pierce(type, ox, oy, oz, dx, dy, dz, max) {
    let best = max, hit = null; const near = this.mesh[type][0]; for (const [g, glass] of [[near.o.geometry, false], [near.g.geometry, true]]) { const P = g.attributes.position.array, M = g.attributes.aMat.array; for (let i = 0, n = P.length; i < n; i += 9) {
      const ax = P[i], ay = P[i + 1], az = P[i + 2], ux = P[i + 3] - ax, uy = P[i + 4] - ay, uz = P[i + 5] - az, vx = P[i + 6] - ax, vy = P[i + 7] - ay, vz = P[i + 8] - az, px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, D = ux * px + uy * py + uz * pz; if (D < 1e-9 && D > -1e-9) continue; const k = 1 / D, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * k; if (u < 0 || u > 1) continue;
      const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, w = (dx * qx + dy * qy + dz * qz) * k; if (w < 0 || u + w > 1) continue; const t = (vx * qx + vy * qy + vz * qz) * k; if (t < 0.02 || t >= best) continue; best = t; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1, f = (nx * dx + ny * dy + nz * dz > 0 ? -1 : 1) / l; hit = { t, nx: nx * f, ny: ny * f, nz: nz * f, glass: glass || M[(i / 3) * 4 + 3] === 7 }; } } return hit;
  }
  put(B, M, c, a, b, d, e, dm = WHOLE, T = null, op = 0, shot = 0) { if (B.n >= B.cap) return; const i = B.n++; B.op.array[i] = op; B.o.setMatrixAt(i, M); B.c.setXYZ(i, c[0], c[1], c[2]); B.s.setXYZW(i, a, b, d, e); B.da.setXYZW(i, dm[0], dm[1], dm[2], dm[3]); B.db.setXYZW(i, dm[4], dm[5], (T ? T.W / 2 : 1) + shot * 10, T ? T.L / 2 : 1); }
  draw(cam, night) {
    const cx = cam.position.x, cz = cam.position.z, { R, k: K } = this.eye; this.fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.fm); const all = [...Object.values(this.mesh).flat(), ...this.wh.flat(), ...this.rim, this.rub]; for (const m of all) m.n = 0; this.plates.begin(); this.spares.begin(); this.halo.begin(); this.fire.begin(); this.bags.begin(); let nh = 0, np = 0, nb = 0, nt = 0, nsg = 0; const nz = { crane: 0, carrier: 0 };
    const one = (v, live) => {
      const T = TYPES[v.type], dx = v.x - cx, dz = v.z - cz, d2 = dx * dx + dz * dz; if (d2 > R * R) return; this.sp.center.set(v.x, 1.2, v.z); this.sp.radius = T.L * 0.6 + (d2 < 3600 ? 14 : 3); if (!this.fr.intersectsSphere(this.sp)) return; const d = Math.sqrt(d2), hi = d < (T.L > 8 ? 90 : T.bike || T.W < 1.4 ? 52 : 38) * K * (this.zoom || 1), y = live ? v.y : (v.y ??= this.world.groundY(v.x, v.z)); const flat = live && v.tyres && T.bike ? Debris.drop(v) : 0, lean = flat ? lerp(v.lean, 1.27, flat) : live ? v.lean : T.bike && !v.occ ? 0.2 : 0, dm = v.dm || WHOLE, bust = live && v.tyres, sink = bust ? Debris.drop(v) : 0, soft = !bust && v.flatN ? 1 : 0;
      this.E.set((live ? v.pitch : 0) + (bust ? v.sagP * sink : soft ? v.flatP : 0), v.h, (live ? v.roll : 0) - lean + (bust ? v.sagR * sink : soft ? v.flatR : 0)); this.M.compose(this.P.set(v.x, y + (flat ? flat * 0.09 : bust ? -v.sag * sink : soft ? -v.flatS : 0), v.z), this.Q.setFromEuler(this.E), this.one); const on = live && v.driver && v.hp > 0 && !v.dark ? night : 0, dirt = (((v.x * 7.3 + v.z * 3.1) % 1 + 1) % 1) * (T.dust ?? 1); if (live && v.dirt === undefined) v.dirt = dirt * 0.75; const hurt = live ? 1 - v.hp / 100 : 0; this.put(this.mesh[v.type][hi ? 0 : 1], this.M, v.col, on, live ? (v.brake ? 1 : 0) + (v.rev ? 2 : 0) : 0, (live && v.siren ? 1 : 0) || (v.blink || v.hazard ? -1 : 0), bust ? BURNT : Math.min(1.4, (live ? v.dirt : dirt * 0.95) + hurt * 0.7), dm, T, v.door || 0, v.shot || 0); if (v.holes && !bust && d < 45) for (const q of v.holes) { if (nh >= this.holes.instanceMatrix.count) break; const S = 0.021 + (q[1] * 97 % 1) * 0.006; this.Q.setFromUnitVectors(this.ez, this.S.set(q[3], q[4], q[5])); this.N.compose(this.P.set(q[0] + q[3] * 0.003, q[1] + q[4] * 0.003, q[2] + q[5] * 0.003), this.Q, this.S.set(S, S, S)).premultiply(this.M); this.holes.setMatrixAt(nh++, this.N); }
      if (v.type === 'erick' && d < 110 * K && !bust) { this.E.set(-0.10, 0, 0); this.N.compose(this.P.set(SPARE[0], SPARE[1], SPARE[2] - 0.046 + dentAt(dm, T, 0, SPARE[2]) * 0.4), this.Q.setFromEuler(this.E), this.one); this.N.premultiply(this.M); this.spares.put(this.N, v.ad ??= (v.pl ? v.pl.code[2] % 97 + v.pl.code[0] % 31 : 0), dirt * 0.8); }
      if (v.type === 'bus' && nsg < 24 && d < 160 && !bust) this.signs.setMatrixAt(nsg++, this.M);
      if (nz[v.type] < 12 && d < 160 && !bust) this.naz[v.type].setMatrixAt(nz[v.type]++, this.M);
      if (v.type === 'bike' && nt < 60 && d < 60 && !bust) this.tank.setMatrixAt(nt++, this.M);
      if (live && d < 260 && (v.brake || v.rev || v.siren || on > 0.2)) this.halo.car(v, this.M, this.lamps[v.type], cam.position, d, on, night, dm === WHOLE ? null : dm);
      if (live && v.flame > 0 && d < 170) this.fire.put(v, this.M, this.halo, night, d);
      if (live && v.bag && d < 60) this.bags.put(v, this.M);
      if (v.type === 'police' && nb < 30 && d < 120 && !bust) this.badge.setMatrixAt(nb++, this.M);
      if (d < 130 * K) for (let i = 0; i < T.wheels.length; i++) { const [wx, wr, wz, st, width = T.ww] = T.wheels[i], burnt = bust?.[i], low = soft && v.flats[i] ? 0.86 : 1; if (burnt === 2) continue; this.E.set(live ? (v.spin / wr) % 6.2832 : wx * 3, st && live ? (v.wheel || 0) * 0.9 : 0, 0); const bent = Math.max(0, dm[(wz > 0 ? 0 : 2) + (wx >= 0 ? 0 : 1)] - 0.5); if (bent && !T.bike) { this.E.order = 'ZYX'; this.E.z = -Math.sign(wx) * bent * 0.42; } this.N.compose(this.P.set(wx, wr, wz - Math.sign(wz) * bent * 0.16), this.Q.setFromEuler(this.E), this.S.set(low < 1 ? width * 1.16 : width, wr * low, wr * low)); this.E.order = 'YXZ'; this.N.premultiply(this.M); this.put((burnt ? this.rim : this.wh[T.wt || 0])[d < 27 * K ? 0 : 1], this.N, v.col, 0, 0, 0, dirt * 0.6); }
      if (d < 130 * K && T.spare) {
        const [x, y, z] = T.spare, r = T.wheels[0][1];
        this.E.set(0, Math.PI / 2, 0);
        this.N.compose(this.P.set(x, y, z + dentAt(dm, T, x, z) * 0.6), this.Q.setFromEuler(this.E), this.S.set(T.ww, r, r));
        this.N.premultiply(this.M);
        this.put((bust ? this.rim : this.wh[T.wt])[d < 27 * K ? 0 : 1], this.N, v.col, 0, 0, 0, dirt * 0.6);
      }
      if (d < 110 * K && T.plates && v.pl && !bust) for (const [px, py, pz, back, shape, tilt] of T.plates) { const s = SHAPES[shape]; const dz = T.bike ? 0 : dentAt(dm, T, px, pz), sk = dz ? (dm[back ? 2 : 0] - dm[back ? 3 : 1]) * 0.35 : 0; this.E.set(tilt || 0, back ? Math.PI : 0, back ? -sk : sk); this.N.compose(this.P.set(px, py - Math.abs(dz) * 0.12, pz + dz), this.Q.setFromEuler(this.E), this.S.set(s[0], s[1], 0.012)); this.N.premultiply(this.M); this.plates.put(this.N, v.pl, shape, on, dirt); }
      if (on > 0.05 && np < 160 && d < 200) { const s = Math.sin(v.h), c = Math.cos(v.h); let L = 15; for (const u of this.live) { if (u === v) continue; const ux = u.x - v.x, uz = u.z - v.z, f = ux * s + uz * c; if (f > 1 && f < 18 && Math.abs(ux * c - uz * s) < 1.1) L = Math.min(L, Math.max(1.4, f - (u.T.L + T.L) / 2 + 0.9)); } const o = T.L / 2 + L / 2 - 0.6; /* the car in front stops the beam */ this.E.set(0, v.h, 0); this.N.compose(this.P.set(v.x + s * o, y + 0.008, v.z + c * o), this.Q.setFromEuler(this.E), this.S.set(T.bike || T.wheels.length === 3 ? 4.2 : 6.6, 1, L)); this.pool.setMatrixAt(np++, this.N); }
    };
    for (const q of this.debris.list) { const d = Math.hypot(q.x - cx, q.z - cz); if (d > 130) continue; this.E.set(q.spin, q.h, q.tilt); this.N.compose(this.P.set(q.x, q.y, q.z), this.Q.setFromEuler(this.E), this.S.set(q.w, q.r, q.r)); if (q.kind === 'wheel') this.put(this.rim[d < 27 ? 0 : 1], this.N, SOOTY, 0, 0, 0, 0.4); this.put(this.rub, this.N, SOOTY, 0, 0, 0, 0.2); }
    for (const v of this.live) one(v, true); for (const v of this.cargo) one(v, true); this.grid.near(cx, cz, R, q => { if (this.parked.has(q) && q.fr !== this.tick) { q.fr = this.tick; if (!q.pl) this.plate(q); one(q, false); } }); this.tick = (this.tick || 0) + 1;
    for (const m of all) { m.o.count = m.n; m.o.visible = m.n > 0; if (m.g) { m.g.count = m.n; m.g.visible = m.n > 0; } if (m.n) { m.o.instanceMatrix.needsUpdate = m.c.needsUpdate = m.s.needsUpdate = m.da.needsUpdate = m.db.needsUpdate = m.op.needsUpdate = true; } } this.plates.end(); this.spares.end(); this.halo.end(); this.fire.end(); this.bags.end(); this.holes.count = nh; this.holes.visible = nh > 0; if (nh) this.holes.instanceMatrix.needsUpdate = true; this.pool.count = np; this.pool.instanceMatrix.needsUpdate = true; this.pool.material.uniforms.uK.value = night * 0.34; this.signs.count = nsg; this.signs.instanceMatrix.needsUpdate = true; this.tank.count = nt; this.tank.instanceMatrix.needsUpdate = true; for (const t in nz) { this.naz[t].count = nz[t]; this.naz[t].instanceMatrix.needsUpdate = true; } this.badge.count = nb; this.badge.instanceMatrix.needsUpdate = true;
  }
}
