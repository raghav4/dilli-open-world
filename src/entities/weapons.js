// What you can carry and what it does: fists, a stick, a cricket bat, a folding knife, pistols, two sniper rifles, a machine gun and grenades.
// The numbers and the rules behind them are in docs/WEAPONS.md. No weapon works near a place of worship or a memorial.
import { clamp, wrap, dampAngle } from '../core/util.js';
import { hole, smash, puncture } from './damage.js';

// dmg: to a person. gang: to one of the men you fight in the story. car: to a vehicle. rate: how fast an arm goes through its swing, at: when in it the blow lands
// gap: seconds between shots, load: seconds to reload, range: metres at full strength, jam: how often a round does not go off
export const POLICE = 0.6; // how strong an officer is, against you: health, blows, bullets and how fast you are arrested
export const MATES = 1.8 * POLICE; // the auto men: 80% stronger than the police
export const WEAPONS = {
  fist: { name: 'Fists', dmg: 17, gang: 14, rate: 3.1, at: 0.35, reach: 1.65, crime: 3 },
  lathi: { name: 'Stick', dmg: 26, gang: 24, rate: 2.3, at: 0.5, reach: 2.1, crime: 5, stick: true },
  paana: { name: 'Wheel spanner', dmg: 36, gang: 24, car: 6, rate: 2.3, at: 0.5, reach: 2.1, crime: 5, stick: true },
  bat: { name: 'Cricket bat', dmg: 32, gang: 24, car: 4, rate: 1.6, at: 0.5, reach: 2.2, crime: 6, push: 4.6 },
  knife: { name: 'Folding knife', dmg: 40, gang: 24, car: 0, rate: 3.5, at: 0.35, reach: 1.5, crime: 5, quiet: true },
  katta: { name: 'Katta', gun: true, dmg: 45, car: 9, clip: 1, gap: 0.35, load: 2, range: 20, jam: 1 / 12, spread: 0.020, most: 36, one: true, kick: 0.05 },
  pistol: { name: '9 mm pistol', gun: true, dmg: 25, car: 5, clip: 13, gap: 1 / 3, load: 1.6, range: 45, head: 2, spread: 0.006, most: 117, kick: 0.018 },
  grenade: { name: 'Hand grenade', thrown: true, dmg: 130, gang: 0, car: 130, rate: 2.2, at: 0.5, fuse: 3, range: 8, most: 8 },
  kar98: { name: 'Kar98', gun: true, rifle: true, zoom: [2, 6], dmg: 85, car: 16, clip: 5, gap: 1.25, load: 2.6, range: 150, head: 2, spread: 0.0010, most: 40, kick: 0.030 },
  scar: { name: 'SCAR-L', gun: true, long: true, auto: true, dmg: 28, car: 7, clip: 30, gap: 0.1, load: 2.2, range: 90, head: 1.7, spread: 0.010, most: 240, kick: 0.007 }, // keeps firing while you hold the button
  m24: { name: 'M24', gun: true, rifle: true, zoom: [3, 10], dmg: 120, car: 25, clip: 5, gap: 1.05, load: 2.8, range: 260, head: 2, spread: 0.0004, most: 40, kick: 0.026 },
};
// the names on the weapons bar, in the order of the number keys
const SHORT = { fist: 'Fists', lathi: 'Stick', paana: 'Spanner', bat: 'Bat', knife: 'Knife', katta: 'Katta', pistol: 'Pistol', grenade: 'Grenade', kar98: 'Kar98', m24: 'M24', scar: 'SCAR-L' };
export const SLOTS = ['fist', 'stick', 'bat', 'knife', 'katta', 'pistol', 'grenade', 'kar98', 'm24', 'scar'], KEEP = ['bat', 'knife', 'katta', 'pistol', 'grenade', 'kar98', 'm24', 'scar'];
export const keyOf = k => (SLOTS.indexOf(k) + 1) % 10; // 1 to 9, then 0
const GUNS = ['katta', 'pistol', 'kar98', 'm24', 'scar'], COUNTED = [...GUNS, 'grenade'], R = Math.random, CHEST = 1.22, SIDE = -0.62;

// Arms out in front, along the line of sight. Two hands on the butt, or one for the katta. up: angle above the level, low: crouching
export function gunHold(o, up, one = false, low = 0) { const c = Math.cos(up), s = Math.sin(up), y = 1.40 + low, r = one ? 0.53 : 0.47; if (one) o.only = 1; else delete o.only; const a = o.hand ||= [0, 0, 0], e = o.elbow ||= [0, 0, 0]; a[0] = one ? 0.13 : 0.028; a[1] = y + s * r; a[2] = c * r + 0.02; e[0] = one ? 0.5 : 0.8; e[1] = -1; e[2] = -0.1; o.yaw = 0; o.pitch = -up; o.side = true; return o; }
const loading = (o, k, low = 0) => { const a = o.hand ||= [0, 0, 0], e = o.elbow ||= [0, 0, 0]; delete o.only; a[0] = 0.045 + 0.03 * Math.sin(k * 25); a[1] = 1.16 + low + 0.03 * Math.sin(k * 17); a[2] = 0.30; e[0] = 0.8; e[1] = -1; e[2] = -0.2; o.yaw = 0.3; o.pitch = 0.35; o.side = true; return o; };

