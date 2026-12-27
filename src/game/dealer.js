// Billu, who sells out of a tin trunk on Middle Circle. He, his prices and his trunk are invented: no real shop in this
// game sells anything of the kind. Away from places of worship and government gates, and shut while the police are about.
import * as THREE from 'three';
import { Kit, kitMaterial } from '../core/kit.js';
import { makeLook } from '../entities/peds.js';
import { rgb } from '../entities/human.js';
import { city } from '../world/shared.js';
import { WEAPONS } from '../entities/weapons.js';

const arm = (id, price, note) => ({ id, name: WEAPONS[id].name, price, note, arms: id }), rounds = (id, n, price, name) => ({ id: id + '-rounds', name, price, note: `${n} rounds`, arms: id, rounds: n });
export const TRUNK = { id: 'billu', name: 'Billu’s trunk', color: '#33485c', kind: 'arms', items: [
  arm('bat', 900, 'Slow and heavy. Knocks people back, dents cars'), arm('knife', 200, 'Quick, short reach, makes no noise'), arm('katta', 1500, 'One shot, slow to load, fails now and then'), rounds('katta', 6, 180, 'Katta rounds'), arm('pistol', 6000, '13 shots. Twice as bad to the head'), rounds('pistol', 13, 400, '9 mm magazine'), { ...arm('grenade', 1000, 'Goes off after 3 seconds. Keep well back'), rounds: 1 },
  arm('kar98', 14000, 'Old bolt-action rifle. Its scope zooms 2 to 6 times'), rounds('kar98', 5, 500, 'Kar98 rounds'), arm('m24', 25000, 'Sniper rifle. Zooms 3 to 10 times, one shot is enough'), rounds('m24', 5, 700, 'M24 rounds'),
  arm('scar', 45000, 'Machine gun. Hold the button and it keeps firing'), rounds('scar', 30, 900, 'SCAR-L magazine')] };

