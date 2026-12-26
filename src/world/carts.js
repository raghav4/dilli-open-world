// Hawkers' carts (thelas) and what is left of them. Each cart is built from pieces that can come apart:
// the frame, a cloth canopy on four posts, four bicycle wheels and two heaps of goods.
// A bump knocks two wheels off and half the goods roll away; a hard hit, or a second one, wrecks the cart.
import * as THREE from 'three';
import { city } from './shared.js';
import { Kit, instanced } from '../core/kit.js';

const R = 0.335, WX = 0.56, WZ = 0.45, ROOF = 2.12, SNAP = 1.36; // wheel size and place, canopy height, where the posts snap
const STEEL = { color: '#a9adaf', rough: 0.35, metal: 0.8 }, IRON = { color: '#4a3a30', rough: 0.85 }, WOOD = { color: '#7a5230', rough: 0.8 }, HUB = 0.045;

// A bicycle wheel round its own middle: thin tyre, steel rim, crossed spokes and a hub
function wheel() {
  const k = new Kit(); k.add(new THREE.TorusGeometry(R - 0.018, 0.019, 7, 32), { color: '#17171a', rough: 0.92 }).add(new THREE.TorusGeometry(R - 0.044, 0.010, 5, 32), STEEL).cyl(0.021, 0.021, HUB * 2, { ...STEEL, rot: [Math.PI / 2, 0, 0] }, 8);
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = a + (i % 4 < 2 ? 0.55 : -0.55), s = i % 2 ? 1 : -1, A = [Math.cos(b) * 0.02, Math.sin(b) * 0.02, s * HUB * 0.85], B = [Math.cos(a) * (R - 0.046), Math.sin(a) * (R - 0.046), 0], d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(), g = new THREE.CylinderGeometry(0.0032, 0.0032, L, 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); k.add(g, { ...STEEL, at: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2] }); }
  return k;
}
// table, side boards, axles, wheel forks and the lower half of the posts
function frame(side) {
  const k = new Kit(); k.box(1.9, 0.08, 1.05, { ...WOOD, at: [0, 0.86, 0] }); for (const z of [-0.5, 0.5]) k.box(1.9, 0.35, 0.05, { color: side, at: [0, 0.66, z] }); for (const z of [-0.36, 0.36]) k.box(1.84, 0.07, 0.05, { color: '#6b4526', rough: 0.85, at: [0, 0.785, z] });
  for (const x of [-0.86, 0.86]) for (const z of [-0.46, 0.46]) k.box(0.05, SNAP - 0.87, 0.05, { ...WOOD, at: [x, (0.87 + SNAP) / 2, z] });
  for (const x of [-WX, WX]) { k.cyl(0.011, 0.011, 1.0, { ...STEEL, at: [x, R, 0], rot: [Math.PI / 2, 0, 0] }, 6); for (const q of [-1, 1]) k.box(0.035, 0.45, 0.012, { ...IRON, at: [x, 0.545, q * (WZ - 0.09)] }).box(0.03, 0.03, 0.10, { ...IRON, at: [x, R, q * (WZ - 0.06)] }); }
  return k;
}
// the canopy and the upper half of its posts, measured from the middle of the cloth
function canopy(top) { const k = new Kit(); k.box(2.3, 0.05, 1.5, { color: top, rough: 0.9, rot: [0.06, 0, 0] }); for (const x of [-0.86, 0.86]) for (const z of [-0.46, 0.46]) k.box(0.05, ROOF - SNAP, 0.05, { ...WOOD, at: [x, (SNAP - ROOF) / 2, z] }); return k; }

