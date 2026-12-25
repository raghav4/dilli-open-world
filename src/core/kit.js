// Small modelling kit: bolt simple shapes together into one mesh with per-vertex
// colour and surface settings, so complex objects still draw in a single call.
import * as THREE from 'three';
import { city } from '../world/shared.js';
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
export const EM = { none: 0, head: 1, tail: 2, red: 3, blue: 4, led: 5, glow: 6, glass: 7 };
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
  // o: { at:[x,y,z], rot:[x,y,z], scale, color, paint, rough, metal, em, kind }; kind picks the stone in masonry.js
  add(g, o = {}) {
    g = g.index ? g.toNonIndexed() : g; const s = o.scale ?? 1; _m.compose(new THREE.Vector3(...(o.at || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.rot || [0, 0, 0]))), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); if (o.mat) _m.premultiply(o.mat); _n.getNormalMatrix(_m); _c.set(o.color ?? '#ffffff'); const P = g.attributes.position, N = g.attributes.normal, flip = _m.determinant() < 0;
    for (let i = 0; i < P.count; i++) { const k = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i; _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(_c.r, _c.g, _c.b); this.m.push(o.kind ?? (o.paint ? 1 : 0), o.rough ?? 0.6, o.metal ?? 0, o.em ?? 0); } return this;
  }
  box(w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
  cyl(r1, r2, h, o, seg = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), o); }
  quadPts(a, b, c, d, o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return this.add(g, o); }
  // Smooth skin over a grid of points P[i][j]; mat(i,j) gives the look of each cell, or null for a hole
  surf(P, mat, flip = false) {
    const n = P.length, m = P[0].length, N = P.map((r, i) => r.map((_, j) => { const a = P[Math.max(0, i - 1)][j], b = P[Math.min(n - 1, i + 1)][j], c = r[Math.max(0, j - 1)], d = r[Math.min(m - 1, j + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; const q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = (Math.hypot(...q) || 1) * (flip ? -1 : 1); return q.map(t => t / l); }));
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const o = typeof mat === 'function' ? mat(i, j) : mat; if (!o) continue; _c.set(o.color ?? '#ffffff'); const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const [a, b] = q[k]; this.p.push(...P[a][b]); this.n.push(...N[a][b]); this.c.push(_c.r, _c.g, _c.b); this.m.push(o.kind ?? (o.paint ? 1 : 0), o.rough ?? 0.6, o.metal ?? 0, o.em ?? 0); } } return this;
  }
  mirrorX(fn) { fn(1); fn(-1); return this; }
  // a corner where several edges meet can end up with no normal at all, which the lighting turns into black specks: give it the normal of its own triangle
  mend() { const { p, n } = this; for (let i = 0; i < n.length; i += 9) { let bad = false; for (let k = i; k < i + 9; k += 3) if (!(n[k] * n[k] + n[k + 1] * n[k + 1] + n[k + 2] * n[k + 2] > 0.04)) bad = true; if (!bad) continue; const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z); if (l > 1e-12) { x /= l; y /= l; z /= l; } else { x = z = 0; y = 1; } for (let k = i; k < i + 9; k += 3) if (!(n[k] * n[k] + n[k + 1] * n[k + 1] + n[k + 2] * n[k + 2] > 0.04)) { const o = [i, i + 3, i + 6].find(q => n[q] * n[q] + n[q + 1] * n[q + 1] + n[q + 2] * n[q + 2] > 0.04), s = o !== undefined && n[o] * x + n[o + 1] * y + n[o + 2] * z < 0 ? -1 : 1; n[k] = x * s; n[k + 1] = y * s; n[k + 2] = z * s; } } }
  geo() { this.mend(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 4)); return g; }
}
// Plain kit material for props (no instance paint)
export const kitMaterial = (extra = {}) => city(new THREE.MeshStandardMaterial({ side: extra.side ?? THREE.FrontSide }), {
  vPars: 'attribute vec3 aCol; attribute vec4 aMat; varying vec3 vKc; varying vec4 vKm;', vPos: 'vKc=aCol; vKm=aMat;', fPars: 'varying vec3 vKc; varying vec4 vKm;',
  fColor: 'diffuseColor.rgb=vKc*(.82+.32*texture2D(uNoise,vec2(vCW.x+vCW.z*.7,vCW.y)*.22).g);', fRough: 'roughnessFactor=vKm.y;', fNormal: 'metalnessFactor=vKm.z;', fEmis: 'if(vKm.w>4.5) totalEmissiveRadiance+=vKc*(vKm.w>5.5?mix(.15,2.6,uNight):1.6);',
});
export function instanced(geo, mat, list, f, { shadow = true, cull = true } = {}) {
  const o = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((v, i) => { const [x, y, z, r = 0, k = 1] = f(v); M.compose(p.set(x, y, z), q.setFromAxisAngle(Y, r), typeof k === 'number' ? s.set(k, k, k) : s.set(...k)); o.setMatrixAt(i, M); }); o.count = list.length; o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = cull; if (cull) o.computeBoundingSphere(); o.matrixAutoUpdate = false; return o;
}
// split a list of [x, y, z] items into ground squares, so far ones can be skipped
export function tiles(list, z = 2, size = 220) { const m = new Map(); for (const q of list) { const k = Math.floor(q[0] / size) + ',' + Math.floor(q[z] / size); if (!m.has(k)) m.set(k, []); m.get(k).push(q); } return [...m.values()]; }
