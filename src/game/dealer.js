// Billu, who sells out of a tin trunk on Middle Circle. He, his prices and his trunk are invented: no real shop in this
// game sells anything of the kind. Away from places of worship and government gates, and shut while the police are about.
import * as THREE from 'three';
import { Kit, kitMaterial } from '../core/kit.js';
import { makeLook } from '../entities/peds.js';
import { rgb } from '../entities/human.js';
import { WEAPONS } from '../entities/weapons.js';

const arm = (id, price, note) => ({ id, name: WEAPONS[id].name, price, note, arms: id }), rounds = (id, n, price, name) => ({ id: id + '-rounds', name, price, note: `${n} rounds`, arms: id, rounds: n });
export const TRUNK = { id: 'billu', name: 'Billu’s trunk', color: '#33485c', kind: 'arms', items: [
  arm('bat', 900, 'Slow and heavy. Knocks people back, dents cars'), arm('knife', 600, 'Quick, short reach, makes no noise'), arm('katta', 1500, 'One shot, slow to load, fails now and then'), rounds('katta', 6, 180, 'Katta rounds'), arm('pistol', 6000, '13 shots. Twice as bad to the head'), rounds('pistol', 13, 400, '9 mm magazine')] };

export class Dealer {
  constructor(G, scene) {
    this.G = G; const W = G.world, s = G.missions.spot(224, -86), o = W.roadGrad(s.x, s.z, {}), out = Math.atan2(-o.x, -o.z), S = Math.sin(out), C = Math.cos(out); this.x = s.x; this.z = s.z; this.h = out; this.tip = ''; this.t = 0; // he faces the road, with the trunk open between him and you
    const at = { x: s.x + S * 0.72, z: s.z + C * 0.72 }, k = new Kit(), tin = { color: '#2f5d7c', rough: 0.45, metal: 0.35 }, edge = { color: '#1d3a50', rough: 0.5, metal: 0.4 }, brass = { color: '#b58a35', rough: 0.35, metal: 0.8 }, cloth = { color: '#7a2f2a', rough: 0.95 };
    k.box(0.92, 0.035, 0.52, { ...tin, at: [0, 0.03, 0] }); for (const z of [-0.25, 0.25]) k.box(0.92, 0.34, 0.02, { ...tin, at: [0, 0.2, z] }); for (const x of [-0.45, 0.45]) k.box(0.02, 0.34, 0.52, { ...tin, at: [x, 0.2, 0] }).box(0.03, 0.05, 0.16, { ...brass, at: [x * 1.03, 0.24, 0] }); for (const x of [-0.45, 0.45]) for (const z of [-0.25, 0.25]) k.box(0.035, 0.36, 0.035, { ...edge, at: [x, 0.2, z] });
    k.box(0.92, 0.03, 0.52, { ...tin, at: [0, 0.60, -0.36], rot: [1.25, 0, 0] }).box(0.96, 0.04, 0.05, { ...edge, at: [0, 0.38, -0.27] }).box(0.09, 0.07, 0.02, { ...brass, at: [0, 0.33, 0.265] }).box(0.86, 0.05, 0.46, { ...cloth, at: [0, 0.27, 0] }).box(0.5, 0.035, 0.36, { ...cloth, at: [0.1, 0.30, 0.02], rot: [0.03, 0.2, 0.02] });
    const m = new THREE.Mesh(k.geo(), kitMaterial()); m.castShadow = m.receiveShadow = true; m.position.set(at.x, W.groundY(at.x, at.z), at.z); m.rotation.y = out; scene.add(m); W.addBoxWalls(at.x, at.z, 0.46, 0.27, out, 0.5); this.at = at; this.look = { ...makeLook('man'), hat: null, hatCol: null, av: 'm14', top: [...rgb('#5a5146'), .95], bot: [...rgb('#2c2b2a'), .95], scale: 1 };
  }
  update(dt, open = true) {
    const G = this.G, P = G.player; this.tip = ''; const D = Math.hypot(P.x - this.at.x, P.z - this.at.z); if ((this.t -= dt) < 0) { this.t = 0.5; const L = G.peds.list, i = L.indexOf(this.man); if (D < 130 && i < 0) this.man = G.peds.add(this.x, this.z, this.h, this.look, { st: 'idle', stay: true, keep: true, story: true }); else if (D > 160 && i >= 0) L.splice(i, 1); }
    G.marks.push({ x: this.at.x, z: this.at.z, c: '#9fb4c6', r: 7, s: 'sq' }); const q = this.man; if (q && D < 6 && q.st === 'idle') q.h += Math.atan2(Math.sin(Math.atan2(P.x - q.x, P.z - q.z) - q.h), Math.cos(Math.atan2(P.x - q.x, P.z - q.z) - q.h)) * Math.min(1, dt * 4);
    if (!open || D > 2.1 || P.st !== 'foot' || P.hp <= 0 || G.ending) return; if (G.police.stars) { this.tip = 'Billu: not with the police behind you'; return; } this.tip = '[E] Billu’s trunk'; if (G.input.press('KeyE')) G.shopping.open(TRUNK);
  }
  // null when it is sold, or why not
  sell(item) {
    const G = this.G, A = G.weapons, P = G.player, w = WEAPONS[item.arms]; if (item.rounds) { if (!A.own.has(item.arms)) return `First you need the ${w.name.toLowerCase()}`; if (A.ammo[item.arms] >= w.most) return 'You cannot carry more rounds'; } else if (A.own.has(item.arms)) return 'You have this already';
    if (P.money < item.price) return `You need ₹${(item.price - P.money).toLocaleString('en-IN')} more`; P.money -= item.price; if (item.rounds) A.ammo[item.arms] = Math.min(w.most, A.ammo[item.arms] + item.rounds); else { const first = !A.own.size; A.give(item.arms); if (first) G.hud.guide([['1 to 6', 'change weapon, or the mouse wheel'], ['Right click', 'aim a gun'], ['Click', 'swing or fire'], ['R', 'reload'], ['0', 'put it away']]); } return null;
  }
}
