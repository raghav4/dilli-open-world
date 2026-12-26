// 992-generation Carrera. Dimensions, tyre sizes and tracks from Porsche's
// 2024 911 Carrera technical data. All profiles in metres, front towards +z.
import * as THREE from 'three';
import { Kit, EM } from '../core/kit.js';
import { TAU, lerp, smooth } from '../core/util.js';
import { M, curve, range } from './carBody.js';
import { box, tube } from './sportsCar.js';
import { badge } from './nameplate.js';
import { LIT } from './lamps.js';

const { BLACK, GLOSS, GLASS, RUBBER, SILVER, SEAM, CHROME, SMOKE, HEAD, DRL } = M;
const paint = { ...M.PAINT, rough: 0.236, metal: 0.36 };
const rim = { color: '#444b53', metal: 0.78, rough: 0.27 };
const tailLED = { color: '#e20a16', em: EM.tail, rough: 0.12 };
const seat = { color: '#483835', rough: 0.79 };
const sides = [-1, 1], front = 1.163, rear = front - 2.45;
const axles = [[front, 0.3353, 0.7985, 0.235], [rear, 0.35725, 0.7755, 0.295]];
const start = -2.251, end = 2.25, hinge = 0.667, latch = -0.61;
export const PORSCHE911 = {
  name: 'Porsche 911 Carrera', car: 1, cols: ['#1571cc', '#d7d9d5', '#101216', '#8d1017', '#696d70'],
  L: 4.542, W: 1.852, H: 1.302, wb: front - rear, m: 1520, dust: 0.11,
  acc: 15.4, top: 82, grip: 12.8, steer: 0.70, eng: 0.58,
  seat: [-0.354, -0.588, -0.171], wt: 9, ww: 0.235,
  wheels: axles.flatMap(([z, r, x, w]) => sides.map(s => [s * x, r, z, +(z === front), w])),
  plates: [[0, 0.381, 2.269, 0, 0], [0, 0.399, -2.267, 1, 0]],
  make: porsche911,
  doors: () => [{ side: -1, hx: -0.799, hz: hinge, turn: 1.04,
    zones: [[[latch, 0.243], [hinge, 0.243], [hinge, 0.842], [0.119, 1.178],
      [-0.08, 1.224], [-0.449, 1.213], [latch, 0.862]]],
    whole: (x, y, z) => x > 0.83 && y > 0.84 && z > 0.36 && z < 0.66,
    out: y => y < 0.862 ? 0.674 : 0.622, card: { y: 0.82, d: 0.051, col: [0.027, 0.023, 0.022] } }],
};

// Separate centre and fender lines. The front wings rise either side of the
// luggage lid; the rear wings swell out under the tapering quarter windows.
const stations = [
  [start, 0.733, 0.811, 0.827], [-2.18, 0.794, 0.859, 0.863],
  [-2.04, 0.862, 0.89, 0.903], [-1.79, 0.907, 0.931, 0.946],
  [-1.52, 0.924, 0.951, 0.976], [rear, 0.926, 0.936, 0.978],
  [-0.964, 0.907, 0.881, 0.931], [latch, 0.875, 0.821, 0.852],
  [-0.205, 0.853, 0.808, 0.823], [0.34, 0.855, 0.804, 0.823],
  [hinge, 0.887, 0.798, 0.843], [0.919, 0.907, 0.778, 0.863],
  [front, 0.92, 0.739, 0.881], [1.456, 0.914, 0.678, 0.861],
  [1.66, 0.894, 0.629, 0.816], [1.822, 0.874, 0.574, 0.719],
  [1.985, 0.837, 0.541, 0.596], [2.161, 0.773, 0.49, 0.529], [end, 0.71, 0.439, 0.479],
];
const [width, centre, wing] = [1, 2, 3].map(i => curve(stations.map(q => [q[0], q[i]])));
const sweep = z => 0.226 * smooth(-1.68, start, z) - 0.225 * smooth(1.65, end, z);
const roll = curve([[0, 0], [0.39, -0.004], [0.53, -0.009], [0.685, -0.002], [0.755, 0],
  [0.811, -0.007], [0.87, -0.024], [0.924, -0.058], [0.966, -0.099], [0.99, -0.145], [1, -0.191]]);
