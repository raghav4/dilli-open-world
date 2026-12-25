// Turns raw OpenStreetMap data into the compact world file the game loads.
// Usage: node pipeline/build_world.mjs
// World axes: x = east, z = south, y = up, in metres. Origin = middle of the Inner Circle.
import fs from 'fs';
import ClipperLib from 'clipper-lib';
import { fuelSites } from './fuel_sites.mjs';

const RAW = 'pipeline/raw/cp_osm.json', OUT = 'public/data/world.json';
const E = JSON.parse(fs.readFileSync(RAW)).elements;
const LAT0 = 28.63282, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110800;

// ---------- helpers ----------
let seed = 1947;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const r2 = v => Math.round(v * 100) / 100;
const flat = pts => pts.flatMap(p => [r2(p[0]), r2(p[1])]);
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
const centroid = r => { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; };
const inRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; } return c; };
const segDist = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((x - ax) * dx + (z - az) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const lineDist = (x, z, p) => { let d = 1e9; for (let i = 1; i < p.length; i++) d = Math.min(d, segDist(x, z, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1])); return d; };
const simplify = (p, tol) => { // Douglas-Peucker
  if (p.length < 3) return p; let m = 0, k = 0; const a = p[0], b = p[p.length - 1];
  for (let i = 1; i < p.length - 1; i++) { const d = segDist(p[i][0], p[i][1], a[0], a[1], b[0], b[1]); if (d > m) { m = d; k = i; } }
  return m > tol ? [...simplify(p.slice(0, k + 1), tol).slice(0, -1), ...simplify(p.slice(k), tol)] : [a, b];
};

// ---------- origin ----------
const innerWay = E.find(e => e.type === 'way' && e.tags?.name === 'Inner Circle' && e.nodes[0] === e.nodes.at(-1));
const lonC = (Math.min(...innerWay.geometry.map(g => g.lon)) + Math.max(...innerWay.geometry.map(g => g.lon))) / 2;
const latC = (Math.min(...innerWay.geometry.map(g => g.lat)) + Math.max(...innerWay.geometry.map(g => g.lat))) / 2;
const P = g => [(g.lon - lonC) * KX, -(g.lat - latC) * KZ];
const B = { x0: -1000, x1: 1000, z0: -890, z1: 1000 };
const inB = p => p[0] > B.x0 && p[0] < B.x1 && p[1] > B.z0 && p[1] < B.z1;

// ---------- roads ----------
const DRIVE = new Set(['secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'living_street']);
const DRAW = new Set([...DRIVE, 'service', 'pedestrian']);
const SPEED = { secondary: 13, secondary_link: 8, tertiary: 10, tertiary_link: 7, residential: 7, unclassified: 7, living_street: 5 };
const under = t => (+(t.layer || 0) < 0 && t.tunnel && t.tunnel !== 'building_passage') || t.location === 'underground' || t.indoor === 'yes';
function widthOf(t) {
  const h = t.highway, ow = t.oneway === 'yes', L = +t.lanes || 0;
  if (t.name === 'Inner Circle') return 12; if (t.name === 'Middle Circle') return 9.5; if (t.name === 'Outer Circle') return 14.5;
  if (h === 'secondary') return L ? Math.min(15, L * 3.3 + 0.8) : ow ? 10.5 : 14;
  if (h === 'tertiary') return L ? L * 3.3 + 0.8 : ow ? 8.5 : 10;
  if (h.endsWith('_link')) return 6; if (h === 'service') return 5; if (h === 'pedestrian') return 5; if (h === 'living_street') return 5.5;
  return 6.6;
}
const ways = [], use = new Map(); let bid = 0;
for (const e of E) {
  const t = e.tags || {};
  if (e.type !== 'way' || !DRAW.has(t.highway) || under(t) || t.area === 'yes') continue;
  let pts = e.geometry.map((g, i) => ({ p: P(g), id: e.nodes[i] }));
  if (t.oneway === '-1') pts.reverse();
  let cur = [];
  const flush = () => { if (cur.length > 1) ways.push({ pts: cur, t, w: widthOf(t), h: t.highway, ow: t.oneway === 'yes' || t.oneway === '-1' || t.junction === 'roundabout' }); cur = []; };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], prev = pts[i - 1];
    if (prev && inB(prev.p) !== inB(a.p)) { // clip at the world edge
      let lo = 0, hi = 1; const A = inB(prev.p); for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; const q = [prev.p[0] + (a.p[0] - prev.p[0]) * m, prev.p[1] + (a.p[1] - prev.p[1]) * m]; if (inB(q) === A) lo = m; else hi = m; }
      cur.push({ p: [prev.p[0] + (a.p[0] - prev.p[0]) * lo, prev.p[1] + (a.p[1] - prev.p[1]) * lo], id: 'b' + bid++ });
      if (A) flush();
    }
    if (inB(a.p)) cur.push(a);
  }
  flush();
}
// how many road arms meet at each node
const arms = new Map();
for (const w of ways) w.pts.forEach((q, i) => {
  if (DRIVE.has(w.h)) use.set(q.id, (use.get(q.id) || 0) + 1);
  const a = arms.get(q.id) || { n: 0, w: 0, p: q.p }; a.n += (i > 0) + (i < w.pts.length - 1); a.w = Math.max(a.w, w.w); arms.set(q.id, a);
});
const junctions = [...arms.values()].filter(a => a.n > 2).map(a => [r2(a.p[0]), r2(a.p[1]), r2(a.w / 2)]);

