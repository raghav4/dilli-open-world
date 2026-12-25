// Pieces that big stone buildings share: mouldings that run round an outline, roofs, rows of identical window bays,
// little domed kiosks. Used by capital.js and raisina.js.
import * as THREE from 'three';
import { Kit, instanced } from '../core/kit.js';
import { CAP, dome, masonry, range } from './masonry.js';
import { lod } from '../core/lod.js';

export const HP = Math.PI / 2, TAU = Math.PI * 2;
// frame at x, y, z whose front (+z) looks along h
export const F = (h, x = 0, y = 0, z = 0) => new THREE.Matrix4().makeRotationY(h).setPosition(x, y, z);
// frame standing `out` metres in front of the point, along its own heading
export const front = (h, out, x = 0, y = 0, z = 0) => F(h, x + Math.sin(h) * out, y, z + Math.cos(h) * out);
// map outline (flat list) as points, turned so that the outside is always on the same hand. hole: the outside is the court
export function ringOf(p, hole = false) { const q = []; let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { q.push([p[i], p[i + 1]]); a += p[j] * p[i + 1] - p[i] * p[j + 1]; } if ((a > 0) === hole) q.reverse(); return q; }
export const boxRing = (hw, hd) => [[hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]];
export const edges = R => R.map((a, i) => { const b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1e-6, nx = dz / L, nz = -dx / L; return { a, b, L, nx, nz, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, h: Math.atan2(nx, nz) }; });
// run a moulding (list of [outwards, height]) round an outline, mitred at the corners. o: look, or a function of the profile step
export function sweep(k, R, prof, o, mat) {
  const n = R.length, E = edges(R), M = R.map((_, i) => { const p = E[(i + n - 1) % n], q = E[i], s = 1 / Math.max(0.4, 1 + p.nx * q.nx + p.nz * q.nz); return [(p.nx + q.nx) * s, (p.nz + q.nz) * s]; });
  for (let i = 0; i < n; i++) { if (E[i].L < 0.02) continue; const j = (i + 1) % n, P = (v, q) => [R[v][0] + M[v][0] * q[0], q[1], R[v][1] + M[v][1] * q[0]]; for (let s = 1; s < prof.length; s++) { const look = typeof o === 'function' ? o(s - 1) : o; if (look) k.quadPts(P(j, prof[s - 1]), P(i, prof[s - 1]), P(i, prof[s]), P(j, prof[s]), mat ? { ...look, mat } : look); } }
  return k;
}
export function roof(k, R, holes, y, o, mat) { const v = q => new THREE.Vector2(q[0], -q[1]), s = new THREE.Shape(R.map(v)); s.holes = holes.map(h => new THREE.Path(h.map(v))); return k.add(new THREE.ShapeGeometry(s).rotateX(-HP), { ...o, at: [0, y, 0], ...(mat && { mat }) }); }
// where identical bays of width w fit along the edges: [x, y, z, heading, [stretch, 1, 1]]; edges shorter than `min` go to `rest`
export function bays(E, w, y = 0, min = w * 0.55, rest = null) { const L = []; for (const e of E) { if (e.L < min) { if (rest && e.L > 0.05) rest.push([e.x, y, e.z, e.h, [e.L / w, 1, 1]]); continue; } const n = Math.max(1, Math.round(e.L / w)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; L.push([e.a[0] + (e.b[0] - e.a[0]) * t, y, e.a[1] + (e.b[1] - e.a[1]) * t, e.h, [e.L / n / w, 1, 1]]); } } return L; }
export function row(scene, k, list, mat = masonry(), far = 1500, shade = 260) { if (!list.length) return null; const o = instanced(k.geo(), mat, list, q => q); scene.add(lod(o, far, shade)); return o; }
// columns of one height along a list of [x, y, z]
export const shaft = (r, h, o, seg = 16) => new Kit().add(new THREE.LatheGeometry([[r * 1.35, 0], [r * 1.35, h * 0.03], [r * 1.12, h * 0.05], [r, h * 0.08], [r, h * 0.35], [r * 0.86, h * 0.92], [r * 1.0, h * 0.93], [r * 1.25, h * 0.97], [r * 1.35, h * 0.975], [r * 1.35, h]].map(p => new THREE.Vector2(...p)), seg), o);
// a domed kiosk on slim columns; y is the floor it stands on
export function chhatri(k, M, x, y, z, { r = 2.4, h = 3.6, n = 8, look, top = look, rise = 0.95, fin = true }) {
  const O = (o, at, rest = {}) => ({ ...o, mat: M, at, ...rest }), seg = Math.max(8, n); k.cyl(r * 1.16, r * 1.22, 0.5, O(look, [x, y + 0.25, z]), seg).cyl(r * 1.02, r * 1.02, h * 0.17, O(look, [x, y + h * 0.915, z]), seg).cyl(r * 1.02, r * 1.5, h * 0.09, O(look, [x, y + h * 1.045, z]), seg).cyl(r * 1.5, r * 1.46, 0.09, O(look, [x, y + h - 0.045, z]), seg).cyl(r * 0.98, r * 1.04, h * 0.13, O(top, [x, y + h * 1.155, z]), seg);
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; k.cyl(r * 0.075, r * 0.09, h - 0.5, O(look, [x + Math.sin(a) * r * 0.92, y + 0.5 + (h - 0.5) / 2, z + Math.cos(a) * r * 0.92]), 7); }
  dome(k, x, y + h * 1.21, z, r * 0.98, CAP.map(([a, b]) => [a, b * rise]), top, { seg: 20, M }); if (fin) k.cyl(0.02, r * 0.12, r * 0.55, O(top, [x, y + h * 1.21 + r * rise * 0.96 + r * 0.24, z]), 8); return k;
}
// round wall, ring or roof from a profile of [radius, height]
export const lathe = (k, x, z, prof, o, seg = 96, mat) => k.add(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), seg), { ...o, at: [x, 0, z], ...(mat && { mat }) });
export { range };