const edge = z => 1 - 0.62 * smooth(1.5, end, z) - 0.56 * smooth(-1.64, start, z)
  - 0.20 * smooth(0.46, 0, Math.abs(z - front)) - 0.12 * smooth(0.46, 0, Math.abs(z - rear));

// Shared tangent plane for the wing pressing and the lamp. Invert the two
// oblique lens axes in plan so the perimeter sits flush even at its outer edge.
const lensY = (u, v) => 0.682 + v * 0.132 - u * 0.021;
function deck(s, z, u, up = 0) {
  const x = width(z) * u, Z = z + sweep(z) * u ** 3.25;
  let y = lerp(centre(z), wing(z), smooth(0.36, 0.755, u)) + roll(u) * edge(z);
  if (z > 1.49 && u > 0.4) {
    const v = (1.81 - Z - (x - 0.641) * 0.032 / 0.151) / (0.169 - 0.015 * 0.032 / 0.151);
    const w = (x - 0.641 - 0.015 * v) / 0.151;
    y = lerp(y, lensY(w, v), smooth(1.67, 1.01, Math.hypot(w, v)) * smooth(1, 0.936, u));
  }
  return [s * x, y + up, Z];
}
const indent = curve([[0, 0.091], [0.055, 0.054], [0.115, 0.039], [0.21, 0.048],
  [0.39, 0.025], [0.62, 0.006], [0.78, 0], [0.9, -0.003], [1, 0]]);
const returnInset = curve([[0, 0.136], [0.115, 0.067], [0.325, 0.017], [0.51, 0],
  [0.745, 0.007], [0.88, 0.013], [0.949, 0.008], [1, 0]]);
