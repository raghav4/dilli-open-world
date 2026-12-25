// Respect for places of worship. Read docs/CONTENT_RULES.md before changing anything here.
// 1. Holy buildings and their grounds are closed: nobody and nothing can be inside, however they try to get there.
// 2. Around every one of them (PEACE metres) there is no fighting, theft, crashing, explosion or police force.
// The list comes from OpenStreetMap (pipeline/worship.mjs) and covers every faith on the map alike.
import { Grid } from '../core/util.js';
import { Kit, instanced, kitMaterial, tiles } from '../core/kit.js';
import { lod } from '../core/lod.js';
import { WORSHIP } from './worshipData.js';
import { BANGLA, outBangla, GATE, NWM } from './sites.js';

export const PEACE = 16, CARS = 5; // metres kept calm, and metres kept free of moving vehicles off the road
const FAITH = { hindu: 'Hindu temple', muslim: 'Muslim place of worship', sikh: 'Gurdwara', jain: 'Jain temple', christian: 'Christian place of worship', jewish: 'Jewish place of worship' };
const [a0, a1, b0, b1] = BANGLA.yard, YARD = { n: 'Gurdwara Bangla Sahib', r: 'sikh', k: 'grounds', own: true, p: [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].flatMap(q => outBangla(...q)) };

// India Gate and the National War Memorial honour the dead: open to walk in, and just as calm
const ring = (x, z, r) => Array.from({ length: 24 }, (_, i) => [x + Math.cos(i * Math.PI / 12) * r, z + Math.sin(i * Math.PI / 12) * r]).flat(), MEMORIAL = [{ n: 'India Gate', k: 'calm', mem: 1, p: ring(GATE[0], GATE[1], 26) }, { n: 'National War Memorial', k: 'calm', mem: 1, p: ring(...NWM, 68) }];

export class Worship {
  constructor(world, list = [...WORSHIP, YARD, ...MEMORIAL], M = PEACE + 12) {
    this.w = world; this.grid = new Grid(24); this.cars = CARS; this.list = list.map(e => ({ ...e, name: e.n || FAITH[e.r] || 'Place of worship', shut: e.k !== 'calm' }));
    for (const e of this.list) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < e.p.length; i += 2) { x0 = Math.min(x0, e.p[i]); x1 = Math.max(x1, e.p[i]); z0 = Math.min(z0, e.p[i + 1]); z1 = Math.max(z1, e.p[i + 1]); } this.grid.add(e, x0 - M, z0 - M, x1 + M, z1 + M); }
  }
  // signed distance to the outline (negative inside); this.nx, this.nz point the short way out
  sd(e, x, z) {
    const p = e.p; let d = 1e9, cx = 0, cz = 0, c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ax = p[j], az = p[j + 1], dx = p[i] - ax, dz = p[i + 1] - az; let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax + dx * t, qz = az + dz * t, q = Math.hypot(x - qx, z - qz); if (q < d) { d = q; cx = qx; cz = qz; } if ((p[i + 1] > z) !== (az > z) && x < (ax - p[i]) * (z - p[i + 1]) / (az - p[i + 1]) + p[i]) c = !c; }
    const s = c ? -1 : 1, l = d || 1e-6; this.nx = (x - cx) / l * s; this.nz = (z - cz) / l * s; if (d < 1e-6) { this.nx = 1; this.nz = 0; } return d * s;
  }
  within(x, z, m, shut = false) { let best = null, bd = m; this.grid.near(x, z, 0, e => { if (shut && !e.shut) return; const d = this.sd(e, x, z); if (d < bd) { bd = d; best = e; } }); return best; }
  peace(x, z) { return this.within(x, z, PEACE); }
  // the hard edge: moves p back outside. Runs last in World.collide, for people, police and vehicles, at any height
  push(p, r, car, o) {
    let hit = null; this.grid.near(p.x, p.z, 0, e => {
      if (!e.shut) return; let d = this.sd(e, p.x, p.z), need = r + 0.35 - d, nx = this.nx, nz = this.nz; if (car && need <= 0 && d < this.cars) { const sd = this.w.roadSD(p.x, p.z) - 1.5; if (sd > 0) { need = this.cars - d; if (sd < need) { const g = this.w.roadGrad(p.x, p.z, this._g ||= {}); if (g.x || g.z) { nx = -g.x; nz = -g.z; need = sd; } } } }
      if (need > 0) { p.x += nx * need; p.z += nz * need; o.nx = nx; o.nz = nz; hit = e; }
    });
    // two closed places can touch, each pushing into the other: then take the nearest spot that is outside them all
    if (hit && this.within(p.x, p.z, r + 0.3, true)) { const free = (x, z) => !this.within(x, z, r + 0.34, true), x0 = p.x, z0 = p.z; search: for (let d = 0.25; d < 160; d += d < 8 ? 0.25 : 1) for (let a = 0; a < 24; a++) { const x = x0 + Math.sin(a * 0.2618) * d, z = z0 + Math.cos(a * 0.2618) * d; if (x < this.w.bounds.x0 + r || !free(x, z)) continue; p.x = x; p.z = z; o.nx = (x - x0) / d; o.nz = (z - z0) / d; break search; } }
    if (hit) this.stop(hit, p, o); return !!hit;
  }
  stop(e, p, o) { o.holy = e; if (p.isPlayer) p.turned = e; }
}

// a plain low wall with a railing round grounds that have no building line of their own
export function buildWorship(world, scene) {
  const k = new Kit(), S = 2.4, L = [], st = { color: '#b9ab92', rough: 0.85 }, ir = { color: '#3c4145', rough: 0.5, metal: 0.5 }; k.box(S, 0.85, 0.26, { ...st, at: [0, 0.42, 0] }).box(S, 0.10, 0.38, { ...st, color: '#cbbfa8', at: [0, 0.89, 0] }).box(0.36, 1.75, 0.36, { ...st, at: [-S / 2, 0.87, 0] }).box(0.46, 0.10, 0.46, { ...st, color: '#cbbfa8', at: [-S / 2, 1.79, 0] }).box(S, 0.04, 0.04, { ...ir, at: [0, 1.62, 0] }).box(S, 0.04, 0.04, { ...ir, at: [0, 1.06, 0] }); for (let i = 1; i < 14; i++) k.cyl(0.011, 0.011, 0.72, { ...ir, at: [-S / 2 + i * S / 14, 1.3, 0] }, 5);
  for (const e of world.holy.list) if (e.k === 'grounds' && !e.own) for (let i = 0, j = e.p.length - 2; i < e.p.length; j = i, i += 2) { const ax = e.p[j], az = e.p[j + 1], dx = e.p[i] - ax, dz = e.p[i + 1] - az, l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / S)); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, x = ax + dx * t, z = az + dz * t; const B = world.bounds; if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1 || world.buildSD(x, z) < 0.4) continue; L.push([x, z, Math.atan2(-dz, dx), l / n / S]); } }
  const g = k.geo(), m = kitMaterial(); for (const t of tiles(L, 1)) scene.add(lod(instanced(g, m, t, q => [q[0], world.roadSD(q[0], q[1]) > 0 ? 0.15 : 0, q[1], q[2], [q[3], 1, 1]]), 460, 110)); return L.length;
}