// Loose goods: little round things that fly, bounce, roll and come to rest
class Loose {
  constructor(world, scene, n = 208) {
    this.world = world; this.n = n; this.i = 0; this.live = []; this.all = Array.from({ length: n }, (_, i) => ({ i })); const g = new THREE.IcosahedronGeometry(1, 1), m = city(new THREE.MeshStandardMaterial({ roughness: 0.5 })); const o = this.mesh = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; const z = this.z = new THREE.Matrix4().makeScale(0, 0, 0); this.m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { o.setMatrixAt(i, z); o.setColorAt(i, new THREE.Color(1, 1, 1)); } o.visible = false; scene.add(o); this.c = new THREE.Color();
  }
  spill(b, n, vx, vz, up) { // a heap on the table comes off with the push of the car
    const s = Math.sin(b.h), c = Math.cos(b.h); this.mesh.visible = true;
    for (let k = 0; k < n; k++) { const p = this.all[this.i++ % this.n], a = (Math.random() - 0.5) * 1.6, d = (Math.random() - 0.5) * 0.8, q = 0.55 + Math.random() * 0.75; Object.assign(p, { own: b, x: b.x + a * c + d * s, y: b.y + 0.98 + Math.random() * 0.15, z: b.z - a * s + d * c, vx: vx * q + (Math.random() - 0.5) * 2.2, vz: vz * q + (Math.random() - 0.5) * 2.2, vy: up * (0.4 + Math.random()), s: 0.07 + Math.random() * 0.04, t: 0 }); this.mesh.setColorAt(p.i, this.c.set(b.goods[Math.random() * b.goods.length | 0])); if (!this.live.includes(p)) this.live.push(p); }
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt) {
    if (!this.live.length) return; const W = this.world; this.live = this.live.filter(p => {
      p.t += dt; p.vy -= 9.8 * dt; const x = p.x + p.vx * dt, z = p.z + p.vz * dt; if (W.buildSD(x, z) < p.s) { p.vx *= -0.3; p.vz *= -0.3; } else { p.x = x; p.z = z; }
      W.walls.near(p.x, p.z, p.s, w => { if (w.o === p.own || p.y > w.h || p.y < w.lo) return; const dx = w.bx - w.ax, dz = w.bz - w.az, l = dx * dx + dz * dz, u = l ? Math.min(1, Math.max(0, ((p.x - w.ax) * dx + (p.z - w.az) * dz) / l)) : 0, ex = p.x - w.ax - u * dx, ez = p.z - w.az - u * dz, d = Math.hypot(ex, ez), R = p.s + 0.12; if (d >= R || d < 1e-5) return; const nx = ex / d, nz = ez / d, v = p.vx * nx + p.vz * nz; p.x += nx * (R - d); p.z += nz * (R - d); if (v < 0) { p.vx -= nx * v * 1.35; p.vz -= nz * v * 1.35; } }); p.y += p.vy * dt; const g = W.groundY(p.x, p.z, p.y) + p.s; let rest = false;
      if (p.y < g) { p.y = g; p.vy = p.vy < -1 ? p.vy * -0.36 : 0; const f = Math.max(0, 1 - 1.5 * dt), v = Math.hypot(p.vx, p.vz), k = v > 0.02 ? Math.max(0, f - 0.5 * dt / v) : 0; p.vx *= k; p.vz *= k; rest = !p.vy && v * k < 0.03; }
      this.mesh.setMatrixAt(p.i, this.m.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y, p.z)); return !rest && p.t < 15; });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  clear(b) { for (const p of this.all) if (p.own === b) { p.own = null; this.mesh.setMatrixAt(p.i, this.z); } this.live = this.live.filter(p => p.own); this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = this.all.some(p => p.own); }
}

// stalls: [x, z, heading, type]. sign: the painted board of the chai cart, drawn by props.js
export function buildCarts({ world, scene, breaks, stalls, r, kit, signM, sign }) {
  const TYPES = [['#a3271b', '#c9b458', ['#c9b18a', '#8a4b22', '#d8d2c4']], ['#2166a5', '#3d7a43', ['#e8871e', '#d94f2b', '#f2c230', '#6fa03a']], ['#d9a514', '#8f2f2f', ['#e6c88f', '#caa05a', '#b54c2a']]];
  const wheels = [[WX, WZ], [-WX, WZ], [WX, -WZ], [-WX, -WZ]], at = (s, x, y, z) => { const c = Math.cos(s[2]), q = Math.sin(s[2]); return [s[0] + x * c + z * q, 0.15 + y, s[1] - x * q + z * c, s[2]]; };
  const W = instanced(wheel().geo(), kit, stalls.flatMap((s, n) => wheels.map(w => [n, ...w])), ([n, x, z]) => at(stalls[n], x, R, z)); scene.add(W); breaks.loose = new Loose(world, scene);
  TYPES.forEach(([top, side, goods], t) => {
    const list = stalls.map((s, n) => ({ s, n })).filter(q => q.s[3] === t), low = q => at(q.s, 0, 0, 0), high = q => at(q.s, 0, ROOF, 0), heap = [new Kit(), new Kit()];
    for (let i = 0; i < 26; i++) heap[i % 2].add(new THREE.IcosahedronGeometry(0.075 + r() * 0.04, 1), { color: goods[(r() * goods.length) | 0], rough: 0.5, at: [(r() - 0.5) * 1.6, 0.96 + r() * 0.12, (r() - 0.5) * 0.8] });
    const F = instanced(frame(side).geo(), kit, list, low), H = heap.map(k => instanced(k.geo(), kit, list, low)), C = [instanced(canopy(top).geo(), kit, list, high)]; if (t === 0) C.push(instanced(sign(-ROOF), signM, list, high, { shadow: false })); scene.add(F, ...H, ...C);
    list.forEach(({ s, n }, i) => { s.brk = breaks.add('cart', s[0], 0.15, s[1], s[2], [{ mesh: F, i }, ...H.map(mesh => ({ mesh, i }))], { walls: world.addBoxWalls(s[0], s[1], 0.95, 0.52, s[2], 1.2), goods, kids: [{ kind: 'canopy', at: [0, ROOF, 0], parts: C.map(mesh => ({ mesh, i })) }, ...wheels.map(([x, z], w) => ({ kind: 'wheel', at: [x, R, z], parts: [{ mesh: W, i: n * 4 + w }] }))] }); });
  });
}