function wall(s, z, t, extra = 0) {
  const [, y, Z] = deck(s, z, 1);
  let low = 0.148 + 0.041 * smooth(-1.71, start, z), lip = 0;
  for (const [hub, r] of axles) {
    const d = Math.abs(z - hub), a = r + 0.033;
    if (d < a) low = r + Math.sqrt(a * a - d * d);
    lip += smooth(a + 0.13, a, d);
  }
  const bumper = smooth(-1.67, start, z) + smooth(1.63, end, z);
  const tuck = lerp(indent(t), returnInset(t), bumper);
  return [s * (width(z) - (1 - lip) * tuck + extra), lerp(low, y, t), Z];
}
const unique = a => [...new Set(a)].sort((x, y) => x - y);
export function porsche911(hi) {
  const k = new Kit(), zs = stations.map(q => q[0]);
  if (hi) zs.push(...range(start, end, 48), ...range(1.54, 2.19, 23));
  for (const [hub, r, x, w] of axles) {
    const a = r + 0.033, arc = range(-TAU / 4, TAU / 4, hi ? 28 : 8);
    zs.push(hub - a - 0.012, hub + a + 0.012, ...arc.map(t => hub + (a - 1e-7) * Math.sin(t)));
    for (const s of sides) {
      const points = arc.map(t => [hub + a * Math.sin(t), r + a * Math.cos(t)]);
      points.unshift([hub - a - 0.012, 0.148]);
      points.push([hub + a + 0.012, 0.148]);
      k.surf(points.map(([z, y]) => [[s * width(z), y, z + sweep(z)], [s * (width(z) - 0.015), y, z],
        [s * 0.565, y, z], [s * 0.565, 0.147, z]]), (_, j) => j === 0 ? paint : RUBBER);
      if (hi) {
        k.surf(arc.map(t => [0, 0.007, 0.019, 0.031].map(d => {
          const z = hub + (a + d) * Math.sin(t);
          return [s * (width(z) + (d === 0.007 ? 0.006 : 0.001)), r + (a + d) * Math.cos(t), z + sweep(z)];
        })), paint);
        box(k, { color: '#ba1a10', rough: 0.38 }, [s * (x + w * 0.225), r + 0.005, hub + (hub > 0 ? -0.149 : 0.146)],
          0.065, 0.189, 0.079, 0.021);
      }
    }
  }
  const rows = unique(zs);
  const U = hi ? [0, 0.17, 0.33, 0.394, 0.446, 0.508, 0.555, 0.588, 0.621, 0.655, 0.689, 0.723, 0.755, 0.782, 0.813, 0.842,
    0.868, 0.897, 0.924, 0.946, 0.969, 0.988, 1] : [0, 0.42, 0.55, 0.75, 0.899, 0.966, 1];
  const T = hi ? [0, 0.055, 0.115, 0.18, 0.25, 0.36, 0.485, 0.6, 0.72, 0.82, 0.915, 0.96, 1] : [0, 0.17, 0.61, 1];
  box(k, RUBBER, [0, 0.184, 0], 1.238, 0.086, 4.04);
  for (const s of sides) {
    // Loft the wing and door in the same patch. The shared normal on the
    // shoulder carries the highlight smoothly down past the wheel opening.
    const down = T.slice(0, -1).reverse();
    k.surf(rows.map(z => [...U.map(u => deck(s, z, u)), ...down.map(t => wall(s, z, t))]),
      (i, j) => {
        // End the skin at the door card so no horizontal ledge crosses
        // the opening when the frameless window swings out.
        const door = rows[i] >= latch && rows[i + 1] <= hinge;
        if (rows[i] >= -1.52 && rows[i + 1] <= 0.919 && U[j + 1] <= (door ? 0.842 : 0.55)) return null;
        return j === U.length + down.length - 2 ? BLACK : paint;
      }, s < 0);
    for (const z of [start, end]) {
      // Rounded returns around both bumpers follow the crown out to the wings.
      k.surf(U.map(u => T.map(t => face(z, s, u, t))), (_, j) => j === 0 ? BLACK : paint);
    }
    if (hi) {
      for (const z of [latch, hinge]) {
        const bottom = wall(s, z, 0)[1], high = wall(s, z, 1)[1];
        const a = (0.243 - bottom) / (high - bottom);
        k.surf(range(a, 1, 12).map(t => [-0.003, 0.003].map(d => wall(s, z + d, t, 0.003))), SEAM);
        k.surf(range(0.883, 1, 10).map(u => [-0.003, 0.003].map(d => deck(s, z + d, u, 0.002))), SEAM);
      }
      k.surf(range(latch, hinge, 24).map(z => [0.241, 0.248].map(y => wall(s, z, (y - 0.148) / (wall(s, z, 1)[1] - 0.148), 0.004))), SEAM);
      box(k, GLOSS, [s * 0.868, 0.68, -0.429], 0.021, 0.037, 0.185, 0.01, [0, -s * 0.073, 0]);
      box(k, paint, [s * 0.875, 0.685, -0.432], 0.026, 0.023, 0.166, 0.009, [0, -s * 0.073, 0]);
      const line = range(0.982, 2.116, 32).map(z => deck(s, z, 0.505 - (z - 1) * 0.04, 0.002));
      tube(k, SEAM, line, 0.0036);
      tube(k, SEAM, range(0, 0.461, 16).map(u => deck(s, 2.116, u, 0.002)), 0.0036);
      tube(k, BLACK, [[s * 0.79, 0.797, 0.555], [s * 0.843, 0.848, 0.547], [s * 0.904, 0.887, 0.521]], 0.026, 7);
      const shell = [s * 0.914, 0.904, 0.524];
      k.add(new THREE.SphereGeometry(1, 20, 12), { ...paint, at: shell, scale: [0.103, 0.062, 0.082] });
      k.add(new THREE.SphereGeometry(1, 16, 8), { ...BLACK, at: [s * 0.914, 0.897, 0.474], scale: [0.094, 0.055, 0.042] });
      k.add(new THREE.SphereGeometry(1, 16, 8), { ...M.LENS, at: [s * 0.914, 0.899, 0.445], scale: [0.081, 0.046, 0.017] });
    }
  }
  glasshouse(k, hi);
  trim(k, hi);
  return k;
}

// In profile the bumpers turn back under the chassis. Their corners match
// the side at every height, so the light ribbon follows the hips in plan.
const rearInset = curve([[0, 0.155], [0.11, 0.083], [0.27, 0.026], [0.46, 0],
  [0.64, 0.015], [0.785, 0.041], [0.87, 0.035], [0.948, 0.009], [1, 0]]);
