// Shared close-up trim and running gear for the two Statesman House cars.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit } from '../core/kit.js';
import { M, range } from './carBody.js';
import { TAU } from '../core/util.js';

const { BLACK, GLOSS, SILVER } = M;
const carbon = { color: '#25282c', rough: 0.32, metal: 0.41 };
const titanium = { color: '#81868a', rough: 0.31, metal: 0.84 };
const gold = { color: '#eeb954', rough: 0.28, metal: 0.63 };
const sides = [-1, 1];

export const box = (k, mat, at, w, h, d, radius = 0, rot) => {
  const o = { ...mat, at, rot };
  if (radius) k.add(new RoundedBoxGeometry(w, h, d, 1, radius), o);
  else k.box(w, h, d, o);
};
export function tube(k, mat, points, radius, segments = points.length - 1) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  k.add(new THREE.TubeGeometry(path, segments, radius, 6, false), mat);
}

// Fixed calipers belong to the body. The dished wheels, floating rotors and
// centre caps rotate together. The fleet scales this to each axle's section.
export function sportsWheel(hi, carrera) {
  const spokes = carrera ? 5 : 10;
  const k = new Kit(), ring = range(0, TAU, hi ? 48 : 16);
  const wall = { color: '#1c1d20', rough: 0.86 }, face = { color: carrera ? '#aeb5bd' : '#42454b', rough: 0.28, metal: 0.8 };
  const revolve = (rows, mat) => k.surf(rows.map(([x, r]) => ring.map(a => [x, r * Math.cos(a), r * Math.sin(a)])), mat, true);
  const profile = hi ? [[0.434, 0.737], [0.479, 0.755], [0.496, 0.78], [0.5, 0.806],
    [0.49, 0.82], [0.494, 0.888], [0.463, 0.953], [0.408, 0.983], [0.344, 0.995],
    [0.245, 1], [0.239, 0.974], [0.211, 0.974], [0.205, 1], [0.044, 1], [0.038, 0.975]]
    : [[0.45, 0.72], [0.5, 0.87], [0.38, 1]];
  revolve([...profile.map(([x, r]) => [-x, r]), ...profile.slice().reverse()], i =>
    i < profile.length - (hi ? 8 : 1) || i >= profile.length + (hi ? 7 : 0) ? wall : M.RUBBER);
  revolve([[-0.44, 0.742], [-0.44, 0.69], [0.44, 0.69], [0.44, 0.742]], GLOSS);
  for (const s of sides) {
    const disc = (mat, r, x, w, n = hi ? 36 : 12) =>
      k.cyl(r, r, w, { ...mat, rot: [0, 0, Math.PI / 2], at: [s * x, 0, 0] }, n);
    revolve([[s * 0.432, 0.712], [s * 0.465, 0.73], [s * 0.465, 0.751], [s * 0.423, 0.762]], i => i === 1 ? SILVER : face);
    disc(titanium, 0.57, 0.112, 0.069);
    disc(carbon, 0.303, 0.158, 0.044);
    disc(face, 0.176, 0.303, 0.19, 10);
    disc(GLOSS, 0.106, 0.403, 0.04, 12);
    if (hi) disc(gold, 0.047, 0.425, 0.008, 6);
    for (let i = 0; i < spokes; i++) {
      const turn = new THREE.Matrix4().makeRotationX(i * TAU / spokes);
      if (hi && (carrera || i % 2 === 0)) k.cyl(0.023, 0.023, 0.016, { ...SILVER, at: [s * 0.4, 0.134, 0], rot: [0, 0, Math.PI / 2], mat: turn }, 6);
      if (hi) for (let j = 0; j < 60 / spokes; j++) {
        const a = i * TAU / spokes + j * 0.104, r = 0.532 - j % 3 * 0.056;
        const y = r * Math.cos(a), z = r * Math.sin(a), x = s * 0.148;
        k.quadPts([x, y - 0.016, z], [x, y, z + 0.016], [x, y + 0.016, z], [x, y, z - 0.016], BLACK);
      }
      // Forks widen into the rim. Each machined edge sits proud of its dark return.
      for (const q of hi ? sides : [0]) {
        const point = (x, r, a) => [x * s, r * Math.cos(a + i * TAU / spokes), r * Math.sin(a + i * TAU / spokes)];
        k.surf([[0.34, 0.132, 0, 0.23], [0.427, 0.375, carrera ? 0.134 : 0.051, carrera ? 0.114 : 0.063], [0.462, 0.716, carrera ? 0.172 : 0.214, carrera ? 0.065 : 0.036]]
          .map(([x, r, a, w]) => [[-0.08, -1], [0, -1], [0.008, -0.55], [0.008, 1], [-0.08, 1]]
            .map(([dx, t]) => point(x + dx, r, q * a + t * w * (hi ? 1 : 2)))),
        (_, j) => j === 1 ? SILVER : j === 2 ? face : carbon);
      }
    }
  }
  return k;
}