// spatial index of road segments
const G = 25, key = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G);
const segGrid = new Map();
for (const w of ways) for (let i = 1; i < w.pts.length; i++) {
  const a = w.pts[i - 1].p, b = w.pts[i].p, s = { a, b, w }, pad = 22;
  for (let x = Math.floor((Math.min(a[0], b[0]) - pad) / G); x <= Math.floor((Math.max(a[0], b[0]) + pad) / G); x++)
    for (let z = Math.floor((Math.min(a[1], b[1]) - pad) / G); z <= Math.floor((Math.max(a[1], b[1]) + pad) / G); z++) { const k = x + ',' + z; if (!segGrid.has(k)) segGrid.set(k, []); segGrid.get(k).push(s); }
}
function road(x, z, skip) { // nearest road edge: signed distance (negative = on asphalt)
  let d = 20, best = null; for (const s of segGrid.get(key(x, z)) || []) { if (s.w === skip) continue; const q = segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) - s.w.w / 2; if (q < d) { d = q; best = s; } } return { d, s: best };
}

// ---------- buildings ----------
function ringsOf(e) {
  if (e.type === 'way') return e.geometry?.length > 3 ? { outers: [e.geometry.map(P)], inners: [] } : null;
  if (e.type !== 'relation') return null;
  const join = role => { // stitch member ways into closed rings
    const segs = (e.members || []).filter(m => m.role === role && m.geometry).map(m => m.geometry.map(P)), out = [];
    while (segs.length) { let r = segs.shift(), go = true; while (go && Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) > 0.05) { go = false; for (let i = 0; i < segs.length; i++) { const s = segs[i], near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05; if (near(r.at(-1), s[0])) { r = r.concat(s.slice(1)); } else if (near(r.at(-1), s.at(-1))) { r = r.concat([...s].reverse().slice(1)); } else continue; segs.splice(i, 1); go = true; break; } } if (r.length > 3) out.push(r); }
    return out;
  };
  return { outers: join('outer'), inners: join('inner') };
}
const clean = (r, ccw) => { r = r.slice(); if (Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.05) r.pop(); const k = Math.floor(r.length / 2); r = [...simplify(r.slice(0, k + 1), 0.25).slice(0, -1), ...simplify([...r.slice(k), r[0]], 0.25).slice(0, -1)]; if ((area(r) > 0) !== ccw) r.reverse(); return r; };