const frontInset = curve([[0, 0.064], [0.08, 0.031], [0.4, 0.017], [0.69, 0.003], [0.842, 0], [1, 0]]);
function face(z, s, u, t, depth = 0) {
  const [x, y, Z] = deck(s, z, u), low = z > 0 ? 0.148 : 0.189;
  const inset = z > 0 ? frontInset(t) : rearInset(t);
  return [x - returnInset(t) * s * u ** 3, lerp(low, y, t), Z + Math.sign(z) * (depth - inset * (1 - u ** 3))];
}


// One continuous arcing roof from the trailing edge of the engine cover
// to the scuttle. Narrow the daylight opening as it flows into the haunch.
function glasshouse(k, hi) {
  // z, height on centreline, edge of roof, width at belt, lower window edge
  const profile = [
    [-1.79, 0.922, 0.51, 0.665, 0.909], [-1.62, 0.995, 0.53, 0.701, 0.947],
    [-1.39, 1.068, 0.552, 0.738, 0.962], [-1.185, 1.133, 0.571, 0.753, 0.963],
    [-1.07, 1.169, 0.589, 0.76, 0.946], [-0.79, 1.242, 0.604, 0.777, 0.891],
    [-0.494, 1.285, 0.613, 0.779, 0.855], [-0.237, 1.302, 0.622, 0.784, 0.842],
    [-0.014, 1.292, 0.621, 0.786, 0.832], [0.146, 1.254, 0.627, 0.787, 0.829],
    [0.312, 1.178, 0.651, 0.79, 0.823], [0.547, 1.035, 0.69, 0.8, 0.822],
    [0.761, 0.893, 0.743, 0.807, 0.826], [0.926, 0.774, 0.761, 0.811, 0.796],
  ];
  const [height, rail, belt, base] = [1, 2, 3, 4].map(i => curve(profile.map(q => [q[0], q[i]])));
  const Z = unique([...profile.map(q => q[0]), -1.581, -1.15, -0.644, -0.588, -0.545, -0.489,
    -0.435, 0.15, 0.183, 0.632, 0.729, 0.841, 0.891, ...range(-1.79, 0.926, hi ? 40 : 8)]);
  const U = hi ? [0, 0.18, 0.35, 0.53, 0.69, 0.815, 0.87, 0.919, 0.96, 1] : [0, 0.63, 0.87, 0.919, 1];
  const top = (s, z, u, dy = 0) => {
    const frontBow = smooth(0.075, 0.92, z), tailBow = smooth(-0.47, -1.79, z);
    return [s * rail(z) * u, height(z) - 0.021 * u * u - 0.028 * u ** 6 + dy, z + u * u * (0.117 * tailBow - 0.128 * frontBow)];
  };
  for (const s of sides) {
    k.surf(Z.map(z => U.map(u => top(s, z, u))), (i, j) => {
      const z = (Z[i] + Z[i + 1]) / 2;
      if (z > 0.15 && z < 0.891 || z > -1.581 && z < -0.588) {
        const edge = z > 0 ? 0.919 : 0.87;
        if (U[j] < edge && (z < 0 ? z > -1.54 && z < -0.644 : z > 0.183 && z < 0.841)) return GLASS;
        if (U[j] <= edge) return GLOSS;
      }
      return paint;
    }, s < 0);
    const side = (z, t) => {
      const [x, y, a] = top(1, z, 1);
      const y0 = base(a), b = Math.min(y - 0.009, y0);
      const rearTrim = smooth(-0.815, -1.199, a);
      const upper = Math.max(b, y - 0.021 - 0.097 * rearTrim);
      const low = Math.min(wing(a) - 0.11, b - 0.012);
      return [[s * belt(a), low, a], [s * belt(a), b - 0.012, a], [s * (belt(a) - 0.002), b, a],
        [s * lerp(belt(a), x, 0.395), lerp(b, upper, 0.52), a], [s * (x + 0.031), upper, a],
        [s * (x + 0.022), upper + 0.011, a], [s * x, y, a]][t];
    };
    k.surf(Z.map(z => [0, 1, 2, 3, 4, 5, 6].map(t => side(z, t))), (i, j) => {
      const z = (Z[i] + Z[i + 1]) / 2;
      if (z < -1.15 || z > 0.729 || j === 0 || j === 5) return paint;
      if (j === 1 || j === 4 || z > -0.545 && z < -0.435 || z < -1.07 || z > 0.632) return GLOSS;
      return GLASS;
    }, s > 0);
    if (hi) {
      tube(k, GLOSS, range(0.07, 0.85, 16).map(u => top(s, 0.802, u, 0.009)), 0.006);
      // Parallel vertical slats and the two narrow centre stop lamps.
      k.surf(range(-1.965, -1.609, 8).map(z => range(0, 0.566, 10).map(u => deck(s, z, u, 0.008))), GLOSS);
      for (let i = 0; i < 11; i++) {
        const u = 0.021 + i * 0.051;
        k.surf(range(-1.948, -1.627, 8).map(z => [u - 0.011, u, u + 0.011].map(v =>
          deck(s, z, v, v === u ? 0.031 : 0.019))), i ? rim : tailLED);
      }
    }
  }
  if (!hi) return;
  box(k, BLACK, [0, 0.213, 0], 1.46, 0.106, 2.21);
  box(k, BLACK, [0, 0.685, 0.694], 1.454, 0.235, 0.436, 0.062);
  box(k, BLACK, [0, 0.539, -1.05], 1.356, 0.612, 0.673, 0.066);
  box(k, seat, [0, 0.472, -0.077], 0.19, 0.213, 1.166, 0.03);
  for (const s of sides) {
    box(k, seat, [s * 0.354, 0.294, 0.019], 0.497, 0.122, 0.46, 0.051);
    box(k, seat, [s * 0.354, 0.654, -0.321], 0.474, 0.643, 0.148, 0.069, [-0.248, 0, 0]);
    box(k, seat, [s * 0.354, 1.006, -0.398], 0.271, 0.207, 0.131, 0.06, [-0.221, 0, 0]);
  }
  k.add(new THREE.TorusGeometry(0.166, 0.019, 8, 30), { ...BLACK, at: [-0.354, 0.774, 0.298], rot: [0.347, 0, 0] });
  box(k, rim, [-0.354, 0.765, 0.295], 0.32, 0.045, 0.053);
  box(k, BLACK, [0, 1.127, 0.31], 0.226, 0.064, 0.061, 0.021);
}


