// A dedicated 992-generation 911 model.  The normal city-car builder is deliberately
// utilitarian; this one keeps the 911's separate fender volumes, one-piece fastback
// glass and rear-engine deck as real geometry so its silhouette still reads at close range.
import * as THREE from 'three';
import { Kit, EM } from '../core/kit.js';

const PAINT = { color: '#ffffff', paint: 1, rough: 0.24, metal: 0.30 };
const GLASS = { color: '#080d10', rough: 0.035, metal: 0.04, em: EM.glass };
const BLACK = { color: '#101214', rough: 0.58, metal: 0.10 };
const RUBBER = { color: '#090a0b', rough: 0.92 };
const SEAM = { color: '#050607', rough: 0.82 };
const ALLOY = { color: '#b8bec2', rough: 0.16, metal: 0.92 };
const LENS = { color: '#586269', rough: 0.08, metal: 0.84 };
const HEAD = { color: '#dce8ee', rough: 0.10, metal: 0.55, em: EM.head };
const DRL = { color: '#eef8ff', rough: 0.14, em: EM.head };
const TAIL = { color: '#a2090d', rough: 0.10, em: EM.tail };
const SMOKE = { color: '#210b0d', rough: 0.13, metal: 0.14 };
const CHROME = { color: '#c3c9cc', rough: 0.12, metal: 0.95 };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const lerp = (a, b, t) => a + (b - a) * t;

