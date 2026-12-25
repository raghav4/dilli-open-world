// Every place of worship on the map that has no model of its own. All faiths get the same treatment: clean pale stone,
// arched windows, a cornice and one closed wooden door. No shops, adverts, air conditioners or water tanks on them, and no
// symbols either, because a wrong one would be worse than none. Outlines and heights come from the map, the rest is ours.
import { Kit } from '../core/kit.js';
import { BLOCK, PLASTER, arch, arcStrip, masonry, pane, stand } from './masonry.js';
import { F, edges, ringOf, roof, row, sweep } from './classic.js';
import { inBangla } from './sites.js';

const STONE = ['#ddd3bf', '#e3dbc9', '#d9cdb6', '#e6e0d2'], TRIM = { color: '#efe9dc', rough: 0.85, kind: BLOCK }, FOOT = { color: '#b9ab94', rough: 0.9, kind: BLOCK }, ROOF = { color: '#b3aa99', rough: 0.95, kind: PLASTER }, WOOD = { color: '#5d3f2a', rough: 0.7 };
const PANE = { color: '#232b30', rough: 0.2, metal: 0.2 }, LIT = { color: '#7d5c36', rough: 0.4, em: 6 };
const mid = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / p.length * 2, z / p.length * 2]; };

// call once World.holy exists and before the distance maps are baked: takes these buildings away from the city's own styles
export function planShrines(W) {
  W.shrines = []; for (const b of W.buildings) { if (b.s === 11) continue; const [x, z] = mid(b.p), e = W.holy.list.find(e => e.shut && W.holy.sd(e, x, z) < 0); if (!e) continue; const [u, v] = inBangla(x, z);
    if (Math.hypot(u, v) < 9 && b.p.length < 40) { b.s = 11; b.m = 3; b.site = 1; continue; } // Bangla Sahib itself stands here, see temples.js
    b.s = 11; b.site = 1; W.shrines.push(b); }
}

// arched window 1.2 m wide in a raised surround; the glass sits just in front of the wall so it needs no hole
function win(glass) { const k = new Kit(), M = F(0, 0, 0, 0.03), w = 1.2, sp = 1.55, r = w / 2; pane(k, M, arch(0, 0, w, sp, r, 8), [], { m: glass }); arcStrip(k, M, 0, sp, r, r + 0.17, 0, Math.PI, 0.1, TRIM, 14); arcStrip(k, M, 0, sp, r + 0.17, r + 0.2, 0, Math.PI, 0.02, FOOT, 14); for (const s of [-1, 1]) k.box(0.17, sp, 0.13, { ...TRIM, at: [s * (r + 0.085), sp / 2, 0.06] }); k.box(1.86, 0.14, 0.26, { ...TRIM, at: [0, -0.07, 0.1] }).box(0.05, sp + r - 0.04, 0.05, { ...WOOD, at: [0, (sp + r) / 2, 0.05] }); for (const y of [0.78, sp]) k.box(w, 0.05, 0.05, { ...WOOD, at: [0, y, 0.05] }); return k; }
// a closed double door under an arch, two steps in front
function door() { const k = new Kit(), M = F(0, 0, 0, 0.05), w = 2.0, sp = 2.35, r = 1; pane(k, M, arch(0, 0.3, w, sp, r, 10), [], { m: WOOD }); arcStrip(k, M, 0, sp, r, r + 0.32, 0, Math.PI, 0.14, TRIM, 18); for (const s of [-1, 1]) { k.box(0.32, sp, 0.2, { ...TRIM, at: [s * (r + 0.16), sp / 2, 0.1] }); for (const y of [0.85, 1.75]) k.box(0.68, 0.66, 0.05, { ...WOOD, color: '#6d4c34', at: [s * 0.5, y, 0.08] }); } k.box(0.03, 2.9, 0.03, { color: '#2e2018', rough: 0.8, at: [0, 1.75, 0.08] }).box(3.4, 0.15, 1.3, { ...FOOT, at: [0, 0.075, 0.5] }).box(2.8, 0.15, 0.8, { ...FOOT, at: [0, 0.225, 0.3] }); return k; }

export function buildShrines(world, scene) {
  const dark = [], lit = [], doors = [], stone = masonry(0.35);
  for (const b of world.shrines || []) {
    const H = b.h, R = ringOf(b.p), holes = (b.o || []).map(o => ringOf(o, true)), wall = { color: STONE[(b.v * 997 | 0) % 4], rough: 0.88, kind: BLOCK }, [cx, cz] = mid(b.p), k = new Kit(), rel = q => q.map(([x, z]) => [x - cx, z - cz]), small = H < 4.4, top = small ? 0.45 : 0.8;
    for (const Q of [R, ...holes]) { const r = rel(Q); sweep(k, r, [[0, 0], [0, H - 0.5]], wall); sweep(k, r, [[0.16, 0], [0.16, 0.42], [0, 0.55]], FOOT); sweep(k, r, [[0, H - 0.75], [0.1, H - 0.7], [0.1, H - 0.5], [0.3, H - 0.32], [0.42, H - 0.28], [0.42, H - 0.08], [0.06, H], [0.06, H + top - 0.12], [0.15, H + top - 0.1], [0.15, H + top], [-0.26, H + top], [-0.26, H - 0.02]], i => i > 5 && i < 7 ? wall : TRIM); }
    roof(k, rel(R), holes.map(rel), H, ROOF); stand(scene, k, cx, 0.15, cz, 0, stone);
    const lv = Math.max(1, Math.round((H - 0.6) / 4.3)), fh = (H - 0.75) / lv, E = [R, ...holes].flatMap(edges), hide = (x, z, y) => world.shrines.some(o => o !== b && o.h > y + 1 && inside(x, z, o.p)); let best = null, score = -1e9;
    if (R.length && fh > 2.7) for (const e of E) { if (e.L < 2.4) continue; const n = Math.max(1, Math.round(e.L / 3.6)), road = world.roadSD(e.x + e.nx * 8, e.z + e.nz * 8), s = Math.min(e.L, 16) - Math.max(0, road) * 0.8; if (e.L > 4.5 && s > score && !holes.some(h => edges(h).some(q => q.x === e.x && q.z === e.z)) && !hide(e.x + e.nx * 0.6, e.z + e.nz * 0.6, 2)) { score = s; best = e; }
      for (let l = 0; l < lv; l++) { const y = 0.15 + l * fh + Math.min(1.15, (fh - 2.15) * 0.5), g = Math.min(1.25, Math.max(0.8, (fh - 1.5) / 2.35)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = e.a[0] + (e.b[0] - e.a[0]) * t, z = e.a[1] + (e.b[1] - e.a[1]) * t; if (hide(x + e.nx * 0.5, z + e.nz * 0.5, y)) continue; (Math.abs(Math.sin(x * 12.9 + z * 78.2 + y * 37.7) * 437.5) % 1 < 0.14 ? lit : dark).push([x, y, z, e.h, [Math.min(1.15, g), g, 1], b, l]); } } }
    if (best) { const x = best.x, z = best.z; for (const L of [dark, lit]) for (let i = L.length - 1; i >= 0; i--) if (L[i][5] === b && !L[i][6] && Math.hypot(L[i][0] - x, L[i][2] - z) < 2.6) L.splice(i, 1); const q = Math.min(1, (H - 1) / 3.9); doors.push([x, 0.15, z, best.h, [q, q, 1]]); }
  }
  row(scene, win(PANE), dark, stone, 700, 90); row(scene, win(LIT), lit, stone, 700, 90); row(scene, door(), doors, stone, 500, 90);
}
const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