const LV = { 'New Delhi Municipal Corporation (NDMC)': 20, 'Gopaldas Bhawan': 11, 'Kailash Building': 12, 'Vidyut Bhawan': 8, 'Chandralok Building': 9, 'The Park': 9, 'Indian Bank': 6, 'Janpath Bhawan': 6, 'Atmaram House': 13, 'Barakhamba Tower': 13 };
let list = [];
for (const e of E) {
  const t = e.tags || {}; const part = !!t['building:part'] && !t.building;
  if (!(t.building || part) || t.building === 'no' || t.building === 'construction') continue;
  if (+(t.layer || 0) < 0 || t.location === 'underground' || t.building === 'train_station' && +(t['building:levels'] || 0) === 0 || t['building:part'] === 'transportation' || /Yantra|Baoli/.test(t.name || '')) continue;
  const R = ringsOf(e); if (!R) continue;
  for (const o of R.outers) {
    const ring = clean(o, true), a = area(ring); if (ring.length < 3 || a < 8) continue; const c = centroid(ring); if (!inB(c)) continue;
    list.push({ ring, holes: R.inners.filter(h => inRing(h[0][0], h[0][1], o)).map(h => clean(h, false)).filter(h => h.length > 2 && -area(h) > 6), a, c, t, part, name: t.name });
  }
}
// The underground metro station and platforms sit under Central Park; nothing tall stands there.
list = list.filter(b => !(Math.hypot(...b.c) < 118));
// Simple 3D buildings: when parts cover an outline, the parts replace it.
const parts = list.filter(b => b.part);
for (const b of list) if (!b.part) { const mine = parts.filter(p => inRing(p.c[0], p.c[1], b.ring)); const s = mine.reduce((q, p) => q + p.a, 0); if (s > b.a * 0.6) { b.drop = true; mine.forEach(p => { p.name ||= b.name; p.parentT = b.t; }); } }
list = list.filter(b => !b.drop);

const bGrid = new Map();
for (const b of list) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of b.ring) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } for (let x = Math.floor((x0 - 6) / G); x <= Math.floor((x1 + 6) / G); x++) for (let z = Math.floor((z0 - 6) / G); z <= Math.floor((z1 + 6) / G); z++) { const k = x + ',' + z; if (!bGrid.has(k)) bGrid.set(k, []); bGrid.get(k).push(b); } }
const inBuilding = (x, z, skip) => { for (const b of bGrid.get(key(x, z)) || []) if (b !== skip && inRing(x, z, b.ring) && !b.holes.some(h => inRing(x, z, h))) return b; return null; };
const bDist = (x, z) => { let d = 6; for (const b of bGrid.get(key(x, z)) || []) { if (inRing(x, z, b.ring)) return -1; d = Math.min(d, lineDist(x, z, [...b.ring, b.ring[0]])); } return d; };

const middle = ways.filter(w => w.t.name === 'Middle Circle').map(w => w.pts.map(q => q.p));
const tall = ways.filter(w => /Barakhamba|Kasturba|Tolstoy|Sansad Marg/.test(w.t.name || '')).map(w => w.pts.map(q => q.p));
const near = (c, ls) => Math.min(1e9, ...ls.map(l => lineDist(c[0], c[1], l)));
const S = 1000, toC = r => r.map(p => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) })), fromC = r => r.map(p => [p.X / S, p.Y / S]);
const columns = [], buildings = [];
const ARCADE = 3.6;