// A rifle. at: where the right hand closes on it (x to the left, y up, z forward), a: how far it points to the left, up: above the level, reach: from there to the left hand
export function rifleHold(o, at, a, up, reach, tucked) {
  const c = Math.cos(up), F = [Math.sin(a) * c, Math.sin(up), Math.cos(a) * c], side = s => { const N = [-s + F[0] * F[0] * s, F[0] * F[1] * s, F[0] * F[2] * s], l = Math.hypot(...N); return N.map(v => v / l); }, R_ = side(-1), L_ = side(1), l = o.left ||= { hand: [0, 0, 0], elbow: [0.5, -1, 0.1], side: true }, h = o.hand ||= [0, 0, 0], e = o.elbow ||= [0, 0, 0]; delete o.only;
  for (let i = 0; i < 3; i++) { h[i] = at[i] - F[i] * 0.112 - R_[i] * 0.031; l.hand[i] = at[i] + F[i] * (reach - 0.085) - L_[i] * 0.031; } h[0] *= -1; l.hand[1] -= 0.012; o.yaw = -a; o.pitch = l.pitch = -up; l.yaw = a; o.side = true; e[0] = tucked ? 0.45 : 0.9; e[1] = tucked ? -0.7 : -0.55; e[2] = tucked ? -1 : -0.15; return o;
}
export class Weapons {
  constructor(G, d) {
    this.G = G; this.own = new Set((d?.own || []).filter(k => KEEP.includes(k))); const n = (v, m) => Number.isSafeInteger(v) ? clamp(v, 0, m) : 0; this.clip = {}; this.ammo = {}; for (const k of COUNTED) { this.clip[k] = this.own.has(k) ? n(d?.clip?.[k], WEAPONS[k].clip || 0) : 0; this.ammo[k] = this.own.has(k) ? n(d?.ammo?.[k], WEAPONS[k].most) : 0; } if (!this.ammo.grenade) this.own.delete('grenade');
    this.now = 'fist'; this.stick = null; this.wait = 0; this.load = 0; this.seen = 0; this.gate = 0; this.cross = ''; this.hitT = 0; this.hold = {}; this.target = null; this.look = 0; this.pull = 0; this.shots = 0;
  }
  save() { return { own: [...this.own], clip: this.clip, ammo: this.ammo }; }
  get w() { return this.now === 'stick' ? WEAPONS[this.stick?.arm] || WEAPONS.fist : WEAPONS[this.now]; }
  has(k) { return k === 'fist' || (k === 'stick' ? !!this.stick : this.own.has(k)); }
  // why this one has to stay in the pocket here, if it does
  closed(k) {
    const G = this.G, P = G.player, e = P.peace(); if (G.metro.on) return 'No weapons in the Metro'; if (e) return `No weapons near ${e.mem ? 'a memorial' : 'a place of worship'}`; if (G.shopping.inside) return 'Not inside a shop';
    if ((k === 'knife' || WEAPONS[k]?.gun || WEAPONS[k]?.thrown) && G.missions.run && G.missions.job?.steps) return 'Not on this job: fists, a stick or the bat'; return ''; // the story is fought by hand
  }
  away() { const P = this.G.player; if (this.now === 'stick') this.stick.n = P.armN; this.now = 'fist'; P.arm = null; this.rest(); }
  rest() { const P = this.G.player; this.load = 0; this.latch = this.lift = false; this.cross = ''; this.target = null; P.aiming = false; P.aimT = 0; P.sight = P.bare = false; P.scope = 0; if (P.hold === this.hold) P.hold = null; }
  take(k) {
    const { player: P, hud, audio } = this.G; this.later = null; if (k === this.now) return; if (P.pt < 0.75) { this.later = k; return; } /* after this swing */ if (!this.has(k)) { hud.message(k === 'stick' ? 'No stick. Pick up one that somebody drops' : `No ${WEAPONS[k].name.toLowerCase()}. Press M and pick Billu’s trunk`, 2.8); return; } const no = k !== 'fist' && this.closed(k); if (no) { hud.message(no, 2.4); return; }
    this.away(); if (k !== 'fist') { this.now = k; P.arm = k === 'stick' ? this.stick.arm : k; P.armN = this.stick?.n || 0; } this.wait = 0.3; this.seen = 0; this.G.shopping.snack = null; WEAPONS[k]?.gun ? audio.rack() : audio.cloth?.(); hud.message(k === 'fist' ? 'Hands empty' : this.w.name, 1.2);
  }
  give(k, n = 1) { const w = WEAPONS[k]; this.own.add(k); if (w.gun) this.clip[k] = w.clip; if (w.thrown) this.ammo[k] = Math.min(w.most, this.ammo[k] + n); }
  // the one after this, or before it
  next(d = 1) { const L = SLOTS.filter(k => this.has(k)), i = L.indexOf(this.now); if (L.length > 1) this.take(L[(i + (d > 0 ? 1 : L.length - 1)) % L.length]); else this.G.hud.message('No weapons yet. Press M and pick Billu’s trunk', 2.8); }
  // the lock-up keeps your guns, and the hospital everything but the bat
  lose(dead) { const had = COUNTED.some(k => this.own.has(k)) || dead && this.own.has('knife'); this.away(); this.stick = null; for (const k of dead ? ['knife', ...COUNTED] : COUNTED) { this.own.delete(k); if (k in this.ammo) this.ammo[k] = this.clip[k] = 0; } return had; }

