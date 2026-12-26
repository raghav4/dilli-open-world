// Things people wear on their heads. Built in metres around the head joint: y up, z forward.
import * as THREE from 'three';
import { city } from '../world/shared.js';
export const HAT_NAMES = ['cap', 'helmet', 'turban', 'specs'];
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
function specs() { // big old-fashioned spectacles, the kind that has read the news for forty years
  const c = [.055, .030, .018], y = .080, z = .112, rim = s => shell(28, 8, (u, t) => { const a = u * Math.PI * 2, r = .0022, q = Math.pow(Math.abs(Math.cos(a)), .8) * Math.sign(Math.cos(a)); return [s * .0335 + q * (.0270 + r * Math.cos(t)), y + Math.sin(a) * (.0225 + r * Math.cos(t)), z + r * Math.sin(t) - Math.abs(s * .0335 + q * .027) * .16, c]; }), bar = (a, b, r) => shell(1, 6, (u, t) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(t) * r, a[2] + (b[2] - a[2]) * u + Math.cos(t) * r, c]);
  return join([rim(1), rim(-1), bar([-.0075, y + .006, z], [.0075, y + .006, z], .0022), ...[1, -1].map(s => bar([s * .0605, y + .008, z - .010], [s * .074, y + .006, .005], .0022))]);
}
export function makeHats(scene) {
  const out = {}; for (const [n, g, cp, rough] of [['cap', cap(), 24, .8], ['helmet', helmet(), 40, .28], ['turban', turban(), 40, .92], ['specs', specs(), 8, .35]]) { const mat = city(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide })), m = new THREE.InstancedMesh(g, mat, cp); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); out[n] = { m, n: 0, cap: cp }; } return out;
}
// What people hold in the right hand. Built round the grip: y runs along the stick, away from the thumb side.
export const ARM_NAMES = ['lathi', 'paana'];
const tube = (y0, y1, r0, r1, c, n = 10, bend = 0) => shell(1, n, (u, t) => [Math.sin(t) * (r0 + (r1 - r0) * u) + bend * u, y0 + (y1 - y0) * u, Math.cos(t) * (r0 + (r1 - r0) * u), c]);
function lathi() { // bamboo, a dark ring at every joint, brass at the ends
  const a = [.50, .33, .15], b = [.20, .11, .045], brass = [.55, .38, .10], P = [tube(-.20, -.16, .0175, .0175, brass)]; for (let i = 0; i < 5; i++) { const y = -.16 + i * .205; P.push(tube(y, y + .19, .0150, .0142, a), tube(y + .19, y + .197, .0142, .0172, b), tube(y + .197, y + .205, .0172, .0150, b)); } P.push(tube(.865, .915, .0170, .0170, brass), tube(.915, .917, .0170, .0005, brass)); return join(P);
}
function paana() { // the long wheel spanner off a truck, with its cross bar
  const s = [.30, .30, .31], d = [.10, .10, .11], x = (y, L, r, c) => shell(1, 10, (u, t) => [-L / 2 + L * u, y + Math.sin(t) * r, Math.cos(t) * r, c]); return join([tube(-.12, .60, .0135, .0135, s), tube(.58, .66, .026, .026, d), tube(.66, .662, .026, .001, d), tube(-.14, -.10, .018, .018, d), x(.44, .30, .011, s), x(.44, .05, .022, d)]);
}
export function makeArms(scene) {
  const out = {}; for (const [n, g, rough, metal] of [['lathi', lathi(), .55, 0], ['paana', paana(), .35, .85]]) { const m = new THREE.InstancedMesh(g, city(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, side: THREE.DoubleSide })), 40); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); out[n] = { m, n: 0, cap: 40 }; } return out;
}