for (const b of list) {
  const t = b.t, r = Math.hypot(...b.c), tag = +(t['building:levels'] || b.parentT?.['building:levels'] || 0), rr = rnd();
  const kind = t.building || t['building:part'];
  let style, lv = tag || LV[b.name] || 0, h = parseFloat(t.height) || 0;
  const minh = parseFloat(t.min_height) || (+(t['building:min_level'] || 0)) * 3.4;
  const ringZone = r > 118 && r < 312;
  // --- CP blocks: which outer edges face a public street and so get a colonnade?
  let ok = null;
  if (ringZone && !b.part && b.a > 260) {
    const n = b.ring.length; ok = new Array(n).fill(false);
    for (let i = 0; i < n; i++) {
      const p = b.ring[i], q = b.ring[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 2.5) continue;
      const nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      let good = Math.hypot(...m) < 190 || Math.hypot(...m) > 285;
      for (let d = 1.5; d <= 26; d += 1.5) { const x = m[0] + nx * d, z = m[1] + nz * d; if (inBuilding(x, z)) { good = false; break; } const R = road(x, z); if (R.d < 0) { const nm = R.s.w.t.name || ''; good = /Inner|Outer|Radial|Janpath|Marg|Barakhamba|Chelmsford/.test(nm) || (R.s.w.h === 'service' && Math.hypot(x, z) < 190); break; } }
      if (near(m, middle) < 12) good = false;
      ok[i] = good;
    }
    for (let i = 0; i < n; i++) { const p = b.ring[i], q = b.ring[(i + 1) % n]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.5) ok[i] = ok[(i + n - 1) % n] || ok[(i + 1) % n]; }
    if (!ok.some(Boolean)) ok = null;
  }
  if (ok) { style = 0; h = r < 215 ? 10.2 : 11.6; lv = 2; /* the real colonnaded blocks share one low cornice line */ }
  else if (/temple|mosque|church/.test(kind)) { style = 5; lv ||= 2; }
  else if (kind === 'roof' || kind === 'shed') { style = 6; lv = 1; h ||= 4.5; }
  else if (ringZone) { style = 3; lv ||= 2 + (rr * 2.4 | 0); }
  else if (!lv && b.a > 480 && r > 320 && near(b.c, tall) < 75) { lv = 8 + (rr * 9 | 0); style = rr > 0.55 ? 2 : 1; }
  else {
    lv ||= b.a < 140 ? 1 + (rr * 2.5 | 0) : b.a < 500 ? 2 + (rr * 2.6 | 0) : 3 + (rr * 3 | 0);
    style = lv > 9 ? (rr > 0.5 ? 2 : 1) : /house|residential|apartments/.test(kind) || b.a < 420 ? 3 : /office|commercial|public/.test(kind) || b.a > 1200 ? (rr > 0.45 ? 1 : 4) : rr > 0.5 ? 3 : 4;
  }
  if (b.name === 'Jeevan Bharti') style = 11; // 11 = modelled by hand in src/world/icons.js
  if (b.name === 'Statesman House') { if (h && h < 10) style = 4; else { style = 11; h *= 1.2; } }
  if (Math.hypot(b.c[0] + 268, b.c[1] - 254) < 6 && b.a > 3000) { b.name = 'Regal Building'; style = 0; h = 12.6; } // the map leaves this block unnamed
  if (b.a < 70 && !tag && !h && style === 3) lv = 1;
  if (!h) h = lv * (style === 2 ? 3.7 : style === 1 ? 3.5 : 3.2) + 0.8;
  const o = { p: flat(b.ring), h: r2(Math.max(h, minh + 2.5)), s: style, v: Math.round(rr * 1000) / 1000 };
  if (b.holes.length) o.o = b.holes.map(flat); if (minh) o.m = r2(minh); if (b.name) o.n = b.name;
  if (ok) {
    const n = b.ring.length, chains = []; let start = ok.findIndex((v, i) => v && !ok[(i + n - 1) % n]);
    if (start < 0) chains.push([...b.ring, b.ring[0]]);
    else for (let k = 0, c = null; k <= n; k++) { const i = (start + k) % n; if (k < n && ok[i]) { c ||= [b.ring[i]]; c.push(b.ring[(i + 1) % n]); } else if (c) { chains.push(c); c = null; } }
    const co = new ClipperLib.ClipperOffset(3, 0.25); chains.forEach(c => co.AddPath(toC(c), ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etOpenButt)); const buf = new ClipperLib.Paths(); co.Execute(buf, ARCADE * S);
    const cl = new ClipperLib.Clipper(), sol = new ClipperLib.PolyTree();
    cl.AddPath(toC(b.ring), ClipperLib.PolyType.ptSubject, true); b.holes.forEach(q => cl.AddPath(toC(q), ClipperLib.PolyType.ptSubject, true)); cl.AddPaths(buf, ClipperLib.PolyType.ptClip, true);
    cl.Execute(ClipperLib.ClipType.ctDifference, sol, ClipperLib.PolyFillType.pftEvenOdd, ClipperLib.PolyFillType.pftNonZero);
    o.g = ClipperLib.JS.PolyTreeToExPolygons(sol).map(x => ({ o: clean(fromC(x.outer), true), i: x.holes.map(q => clean(fromC(q), false)) })).filter(x => x.o.length > 2 && area(x.o) > 10).map(x => ({ p: flat(x.o), ...(x.i.length ? { o: x.i.filter(q => q.length > 2).map(flat) } : {}) }));
    o.c = chains.map(flat);
    for (const c of chains) { // columns, set just inside the edge
      let carry = 0.5; for (let i = 1; i < c.length; i++) { const a = c[i - 1], q = c[i], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < 0.05) continue; const ux = (q[0] - a[0]) / L, uz = (q[1] - a[1]) / L; let s = carry; for (; s < L; s += 3.7) { const x = a[0] + ux * s - uz * 0.42, z = a[1] + uz * s + ux * 0.42; if (!columns.some(k => Math.hypot(k[0] - x, k[1] - z) < 1.5)) columns.push([r2(x), r2(z)]); } carry = s - L; }
    }
  }
  buildings.push(o);
}