  // is he aiming? Hold the right button or K. A quick tap keeps it up until the next tap: on a trackpad nobody can hold two fingers down and scroll
  aims(dt, inp) { const on = inp.down('Mouse2', 'KeyK'), P = this.G.player; if (inp.press('ShiftLeft', 'ShiftRight')) this.latch = false; /* running puts it down */ if (inp.press('Mouse2', 'KeyK')) { this.tapT = 0; this.lift = this.latch; this.latch = false; if (!on) this.latch = !this.lift; } else if (on) this.tapT += dt; else if (this.was) { if (this.tapT < 0.24 && !this.lift) this.latch = true; this.lift = false; } this.was = on; return (on && !this.lift || this.latch) && !P.reel; }

  // ---------------------------------------------------------------- every tick, before the player moves
  update(dt, inp) {
    const G = this.G, { player: P, rig } = G; this.wait -= dt; this.hitT -= dt; this.turn = Math.max(0, (this.turn || 0) - dt); P.aimT = Math.max(0, (P.aimT || 0) - dt);
    // a stick was picked up, broke, or somebody took it out of your hand
    if (WEAPONS[P.arm]?.stick && this.now !== 'stick') { this.stick = { arm: P.arm, n: P.armN }; this.now = 'stick'; this.rest(); } else if (!P.arm && this.now !== 'fist') { if (this.now === 'stick') this.stick = null; this.now = 'fist'; this.rest(); }
    if (P.hp <= 0 || G.ending) { this.rest(); return; } if (P.arm) { const no = this.closed(this.now); if (no) { this.away(); if (!G.metro.on) G.hud.message(no, 2.6); } }
    if (P.st !== 'foot') { this.later = null; this.rest(); return; } if (this.later && P.pt >= 0.75) this.take(this.later);
    for (const k of SLOTS) if (inp.press('Digit' + keyOf(k))) this.take(k === 'scar' && !this.own.has(k) && this.now !== 'fist' ? 'fist' : k);
    if (inp.press('Tab')) this.next(); if (P.scope && this.w.zoom) { const [a, b] = this.w.zoom, to = z => { this.zoom = clamp(z, a, b); }; if (inp.wheel) to(this.zoom * Math.exp(-clamp(inp.roll || inp.wheel * 100, -140, 140) * 0.0021)); const way = (inp.down('Equal', 'NumpadAdd', 'KeyZ') ? 1 : 0) - (inp.down('Minus', 'NumpadSubtract', 'KeyC') ? 1 : 0); if (way) to(this.zoom * Math.exp(way * dt * 1.5)); inp.wheel = 0; } if (inp.wheel && !this.turn) { this.turn = 0.28; /* a trackpad sends a whole flurry */ if (this.own.size || this.stick) this.next(inp.wheel); inp.wheel = 0; }
    const w = this.w, k = this.now; if (w.thrown) return this.aimThrow(dt, inp, w); P.bare = false; if (!w.gun) { if (P.hold === this.hold) P.hold = null; this.cross = ''; P.aiming = P.sight = false; return; }
    this.shown(dt); if (this.load > 0 && (this.load -= dt) <= 0) { const n = Math.min(w.clip - this.clip[k], this.ammo[k]); this.clip[k] += n; this.ammo[k] -= n; G.audio.rack(); } if (this.bolt > 0 && (this.bolt -= dt) <= 0) G.audio.bolt(); this.calmT = (this.calmT || 0) + dt; if (inp.press('KeyR') || !this.clip[k] && this.wait <= 0 || this.calmT > 2.2 && !P.sight) this.reload(); /* by itself: at once when it is empty, and to the full in a quiet moment */
    const sight = this.aims(dt, inp); if (sight && !P.sight) this.pull = 0.35; P.sight = sight; this.pull -= dt; this.sight(dt, sight, w); if (w.zoom) { if (!sight) { P.scope = 0; this.zoom = 0; } else { this.zoom ||= w.zoom[0] * 1.5; P.scope = this.zoom; const T = performance.now() / 1000, k = (P.low ? 0.35 : 1) * (P.speed > 0.5 ? 4 : 1) * 0.0016 * dt; /* breathing */ rig.yaw += Math.cos(T * 1.3) * k; rig.pitch += Math.cos(T * 2.1 + 1) * k; } } else P.scope = 0;
    if (inp.press('Mouse0', 'KeyJ') || (w.auto || k === 'pistol' && sight) && inp.down('Mouse0', 'KeyJ')) this.fire(sight);
    P.aiming = sight || P.aimT > 0; const low = P.low ? -0.40 : 0; if (w.rifle || w.long) { const t = this.load > 0 ? Math.sin(this.load * 9) * 0.05 : 0, b = this.bolt > 0 ? 0.05 : 0; P.hold = !P.ground || P.reel ? null : P.aiming && !(this.load > 0) ? rifleHold(this.hold, [-0.115 - b, 1.375 + low + Math.sin(P.aimUp || 0) * 0.3, 0.33], 0.05, P.aimUp || 0, 0.25) : rifleHold(this.hold, [-0.17, 1.02 + low + t, 0.19], 0.95, 0.62 + t, 0.27, true); } else if (P.aiming) { this.hold.left = undefined; P.hold = this.load > 0 ? loading(this.hold, this.load, low) : gunHold(this.hold, P.aimUp || 0, w.one, low); } else if (this.load > 0) P.hold = loading(this.hold, this.load); else if (P.hold === this.hold) P.hold = null;
  }
  reload() { const k = this.now, w = this.w; if (this.load > 0 || !this.ammo[k] || this.clip[k] >= w.clip) return false; this.load = w.load; this.G.audio.reload(w.load); return true; }