// An elliptical bowl tangent to the falling wing, with separate glass,
// projector, trim rings and the four characteristic points of light.
function headlight(k, s, hi) {
  const ring = range(0, TAU, hi ? 44 : 14);
  const point = (u, v, d) => [s * (0.641 + u * 0.151 + 0.015 * v + d * 0.218),
    lensY(u, v) + d * 0.77, 1.81 - v * 0.169 - u * 0.032 + d * 0.60];
  const layers = [[1.127, -0.027], [1.05, 0], [1.021, 0.004], [0.983, 0.007], [0.95, 0.009],
    [0.932, 0.01], [0.848, 0.012], [0.8, 0.014], [0.132, 0.021]];
  const finishes = [paint, paint, SEAM, rim, SILVER, GLOSS, rim, GLOSS];
  k.surf(layers.map(([r, d]) => ring.map(a => point(r * Math.cos(a), r * Math.sin(a), d))), i => finishes[i]);
  const bulb = (x, y, d, r, mat) => k.add(new THREE.SphereGeometry(1, hi ? 16 : 8, hi ? 9 : 5), {
    ...mat, at: point(x, y, d), scale: [r, r * 0.235, r * 1.06], rot: [0.659, 0, 0] });
  bulb(0, 0, 0.023, 0.065, M.LENS);
  bulb(0, 0, 0.028, 0.048, M.BALL);
  if (hi) {
    for (const v of sides) {
      k.surf(range(-0.593, 0.593, 10).map(u => [0.347, 0.393].map(y => point(u, v * (y + 0.088 * u * u), 0.037))), HEAD);
    }
    k.surf([0.787, 0.815].map(r => ring.map(a => point(r * Math.cos(a), r * Math.sin(a), 0.027))), SILVER);
  }
  for (const u of sides) for (const v of sides) bulb(u * 0.49, v * 0.425, 0.031, 0.019, DRL);
}