// ---------- traffic graph ----------
const nodes = [], nid = new Map(), edges = [];
const N = q => { if (!nid.has(q.id)) { nid.set(q.id, nodes.length); nodes.push([r2(q.p[0]), r2(q.p[1])]); } return nid.get(q.id); };
for (const w of ways) if (DRIVE.has(w.h)) {
  let st = 0; for (let i = 1; i < w.pts.length; i++) if (i === w.pts.length - 1 || use.get(w.pts[i].id) > 1) {
    const seg = w.pts.slice(st, i + 1); let len = 0; for (let k = 1; k < seg.length; k++) len += Math.hypot(seg[k].p[0] - seg[k - 1].p[0], seg[k].p[1] - seg[k - 1].p[1]);
    if (len > 0.5) edges.push({ a: N(seg[0]), b: N(seg.at(-1)), p: flat(seg.map(q => q.p)), w: w.w, l: Math.max(1, w.t.name === 'Middle Circle' ? 1 : Math.floor(w.w / (w.ow ? 3.2 : 6.4))), ow: w.ow ? 1 : 0, v: SPEED[w.h], n: w.t.name || '' }); st = i;
  }
}

// ---------- parks, water, paths ----------
const parks = []; const parkRings = [];
for (const e of E) { const t = e.tags || {}; const k = t.leisure === 'park' || t.leisure === 'garden' || t.landuse === 'grass' ? 'g' : t.leisure === 'pitch' ? 'p' : t.leisure === 'swimming_pool' || t.natural === 'water' ? 'w' : null; if (!k || e.type !== 'way') continue; const ring = clean(e.geometry.map(P), true); if (ring.length < 3) continue; if (!inB(centroid(ring))) continue; parks.push({ k, p: flat(ring), n: t.name }); if (k === 'g') parkRings.push(ring); }
const paths = E.filter(e => e.type === 'way' && ['footway', 'path', 'pedestrian'].includes(e.tags?.highway) && !under(e.tags) && !e.tags.tunnel && e.tags.footway !== 'crossing').map(e => e.geometry.map(P)).filter(p => inB(p[0]) && parkRings.some(r => p.some(q => inRing(q[0], q[1], r)))).map(flat);
const inPark = (x, z) => parkRings.some(r => inRing(x, z, r));