export function porsche911(hi) {
  const k = new Kit(), xSteps = hi ? range(-1, 1, 14) : [-1, -0.45, 0, 0.45, 1];
  // z, half-width, sill and shoulder.  The very broad rear shoulder is important:
  // it makes this a rear-engined 911 rather than a generic wedge coupé.
  const sections = [
    [-2.271, 0.58, 0.21, 0.58, 0.010], [-2.14, 0.76, 0.20, 0.73, 0.025],
    [-1.92, 0.88, 0.18, 0.86, 0.070], [-1.60, 0.925, 0.16, 0.96, 0.105],
    [-1.225, 0.926, 0.15, 1.01, 0.120], [-0.72, 0.918, 0.15, 1.00, 0.105],
    [-0.16, 0.914, 0.15, 0.95, 0.085], [0.44, 0.910, 0.15, 0.91, 0.070],
    [0.93, 0.916, 0.15, 0.89, 0.082], [1.225, 0.926, 0.15, 0.91, 0.115],
    [1.55, 0.900, 0.16, 0.88, 0.135], [1.82, 0.845, 0.18, 0.76, 0.100],
    [2.08, 0.725, 0.20, 0.63, 0.052], [2.271, 0.55, 0.23, 0.49, 0.020]
  ];
  const sideT = hi ? [0, 0.075, 0.19, 0.36, 0.56, 0.76, 0.91, 1] : [0, 0.25, 0.62, 1];
  const sidePoint = (q, z, w, lo, belt, t) => [q * w * (0.875 + 0.125 * Math.pow(t, 0.62)), lerp(lo, belt, t), z];

  // Deep, painted side volumes; the separate top skin lets the fender shoulders roll over
  // the wheels instead of leaving the car with a slab-sided silhouette.
  for (const q of [1, -1]) k.surf(sections.map(([z, w, lo, belt]) => sideT.map(t => sidePoint(q, z, w, lo, belt, t))), PAINT, q > 0);
  k.surf(sections.map(([z, w, lo, belt, crown]) => xSteps.map(x => [x * w, belt + crown * (1 - x * x), z])), PAINT);

  const endCap = (s, flip) => {
    const [z, w, lo, belt] = s;
    k.surf(range(0, 1, hi ? 7 : 3).map(t => xSteps.map(x => [x * w * (0.875 + 0.125 * Math.pow(t, 0.62)), lerp(lo, belt, t), z])), PAINT, flip);
  };
  endCap(sections[0], false); endCap(sections.at(-1), true);

  // Wheel wells are actual dark voids behind the tyres, framed with a slim painted lip.
  for (const q of [1, -1]) for (const z of [1.225, -1.225]) {
    k.cyl(0.405, 0.405, 0.026, { ...RUBBER, at: [q * 0.885, 0.340, z], rot: [0, 0, Math.PI / 2] }, hi ? 32 : 14);
    const pts = range(0, Math.PI, hi ? 18 : 7).map(a => new THREE.Vector3(q * 0.897, 0.340 + Math.sin(a) * 0.405, z + Math.cos(a) * 0.405));
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), hi ? 18 : 7, 0.012, 5, false), PAINT);
  }

  // Four distinct fender crests: these are the signature 911 "eyes" over the wheels.
  if (hi) for (const q of [1, -1]) {
    k.add(new THREE.SphereGeometry(1, 20, 12), { ...PAINT, scale: [0.33, 0.105, 0.47], at: [q * 0.61, 0.855, 1.225] });
    k.add(new THREE.SphereGeometry(1, 20, 12), { ...PAINT, scale: [0.37, 0.120, 0.50], at: [q * 0.61, 0.905, -1.225] });
  }

  // The cabin is not a box: roof, screen and rear glass make one uninterrupted fastback.
  const roof = [
    [-0.66, 0.64, 1.245], [-0.36, 0.655, 1.300], [0.04, 0.660, 1.315],
    [0.38, 0.652, 1.292], [0.58, 0.630, 1.235]
  ];
  k.surf(roof.map(([z, w, y]) => xSteps.map(x => [x * w, y + 0.030 * (1 - x * x), z])), PAINT);
  const glassPanel = (rows, material = GLASS) => k.surf(rows.map(([z, w, y]) => xSteps.map(x => [x * w, y + 0.024 * (1 - x * x), z])), material);
  glassPanel([[0.56, 0.630, 1.230], [0.86, 0.700, 1.135], [1.18, 0.790, 0.995], [1.40, 0.835, 0.875]]);
  glassPanel([[-1.52, 0.820, 0.935], [-1.28, 0.765, 1.035], [-0.95, 0.700, 1.165], [-0.66, 0.640, 1.245]]);

  // Side glazing with a sharply raked windscreen, short B-pillar, and the iconic long rear quarter.
  const sideGlass = (q, rows) => k.surf(rows.map(([z, x0, y0, x1, y1]) => [[q * x0, y0, z], [q * x1, y1, z]]), GLASS, q > 0);
  for (const q of [1, -1]) {
    sideGlass(q, [[-1.48, 0.826, 0.935, 0.680, 1.020], [-0.82, 0.840, 1.025, 0.655, 1.255], [-0.37, 0.825, 1.100, 0.650, 1.300]]);
    sideGlass(q, [[-0.31, 0.820, 1.105, 0.650, 1.300], [0.34, 0.815, 1.055, 0.652, 1.285], [1.23, 0.845, 0.885, 0.680, 1.025]]);
    // B-pillar, window sill and thin bright roof edge.
    k.box(0.022, 0.230, 0.055, { ...BLACK, at: [q * 0.835, 1.175, -0.34] });
    k.box(0.018, 0.020, 1.88, { ...BLACK, at: [q * 0.844, 1.035, -0.15] });
    k.box(0.018, 0.016, 1.52, { ...CHROME, at: [q * 0.688, 1.276, -0.02] });
  }

  // Closed door gaps and flush handles retain the detail even when the door animation is idle.
  const ribbon = (q, pts, w = 0.009) => k.surf(pts.map(([z, y]) => [[q * 0.914, y - w, z], [q * 0.920, y + w, z]]), SEAM, q > 0);
  for (const q of [1, -1]) {
    ribbon(q, [[0.76, 0.39], [0.76, 0.82], [0.67, 0.91]], 0.007);
    ribbon(q, [[-1.08, 0.39], [-1.08, 0.87], [-0.98, 0.96]], 0.007);
    ribbon(q, [[0.76, 0.39], [0.36, 0.36], [-0.66, 0.36], [-1.08, 0.39]], 0.007);
    k.add(new THREE.CapsuleGeometry(0.012, 0.105, 4, 8), { ...PAINT, at: [q * 0.930, 0.745, -0.18], rot: [Math.PI / 2, 0, 0] });
  }

  // A low three-intake nose and recessed oval lamps prevent the front from reading as a flat hatchback.
  k.box(1.05, 0.115, 0.050, { ...BLACK, at: [0, 0.385, 2.285] });
  for (const q of [-1, 1]) {
    k.box(0.38, 0.150, 0.054, { ...BLACK, at: [q * 0.62, 0.405, 2.260], rot: [0, 0, q * -0.08] });
    k.add(new THREE.SphereGeometry(1, hi ? 20 : 10, hi ? 14 : 8), { ...BLACK, scale: [0.255, 0.042, 0.285], at: [q * 0.620, 0.815, 1.700], rot: [-0.34, 0, q * 0.08] });
    k.add(new THREE.SphereGeometry(1, hi ? 20 : 10, hi ? 14 : 8), { ...LENS, scale: [0.220, 0.048, 0.245], at: [q * 0.620, 0.827, 1.708], rot: [-0.34, 0, q * 0.08] });
    k.add(new THREE.SphereGeometry(1, hi ? 16 : 8, hi ? 10 : 6), { ...HEAD, scale: [0.132, 0.052, 0.148], at: [q * 0.620, 0.838, 1.715], rot: [-0.34, 0, q * 0.08] });
    // Porsche's four-point LED signature, represented as four individual emitters.
    for (const [dx, dz] of [[-.052, -.052], [.052, -.052], [-.052, .052], [.052, .052]]) k.add(new THREE.SphereGeometry(0.018, 8, 6), { ...DRL, at: [q * (0.620 + dx), 0.862, 1.720 + dz] });
  }

  // Rear-engine deck: recessed grille, a single light blade, diffuser and four real exhaust tubes.
  k.box(1.57, 0.115, 0.050, { ...SMOKE, at: [0, 0.755, -2.285] });
  k.box(1.42, 0.030, 0.062, { ...TAIL, at: [0, 0.770, -2.315] });
  k.box(0.28, 0.045, 0.066, { ...SMOKE, at: [0, 0.770, -2.334] });
  k.box(1.18, 0.095, 0.040, { ...BLACK, at: [0, 0.925, -2.205] });
  for (let i = -5; i <= 5; i++) k.box(0.90, 0.008, 0.028, { ...SEAM, at: [0, 0.910 + i * 0.014, -2.225 - Math.abs(i) * 0.002] });
  k.box(1.34, 0.13, 0.10, { ...BLACK, at: [0, 0.300, -2.280] });
  for (const x of [-0.37, -0.20, 0.20, 0.37]) k.cyl(0.048, 0.048, 0.120, { ...CHROME, at: [x, 0.255, -2.340], rot: [Math.PI / 2, 0, 0] }, hi ? 16 : 8);

  // Engine cover shut line, a restrained integrated lip (not a GT-style wing), mirrors and cabin.
  k.box(1.34, 0.016, 0.010, { ...SEAM, at: [0, 1.000, -1.575] });
  k.box(1.08, 0.035, 0.105, { ...PAINT, at: [0, 1.005, -1.915] });
  for (const q of [1, -1]) {
    k.add(new THREE.SphereGeometry(1, 12, 8), { ...PAINT, scale: [0.125, 0.065, 0.085], at: [q * 0.990, 0.915, 0.83] });
    k.box(0.055, 0.010, 0.075, { ...LENS, at: [q * 1.075, 0.915, 0.810] });
    k.box(0.40, 0.14, 0.46, { color: '#242329', rough: 0.76, at: [q * 0.32, 0.515, 0.13] });
    k.box(0.40, 0.52, 0.105, { color: '#242329', rough: 0.76, at: [q * 0.32, 0.760, -0.03], rot: [-0.19, 0, 0] });
  }
  k.box(1.18, 0.13, 0.38, { color: '#17181b', rough: 0.72, at: [0, 0.770, 1.05] })
    .box(0.95, 0.045, 0.62, { color: '#18191c', rough: 0.72, at: [0, 0.885, 0.86] })
    .add(new THREE.TorusGeometry(0.175, 0.016, 8, 24), { color: '#151619', rough: 0.65, at: [-0.34, 0.970, 0.75], rot: [0.62, 0, 0] })
    .box(0.23, 0.125, 0.018, { ...LENS, at: [0.12, 0.985, 0.74], rot: [-0.20, 0, 0] });
  return k;
}