function trim(k, hi) {
  const badgeMat = { color: '#d7a548', rough: 0.24, metal: 0.59 };
  for (const s of sides) {
    headlight(k, s, hi);
    const strip = (z, from, to, a, b, offset, mat) =>
      k.surf(range(from, to, hi ? 24 : 8).map(u =>
        range(a, b, Math.ceil((b - a) * (hi ? 17 : 7))).map(y => face(z, s, u, y, offset))), mat);
    // Horizontal radiator slats set back inside a gloss surround.
    strip(end, 0, 0.986, 0.068, 0.812, 0.007, GLOSS);
    strip(end, 0.482, 0.537, 0.047, 0.747, 0.015, paint);
    strip(end, 0, 0.96, 0.013, 0.083, 0.016, rim);
    strip(end, 0.601, 0.939, 0.639, 0.72, 0.015, M.LENS);
    strip(end, 0.621, 0.927, 0.661, 0.69, 0.018, DRL);
    if (hi) for (let i = 0; i < 4; i++) {
      const t = 0.141 + i * 0.103;
      strip(end, 0.549, 0.956, t, t + 0.031, 0.013, rim);
      strip(end, 0, 0.477, t, t + 0.028, 0.013, rim);
    }
    // Wrap the single ribbon of light around the trailing corners.
    strip(start, 0, 0.991, 0.793, 0.939, 0.011, GLOSS);
    strip(start, 0.498, 0.974, 0.81, 0.931, 0.014, SMOKE);
    strip(start, 0, 0.975, 0.883, 0.919, 0.018, tailLED);
    strip(start, 0.676, 0.953, 0.833, 0.875, 0.018, tailLED);
    strip(start, 0.693, 0.833, 0.816, 0.835, 0.018, { ...M.LENS, em: LIT.rev });
    strip(start, 0, 0.985, 0.009, 0.247, 0.012, BLACK);
    strip(start, 0.707, 0.969, 0.29, 0.324, 0.014, SMOKE);
    if (!hi) continue;
    // Twin oval tailpipes, with inset soot-black bores and rolled bright lips.
    const ring = range(0, TAU, 26);
    k.surf([[1, -2.052], [1, -2.204], [0.936, -2.213], [0.823, -2.213], [0.818, -2.183], [0.012, -2.179]]
      .map(([r, z]) => ring.map(a => [s * (0.484 + 0.102 * r * Math.cos(a)), 0.273 + 0.053 * r * Math.sin(a), z])),
    i => [rim, SILVER, CHROME, GLOSS, SEAM][i]);
    strip(start, 0.837, 0.998, 0.128, 0.28, 0.016, GLOSS);
    for (let i = 0; i < 2; i++) strip(start, 0.846, 0.988, 0.166 + i * 0.053, 0.182 + i * 0.053, 0.023, rim);
    const shut = range(-2.181, -1.665, 14).map(z => deck(s, z, 0.646, 0.003));
    tube(k, SEAM, shut, 0.003);
    tube(k, SEAM, range(0, 0.646, 16).map(u => deck(s, -2.181, u, 0.003)), 0.003);
  }
  box(k, BLACK, [0, 0.381, 2.251], 0.525, 0.143, 0.022);
  box(k, GLOSS, [0, 0.399, -2.239], 0.539, 0.159, 0.042, hi ? 0.015 : 0);
  if (!hi) return;
  badge(k, 'PORSCHE', [0, 0.652, -2.227], 0.505, 0.034);
  const shield = [[0, -0.041], [-0.028, -0.011], [-0.032, 0.032], [0, 0.04], [0.032, 0.032], [0.028, -0.011], [0, -0.041]];
  k.surf([1, 0.8, 0.46, 0.02].map(r => shield.map(([x, y]) => deck(Math.sign(x), 2.032 - y * r, Math.abs(x) * r / 0.85, 0.008))),
    i => [badgeMat, SMOKE, badgeMat][i]);
}