  // ---------------------------------------------------------------- a throw
  // how it leaves the hand: a little up from where you look, so that looking down drops it short
  toss() { const { player: P, rig } = this.G, up = clamp(0.12 - rig.pitch + 0.42, -0.5, 1.0), s = Math.sin(rig.yaw), c = Math.cos(rig.yaw), v = 14 * Math.cos(up); return { x: P.x + s * 0.45, y: P.y + 1.75, z: P.z + c * 0.45, vx: s * v, vy: 14 * Math.sin(up), vz: c * v }; }
  aimThrow(dt, inp, w) {
    const { player: P, rig, nades } = this.G; this.shown(dt); if (P.hold === this.hold) P.hold = null; const sight = this.aims(dt, inp); if (inp.press('Mouse0', 'KeyJ')) P.aimT = 0.9;
    P.sight = sight; P.aiming = sight || P.aimT > 0; P.aimH = rig.yaw; P.bare = P.pt >= w.at && P.pt < 1.5; this.cross = sight ? 'on' : ''; if (sight && !P.bare) nades.preview(this.toss()); if (!this.ammo.grenade && P.pt > 1) { this.own.delete('grenade'); this.away(); P.bare = false; }
  }
  // the arm has come over: let go
  lob() { if (this.now !== 'grenade' || !this.ammo.grenade) return; this.ammo.grenade--; this.G.audio.whoosh(1); this.G.nades.add(this.toss(), this.w); }

  // ---------------------------------------------------------------- where it points
  eye() { const { player: P, rig } = this.G, s = Math.sin(rig.yaw), c = Math.cos(rig.yaw), o = rig.scoped ? 0 : SIDE; return { x: P.x + c * o, y: P.y + (P.low ? 1.18 : 1.60), z: P.z - s * o }; }
  dir(up) { const y = this.G.rig.yaw, c = Math.cos(up); return { x: Math.sin(y) * c, y: Math.sin(up), z: Math.cos(y) * c }; }
  // the person nearest to the line you are looking along, near enough and in plain sight
  pick(o, d, cone, range) {
    const G = this.G; let best = null, bs = 1e9; for (const q of G.peds.list) { if (q.story || q.foe || q.st === 'down' || q.st === 'fall') continue; const x = q.x - o.x, y = q.y + CHEST * (q.scale || 1) * (q.st === 'sit' ? 0.72 : 1) - o.y, z = q.z - o.z, D = Math.hypot(x, y, z); if (D > range || D < 0.4) continue; const a = Math.acos(clamp((x * d.x + y * d.y + z * d.z) / D, -1, 1)) - 0.22 / D; if (a > cone) continue; const s = a * (1 + D * 0.02) - (q.kind === 'cop' && q.ctl || q.st === 'fight' ? 0.05 : 0); if (s < bs && !G.world.holy.peace(q.x, q.z) && G.world.sees(o.x, o.z, q.x, q.z)) { bs = s; best = q; } } return best;
  }
  sight(dt, on, w) {
    const { rig, player: P } = this.G; if (on && w.zoom) { /* a telescope does not help you: what the cross is on is what you hit */ if ((this.look -= dt) < 0) { this.look = 0.06; const c = this.cast(this.eye(), this.dir(0.12 - rig.pitch), w.range * 1.6); this.far = c.t; this.target = null; this.over = c.k === 'man' && !c.a.story && !c.a.foe || c.k === 'rider'; } P.aimH = rig.yaw; P.aimUp = clamp(0.12 - rig.pitch, -0.9, 0.7); this.cross = this.hitT > 0 ? 'hit' : this.over ? 'hot' : 'on'; return; } if ((this.look -= dt) < 0) { this.look = 0.08; const up = on ? 0.12 - rig.pitch : 0; this.target = this.pick(this.eye(), this.dir(up), on ? 0.075 : 0.42, w.range * (on ? 1.25 : 0.8)); if (on && this.pull > 0 && !this.target) this.target = this.pick(this.eye(), this.dir(up), 0.40, w.range); }
    const q = this.target; if (q && (q.hp <= 0 || q.st === 'fall')) this.target = null; if (on) { if (q && q === this.target) { const o = this.eye(), x = q.x - o.x, z = q.z - o.z, D = Math.hypot(x, z), k = this.pull > 0 ? 11 : 1.6, up = Math.atan2(q.y + CHEST * (q.scale || 1) - o.y, D); rig.yaw = dampAngle(rig.yaw, Math.atan2(x, z), k, dt); if (this.pull > 0) rig.pitch += (0.12 - up - rig.pitch) * Math.min(1, dt * k); } P.aimH = rig.yaw; P.aimUp = clamp(0.12 - rig.pitch, -0.9, 0.7); }
    this.cross = on ? this.hitT > 0 ? 'hit' : this.target ? 'hot' : 'on' : '';
  }

