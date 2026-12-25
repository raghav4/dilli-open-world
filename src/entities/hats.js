// Things people wear on their heads. Built in metres around the head joint: y up, z forward.
import * as THREE from 'three';
import { city } from '../world/shared.js';
export const HAT_NAMES = ['cap', 'helmet', 'turban'];
const shell = (rows, seg, f) => { const p = [], c = [], ix = []; for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { const q = f(i / rows, j / seg * Math.PI * 2); p.push(q[0], q[1], q[2]); c.push(...(q[3] || [1, 1, 1])); if (i < rows && j < seg) { const a = i * (seg + 1) + j, b = a + seg + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } } return { p, c, ix }; };
const join = parts => { const p = [], c = [], ix = []; for (const s of parts) { const o = p.length / 3; p.push(...s.p); c.push(...s.c); ix.push(...s.ix.map(i => i + o)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const oval = (y, a, b, z0) => t => [Math.sin(t) * a, y, z0 + Math.cos(t) * b];
function rings(list, seg) { return shell(list.length - 1, seg, (u, t) => { const r = list[Math.round(u * (list.length - 1))], q = oval(r[0], r[1], r[2], r[3])(t); q.push(r[4]); return q; }); }
const dark = [.03, .03, .035], red = [.42, .03, .03], one = [1, 1, 1];
function cap() { // peaked police cap: dark band with a red stripe, flared crown, short visor
  const z = .018; return join([rings([[.135, .090, .112, z, dark], [.150, .091, .113, z, dark], [.150, .0915, .1135, z, red], [.160, .0915, .1135, z, red], [.160, .091, .113, z, dark], [.172, .092, .114, z, dark], [.172, .094, .116, z, one], [.200, .116, .138, z - .002, one], [.216, .126, .147, z - .004, one], [.226, .118, .139, z - .006, one], [.232, .07, .08, z - .008, one], [.234, .001, .001, z - .008, one]], 36),
    shell(3, 18, (u, t) => { const a = (t / (Math.PI * 2) - .5) * 2.0, r = 1 + u * .50; return [Math.sin(a) * .091 * (1 + u * .12), .140 - u * u * .030 - Math.abs(a) * .004, z + Math.cos(a) * .113 * r, dark]; }), shell(1, 12, (u, t) => [Math.sin(t) * .013 * u, .178 + Math.cos(t) * .016 * u, z + .1225, [.75, .62, .25]])]);
}
function helmet() { // full-face: the dark visor is part of the shell, set slightly in
  return join([shell(44, 64, (u, t) => { const z = .012, f = Math.cos(t), a = u * (2.02 + .12 * Math.max(0, f)), v = f > .28 && a > 1.02 && a < 1.60, k = v ? .975 : 1, low = Math.max(0, a - 1.55); return [Math.sin(t) * .126 * Math.sin(a) * k * (1 - low * .12), .100 + Math.cos(a) * .148, z + f * (.150 + Math.max(0, f) * low * .035) * Math.sin(a) * k, v ? [.012, .014, .018] : a > 1.60 && a < 1.66 && f > .2 ? [.05, .05, .05] : one]; })]);
}
function turban() { // wide pleats wound from each side, crossing to a shallow V above the forehead
  return join([shell(90, 120, (u, t) => {
    const f = Math.cos(t), s = Math.sin(t), front = Math.max(0, f), back = Math.max(0, -f), side = Math.abs(s), v = Math.min(1, u * 1.02), prof = v < .72 ? 1 + .15 * Math.sin(v / .72 * Math.PI * .72) : (1 + .15 * Math.sin(Math.PI * .72)) * Math.sqrt(Math.max(0, 1 - Math.pow((v - .72) / .28, 2)));
    const y = .104 + front * .020 - back * .050 + v * (.150 + front * .018 + back * .030), w = v * 6.5 + (s > 0 ? 1.9 : 1.55) * Math.pow(side, .8) * (1 - v * .35) - back * 1.2, k = w - Math.floor(w), pleat = Math.pow(k, .55) * (k > .88 ? (1 - k) / .12 : 1), R = prof * (1 + pleat * .035), c = .60 + .40 * Math.min(1, pleat * 1.35);
    return [s * .101 * R, y, .004 + f * .122 * R - v * .014, [c, c, c]]; })]);
}
export function makeHats(scene) {
  const out = {}; for (const [n, g, cp, rough] of [['cap', cap(), 24, .8], ['helmet', helmet(), 40, .28], ['turban', turban(), 40, .92]]) { const mat = city(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide })), m = new THREE.InstancedMesh(g, mat, cp); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); out[n] = { m, n: 0, cap: cp }; } return out;
}