// his board, painted by hand: the name twice, and the line every small shop in India has, cash today and credit tomorrow
function board(last) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), HI = '"Kohinoor Devanagari","Noto Sans Devanagari","Nirmala UI",Mangal,sans-serif', put = (t, y, font, col, max) => { g.font = font; g.lineWidth = 10; g.strokeStyle = '#fff6d8'; g.lineJoin = 'round'; g.strokeText(t, 512, y, max); g.fillStyle = col; g.fillText(t, 512, y, max); };
  g.fillStyle = '#f2bd1d'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? '120,70,0' : '255,240,180'},${0.02 + (i * 37 % 10) / 220})`; g.fillRect(i * 263 % 1024, i * 97 % 512, 60 + i * 53 % 190, 3); } g.strokeStyle = '#b3201c'; g.lineWidth = 16; g.strokeRect(14, 14, 996, 484); g.textAlign = 'center'; g.textBaseline = 'middle';
  put('बिल्लू का ट्रंक', 128, `700 158px ${HI}`, '#b3201c', 800); put('BILLU’S TRUNK', 292, '800 116px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif', '#16356b', 860); g.fillStyle = '#b3201c'; g.fillRect(22, 372, 980, 118); g.fillStyle = '#fff6d8'; g.font = `700 74px ${HI}`; g.fillText(last, 512, 434, 900);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Dealer {
  // two of them: Billu himself on Middle Circle, and his brother Tillu's branch on the footpath where a new game starts
  constructor(G, scene, branch = false) {
    this.G = G; this.who = branch ? 'Tillu' : 'Billu'; const W = G.world, H = G.missions.home, s = branch ? { x: 44.6, z: 107.4 } : G.missions.spot(224, -86), o = W.roadGrad(s.x, s.z, {}), out = branch ? Math.atan2(H.x - s.x, H.z - s.z) : Math.atan2(-o.x, -o.z), S = Math.sin(out), C = Math.cos(out); this.x = s.x; this.z = s.z; this.h = out; this.tip = ''; this.t = 0; // he faces the road, with the trunk open between him and you
    const at = { x: s.x + S * 0.72, z: s.z + C * 0.72 }, k = new Kit(), tin = { color: '#2f5d7c', rough: 0.45, metal: 0.35 }, edge = { color: '#1d3a50', rough: 0.5, metal: 0.4 }, brass = { color: '#b58a35', rough: 0.35, metal: 0.8 }, cloth = { color: '#7a2f2a', rough: 0.95 };
    k.box(0.92, 0.035, 0.52, { ...tin, at: [0, 0.03, 0] }); for (const z of [-0.25, 0.25]) k.box(0.92, 0.34, 0.02, { ...tin, at: [0, 0.2, z] }); for (const x of [-0.45, 0.45]) k.box(0.02, 0.34, 0.52, { ...tin, at: [x, 0.2, 0] }).box(0.03, 0.05, 0.16, { ...brass, at: [x * 1.03, 0.24, 0] }); for (const x of [-0.45, 0.45]) for (const z of [-0.25, 0.25]) k.box(0.035, 0.36, 0.035, { ...edge, at: [x, 0.2, z] });
    k.box(0.92, 0.03, 0.52, { ...tin, at: [0, 0.60, -0.36], rot: [1.25, 0, 0] }).box(0.96, 0.04, 0.05, { ...edge, at: [0, 0.38, -0.27] }).box(0.09, 0.07, 0.02, { ...brass, at: [0, 0.33, 0.265] }).box(0.86, 0.05, 0.46, { ...cloth, at: [0, 0.27, 0] }).box(0.5, 0.035, 0.36, { ...cloth, at: [0.1, 0.30, 0.02], rot: [0.03, 0.2, 0.02] });
    const m = new THREE.Mesh(k.geo(), kitMaterial()); m.castShadow = m.receiveShadow = true; m.position.set(at.x, W.groundY(at.x, at.z), at.z); m.rotation.y = out; scene.add(m); W.addBoxWalls(at.x, at.z, 0.46, 0.27, out, 0.5); this.at = at; this.sign(scene, W, S, C, out, branch ? 'ब्रांच नं. 2' : 'आज नकद, कल उधार'); this.look = { ...makeLook('man'), hat: null, hatCol: null, av: branch ? 'm08' : 'm14', top: [...rgb(branch ? '#7a4a22' : '#5a5146'), .95], bot: [...rgb('#2c2b2a'), .95], scale: 1 };
  }
  // one board over his head facing the road, and one across the footpath that shows its name to both ends of it
  sign(scene, W, S, C, out, last) {
    const y = W.groundY(this.x, this.z), k = new Kit(), post = { color: '#6d4a2c', rough: 0.85 }, back = { color: '#8a5a2e', rough: 0.8 }, P = (x, z) => [this.x + C * x + S * z, this.z - S * x + C * z], q = new THREE.PlaneGeometry(1, 1), faces = []; const face = (w, h, x, yy, z, a) => { const f = q.clone(); f.scale(w, h, 1); f.rotateY(a); f.translate(x, yy, z); faces.push(f); };
    for (const x of [-1.02, 1.02]) { k.box(0.08, 3.42, 0.08, { ...post, at: [x, 1.71, -0.62] }); const [px, pz] = P(x, -0.62); W.addPost(px, pz, 0.07, 3.4); } k.box(2.30, 1.19, 0.05, { ...back, at: [0, 2.86, -0.56] }); face(2.22, 1.11, 0, 2.86, -0.532, 0);
    k.box(0.08, 3.1, 0.08, { ...post, at: [1.72, 1.55, 0.02] }); const [bx, bz] = P(1.72, 0.02); W.addPost(bx, bz, 0.07, 3.1); k.box(0.05, 0.78, 1.46, { ...back, at: [1.72, 2.72, 0.02] }); for (const e of [1, -1]) face(1.40, 0.70, 1.72 + e * 0.028, 2.72, 0.02, e * Math.PI / 2);
    const g = new THREE.BufferGeometry(), A = { position: [], normal: [], uv: [] }; for (const f of faces) { const u = f.toNonIndexed(); for (const key in A) A[key].push(...u.attributes[key].array); } for (const [key, w] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(key, new THREE.Float32BufferAttribute(A[key], w));
    for (const m of [new THREE.Mesh(k.geo(), kitMaterial()), new THREE.Mesh(g, city(new THREE.MeshStandardMaterial({ map: board(last), roughness: 0.6 }), { fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.04,.6,uNight);' }))]) { m.position.set(this.x, y, this.z); m.rotation.y = out; m.castShadow = m.receiveShadow = true; scene.add(m); }
  }
  update(dt, open = true) {
    const G = this.G, P = G.player; this.tip = ''; const D = Math.hypot(P.x - this.at.x, P.z - this.at.z); if ((this.t -= dt) < 0) { this.t = 0.5; const L = G.peds.list, i = L.indexOf(this.man); if (D < 130 && i < 0) this.man = G.peds.add(this.x, this.z, this.h, this.look, { st: 'idle', stay: true, keep: true, story: true }); else if (D > 160 && i >= 0) L.splice(i, 1); }
    G.marks.push({ x: this.at.x, z: this.at.z, s: 'arm', pin: this.pin && !G.weapons.own.size && !G.missions.run }); /* at the edge of the round map until you have bought something */ const q = this.man; if (q && D < 6 && q.st === 'idle') q.h += Math.atan2(Math.sin(Math.atan2(P.x - q.x, P.z - q.z) - q.h), Math.cos(Math.atan2(P.x - q.x, P.z - q.z) - q.h)) * Math.min(1, dt * 4);
    if (!open || D > 2.1 || P.st !== 'foot' || P.hp <= 0 || G.ending) return; if (G.police.stars) { this.tip = `${this.who}: not with the police behind you`; return; } this.tip = '[E] Billu’s trunk'; if (G.input.press('KeyE')) { G.seller = this.who; G.shopping.open(TRUNK); }
  }
  // null when it is sold, or why not
  sell(item) {
    const G = this.G, A = G.weapons, P = G.player, w = WEAPONS[item.arms]; if (item.rounds) { if (!w.thrown && !A.own.has(item.arms)) return `First you need the ${w.rifle ? w.name : w.name.toLowerCase()}`; if (A.ammo[item.arms] >= w.most) return w.thrown ? `You cannot carry more than ${w.most}` : 'You cannot carry more rounds'; } else if (A.own.has(item.arms)) return 'You have this already';
    if (P.money < item.price) return `You need ₹${(item.price - P.money).toLocaleString('en-IN')} more`; P.money -= item.price; if (w.thrown) A.give(item.arms, item.rounds); else if (item.rounds) A.ammo[item.arms] = Math.min(w.most, A.ammo[item.arms] + item.rounds); else { A.give(item.arms); if (w.gun) G.hud.say(G.seller || this.who, 'Keep it hidden, bhai. If a camera or a policeman sees a gun, they come for you.', 7); } return null;
  }
}