  // ---------------------------------------------------------------- what a bullet meets first
  // how far along the line the calm ground of a place of worship or a memorial begins: nothing gets in there
  calm(o, d, max) { const H = this.G.world.holy; for (let t = 0; t <= max; t += 1.5) if (H.peace(o.x + d.x * t, o.z + d.z * t)) return t; return max; }
  cast(o, d, max, own = false) { // own: the vehicle you are in can be hit too
    const G = this.G, W = G.world, F = G.fleet, free = this.calm(o, d, max), r = { t: free, k: free < max ? 'calm' : '', x: 0, y: 0, z: 0 }, hl = Math.hypot(d.x, d.z) || 1e-4, hx = d.x / hl, hz = d.z / hl, put = (t, k, a, b) => { if (t < r.t) { r.t = t; r.k = k; r.a = a; r.b = b; } }; put(W.ray(o.x, o.z, hx, hz, r.t * hl, o.y, d.y / hl) / hl, 'wall');
    if (d.y < -1e-3) { let t = o.y / -d.y; for (let i = 0; i < 2; i++) t = (o.y - W.groundY(o.x + d.x * Math.min(t, r.t), o.z + d.z * Math.min(t, r.t), 0)) / -d.y; if (t > 0) put(t, 'ground'); }
    for (const q of G.peds.list) { if (q.st === 'down' || q.st === 'fall') continue; const dx = q.x - o.x, dz = q.z - o.z, a = dx * hx + dz * hz, e = Math.abs(dx * hz - dz * hx), s = q.scale || 1, sit = q.st === 'sit' ? 0.46 : 0; if (a < 0.2 || a / hl > r.t || e > 0.30 * s) continue; const y = o.y + d.y * (a / hl) - q.y; if (y > (1.50 - sit) * s && y < (1.80 - sit) * s && e < 0.15 * s) put(a / hl - 0.1, 'man', q, true); else if (y > 0 && y <= (1.50 - sit) * s) put(a / hl - 0.15, 'man', q, false); }
    // vehicles: a box first, then the bodywork itself
    const L = [], look = (v, live) => { const T = v.T || F.typeOf(v), s = Math.sin(v.h), c = Math.cos(v.h), x = o.x - v.x, z = o.z - v.z, O = [x * c - z * s, o.y - (v.y || 0), x * s + z * c], D = [d.x * c - d.z * s, d.y, d.x * s + d.z * c], H = [[-T.W / 2 - 0.12, T.W / 2 + 0.12], [0, T.H + 0.1], [-T.L / 2 - 0.1, T.L / 2 + 0.1]]; let a = 0, b = r.t; for (let i = 0; i < 3 && a < b; i++) { if (Math.abs(D[i]) < 1e-6) { if (O[i] < H[i][0] || O[i] > H[i][1]) b = -1; continue; } const p = (H[i][0] - O[i]) / D[i], q = (H[i][1] - O[i]) / D[i]; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } if (a < b) L.push({ v, live, T, O, D, a }); }, done = new Set();
    for (const v of F.live) if ((own || v !== G.player.veh) && Math.abs(v.x - o.x) < max + 8 && Math.abs(v.z - o.z) < max + 8) look(v, true); for (let t = 0; t < r.t + 7; t += 7) F.grid.near(o.x + d.x * t, o.z + d.z * t, 8, q => { if (F.parked.has(q) && !done.has(q)) { done.add(q); look(q, false); } });
    for (const e of L.sort((a, b) => a.a - b.a)) { if (e.a > r.t) break; const wh = this.tyre(e, r.t); if (wh) put(wh.t, 'car', e, wh); const h = F.pierce(e.v.type, ...e.O, ...e.D, r.t); if (h) put(h.t, 'car', e, h); if (e.T.bike && e.v.driver && !e.v.driver.isPlayer) { const z = e.T.seat[2], t = (-e.O[0] * e.D[0] + (z - 0.1 - e.O[2]) * e.D[2]) / (e.D[0] ** 2 + e.D[2] ** 2 || 1), X = e.O[0] + e.D[0] * t, Y = e.O[1] + e.D[1] * t, Z = e.O[2] + e.D[2] * t - z + 0.1; if (t > 0 && Math.hypot(X, Z) < 0.3 && Y > 0.7 && Y < 1.75) put(t - 0.1, 'rider', e); } }
    r.x = o.x + d.x * r.t; r.y = o.y + d.y * r.t; r.z = o.z + d.z * r.t; return r;
  }
  // wheels are drawn apart from the body, so they are met apart from it too
  tyre({ T, O, D }, max) { let best = null; if (Math.abs(D[0]) > 0.05) T.wheels.forEach(([x, wr, z, , w = T.ww], i) => { const t = (x - Math.sign(D[0]) * w / 2 - O[0]) / D[0]; if (t < 0.02 || t > (best?.t ?? max)) return; if (Math.hypot(O[1] + D[1] * t - wr, O[2] + D[2] * t - z) < wr) best = { t, wheel: i, nx: -Math.sign(D[0]), ny: 0, nz: 0 }; }); return best; }

