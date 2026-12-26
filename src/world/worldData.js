// Loads world.json, bakes the ground data map and answers spatial questions.
import * as THREE from 'three';
import { Grid, clamp, dist2 } from '../core/util.js';
import { MAP_SIZE, MAP_Z, U } from './shared.js';
import { planYards } from './yards.js';
import { planSites } from './sites.js';
import { planNazar } from './nazar.js';
import { Worship } from './worship.js';
import { Government } from './security.js';
import { planRailway } from './railway.js';
import { planPumps } from './pumps.js';
import { planShrines } from './shrines.js';

const N = 4096, RES = MAP_SIZE / N, HALF = MAP_SIZE / 2, HZ = HALF - MAP_Z, SD = 8; // signed distances are kept to +-8 m
export const KERB = 0.15;
export const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((x - ax) * dx + (z - az) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - ax - t * dx, z - az - t * dz); };
export const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

export class World {
  constructor(d) {
    Object.assign(this, d);
    this.walls = new Grid(12); this.posts = new Grid(12); this.bgrid = new Grid(40); this.sgrid = new Grid(40);
    for (const r of this.roads) for (let i = 2; i < r.p.length; i += 2) this.sgrid.add({ r, a: r.p[i - 2], b: r.p[i - 1], c: r.p[i], d: r.p[i + 1] }, Math.min(r.p[i - 2], r.p[i]), Math.min(r.p[i - 1], r.p[i + 1]), Math.max(r.p[i - 2], r.p[i]), Math.max(r.p[i - 1], r.p[i + 1]));
    planSites(this); this.holy = new Worship(this); planShrines(this); this.gov = new Government(this); planRailway(this); this.bake();
    this.parked = this.parked.filter(q => !this.holy.within(q[0], q[1], 4.5, true) && !this.gov.onLine(q[0], q[1], 3.2)); this.trees = this.trees.filter(q => !this.bare(q[0], q[1]) && !this.holy.list.some(e => e.own && this.holy.sd(e, q[0], q[1]) < 1) && !this.gov.onLine(q[0], q[1], 1.1)); planNazar(this);
  }
  // distance to the edge of the nearest footpath outside the parks, negative on it
  walkD(x, z) { if (!this.wgrid) { this.wgrid = new Grid(24); for (const q of this.walks) for (let i = 2; i < q.p.length; i += 2) this.wgrid.add([q.p[i - 2], q.p[i - 1], q.p[i], q.p[i + 1], q.w / 2], Math.min(q.p[i - 2], q.p[i]) - 6, Math.min(q.p[i - 1], q.p[i + 1]) - 6, Math.max(q.p[i - 2], q.p[i]) + 6, Math.max(q.p[i - 1], q.p[i + 1]) + 6); } let d = 6; this.wgrid.near(x, z, 0, s => { d = Math.min(d, segD(x, z, s[0], s[1], s[2], s[3]) - s[4]); }); return d; }
  static async load(url) { return new World(await (await fetch(url)).json()); }
  addWall(ax, az, bx, bz, h, ped, top = h, lo = -99) { const w = { ax, az, bx, bz, h, ped, top, lo }; this.walls.add(w, // lo: walls that only start overhead
      // ped: only the player may pass; top: height to climb
      Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)); return w; }
  addPost(x, z, r, h = 5, o = null) { const q = { x, z, r, h, o }; this.posts.add(q, x - r, z - r, x + r, z + r); return q; }
  addBoxWalls(x, z, hw, hd, ang, h) { const c = Math.cos(ang), s = Math.sin(ang), P = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]); return P.map((p, i) => this.addWall(...p, ...P[(i + 1) % 4], h)); }

  bake() {
    const road = new Float32Array(N * N).fill(SD), grass = new Float32Array(N * N).fill(SD), bld = new Float32Array(N * N).fill(10), lamp = new Float32Array(N * N);
    const line = (arr, ax, az, bx, bz, w, reach) => { const R = w + reach, x0 = clamp(Math.floor((Math.min(ax, bx) - R + HALF) / RES), 0, N - 1), x1 = clamp(Math.ceil((Math.max(ax, bx) + R + HALF) / RES), 0, N - 1), z0 = clamp(Math.floor((Math.min(az, bz) - R + HZ) / RES), 0, N - 1), z1 = clamp(Math.ceil((Math.max(az, bz) + R + HZ) / RES), 0, N - 1); const dx = bx - ax, dz = bz - az, l = 1 / (dx * dx + dz * dz || 1); for (let j = z0; j <= z1; j++) { const z = (j + 0.5) * RES - HZ - az; for (let i = x0, k = j * N + x0; i <= x1; i++, k++) { const x = (i + 0.5) * RES - HALF - ax; let t = (x * dx + z * dz) * l; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - t * dx, ez = z - t * dz, q = Math.sqrt(ex * ex + ez * ez) - w; if (q < arr[k]) arr[k] = q; } } };
    const inside = new Uint8Array(N * N);
    const fill = (rings, v) => { let z0 = 1e9, z1 = -1e9; for (const p of rings) for (let i = 1; i < p.length; i += 2) { z0 = Math.min(z0, p[i]); z1 = Math.max(z1, p[i]); } for (let j = clamp(Math.floor((z0 + HZ) / RES), 0, N - 1); j <= clamp(Math.ceil((z1 + HZ) / RES), 0, N - 1); j++) { const z = (j + 0.5) * RES - HZ, xs = []; for (const p of rings) for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) if ((p[i + 1] > z) !== (p[k + 1] > z)) xs.push((p[k] - p[i]) * (z - p[i + 1]) / (p[k + 1] - p[i + 1]) + p[i]); xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let i = clamp(Math.ceil((xs[q] + HALF) / RES - 0.5), 0, N - 1); i <= clamp(Math.floor((xs[q + 1] + HALF) / RES - 0.5), 0, N - 1); i++) inside[j * N + i] |= v; } };
    for (const r of this.roads) for (let i = 2; i < r.p.length; i += 2) line(road, r.p[i - 2], r.p[i - 1], r.p[i], r.p[i + 1], r.w / 2, SD);
    planPumps(this, { road, grass, lamp, N, RES, HALF, HZ });
    for (const p of this.parks) if (p.k !== 'w') { fill([p.p], 1); for (let i = 0, j = p.p.length - 2; i < p.p.length; j = i, i += 2) line(grass, p.p[j], p.p[j + 1], p.p[i], p.p[i + 1], 0, SD); }
    const path = new Float32Array(N * N).fill(SD); for (const p of this.paths) for (let i = 2; i < p.length; i += 2) line(path, p[i - 2], p[i - 1], p[i], p[i + 1], 1.3, 3);
    for (const b of this.buildings) if (b.s !== 6 && !b.m) for (const g of b.g || [b]) { fill([g.p, ...(g.o || [])], 2); for (const r of [g.p, ...(g.o || [])]) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) line(bld, r[j], r[j + 1], r[i], r[i + 1], 0, 5); }
    for (const p of this.parks) if (p.k === 'w') { fill([p.p], 6); for (let i = 0, j = p.p.length - 2; i < p.p.length; j = i, i += 2) line(bld, p.p[j], p.p[j + 1], p.p[i], p.p[i + 1], 0, 5); }
    const walk = new Float32Array(N * N).fill(SD); for (const q of this.walks) for (let i = 2; i < q.p.length; i += 2) line(walk, q.p[i - 2], q.p[i - 1], q.p[i], q.p[i + 1], q.w / 2, 4);
    planYards(this, { road, grass, bld, inside, walk, N, RES, HALF, HZ });
    for (const l of this.lamps) { const R = 27, lx = l[0] + Math.sin(l[2]) * 2, lz = l[1] + Math.cos(l[2]) * 2, i0 = Math.floor((lx - R + HALF) / RES), i1 = Math.ceil((lx + R + HALF) / RES), j0 = Math.floor((lz - R + HZ) / RES), j1 = Math.ceil((lz + R + HZ) / RES); for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) { const x = (i + 0.5) * RES - HALF - lx, z = (j + 0.5) * RES - HZ - lz, d2 = x * x + z * z; if (d2 < R * R) { const f = 1 - d2 / (R * R); lamp[j * N + i] += f * f * 0.8; } } }
    // light spilling out of the arcade shops
    const shop = new Float32Array(N * N).fill(9); for (const b of this.buildings) if (b.g) for (const g of b.g) for (let i = 0, j = g.p.length - 2; i < g.p.length; j = i, i += 2) line(shop, g.p[j], g.p[j + 1], g.p[i], g.p[i + 1], 0, 9);
    for (let i = 0; i < N * N; i++) if (shop[i] < 9) { const f = 1 - shop[i] / 9; lamp[i] += f * f * 0.75; }
    for (const q of this.paved) { const R = q.length > 3 ? Math.max(q[2], q[3]) : q[2]; for (let j = Math.floor((q[1] - R + HZ) / RES); j <= Math.ceil((q[1] + R + HZ) / RES); j++) for (let i = Math.floor((q[0] - R + HALF) / RES); i <= Math.ceil((q[0] + R + HALF) / RES); i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const dx = Math.abs((i + 0.5) * RES - HALF - q[0]), dz = Math.abs((j + 0.5) * RES - HZ - q[1]), d = q.length > 3 ? Math.max(dx - q[2], dz - q[3]) : Math.hypot(dx, dz) - q[2]; if (d < path[j * N + i]) path[j * N + i] = Math.max(-SD, d); } }
    const px = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) { let g = inside[i] & 1 ? -grass[i] : grass[i]; g = Math.max(g, -path[i]); px[i * 4] = clamp(128 + road[i] * 15.8, 0, 255); px[i * 4 + 1] = clamp(128 + g * 15.8, 0, 255); px[i * 4 + 2] = inside[i] & 2 ? 0 : clamp(bld[i] * 25, 0, 255); px[i * 4 + 3] = Math.sqrt(Math.min(1, lamp[i])) * 255; }
    const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; this.px = px; U.uMap.value = t;
  }
  // take a street light's pool of light off the ground, or put it back
  relight(l, k) { const R = 27, lx = l[0] + Math.sin(l[2]) * 2, lz = l[1] + Math.cos(l[2]) * 2, n = Math.ceil(2 * R / RES), i0 = clamp(Math.floor((lx - R + HALF) / RES), 0, N - n), j0 = clamp(Math.floor((lz - R + HZ) / RES), 0, N - n), p = this.px; for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) { const x = (i + 0.5) * RES - HALF - lx, z = (j + 0.5) * RES - HZ - lz, d2 = x * x + z * z; if (d2 > R * R) continue; const f = 1 - d2 / (R * R), q = (j * N + i) * 4 + 3, a = p[q] / 255; p[q] = Math.sqrt(clamp(a * a + k * f * f * 0.8)) * 255; } (this.dirty ||= []).push([i0, j0, n]); }
  // send the changed squares of the ground map to the graphics card
  flush(renderer) { const D = this.dirty; if (!D?.length) return; const t = U.uMap.value; for (const [i0, j0, n] of D) { const a = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) a.set(this.px.subarray(((j0 + j) * N + i0) * 4, ((j0 + j) * N + i0 + n) * 4), j * n * 4); const s = new THREE.DataTexture(a, n, n, THREE.RGBAFormat); s.needsUpdate = true; renderer.copyTextureToTexture(s, t, null, new THREE.Vector2(i0, j0)); s.dispose(); } D.length = 0; }
  // no lawn where a thing stands: test(x, z) says where, inside R of the point. Before the first frame only
  mow(test, x, z, R) { const p = this.px; for (let j = Math.max(0, Math.floor((z - R + HZ) / RES)); j <= Math.min(N - 1, (z + R + HZ) / RES); j++) for (let i = Math.max(0, Math.floor((x - R + HALF) / RES)); i <= Math.min(N - 1, (x + R + HALF) / RES); i++) if (test((i + 0.5) * RES - HALF, (j + 0.5) * RES - HZ)) { const k = (j * N + i) * 4 + 1; p[k] = Math.max(p[k], 144); } U.uMap.value.needsUpdate = true; }
  sample(ch, x, z) { const fx = (x + HALF) / RES - 0.5, fz = (z + HZ) / RES - 0.5, i = Math.floor(fx), j = Math.floor(fz); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 255; const u = fx - i, v = fz - j, k = (j * N + i) * 4 + ch, p = this.px; return (p[k] * (1 - u) + p[k + 4] * u) * (1 - v) + (p[k + N * 4] * (1 - u) + p[k + N * 4 + 4] * u) * v; }
  roadSD(x, z) { return (this.sample(0, x, z) - 128) / 15.8; }   // metres to the asphalt edge, negative on the road
  grassSD(x, z) { return (this.sample(1, x, z) - 128) / 15.8; }
  buildSD(x, z) { return this.sample(2, x, z) / 25; }
  // Floors other than the street. f(x, z) gives the height or null. pit: replaces the ground; otherwise it is stepped up on to when low enough
  addFloor(x0, z0, x1, z1, f, pit = false) { (this.floorG ||= new Grid(12)).add({ x0, z0, x1, z1, f, pit }, x0, z0, x1, z1); }
  groundY(x, z, y = 0) {
    let g = this.street0(x, z, y); if (!this.floorG) return g; let up = -99; this.floorG.near(x, z, 0, q => { if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) return; const h = q.f(x, z); if (h === null) return; if (q.pit) g = h; else if (h < y + 0.62 && h > up) up = h; }); return Math.max(g, up);
  }
  street0(x, z, y) { const g = this.roadSD(x, z) > 0 ? KERB : 0; if (!this.railD) return g; const d = this.railD(x, z); if (d > 3.5) return g; const h = this.railH(x, z) + 0.34, t = h - (d < 2.75 ? 0 : (d - 2.75) / 0.75 * (h - g)); return t > g && t < y + 0.62 ? t : g; }
  roadGrad(x, z, o) { const e = 1; o.x = this.roadSD(x + e, z) - this.roadSD(x - e, z); o.z = this.roadSD(x, z + e) - this.roadSD(x, z - e); const l = Math.hypot(o.x, o.z) || 1; o.x /= l; o.z /= l; return o; }
  // Nearest named street, for the HUD
  street(x, z) { let best = null, d = 14; this.sgrid.near(x, z, 16, s => { if (!s.r.n) return; const q = segD(x, z, s.a, s.b, s.c, s.d) - s.r.w / 2; if (q < d) { d = q; best = s.r.n; } }); return best; }
  // Pushes a circle out of walls and posts. Returns true on contact; o.nx,o.nz is the last contact normal.
  collide(p, r, y = 0, o = {}) {
    let hit = false;
    for (let it = 0; it < 2; it++) {
      this.walls.near(p.x, p.z, r, w => { if (y > w.h || y + 1.7 < w.lo || w.ped && p.isPlayer) return; const dx = w.bx - w.ax, dz = w.bz - w.az, l = dx * dx + dz * dz; let t = l ? ((p.x - w.ax) * dx + (p.z - w.az) * dz) / l : 0; t = clamp(t); const ex = p.x - w.ax - t * dx, ez = p.z - w.az - t * dz, d = Math.hypot(ex, ez); if (d < r && d > 1e-5) { o.nx = ex / d; o.nz = ez / d; p.x += o.nx * (r - d); p.z += o.nz * (r - d); hit = true; o.wall = w; } });
      this.posts.near(p.x, p.z, r, q => { if (y > q.h) return; const ex = p.x - q.x, ez = p.z - q.z, d = Math.hypot(ex, ez), R = r + q.r; if (d < R && d > 1e-5) { o.nx = ex / d; o.nz = ez / d; p.x += o.nx * (R - d); p.z += o.nz * (R - d); hit = true; o.post = q; } });
    }
    const B = this.bounds, m = r + 2; if (p.x < B.x0 + m) { p.x = B.x0 + m; o.nx = 1; o.nz = 0; hit = o.edge = true; } if (p.x > B.x1 - m) { p.x = B.x1 - m; o.nx = -1; o.nz = 0; hit = o.edge = true; } if (p.z < B.z0 + m) { p.z = B.z0 + m; o.nx = 0; o.nz = 1; hit = o.edge = true; } if (p.z > B.z1 - m) { p.z = B.z1 - m; o.nx = 0; o.nz = -1; hit = o.edge = true; }
    if (this.gov.push(p, r, o.car, o)) hit = true;
    if (this.holy.push(p, r, o.car, o)) hit = true; // last, so nothing can overrule it
    return hit;
  }
  // First wall hit by a level ray; returns distance or max. y is the ray height at the start, dy its slope.
  ray(x, z, dx, dz, max, y = 1.5, dy = 0) {
    let best = max; const seen = new Set(), step = 10;
    for (let s = 0; s <= max + step; s += step) { const cx = x + dx * Math.min(s, max), cz = z + dz * Math.min(s, max); this.walls.near(cx, cz, step * 0.6, w => { if (w.ped || seen.has(w)) return; seen.add(w); const ex = w.bx - w.ax, ez = w.bz - w.az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return; const t = ((w.ax - x) * ez - (w.az - z) * ex) / den, u = ((w.ax - x) * dz - (w.az - z) * dx) / den; if (t > 0 && t < best && u >= 0 && u <= 1 && y + dy * t < w.h && y + dy * t > w.lo) best = t; }); if (best < s) break; }
    return best;
  }
  // Something low enough to climb, straight ahead: where it is, how high, and where you land
  climb(p, h, y = 0, max = 2.35) {
    if (this.holy.peace(p.x, p.z)) return null; const s = Math.sin(h), c = Math.cos(h), hits = []; this.walls.near(p.x + s, p.z + c, 2.2, w => { if (w.ped && p.isPlayer) return; const dx = w.bx - w.ax, dz = w.bz - w.az, D = s * dz - c * dx; if (Math.abs(D) < 1e-5) return; const ex = w.ax - p.x, ez = w.az - p.z, t = (ex * dz - ez * dx) / D, u = (ex * c - ez * s) / D; if (t > -0.05 && t < 3 && u > -0.05 && u < 1.05) hits.push([t, w.top, w.h]); }); if (!hits.length) return null; hits.sort((a, b) => a[0] - b[0]); if (hits[0][0] > 0.95) return null; let top = 0;
    for (let d = hits[0][0] + 0.45; d < 3; d += 0.15) { const q = { x: p.x + s * d, z: p.z + c * d }; top = 0; for (const e of hits) if (e[0] < d) top = Math.max(top, e[1]); if (top - Math.min(0, y) > max || top - y < 0.3) return null; if (this.buildSD(q.x, q.z) < 0.38) return null; const x = q.x, z = q.z; if (!this.collide(q, 0.34, 0.2) || Math.hypot(q.x - x, q.z - z) < 0.03) return { x, z, top, d, at: hits[0][0] }; } return null;
  }
  sees(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az); return d < 0.5 || this.ray(ax, az, (bx - ax) / d, (bz - az) / d, d) >= d - 0.01; }
  nearestNode(x, z) { let b = 0, bd = 1e18; for (let i = 0; i < this.nodes.length; i++) { const d = dist2(x, z, ...this.nodes[i]); if (d < bd) { bd = d; b = i; } } return b; }
}
