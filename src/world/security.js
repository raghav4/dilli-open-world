// Government buildings are closed, fenced and guarded. Nobody gets in, on foot or on wheels, at any height.
// Outlines and gates come from pipeline/government.mjs. Leaning on a fence earns a warning, keeping at it or ramming a
// gate sets off the alarm, and the guards count as police: whatever they see goes straight on the wireless.
import * as THREE from 'three';
import { Kit, instanced, kitMaterial, tiles } from '../core/kit.js';
import { lod } from '../core/lod.js';
import { makeLook } from '../entities/peds.js';
import { letterMat } from './icons.js';
import { Worship } from './worship.js';
import { GOVERNMENT } from './govData.js';

const OPEN = 3.6; // half the width of a gateway
export const at = (g, x, z) => [g[0] + x * Math.cos(g[2]) + z * Math.sin(g[2]), g[1] - x * Math.sin(g[2]) + z * Math.cos(g[2])]; // x along the fence, z out into the street

export class Government extends Worship {
  constructor(world) { super(world, GOVERNMENT.map(e => ({ ...e, k: 'grounds' })), 16); this.cars = 0; this.gates = this.list.flatMap(e => e.g.map((g, i) => ({ e, g, i, x: g[0], z: g[1], posts: [] }))); }
  stop(e, p, o) { o.gov = e; if (p.isPlayer) p.halted = e; }
  // on the fence itself, or in a gateway
  onLine(x, z, m) { let hit = false; this.grid.near(x, z, 0, e => { if (Math.abs(this.sd(e, x, z)) < m) hit = true; }); return hit || this.gates.some(q => Math.abs(q.x - x) < 9 && Math.abs(q.z - z) < 9 && Math.hypot(q.x - x, q.z - z) < 8.5); }
}

const RED = { color: '#8d5746', rough: 0.88 }, CAPS = { color: '#b9a183', rough: 0.85 }, IRON = { color: '#23282b', rough: 0.5, metal: 0.5 }, YEL = { color: '#f0b400', rough: 0.5 }, BLK = { color: '#17181a', rough: 0.6 }, WIRE = { color: '#a9b0b3', rough: 0.35, metal: 0.8 }, WHITE = { color: '#e9e6dc', rough: 0.6 }, S = 2.4;