// ---------- street furniture ----------
const free = (x, z, m = 1) => road(x, z).d > m && bDist(x, z) > m;
const trees = [], lamps = [], parked = [], far = (arr, x, z, d) => !arr.some(q => Math.abs(q[0] - x) < d && Math.abs(q[1] - z) < d);
for (const e of E) if (e.type === 'node' && e.tags?.natural === 'tree') { const p = P(e); if (inB(p) && free(...p, 0.8)) trees.push([r2(p[0]), r2(p[1]), r2(0.8 + rnd() * 0.5)]); }
for (const w of ways) {
  const main = /secondary|tertiary/.test(w.h), res = /residential|unclassified|living/.test(w.h);
  let s = 4 + rnd() * 8, sl = 6, sp = 6; const pts = w.pts.map(q => q.p);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, ang = Math.atan2(ux, uz);
    if (main || res) for (; s < L; s += 9 + rnd() * 9) for (const side of [-1, 1]) { const o = side * (w.w / 2 + 2 + rnd() * 1.4), x = a[0] + ux * s - uz * o, z = a[1] + uz * s + ux * o; const r = Math.hypot(x, z); if (rnd() < (r < 175 ? 0.2 : r < 330 ? 0.4 : 0.8) && free(x, z, 1.5) && far(trees, x, z, 5)) trees.push([r2(x), r2(z), r2(0.75 + rnd() * 0.7)]); }
    if (main || res) for (; sl < L; sl += main ? 27 : 38) for (const side of w.w > 11 || !main ? [1] : [-1, 1]) { const o = side * (w.w / 2 + 0.8), x = a[0] + ux * sl - uz * o, z = a[1] + uz * sl + ux * o; if (free(x, z, 0.5) && far(lamps, x, z, 12)) lamps.push([r2(x), r2(z), r2(Math.atan2(uz * side, -ux * side))]); }
    const park = w.h === 'service' || w.t.name === 'Middle Circle' || (w.h === 'residential' && !w.ow);
    if (park) for (; sp < L; sp += 5.6) { const right = w.t.name === 'Middle Circle' ? 1 : rnd() < 0.5 ? 1 : -1, o = right * (w.w / 2 + (w.h === 'service' ? 1.15 : w.t.name === 'Middle Circle' ? -1.1 : 0.9)), x = a[0] + ux * sp - uz * o, z = a[1] + uz * sp + ux * o; const j = junctions.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 5); if (!j && rnd() < (Math.hypot(x, z) < 330 ? 0.62 : 0.28) && bDist(x, z) > 1.3 && road(x, z, w).d > 1.4 && !inPark(x, z) && far(parked, x, z, 4.4) && far(trees, x, z, 1.8) && far(lamps, x, z, 1.8)) parked.push([r2(x), r2(z), r2(ang)]); }
    s -= L; sl -= L; sp -= L; s = Math.max(s, 0.1); sl = Math.max(sl, 0.1); sp = Math.max(sp, 0.1);
  }
}
for (const r of parkRings) { const A = area(r); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of r) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } const central = Math.hypot(...centroid(r)) < 60; for (let k = 0; k < A / (central ? 330 : 190); k++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!inRing(x, z, r) || !free(x, z, 1.5) || !far(trees, x, z, 6)) continue; if (central && Math.hypot(x, z) < 62) continue; if (paths.some(p => { for (let i = 2; i < p.length; i += 2) if (segDist(x, z, p[i - 2], p[i - 1], p[i], p[i + 1]) < 2.4) return true; })) continue; trees.push([r2(x), r2(z), r2(0.7 + rnd() * 0.6)]); } }

