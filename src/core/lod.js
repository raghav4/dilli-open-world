// Small things are switched off when they are too far away to matter, and stop casting shadows sooner.
import * as THREE from 'three';

// How far the graphics setting lets things be seen; 1 is the full picture (High).
// far, shade: every distance below is multiplied by these. city: the same for whole buildings.
// size: a thing repeated all over the map is left out once it is this many times its own size away. 0 = never.
// cast: metres within which those things still throw a shadow.
export const K = { far: 1, shade: 1, city: 1, tree: 1, size: 0, cast: 1e9 };
const L = [], W = []; let lx = 1e9, lz = 1e9, group = null, on = false;
export const lod = (o, far, shade = far) => { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); const s = o.boundingSphere || o.geometry.boundingSphere; L.push({ o, x: s.center.x, z: s.center.z, r: s.radius, far, shade, cast: o.castShadow }); return o; };

// Things repeated over a wide area (railings, tea stalls, pillars) are drawn in one go, near and far alike. On the lighter
// settings a second mesh takes over that holds only the near ones. The first stays as it is, so breaking a bench still works.
export function wide(scene) {
  group = new THREE.Group(); group.matrixAutoUpdate = false; scene.add(group); const cast = new Map(L.map(q => [q.o, q.cast]));
  for (const o of scene.children) {
    if (!o.isInstancedMesh || o.count < 6 || o.userData.whole || o.instanceMatrix.usage !== THREE.StaticDrawUsage || Object.values(o.geometry.attributes).some(a => a.isInstancedBufferAttribute)) continue;
    if (!o.boundingSphere) o.computeBoundingSphere(); if (o.boundingSphere.radius < 60) continue; o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
    const m = o.instanceMatrix.array, g = o.geometry.boundingSphere; let k = 0; for (let i = 0; i < o.count; i++) { const j = i * 16; k = Math.max(k, Math.hypot(m[j], m[j + 1], m[j + 2]), Math.hypot(m[j + 4], m[j + 5], m[j + 6]), Math.hypot(m[j + 8], m[j + 9], m[j + 10])); }
    W.push({ o, r: (g.radius + g.center.length() * 0.5) * k, cast: cast.get(o) ?? o.castShadow, near: null, rest: null, v: -1, c: -1, seen: null });
  }
}
const twin = (o, cast) => { const m = new THREE.InstancedMesh(o.geometry, o.material, o.count); m.customDepthMaterial = o.customDepthMaterial; m.castShadow = cast; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.boundingSphere = new THREE.Sphere(); m.matrixAutoUpdate = false; if (o.instanceColor) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.instanceColor.array.length), 3); group.add(m); return m; };
const p = new THREE.Vector3();
function sort(w, x, z) {
  const { o } = w, A = o.instanceMatrix.array, C = o.instanceColor?.array, far = (w.r * K.size) ** 2, near = w.cast ? K.cast ** 2 : 0; w.v = o.instanceMatrix.version; w.c = o.instanceColor?.version ?? -1;
  if (w.cast) w.near ??= twin(o, true); w.rest ??= twin(o, false); let a = 0, b = 0; for (const m of [w.near, w.rest]) m?.boundingSphere.makeEmpty();
  for (let i = 0; i < o.count; i++) { const j = i * 16, d = (A[j + 12] - x) ** 2 + (A[j + 14] - z) ** 2; if (d > far) continue; const m = d < near ? w.near : w.rest, n = m === w.rest ? b++ : a++; m.boundingSphere.expandByPoint(p.set(A[j + 12], A[j + 13], A[j + 14])); for (let k = 0; k < 16; k++) m.instanceMatrix.array[n * 16 + k] = A[j + k]; if (C) for (let k = 0; k < 3; k++) m.instanceColor.array[n * 3 + k] = C[i * 3 + k]; }
  for (const [m, n] of [[w.near, a], [w.rest, b]]) if (m) { m.count = n; m.visible = n > 0; if (n) { m.boundingSphere.radius += w.r; /* so what is behind you is skipped */ m.instanceMatrix.needsUpdate = true; if (C) m.instanceColor.needsUpdate = true; } }
}
export function lodUpdate(x, z) {
  const moved = Math.hypot(x - lx, z - lz) >= 6;
  if (moved) { lx = x; lz = z; for (const q of L) { const d = Math.hypot(q.x - x, q.z - z) - q.r; q.o.visible = d < q.far * (q.far >= 1500 ? K.city : K.far); q.o.castShadow = q.cast && d < q.shade * K.shade; } }
  if (!on) return;
  for (const w of W) { const { o } = w, seen = o.visible; if (!seen) { if (w.seen !== false) { w.seen = false; if (w.near) w.near.visible = false; if (w.rest) w.rest.visible = false; } continue; } if (moved || w.seen !== true || o.instanceMatrix.version !== w.v || (o.instanceColor?.version ?? -1) !== w.c) { w.seen = true; sort(w, lx, lz); } }
}
// change the distances while the game runs
export function setLod(k) {
  Object.assign(K, k); on = K.size > 0; lx = lz = 1e9;
  for (const w of W) { w.o.layers.mask = on ? 0 : 1; w.seen = null; for (const m of [w.near, w.rest]) if (m) m.visible = false; }
}