function board() { // the notice beside each gate
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d'); g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, 1024, 640); g.fillStyle = '#b3201c'; g.fillRect(16, 16, 992, 300); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 128px "Kohinoor Devanagari","Noto Sans Devanagari",sans-serif'; g.fillText('निषिद्ध क्षेत्र', 512, 150); g.font = '700 92px Arial,sans-serif'; g.fillText('PROHIBITED AREA', 512, 274); g.fillStyle = '#1b2a55'; g.font = '600 62px "Kohinoor Devanagari","Noto Sans Devanagari",sans-serif'; g.fillText('बिना अनुमति प्रवेश वर्जित', 512, 420); g.font = '600 54px Arial,sans-serif'; g.fillText('No entry without permission', 512, 506); g.fillText('CCTV in operation', 512, 584); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function buildSecurity(world, scene) {
  const gov = world.gov, B = world.bounds, inMap = (x, z) => x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1, y = (x, z) => world.roadSD(x, z) > 0 ? 0.15 : 0, mat = kitMaterial(), put = (kit, list, far, shade, m = mat) => { const g = kit.isBufferGeometry ? kit : kit.geo(); for (const t of tiles(list, 1)) scene.add(lod(instanced(g, m, t, q => [q[0], y(q[0], q[1]), q[1], q[2], [q[3] || 1, 1, 1]]), far, shade)); };
  // ---- fences: a stone foot, iron bars and a coil of razor wire
  const F = []; for (const e of gov.list) { if (!e.w) continue; for (let i = 0, j = e.p.length - 2; i < e.p.length; j = i, i += 2) { const ax = e.p[j], az = e.p[j + 1], L = Math.hypot(e.p[i] - ax, e.p[i + 1] - az); if (L < 0.4) continue; const ux = (e.p[i] - ax) / L, uz = (e.p[i + 1] - az) / L; let runs = [[0, L]]; for (const g of e.g) { const t = (g[0] - ax) * ux + (g[1] - az) * uz, d = Math.abs((g[0] - ax) * uz - (g[1] - az) * ux); if (d > 1 || t < -OPEN || t > L + OPEN) continue; runs = runs.flatMap(([a, b]) => [[a, Math.min(b, t - OPEN - 0.35)], [Math.max(a, t + OPEN + 0.35), b]]).filter(r => r[1] - r[0] > 0.3); }
    for (const [a, b] of runs) { const n = Math.max(1, Math.round((b - a) / S)); for (let q = 0; q < n; q++) { const t = a + (b - a) * (q + 0.5) / n, x = ax + ux * t, z = az + uz * t; if (!inMap(x, z) || world.buildSD(x, z) < 0.3) continue; F.push([x, z, Math.atan2(-uz, ux), (b - a) / n / S]); } } } }
  const k = new Kit(); k.box(S, 0.62, 0.3, { ...RED, at: [0, 0.31, 0] }).box(S, 0.09, 0.4, { ...CAPS, at: [0, 0.66, 0] }).box(0.34, 2.45, 0.34, { ...RED, at: [-S / 2, 1.22, 0] }).box(0.44, 0.1, 0.44, { ...CAPS, at: [-S / 2, 2.48, 0] }); for (const h of [0.85, 2.2]) k.box(S, 0.045, 0.045, { ...IRON, at: [0, h, 0] }); for (let i = 1; i < 17; i++) k.box(0.022, 1.75, 0.022, { ...IRON, at: [-S / 2 + i * S / 17, 1.56, 0] }); put(k, F, 420, 90);
  const w = new Kit(); for (let i = 0; i < 6; i++) w.add(new THREE.TorusGeometry(0.27, 0.011, 4, 10), { ...WIRE, at: [-S / 2 + (i + 0.5) * S / 6, 2.72, 0], rot: [0, 1.15 * (i % 2 ? 1 : -1), 0] }); put(w, F, 95, 0);
  // ---- gateways
  const L = { gate: [], boom: [], booth: [], bags: [], bar: [], sign: [], eye: [] }, free = (x, z, m = 0.5, own) => inMap(x, z) && world.roadSD(x, z) > m && world.buildSD(x, z) > 0.9 && !(own ? false : gov.within(x, z, -0.2));
  const solid = (e, ...a) => { for (const w of world.addBoxWalls(...a)) w.gov = e; }; // whatever stands at a gate belongs to it: ram it and the alarm goes
  for (const q of gov.gates) { const { g, e } = q, add = (n, x, z, m, own) => { const [X, Z] = at(g, x, z); if (!free(X, Z, m, own)) return false; L[n].push([X, Z, g[2]]); return true; }; if (!inMap(q.x, q.z)) continue; q.on = true;
    if (e.w) { L.gate.push([...at(g, 0, 0), g[2]]); if (add('boom', 0, 2.2, 0.2)) { const [X, Z] = at(g, 0, 2.2); solid(e, X, Z, 3.3, 0.12, g[2], 1.1); } add('eye', -OPEN - 1.4, -0.7, -9, true); }
    q.side = add('booth', OPEN + 1.7, 1.75, 0.9) ? 1 : 0; if (q.side) { const [X, Z] = at(g, OPEN + 1.7, 1.75); solid(e, X, Z, 0.8, 0.8, g[2], 2.6); } if (add('bags', -OPEN - 2.1, 2.1, 1.6)) { q.bags = true; const [X, Z] = at(g, -OPEN - 2.1, 2.1); solid(e, X, Z, 1.25, 0.75, g[2], 1.1); }
    add('sign', OPEN + 4.6, 0.75, 0.3); for (const [x, z] of [[-1.7, 5], [1.9, 6.4]]) if (add('bar', x, z, 0.6)) { const [X, Z] = at(g, x, z); solid(e, X, Z, 0.95, 0.1, g[2], 1.1); }
    q.stands = [[q.side ? OPEN + 0.3 : 1.6, 1.5, 0.15], [q.bags ? -OPEN - 2.1 : -1.6, q.bags ? 0.75 : 1.4, -0.1], ...(q.i === 0 && e.w ? [[0.8, 3.1, 0]] : [])].map(([x, z, h]) => [...at(g, x, z), g[2] + h]).filter(s => world.buildSD(s[0], s[1]) > 0.35); }
  { const k = new Kit(); for (const x of [-1, 1]) k.box(0.7, 3.1, 0.7, { ...RED, at: [x * (OPEN + 0.35), 1.55, 0] }).box(0.9, 0.16, 0.9, { ...CAPS, at: [x * (OPEN + 0.35), 3.18, 0] }).add(new THREE.SphereGeometry(0.2, 12, 8), { color: '#f4e2b0', em: 6, at: [x * (OPEN + 0.35), 3.45, 0] }); const G = { color: '#2d4a3c', rough: 0.55, metal: 0.3 }; k.box(OPEN * 2, 2.2, 0.05, { ...G, at: [0, 1.25, -0.1] }).box(OPEN * 2, 0.09, 0.12, { ...G, at: [0, 2.37, -0.1] }).box(OPEN * 2, 0.09, 0.12, { ...G, at: [0, 0.14, -0.1] }); for (let i = 0; i < 13; i++) k.box(0.06, 2.3, 0.1, { ...G, at: [-OPEN + i * OPEN / 6, 1.25, -0.07] }).box(0.03, 0.34, 0.03, { ...G, at: [-OPEN + i * OPEN / 6, 2.55, -0.1] }); for (let i = 0; i < 12; i++) k.box(OPEN / 6, 0.26, 0.02, { ...(i % 2 ? YEL : BLK), at: [-OPEN + (i + 0.5) * OPEN / 6, 0.62, -0.01] }); put(k, L.gate, 420, 90); }
  { const k = new Kit(); k.box(0.34, 1.05, 0.34, { ...YEL, at: [3.35, 0.52, 0] }).box(0.12, 0.95, 0.12, { ...IRON, at: [-3.3, 0.47, 0] }); for (let i = 0; i < 11; i++) k.box(0.6, 0.11, 0.07, { color: i % 2 ? '#c4231d' : '#eeeae0', rough: 0.5, at: [-3 + i * 0.6, 0.98, 0] }); put(k, L.boom, 220, 60); }
  { const k = new Kit(), H = { color: '#d8d2c1', rough: 0.7 }; k.box(1.6, 0.12, 1.6, { color: '#8a8478', rough: 0.9, at: [0, 0.06, 0] }).box(1.5, 1.0, 1.5, { ...H, at: [0, 0.6, 0] }).box(1.5, 0.35, 1.5, { ...H, at: [0, 2.2, 0] }).box(1.9, 0.1, 1.9, { color: '#7f3f33', rough: 0.8, at: [0, 2.44, 0] }).box(1.36, 1.0, 1.36, { color: '#5f7a80', rough: 0.15, em: 7, at: [0, 1.58, 0] }).box(1.52, 0.2, 1.52, { color: '#1f3a73', rough: 0.5, at: [0, 0.98, 0] }); for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) k.box(0.1, 1.2, 0.1, { ...H, at: [x, 1.6, z] }); put(k, L.booth, 420, 90); }
  { const k = new Kit(), g = new THREE.SphereGeometry(0.5, 7, 5); for (let r = 0; r < 6; r++) for (let i = 0; i < 9 - (r > 4 ? 2 : 0); i++) { const a = -1.5 + (i + (r % 2) * 0.5 + (r > 4 ? 1 : 0)) * 3 / 8.5; k.add(g, { color: ['#a08a5f', '#94805a', '#ab9668'][(i + r) % 3], rough: 1, at: [Math.sin(a) * 1.15, 0.1 + r * 0.175, -0.45 + Math.cos(a) * 0.95], rot: [0, a, 0], scale: [0.5, 0.21, 0.3] }); } for (const x of [-1.2, 1.2]) k.box(0.07, 2.3, 0.07, { ...IRON, at: [x, 1.15, -0.55] }); k.box(2.7, 0.05, 1.5, { color: '#50583f', rough: 0.95, at: [0, 2.3, -0.15], rot: [0.09, 0, 0] }); put(k, L.bags, 260, 60); }
  { const k = new Kit(); for (const x of [-0.95, 0.95]) k.box(0.05, 1.15, 0.05, { ...YEL, at: [x, 0.6, 0] }).box(0.05, 0.05, 0.7, { ...YEL, at: [x, 0.06, 0] }); for (const h of [0.35, 0.78, 1.15]) k.box(1.95, 0.05, 0.04, { ...YEL, at: [0, h, 0] }); k.box(1.86, 0.36, 0.03, { ...YEL, at: [0, 0.96, 0] }); for (let i = 0; i < 6; i++) k.box(0.16, 0.12, 0.034, { color: '#b3201c', rough: 0.5, at: [-0.78 + i * 0.31, 0.56, 0] }); put(k, L.bar, 260, 60); }
  { const k = new Kit(); for (const x of [-0.75, 0.75]) k.cyl(0.035, 0.035, 2.3, { ...IRON, at: [x, 1.15, -0.03] }, 8); k.box(1.72, 1.1, 0.04, { ...WHITE, at: [0, 1.75, -0.03] }); put(k, L.sign, 220, 60); put(new THREE.PlaneGeometry(1.66, 1.04).translate(0, 1.75, 0.0), L.sign, 160, 0, letterMat(board())); }
  { const k = new Kit(); k.cyl(0.06, 0.08, 5.4, { color: '#9aa0a2', rough: 0.45, metal: 0.6, at: [0, 2.7, 0] }, 8); for (const x of [-1, 1]) k.box(0.55, 0.05, 0.05, { ...WHITE, at: [x * 0.28, 5.1, 0] }).box(0.12, 0.12, 0.34, { ...WHITE, at: [x * 0.56, 5.02, 0.1], rot: [0.3, x * 0.6, 0] }).box(0.09, 0.09, 0.02, { ...BLK, at: [x * 0.61, 4.96, 0.27], rot: [0.3, x * 0.6, 0] }); k.box(0.46, 0.26, 0.09, { color: '#eef2f2', em: 5, at: [0, 5.45, 0.08], rot: [0.5, 0, 0] }); put(k, L.eye, 260, 60); }
  return { fence: F.length, ...Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.length])) };
}