  // ---------------------------------------------------------------- the shot
  fire(sight) {
    const G = this.G, { player: P, rig, audio, fx } = G, k = this.now, w = this.w; if (this.wait > (w.auto ? 0.004 : 0) || this.load > 0 || P.reel || P.st !== 'foot' || !P.ground) return; if (!this.clip[k]) { this.wait = 0.35; if (!this.reload()) { audio.click(); G.hud.message('No rounds left. Billu sells them', 2); } return; }
    this.clip[k]--; this.wait = w.gap; this.shots++; this.calmT = 0; const o = this.eye(), up = sight ? 0.12 - rig.pitch : 0, d = this.dir(up), far = w.range * 1.6; let to;
    if (sight) { const c = this.cast(o, d, far), q = this.target; if (c.k === 'man' || c.k === 'car' || !q) to = c; else to = { x: q.x, y: q.y + CHEST * (q.scale || 1), z: q.z }; } else { const q = this.target; to = q ? { x: q.x, y: q.y + CHEST * (q.scale || 1) * (q.st === 'sit' ? 0.72 : 1), z: q.z } : { x: P.x + d.x * far, y: P.y + 1.35, z: P.z + d.z * far }; }
    const glass = sight && rig.scoped > 0, m = glass ? o : { x: P.x, y: P.y + (P.low ? 1.02 : 1.42), z: P.z }, dx = to.x - m.x, dy = to.y - m.y, dz = to.z - m.z, L = Math.hypot(dx, dy, dz) || 1, s = (w.rifle && !sight ? 0.02 : w.spread) * (P.speed > (w.rifle ? 0.5 : 1.5) ? w.rifle ? 6 : 1.8 : 1) * (sight ? 1 : 1.5), a = (R() - R()) * s, b = (R() - R()) * s, v = { x: dx / L + dz / L * a, y: dy / L + b, z: dz / L - dx / L * a }, n = Math.hypot(v.x, v.y, v.z); v.x /= n; v.y /= n; v.z /= n; P.aimH = Math.atan2(v.x, v.z); P.aimUp = clamp(Math.asin(v.y), -0.9, 0.7); P.aimT = Math.max(P.aimT, 0.6); P.h = P.aimH; P.low = P.low && sight;
    if (w.jam && R() < w.jam) { audio.click(); fx.dust(m.x + v.x * 0.6, m.z + v.z * 0.6, 1, [0.5, 0.5, 0.5], m.y); G.hud.message('Misfire', 1.4); if (this.ammo[k]) this.reload(); return; }
    const tip = P.tip && Math.hypot(P.tip[0] - P.x, P.tip[2] - P.z) < 1 ? P.tip : [m.x + v.x * 0.7, m.y, m.z + v.z * 0.7]; if (!glass) this.flash(tip, v, k); audio.shot(w.rifle ? 'rifle' : k); if (w.auto) rig.yaw += (R() - 0.5) * 0.010; rig.pitch -= w.kick / (rig.scoped > 1 ? rig.scoped ** 0.6 : 1); rig.kick(w.one || w.rifle ? 0.26 : w.auto ? 0.07 : 0.12); if (w.rifle && this.clip[k]) this.bolt = 0.42; const h = this.cast(m, v, far); this.trail(glass ? [m.x, m.y - 0.12, m.z] : tip, h); if (!w.auto || this.shots % 4 === 1) this.panic(P.x, P.z); if (h.t > 40) this.panic(h.x, h.z); G.police.crime(2, P.x, P.z, true, 2); this.land(h, w, v); if (!this.clip[k] && this.ammo[k]) this.reload();
  }
  flash([x, y, z], v, k) { const fx = this.G.fx, b = k === 'katta' ? 1.5 : WEAPONS[k].rifle ? 1.8 : 1; fx.emit(x + v.x * 0.06, y, z + v.z * 0.06, v.x * 2, v.y * 2, v.z * 2, 0.05, 0.34 * b, 0.12, [7, 4.2, 1.5], 2); for (let i = 0; i < 3 * b; i++) fx.emit(x, y, z, v.x * (4 + R() * 5) + R() - 0.5, v.y * 5 + R() - 0.3, v.z * (4 + R() * 5) + R() - 0.5, 0.06 + R() * 0.06, 0.07, 0.02, [6, 3, 0.8], 2); for (let i = 0; i < 2 * b; i++) fx.emit(x + v.x * 0.15, y, z + v.z * 0.15, v.x * 0.9 + (R() - 0.5) * 0.4, 0.25 + R() * 0.3, v.z * 0.9 + (R() - 0.5) * 0.4, 0.5 + R() * 0.5, 0.07, 0.42 * b, [0.55, 0.54, 0.52], 0.22); if (k !== 'katta') fx.emit(x - v.x * 0.15, y + 0.03, z - v.z * 0.15, -v.z * 1.6 + (R() - 0.5), 1.6 + R(), v.x * 1.6 + (R() - 0.5), 0.6, 0.022, 0.022, [0.9, 0.62, 0.2], 0.95, 10); }
  trail([x, y, z], h) { const dx = h.x - x, dy = h.y - y, dz = h.z - z, L = Math.hypot(dx, dy, dz); if (L < 4) return; for (let i = 0; i < 5; i++) { const t = (0.12 + i * 0.045) * Math.min(1, 24 / L); this.G.fx.emit(x + dx * t, y + dy * t, z + dz * t, dx / L * 90, dy / L * 90, dz / L * 90, 0.06, 0.035, 0.03, [2.4, 2.0, 1.2], 1.3); } }
  // people run from a shot, drivers put their foot down
  panic(x, z) { const G = this.G; for (const p of G.peds.list) { if (p.kind === 'cop' || p.story || p.ctl || p.st === 'fall' || p.st === 'down' || p.st === 'rise') continue; const D = Math.hypot(p.x - x, p.z - z); if (D > 45 || R() < D / 220 || G.world.holy.peace(p.x, p.z)) continue; p.st = 'flee'; p.t = 6 + R() * 6; p.fx = x; p.fz = z; p.stay = false; p.pose.up = 0; } for (const v of G.fleet.live) if (v.ai?.k === 'civ' && Math.hypot(v.x - x, v.z - z) < 45) v.ai.panic = 6; }
  land(h, w, d) {
    const G = this.G, fade = clamp(1 - (h.t / w.range - 1) * 1.1, 0.35, 1), D = Math.hypot(h.x - G.player.x, h.z - G.player.z); if (h.k === 'man') { this.hitT = 0.14; this.wound(h.a, w.dmg * fade * (h.b && w.head || 1), d, h, 2.2); } else if (h.k === 'rider') { this.hitT = 0.14; const q = this.unseat(h.a.v, d); if (q) this.wound(q, w.dmg * fade, d, h, 2.2, true); } else if (h.k === 'car') { this.hitT = 0.14; this.strike(h.a, h.b, w.car * fade, h, D); }
    else if (h.k === 'wall' || h.k === 'ground') { G.fx.dust(h.x - d.x * 0.1, h.z - d.z * 0.1, 3, [0.5, 0.45, 0.38], h.y); if (R() < 0.5) G.fx.sparks(h.x - d.x * 0.1, h.z - d.z * 0.1, 2, h.y); G.audio.chip(D); }
  }
  // dmg to one person: they fall, or stagger and run
  wound(q, dmg, d, at, push = 2, down = false) {
    const G = this.G, cop = q.kind === 'cop'; if (q.story || q.foe) { G.hud.message('Not this one', 1.6); return; } if (G.world.holy.peace(q.x, q.z)) return; q.hp -= dmg; for (let i = 0; i < 4; i++) G.fx.emit(at.x, at.y, at.z, d.x * 1.5 + (R() - 0.5) * 1.4, R() * 1.1, d.z * 1.5 + (R() - 0.5) * 1.4, 0.25 + R() * 0.2, 0.035, 0.05, [0.22, 0.012, 0.010], 0.8, 7); G.audio.hitBody(); const dead = q.hp <= 0;
    G.police.crime(cop ? dead ? 40 : 18 : dead ? 24 : 12, G.player.x, G.player.z, true, cop ? 3 : 2); if (dead) { G.peds.hit(q, 0, d.x * push, d.z * push, 0.9, null); q.hp = Math.min(0, q.hp); return; } if (down) return; G.peds.stagger(q, d.x * push, d.z * push); if (!q.ctl && !cop) { q.st = 'flee'; q.stay = false; q.t = 9; q.fx = G.player.x; q.fz = G.player.z; } if (cop && !q.ctl) G.police.join(q);
  }
  // off the bike and on to the road
  unseat(v, d) { const G = this.G, who = v.driver; if (!who || who.isPlayer || v.gang) return null; v.driver = null; v.ai = null; v.thr = 0; v.keep = false; const q = G.peds.add(v.x, v.z, v.h, who, { hp: 60 }); G.peds.hit(q, 0, v.vx * 0.7 + d.x * 1.5, v.vz * 0.7 + d.z * 1.5, 1.4, null); q.y = v.y + 0.6; return q; }
  strike({ v: rec, live, T, O, D }, h, dmg, at, dist) {
    const G = this.G, F = G.fleet, v = live ? rec : F.wake(rec), x = O[0] + D[0] * h.t, y = O[1] + D[1] * h.t, z = O[2] + D[2] * h.t; v.sleep = 0; G.fx.sparks(at.x, at.z, 3, at.y); G.audio.ping(dist); if (v.wreck || v.gang) return; // the story's trucks are not beaten from a distance
    this.mark(v, x, y, z, h, at, dist); v.damage(dmg);
    if (v.ai?.k === 'civ') v.ai.panic = 8; else if (!v.driver && !v.occ && !T.open) { v.alarm = 9; v.keep = true; } if (v.driver !== G.player && !v.mine) G.police.crime(v.type === 'police' ? 8 : 2, G.player.x, G.player.z, true, v.type === 'police' ? 3 : 2);
  }
  // what it leaves behind: a hole, a broken window or a flat tyre
  mark(v, x, y, z, h, at, dist) {
    const G = this.G; if (h.wheel !== undefined) { if (puncture(v, h.wheel)) { G.audio.puncture(dist); G.fx.dust(at.x, at.z, 4, [0.4, 0.4, 0.4], 0.3); } } else { hole(v, x, y, z, h.nx, h.ny, h.nz); if (h.glass) { smash(v, h.nx, h.z ?? z); G.audio.glass(1 / (1 + dist * 0.05)); G.fx.glass(at.x, at.z, 12, at.y); } }
  }
  // an officer has fired at you. y: how high they aimed. Half the harm of your own pistol, and a closed car stops most of it
  incoming({ p, y, hit, D }) {
    const G = this.G, P = G.player, v = P.aboard, car = v && !v.T.open && !v.T.bike, near = p.tip && Math.hypot(p.tip[0] - p.x, p.tip[2] - p.z) < 1.2, m = near ? p.tip : [p.x + Math.sin(p.h) * 0.7, p.y + 1.42, p.z + Math.cos(p.h) * 0.7], off = hit ? 0 : (0.45 + R() * 0.7) * (R() < 0.5 ? -1 : 1), a = Math.atan2(P.x - m[0], P.z - m[2]), dx = P.x + Math.cos(a) * off - m[0], dy = y + (hit ? 0 : (R() - 0.3) * 0.5) - m[1], dz = P.z - Math.sin(a) * off - m[2], L = Math.hypot(dx, dy, dz) || 1, d = { x: dx / L, y: dy / L, z: dz / L };
    G.audio.shot('pistol', D); this.flash(m, d, 'pistol'); this.panic(p.x, p.z); if (hit && !car) { this.trail(m, { x: P.x, y, z: P.z }); P.hurt(12.5 * POLICE, 'bullet'); G.audio.hitBody(); G.rig.kick(0.35); return; }
    const h = this.cast({ x: m[0], y: m[1], z: m[2] }, d, 60, true); this.trail(m, h); if (h.k === 'car' && h.a.live && h.a.v === v) { const { O, D: q } = h.a, b = h.b; G.fx.sparks(h.x, h.z, 3, h.y); G.audio.ping(1); G.rig.kick(0.15); this.mark(v, O[0] + q[0] * b.t, O[1] + q[1] * b.t, O[2] + q[2] * b.t, b, h, 1); v.damage(2.5 * POLICE); if (hit && R() < 0.34) { P.hurt(12.5 * POLICE, 'bullet'); G.audio.hitBody(); } return; }
    G.audio.whiz(); if (h.k === 'wall' || h.k === 'ground') G.fx.dust(h.x - d.x * 0.1, h.z - d.z * 0.1, 3, [0.5, 0.45, 0.38], h.y);
  }