const nodeOf = f => E.filter(e => e.type === 'node' && f(e.tags || {})).map(e => ({ p: P(e), t: e.tags, id: e.id })).filter(q => inB(q.p));
const headingAt = p => { const R = road(...p); if (!R.s) return 0; return r2(Math.atan2(R.s.b[0] - R.s.a[0], R.s.b[1] - R.s.a[1])); };
const widthAt = p => road(...p).s?.w.w || 8;
const metro = nodeOf(t => t.railway === 'subway_entrance').map(q => { const R = road(...q.p); let a = 0; if (R.s) { const vx = R.s.b[0] - R.s.a[0], vz = R.s.b[1] - R.s.a[1]; a = Math.atan2(vx, vz); } return [r2(q.p[0]), r2(q.p[1]), r2(a), q.t.ref || q.t.name || '']; });
const crossings = nodeOf(t => t.highway === 'crossing').filter(q => road(...q.p).d < 0 && road(...q.p).s.w.w > 6).map(q => [r2(q.p[0]), r2(q.p[1]), headingAt(q.p), r2(widthAt(q.p))]);
const signals = nodeOf(t => t.highway === 'traffic_signals').filter(q => road(...q.p).d < 0).map(q => [r2(q.p[0]), r2(q.p[1]), headingAt(q.p), r2(widthAt(q.p))]);
const stops = nodeOf(t => t.highway === 'bus_stop').filter(q => bDist(...q.p) > 1.5).map(q => [r2(q.p[0]), r2(q.p[1]), headingAt(q.p), q.t.name || '']);
const rails = E.filter(e => e.type === 'way' && e.tags?.railway === 'rail' && !under(e.tags)).map(e => e.geometry.map(P).filter(inB)).filter(p => p.length > 1).map(flat);
const platforms = E.filter(e => e.type === 'way' && e.tags?.railway === 'platform' && !under(e.tags) && e.geometry).map(e => e.geometry.map(P).map(p => [p[0], Math.max(p[1], B.z0 + 3)])).filter(p => p.some(q => q[1] > B.z0 + 12) && p.every(q => q[0] > B.x0 && q[0] < B.x1)).map(p => flat(clean(p, true)));
const spot = (re, o = {}) => { const e = E.find(e => re.test(e.tags?.name || '') && (!o.way || e.type === 'way')); if (!e) return null; const c = e.type === 'node' ? P(e) : centroid((e.geometry || e.members.find(m => m.geometry).geometry).map(P)); return [r2(c[0]), r2(c[1])]; };
const yantra = E.filter(e => e.type === 'way' && /Yantra/.test(e.tags?.name || '')).map(e => ({ n: e.tags.name, p: flat(clean(e.geometry.map(P), true)) }));
const places = { baoli: spot(/^Agrasen ki Baoli/, { way: 1 }), bangla: spot(/Gurudwara Bangla Sahib/), jantar: spot(/^Jantar Mantar$/, { way: 1 }), hanuman: spot(/Hanuman (Mandir|Temple)/i), police: spot(/Police Station Connaught Place/), statesman: [279, 268], lic: spot(/^Jeevan Bharti/), imperial: spot(/^Imperial Hotel/), charkha: spot(/^National Charkha Museum/), minto: spot(/^Minto Bridge/), lalit: spot(/^The Lalit/), regal: [-217, 250], palika: [-96, 250], handloom: spot(/^Handloom Haat/), ndmc: spot(/^New Delhi Municipal Corporation \(NDMC\)/) };

const world = {
  credit: '© OpenStreetMap contributors (ODbL)', bounds: B,
  buildings, columns, roads: ways.map(w => ({ p: flat(w.pts.map(q => q.p)), w: w.w, h: w.h, n: w.t.name || '', ow: w.ow ? 1 : 0, l: Math.max(1, Math.floor(w.w / 3.2)) })),
  junctions, nodes, edges, parks, paths, trees, lamps, parked, metro, crossings, signals, stops, rails, platforms, yantra, places,
};
// petrol pumps: h faces the road, w runs along it, d is the depth of the forecourt
const pumps = E.filter(e => e.tags?.amenity === 'fuel').map(e => ({ c: e.type === 'node' ? P(e) : centroid(e.geometry.slice(0, -1).map(P)), b: /indian/i.test(e.tags.brand) ? 'iocl' : /hindustan/i.test(e.tags.brand) ? 'hpcl' : 'bpcl', n: e.tags.name })).filter(f => inB(f.c)).sort((a, b) => (b.b === 'iocl') - (a.b === 'iocl'));
world.fuel = fuelSites(pumps, world);
fs.mkdirSync('public/data', { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(world));
const by = {}; buildings.forEach(b => by[b.s] = (by[b.s] || 0) + 1);
console.log('world.json', (fs.statSync(OUT).size / 1024 | 0) + ' KB');
console.log({ buildings: buildings.length, styles: by, arcaded: buildings.filter(b => b.g).length, columns: columns.length, roads: ways.length, nodes: nodes.length, edges: edges.length, junctions: junctions.length, trees: trees.length, lamps: lamps.length, parked: parked.length, metro: metro.length, crossings: crossings.length, signals: signals.length, stops: stops.length, paths: paths.length, parks: parks.length, rails: rails.length });
console.log(places);
console.table(world.fuel);