const STOP = ['Rukiye! Andar jaana mana hai.', 'Yeh sarkari imaarat hai. Peeche hatiye.', 'Aakhri baar bol raha hoon, peeche hatiye!'];
export class Security {
  constructor(world) { this.w = world; this.gov = world.gov; this.t = 0; this.lean = 0; this.said = 0; this.line = 0; this.told = new Map(); this.hoot = 0; this.quiet = 0; this.events = []; }
  // a patrol van stands ready at the main gate wherever there is room for one
  stock(fleet) { let n = 0; for (const q of this.gov.gates) { if (!q.on || q.i) continue; search: for (const x of [9, -9, 11, -11, 13, -13]) for (const z of [2.2, 3.4, 4.8, 6.4]) { const [X, Z] = at(q.g, x, z), h = q.g[2] + Math.PI / 2; let ok = true; for (const d of [-2.4, 0, 2.4]) { const a = X + Math.sin(h) * d, b = Z + Math.cos(h) * d; if (this.w.roadSD(a, b) < 1.1 || this.w.buildSD(a, b) < 1.6 || this.gov.within(a, b, 1.2) || this.w.holy.peace(a, b) || this.w.collide({ x: a, z: b }, 1.05, 0.2)) ok = false; } fleet.grid.near(X, Z, 6, r => { if (fleet.parked.has(r) && Math.hypot(r.x - X, r.z - Z) < 5) ok = false; }); if (!ok) continue; fleet.park({ type: 'police', x: X, z: Z, h, col: fleet.paint('police') }); n++; break search; } } return n; }
  alarm(G, e, k) { const P = G.player; G.police.crime(k, P.x, P.z, true); this.hoot = 6; this.lean = 0.6; this.quiet = 5; G.hud.message(`Alarm at ${e.name}. The police are coming`, 3.2); }
  update(dt, G) {
    const P = G.player, peds = G.peds; this.said -= dt; this.quiet -= dt; if (this.hoot > 0) { const was = Math.ceil(this.hoot / 0.75); this.hoot -= dt; if (Math.ceil(this.hoot / 0.75) !== was) { G.audio.tone(540, 0.6, 0.075, 'sawtooth', 1080); G.audio.tone(1090, 0.6, 0.02, 'square', 2150); } }
    if ((this.t -= dt) < 0) { this.t = 0.4; const jump = Math.hypot(P.x - (this.px ?? 1e6), P.z - (this.pz ?? 0)) > 35; this.px = P.x; this.pz = P.z; /* a new game, a metro ride, a night in the lock-up */ for (const q of this.gov.gates) { if (!q.on) continue; const D = Math.hypot(q.x - P.x, q.z - P.z); if (D > 95) continue; q.stands.forEach((s, i) => { const p = q.posts[i]; if (p) { if (peds.list.includes(p) && p.stay && p.st !== 'down') return; if (D < 38 && !jump) return; /* a relief never pops up in front of you */ } q.posts[i] = peds.add(s[0], s[1], s[2], makeLook('guard'), { st: 'idle', stay: true, hp: 90, guard: q.e }); }); } }
    const car = P.veh, hit = car?.gov; if (car) car.gov = null; const e = hit?.e || P.halted; P.halted = null; if (P.hp <= 0 || G.police.off) return;
    if (!e) { this.lean = Math.max(0, this.lean - dt * 0.35); if (!car && !P.aboard) { const n = this.gov.within(P.x, P.z, 7), now = performance.now(); if (n && !(now - this.told.get(n.name) < 120000)) { this.told.set(n.name, now); G.hud.message(`${n.name}. Government premises, no entry`, 3); } } return; }
    if (hit && hit.v > 5.5) { if (this.quiet < 0) this.alarm(G, e, 28); return; }
    this.gov.sd(e, P.x, P.z); const into = car ? 1 : -(Math.sin(P.h) * this.gov.nx + Math.cos(P.h) * this.gov.nz); if (into < 0.45 || !car && !(P.speed > 0.4)) return; this.lean += dt * (P.ground === false ? 2.5 : 1);
    if (this.said < 0) { this.said = 2.6; let who = null; peds.near(P.x, P.z, 32, p => { if (p.guard && p.stay) who ||= p; }); this.told.set(e.name, performance.now()); if (who) { G.hud.say('Guard', STOP[Math.min(2, this.line++)], 2.6); who.h = Math.atan2(P.x - who.x, P.z - who.z); } else G.hud.message(`${e.name}: no entry. Step back from the fence`, 2.6); }
    if (this.lean > 3.4 && this.quiet < 0) { this.line = 0; this.alarm(G, e, G.police.stars ? 18 : 10.5); }
  }
}