  // ---------------------------------------------------------------- somebody notices the gun in your hand
  shown(dt) {
    const G = this.G, P = G.player, pol = G.police; if (pol.off) return; if ((this.noT = (this.noT || 0) - dt) > 0) return; const step = 0.3; this.noT = step; let g = null; for (const q of G.guard.gov.gates) if (q.on && Math.hypot(q.x - P.x, q.z - P.z) < 17 && q.posts.some(p => p && p.st !== 'down' && p.st !== 'fall' && G.peds.list.includes(p) && G.world.sees(p.x, p.z, P.x, P.z))) { g = q; break; }
    if (g) { const was = this.gate; this.gate += step; if (!was) G.hud.say('Guard', 'Hathiyar neeche! Abhi!', 2.4); else if (this.gate > 1.5 && G.guard.quiet < 0 && pol.stars < 2) { this.gate = 0.1; G.guard.alarm(G, g.e, 30); } return; } this.gate = 0;
    if (pol.stars) { this.seen = 0; return; } let who = ''; G.peds.near(P.x, P.z, 24, q => { if (q.kind === 'cop' && q.st !== 'down' && G.world.sees(q.x, q.z, P.x, P.z)) who = 'An officer'; }); const c = who ? null : G.cctv.sight(P.x, P.z); if (c) { who = 'A camera'; c.hot = 2; } this.seen = who ? this.seen + step : Math.max(0, this.seen - step); if (this.seen > 1.1) { this.seen = 0; pol.crime(9, P.x, P.z, true); this.G.hud.message(`${who} saw the ${this.w.thrown ? 'grenade' : 'gun'}. 1 puts it away`, 3.4); }
  }
  // the bar in the corner: everything you have, each with its key. use: which buttons to explain for the one in your hand
  get bar() { return SLOTS.flatMap(k => this.has(k) ? [{ key: keyOf(k), name: SHORT[k === 'stick' ? this.stick.arm : k], now: k === this.now, n: k === 'grenade' ? '×' + this.ammo[k] : WEAPONS[k]?.gun ? this.load > 0 && k === this.now ? '…' : `${this.clip[k]}/${this.ammo[k]}` : '', low: WEAPONS[k]?.gun && !this.clip[k] && !this.ammo[k] }] : []); }
  get use() { return this.now === 'fist' ? '' : this.w.rifle ? 'rifle' : this.w.auto ? 'auto' : this.w.gun ? 'gun' : this.w.thrown ? 'throw' : 'hit'; }
}
export const facing = (p, x, z, k, dt) => { p.h = dampAngle(p.h, Math.atan2(x - p.x, z - p.z), k, dt); return Math.abs(wrap(Math.atan2(x - p.x, z - p.z) - p.h)); };
