// Temerario Spyder, roof stowed. Metres, +z forward, -x driver's side.
// Lamborghini's Spyder brochure, pp. 32–33: 255/35 R20 and 325/30 R21,
// different tracks, 2658 mm between the axles. Body stations are hand fitted.
import * as THREE from 'three';
import { box, tube } from './sportsCar.js';
import { LIT } from './lamps.js';
import { Kit, EM } from '../core/kit.js';
import { TAU, lerp, smooth } from '../core/util.js';
import { M, range, curve } from './carBody.js';
import { badge } from './nameplate.js';

const { BLACK, GLOSS, SEAM, GLASS, HEAD, SMOKE } = M;
const paint = { ...M.PAINT, rough: 0.225, metal: 0.37 };
const carbon = { color: '#25282c', rough: 0.32, metal: 0.41 };
const titanium = { color: '#81868a', rough: 0.31, metal: 0.84 };
const gold = { color: '#eeb954', rough: 0.28, metal: 0.63 };
const leather = { color: '#262529', rough: 0.72 };
const led = { color: '#effbff', rough: 0.14, em: EM.head };
const ruby = { color: '#f3121a', rough: 0.17, em: EM.tail };
const sides = [-1, 1], F = 1.236, R = F - 2.658, nose = 2.32, tail = -2.29;
const axles = [[F, 0.34325, 0.861, 0.255], [R, 0.3642, 0.835, 0.325]];
const hinge = 0.72, post = -0.53;
export const TEMERARIO = {
  name: 'Lamborghini Temerario Spyder', car: 1, cols: ['#ff6509'],
  L: 4.706, W: 1.996, H: 1.201, wb: F - R, m: 1805, dust: 0.075,
  // Effective wheel power per kg, tuned for 2.8 s / 7.3 s to 100 / 200 km/h.
  power: 291, acc: 10.1, braking: 12.6, top: 343 / 3.6, grip: 13.7, steer: 0.60, eng: 1, freeRev: true,
  seat: [-0.365, -0.609, -0.21], wt: 8, ww: 0.255,
  wheels: axles.flatMap(([z, r, x, w]) => sides.map(s => [s * x, r, z, +(z === F), w])),
  plates: [[0, 0.301, 2.32, 0, 0], [0, 0.458, -2.301, 1, 0]],
  make: temerario,
  doors: () => [{ side: -1, hx: -0.862, hz: hinge, turn: 1.07, zones: [], out: () => Infinity,
    whole: (x, y, z) => x > 0.687 && z < hinge && z > post && y > 0.221 &&
      (y < (z < 0.42 ? 0.84 : 0.807) || (x > 0.795 && z > 0.42 && z < 0.64)) }],
};

// Width, height at the centre, shoulder height, and crest lift. The two crests
// over the tyres stay high as the centre of the bonnet falls towards the badge.
const sections = [
  [tail, 0.867, 0.895, 0.84, 0.008], [-2.13, 0.944, 0.892, 0.878, 0.027],
  [-1.83, 0.986, 0.92, 0.926, 0.042], [R, 0.998, 0.953, 0.94, 0.043],
  [-1.02, 0.99, 0.967, 0.913, 0.044], [-0.77, 0.966, 0.929, 0.861, 0.043],
  [post, 0.935, 0.862, 0.794, 0.039], [-0.13, 0.914, 0.807, 0.761, 0.032],
  [0.35, 0.927, 0.782, 0.746, 0.035], [hinge, 0.965, 0.769, 0.763, 0.038],
  [1.02, 0.984, 0.738, 0.771, 0.043], [F, 0.99, 0.708, 0.766, 0.047],
  [1.53, 0.982, 0.648, 0.711, 0.055], [1.8, 0.966, 0.582, 0.637, 0.053],
  [2.09, 0.925, 0.501, 0.548, 0.033], [2.23, 0.897, 0.465, 0.501, 0.019],
  [nose, 0.863, 0.422, 0.454, 0.009],
];
const [width, middle, shoulder, lift] = [1, 2, 3, 4].map(i => curve(sections.map(p => [p[0], p[i]])));
const sweep = z => 0.164 * smooth(-1.91, tail, z) - 0.284 * smooth(1.7, nose, z);
const crest = curve([[0, 0], [0.43, -0.14], [0.48, 0.23], [0.63, 0.47], [0.805, 1], [0.904, 0.93], [0.977, 0.45], [1, 0]]);
function top(s, z, u, dy = 0) {
  const y = lerp(middle(z), shoulder(z), smooth(0.32, 0.91, u)) + lift(z) * crest(u);
  return [s * u * width(z), y + dy, z + sweep(z) * u ** 2.6];
}
const sill = 0.222;
function arch(z) {
  for (const [c, r] of axles) {
    const a = r + 0.034, dz = Math.abs(z - c);
    if (dz <= a) return r + Math.sqrt(Math.max(0, a * a - dz * dz));
  }
  return sill + 0.137 * smooth(-1.865, tail, z) - 0.055 * smooth(1.75, nose, z);
}
function side(s, z, t, dx = 0) {
  const y = lerp(arch(z), shoulder(z), t);
  const inset = smooth(-1.02, post, z) * smooth(0.92, -0.48, z);
  const crease = smooth(0.68, 0.62, t) * smooth(0, 0.56, t);
  const tuck = (1 - t) ** 2 * (0.054 + inset * 0.054) + inset * 0.115 * crease;
  const flare = Math.max(...axles.map(([c]) => smooth(0.53, 0.395, Math.abs(z - c))));
  return [s * (width(z) - tuck * (1 - flare) + dx), y, z + sweep(z)];
}

function temerario(hi) {
  const k = new Kit();
  const zs = sections.map(p => p[0]);
  if (hi) zs.push(...range(tail, nose, 42));
  for (const [c, r] of axles) {
    const a = r + 0.034;
    zs.push(c - a - 0.012, c + a + 0.012, ...range(-TAU / 4, TAU / 4, hi ? 26 : 8).map(t => c + (a - 1e-7) * Math.sin(t)));
  }
  const rows = [...new Set(zs)].sort((a, b) => a - b);
  const cols = hi ? [0, 0.2, 0.365, 0.425, 0.475, 0.52, 0.63, 0.735, 0.805, 0.866, 0.91, 0.956, 0.983, 1] : [0, 0.45, 0.81, 0.945, 1];
  const levels = hi ? [0, 0.04, 0.16, 0.32, 0.48, 0.59, 0.627, 0.665, 0.70, 0.84, 0.962, 1] : [0, 0.55, 0.69, 1];
  box(k, BLACK, [0, 0.151, 0], 1.26, 0.085, 4.14);
  for (const s of sides) {
    const p = (x, y, z) => [s * x, y, z];
    k.surf(rows.map(z => levels.map(t => side(s, z, t))), paint, s > 0);
    // Leave the cockpit open between the front and rear bulkheads.
    for (const end of [-1, 1]) {
      const deck = rows.filter(z => end > 0 ? z >= hinge : z <= post);
      k.surf(deck.map(z => cols.map(u => top(s, z, u))), paint, s < 0);
    }
    const door = rows.filter(z => z >= post && z <= hinge);
    k.surf(door.map(z => [p(0.719, shoulder(z) + 0.023, z), p(0.784, shoulder(z) + lift(z), z),
      top(s, z, 0.91), top(s, z, 0.972), top(s, z, 1)]), paint, s < 0);
    k.surf(door.map(z => [p(0.708, 0.222, z), p(0.696, 0.605, z), p(0.699, shoulder(z) + 0.035, z),
      p(0.72, shoulder(z) + 0.042, z), p(0.751, shoulder(z) + 0.038, z), p(0.785, shoulder(z) + lift(z), z)]),
    (_, j) => j < 2 ? leather : GLOSS);
    k.surf(door.map(z => [side(s, z, 0), p(0.708, 0.222, z)]), BLACK);
    for (const z of [post, hinge]) {
      const edge = z + (z === post ? 0.002 : -0.002);
      k.surf(levels.map(t => [side(s, edge, t), p(0.708, side(s, edge, t)[1], edge)]), BLACK);
      if (hi) k.surf(levels.map(t => [-0.004, 0.004].map(d => side(s, z + d, t, 0.003))), SEAM);
    }
    for (const [c, r, x, w] of axles) {
      const a = r + 0.034, angles = range(-TAU / 4, TAU / 4, hi ? 30 : 10);
      const hoop = angles.map(t => [c + a * Math.sin(t), r + a * Math.cos(t)]);
      hoop.unshift([c - a - 0.012, sill]); hoop.push([c + a + 0.012, sill]);
      k.surf(hoop.map(([z, y]) => [p(width(z), y, z + sweep(z)), p(width(z) - 0.022, y + 0.001, z),
        p(0.61, y + 0.002, z), p(0.61, 0.148, z)]), (_, j) => j ? SEAM : paint);
      if (hi) {
        k.surf(angles.map(t => [0, 0.006, 0.016, 0.028].map(d => {
          const z = c + (a + d) * Math.sin(t);
          return p(width(z) + (d === 0.006 ? 0.005 : 0.001), r + (a + d) * Math.cos(t), z + sweep(z));
        })), paint);
        const rear = c === R;
        box(k, paint, p(x + w * 0.227, r + 0.011, c + (rear ? 0.157 : -0.159)), 0.064, rear ? 0.173 : 0.223, 0.085, 0.023);
      }
    }
    // Deep side scoop with a separate leading edge wrapping around the door.
    k.surf([[-0.95, 0.494, 0.502, 0.974], [-0.87, 0.294, 0.647, 0.969], [-0.72, 0.283, 0.691, 0.95],
      [post, 0.356, 0.632, 0.938]].map(([z, y, h, x]) => [p(x, y, z), p(x - 0.026, lerp(y, h, 0.2), z),
      p(x - 0.038, lerp(y, h, 0.76), z), p(x, h, z)]), GLOSS);
    k.surf([[-0.93, 0.492, 0.504, 0.984], [-0.846, 0.309, 0.619, 0.995], [-0.73, 0.288, 0.694, 0.978],
      [post, 0.356, 0.632, 0.956]].map(([z, y, h, x]) => [p(x - 0.11, y, z), p(x - 0.033, y - 0.012, z),
      p(x, h, z), p(x - 0.012, h + 0.014, z), p(x - 0.06, h + 0.019, z)]),
    (_, j) => j === 1 ? SEAM : j === 2 ? carbon : paint);
    k.surf([[-0.995, 0.289, 0.991], [-0.892, 0.286, 0.991], [post, 0.219, 0.941],
      [0, 0.219, 0.917], [0.62, 0.219, 0.947], [0.848, 0.219, 0.98]].map(([z, h, x]) =>
      [p(0.61, 0.11, z), p(x + 0.003, 0.11, z), p(x + 0.003, 0.143, z), p(x - 0.023, 0.16, z),
        p(x - 0.016, h - 0.016, z), p(x, h, z), p(0.754, 0.219, z)]),
    (_, j) => j < 3 ? carbon : j === 5 ? GLOSS : paint, s > 0);
    if (hi) {
      for (let i = 0; i < 5; i++) {
        const y = 0.371 + i * 0.055;
        k.surf([[-0.839, 1.0], [-0.743, 0.983], [-0.591, 0.968]].map(([z, x]) =>
          [p(x, y, z), p(x, y + 0.009, z)]), carbon);
      }
      // Flush pull and the three small enamel strips on the skirt.
      const handle = (z, t, d) => side(s, z, t, d);
      k.surf([-0.438, -0.426, -0.308, -0.287].map((z, i) => [handle(z, i === 0 || i === 3 ? 0.772 : 0.737, 0.005),
        handle(z, 0.795, 0.005)]), carbon);
      for (const [i, color] of ['#159052', '#f6f2eb', '#cf1717'].entries())
        box(k, { color }, p(0.958 + i * 0.004, 0.20, -0.73 - i * 0.046), 0.008, 0.012, 0.046);
      tube(k, SEAM, range(0.965, 2.188, 30).map(z => top(s, z, lerp(0.603, 0.471, (z - 0.965) / 1.223), 0.002)), 0.003);
      tube(k, SEAM, range(0, 0.471, 10).map(u => top(s, 2.188, u, 0.002)), 0.003);
    }
    mirror(k, s, hi);
  }
  front(k, hi, cols);
  rear(k, hi, cols);
  cockpit(k, hi);
  return k;
}

function mirror(k, s, hi) {
  const p = (x, y, z) => [s * x, y, z];
  k.surf([[0.813, 0.785, 0.558], [0.866, 0.811, 0.565], [0.957, 0.914, 0.566], [0.99, 0.926, 0.561]]
    .map(([x, y, z]) => [p(x, y, z - 0.055), p(x + 0.015, y, z + 0.038), p(x - 0.043, y, z + 0.049), p(x - 0.041, y, z - 0.05), p(x, y, z - 0.055)]), GLOSS);
  k.surf([[0.895, 0.022], [0.938, 0.054], [1.062, 0.061], [1.113, 0.043], [1.123, 0.004]]
    .map(([x, h]) => [[-0.73, -0.055], [-1, 0.014], [-0.38, 0.068], [0.08, 0.067], [0.84, 0.019],
      [1, -0.046], [0.78, -0.062], [-0.73, -0.055]].map(([y, z]) => p(x, 0.943 + y * h, 0.545 + z))),
  (_, j) => j < 3 || j === 6 ? GLOSS : paint);
  if (hi) box(k, M.LENS, p(1.013, 0.947, 0.485), 0.18, 0.068, 0.011, 0.005);
}

// Nested, swept hexagons: the outer bezel, luminous edge, inner reveal and
// dark throat each sit at different depths. Also used for the exhaust surround.
function hex(k, x, y, w, h, zAt, layers) {
  const corners = [[-1, 0], [-0.71, 1], [0.71, 1], [1, 0], [0.71, -1], [-0.71, -1], [-1, 0]];
  const loops = layers.map(([r, d]) => corners.map(([a, b]) => {
    const u = x + a * w * r, v = y + b * h * r;
    return [u, v, zAt(u, v) + d];
  }));
  for (let i = 1; i < layers.length; i++) k.surf([loops[i - 1], loops[i]], layers[i][2]);
  const q = loops.at(-1);
  k.surf([[q[0], q[1], q[2], q[3]], [q[0], q[5], q[4], q[3]]], SEAM);
}

function front(k, hi, cols) {
  const lip = u => nose - 0.284 * u ** 2.6;
  for (const s of sides) {
    const p = (x, y, z) => [s * x, y, z];
    // The tip of the nose overhangs three air passages. Splitter climbs at
    // the corners, with the coloured vanes leaned inwards above it.
    k.surf(cols.map(u => {
      const [x, y, z] = top(s, nose, u);
      return [[x, y, z], [x, y - 0.014, z + 0.004], [x, y - 0.036, z - 0.008], [x, y - 0.043, z - 0.088]];
    }), (_, j) => j === 2 ? carbon : paint);
    k.surf(cols.map(u => {
      const x = u * 0.863, z = lip(u);
      return [p(x, 0.142, z - 0.036), p(x, 0.259, z - 0.085), p(x, 0.416, z - 0.067)];
    }), SEAM);
    k.surf(cols.map(u => {
      const x = u * 0.913, z = lip(u) + 0.033, y = 0.106 + 0.037 * u ** 4;
      return [p(x, y, 1.76), p(x, y, z - 0.013), p(x, y + 0.023, z), p(x, y + 0.033, z - 0.008), p(x, y + 0.052, z - 0.142)];
    }), (_, j) => j === 2 ? titanium : carbon);
    k.surf([[0.305, 0.132, 2.318], [0.447, 0.143, 2.296], [0.62, 0.151, 2.211], [0.816, 0.161, 2.099],
      [0.898, 0.184, 2.019]].map(([x, y, z]) => [p(x, y, z), p(x, y + 0.014, z - 0.013), p(x, y + 0.024, z - 0.162)]), paint);
    k.surf([[0.288, 0.144, 2.324, 0.163], [0.338, 0.209, 2.303, 0.153], [0.407, 0.334, 2.26, 0.069]]
      .map(([x, y, z, d]) => [p(x, y, z - 0.132), p(x, y, z), p(x + d, y, z - d * 0.283), p(x + d, y, z - 0.137)]),
    (_, j) => j === 1 ? paint : carbon);
    k.surf([[0.783, 0.158, 2.13], [0.836, 0.313, 2.102], [0.785, 0.417, 2.074]]
      .map(([x, y, z], i) => [p(x, y, z), p(0.869, y, 2.037), side(s, nose, [0, 0.51, 0.90][i])]), paint);
    const lightZ = x => 2.274 - 0.49 * (Math.abs(x) - 0.5);
    hex(k, s * 0.675, 0.312, 0.157, 0.086, lightZ, [[1.19, -0.062], [1.075, 0.003, GLOSS],
      [0.984, 0.009, titanium], [0.94, 0.016, GLOSS], [0.797, 0.017, led], [0.74, 0.006, M.LENS], [0.70, -0.039, BLACK]]);
    // Narrow swept headlamps follow the fender skin instead of sitting on a
    // vertical plane. Individual projector lenses live inside the black recess.
    const lamp = (t, v, raise) => top(s, lerp(2.212, 2.122, t) - v * (0.043 + 0.066 * Math.sin(t * Math.PI)),
      0.461 + t * 0.492 - v * 0.038, raise);
    k.surf(range(0, 1, hi ? 16 : 5).map(t => [lamp(t, 0, 0.005), lamp(t, 0.09, 0.008),
      lamp(t, 0.92, 0.009), lamp(t, 1, 0.006)]), (_, j) => j === 1 ? GLOSS : carbon);
    k.surf(range(0.12, 0.91, hi ? 12 : 4).map(t => [lamp(t, 0.17, 0.012), lamp(t, 0.27, 0.012)]), HEAD);
    if (!hi) continue;
    for (const t of [0.49, 0.673, 0.825]) {
      const pos = lamp(t, 0.55, 0.014);
      k.add(new THREE.SphereGeometry(1, 10, 6), { ...M.LENS, at: pos, scale: [0.033, 0.014, 0.033] });
      k.add(new THREE.SphereGeometry(1, 10, 6), { ...led, at: [pos[0], pos[1] + 0.009, pos[2] + 0.012], scale: [0.019, 0.012, 0.017] });
    }
    for (let j = 0; j < 6; j++) {
      const y = 0.163 + j * 0.04;
      k.surf(range(0, 0.323 + j * 0.012, 6).map(x => [p(x, y, 2.289 - x * x * 0.34), p(x, y + 0.012, 2.29 - x * x * 0.34)]), carbon);
    }
    k.surf([1.68, 1.724, 1.84, 1.86].map((z, i) => [0, 0.038, 0.075].map(t =>
      side(s, z, 0.513 + t * (i === 0 || i === 3 ? 0.35 : 1), 0.003))), (_, j) => j ? GLOSS : M.LENS);
  }
  box(k, BLACK, [0, 0.299, 2.296], 0.522, 0.14, 0.028);
  if (hi) {
    const shield = (x, y, d) => [x, 0.451 + y * 0.53 + d, 2.261 - y];
    const loop = [[0, 0.034], [0.037, 0.024], [0.03, -0.013], [0, -0.045], [-0.03, -0.013], [-0.037, 0.024], [0, 0.034]];
    k.surf([1, 0.87, 0.01].map(r => loop.map(([x, y]) => shield(x * r, y * r, 0.004))), i => i ? GLOSS : gold);
    tube(k, gold, [[-0.02, 0.008], [-0.014, -0.008], [-0.003, 0.005], [0.014, 0.003], [0.018, 0.02]].map(([x, y]) => shield(x, y, 0.008)), 0.004);
  }
}

function rear(k, hi, cols) {
  const back = x => -2.29 + 0.164 * (Math.abs(x) / 0.867) ** 2.6;
  for (const s of sides) {
    const p = (x, y, z) => [s * x, y, z];
    k.surf(cols.map(u => {
      const [x, y, z] = top(s, tail, u);
      return [[x, y, z], [x, y + 0.011, z - 0.027], [x, y - 0.015, z - 0.031],
        [x, y - 0.065, z], [x, y - 0.091, z + 0.034], [x, 0.589, z + 0.051],
        [x * 0.95, 0.563, z + 0.011], [x * 0.95, 0.371, z + 0.032], [x * 0.91, 0.304, z + 0.049]];
    }), (_, j) => [paint, paint, paint, GLOSS, SEAM, carbon, carbon, BLACK][j]);
    k.surf([[0.613, 0.603, 0.303], [0.673, 0.617, 0.211], [0.755, 0.621, 0.252], [0.865, 0.659, 0.36]]
      .map(([x, y, low]) => [p(x, low, back(x) + 0.109), p(x, low, back(x)), p(x, y - 0.027, back(x) - 0.012),
        p(x, y, back(x) - 0.011), p(x, y + 0.016, back(x) + 0.052)]), (_, j) => j === 3 ? GLOSS : paint);
    hex(k, s * 0.659, 0.737, 0.192, 0.066, back, [[1.185, 0.04], [1.07, -0.013, GLOSS],
      [0.996, -0.017, SMOKE], [0.819, -0.018, ruby], [0.775, -0.016, SMOKE], [0.72, 0.004, GLOSS]]);
    k.surf([[0, 0.37, -2.31], [0.32, 0.373, -2.30], [0.515, 0.377, -2.271], [0.651, 0.341, -2.231]]
      .map(([x, y, z]) => [p(x, y, z + 0.082), p(x, y - 0.045, z - 0.015), p(x, 0.198, z), p(x, 0.12, -1.866)]),
    (_, j) => j === 0 ? carbon : BLACK);
    for (const x of hi ? [0.104, 0.297, 0.47, 0.596] : [0.32]) {
      const fin = t => [p(x + t, 0.325, -2.332 + x * x * 0.24), p(x + t, 0.157, -2.311 + x * x * 0.24),
        p(x + t, 0.102, -1.824), p(x + t, 0.235, -1.824)];
      k.quadPts(...fin(0), carbon);
      k.surf([fin(0), fin(0.015)], carbon);
    }
    box(k, { ...M.LENS, em: LIT.rev }, p(0.655, 0.733, back(0.655) - 0.008), 0.158, 0.012, 0.012, 0, [0, -s * 0.305, 0]);
    if (hi) {
      for (let i = 0; i < 5; i++) {
        const x = 0.266 + i * 0.038;
        box(k, carbon, p(x, 0.628, back(x) + 0.018), 0.018, 0.076, 0.071, 0, [0, 0, s * 0.41]);
      }
      box(k, SMOKE, p(0.765, 0.447, -2.207), 0.136, 0.023, 0.026, 0, [0, -s * 0.37, 0]);
    }
  }
  box(k, GLOSS, [0, 0.455, -2.27], 0.58, 0.171, 0.044);
  box(k, ruby, [0, 0.852, -2.313], 0.395, 0.017, 0.029);
  hex(k, 0, 0.725, 0.251, 0.09, () => -2.29, [[1.13, 0.032], [1, -0.043, carbon], [0.905, -0.045, titanium], [0.816, 0.018, BLACK]]);
  if (!hi) return;
  for (const s of sides) {
    const hoop = range(0, TAU, 24);
    k.surf([[0.071, -2.265], [0.071, -2.326], [0.064, -2.326], [0.059, -2.272]].map(([r, z]) =>
      hoop.map(a => [s * 0.093 + 1.15 * r * Math.cos(a), 0.725 + r * Math.sin(a), z])), i => i === 1 ? titanium : BLACK);
  }
  box(k, BLACK, [0, 0.59, -2.288], 0.426, 0.055, 0.02);
  badge(k, 'LAMBORGHINI', [0, 0.59, -2.301], 0.34, 0.029);
  for (const [i, color] of ['#e1291f', '#f9f8f4', '#009759'].entries())
    box(k, { color }, [(i - 1) * 0.018, 0.242, -2.33], 0.018, 0.097, 0.008);
}

function cockpit(k, hi) {
  const w = hi ? range(-1, 1, 28) : range(-1, 1, 8);
  // Double curvature: a bowed leading edge at the scuttle and a much tighter
  // arc along the header, with the outer edges leaning in towards the seats.
  const screen = (t, u) => {
    const bow = 1 - u * u;
    return [u * lerp(0.783, 0.602, t), lerp(0.779 - bow * 0.025, 1.142 + bow * 0.034, t) + 0.023 * Math.sin(t * Math.PI),
      lerp(0.725 + bow * 0.231, 0.008 + bow * 0.102, t)];
  };
  k.surf([0, 0.035, 0.12, 0.27, 0.5, 0.735, 0.92, 0.969, 1].map(t => w.map(u => screen(t, u))),
    (i, j) => i === 0 || i === 7 || j === 0 || j === w.length - 2 ? GLOSS : GLASS);
  k.surf(w.map(u => {
    const [x, y, z] = screen(1, u);
    return [[x, y - 0.022, z + 0.023], [x, y + 0.013, z + 0.022], [x, y + 0.025, z - 0.054],
      [x, y + 0.018, z - 0.088], [x, y - 0.025, z - 0.083], [x, y - 0.032, z + 0.016]];
  }), (_, j) => j > 2 ? BLACK : GLOSS);
  box(k, BLACK, [0, 0.176, 0.105], 1.446, 0.074, 1.77);
  box(k, BLACK, [0, 0.523, -0.569], 1.44, 0.679, 0.102);
  box(k, leather, [0, 0.561, 0.727], 1.414, 0.327, 0.349, hi ? 0.066 : 0);
  box(k, carbon, [0, 0.688, 0.661], 1.41, 0.088, 0.309, hi ? 0.043 : 0);
  box(k, BLACK, [0, 0.336, 0.047], 0.214, 0.308, 1.08, hi ? 0.04 : 0);
  for (const s of sides) {
    const p = (x, y, z) => [s * x, y, z];
    k.surf(range(0, 1, hi ? 12 : 4).map(t => {
      const [x, y, z] = screen(t, 1);
      return [p(x - 0.038, y - 0.031, z - 0.044), p(x + 0.012, y - 0.028, z - 0.065), p(x + 0.035, y, z - 0.023),
        p(x + 0.03, y + 0.014, z + 0.035), p(x - 0.022, y + 0.017, z + 0.027), p(x - 0.038, y - 0.031, z - 0.044)];
    }), (_, j) => j === 0 ? BLACK : GLOSS);
    // Flying buttresses and the two arched rollover fairings behind the headrests.
    k.surf([[-1.935, 0.683, 0.928, 0.095], [-1.66, 0.654, 0.993, 0.158], [-1.24, 0.614, 1.099, 0.196],
      [-0.884, 0.537, 1.164, 0.251], [-0.724, 0.51, 1.176, 0.263], [-0.611, 0.489, 1.167, 0.269],
      [-0.554, 0.48, 1.13, 0.264], [post, 0.495, 0.836, 0.261]]
      .map(([z, x, y, a]) => {
        const base = middle(z) - 0.02;
        return [p(x - a, base, z), p(x - a * 0.89, lerp(base, y, 0.79), z), p(x - a * 0.64, y - 0.011, z),
          p(x - a * 0.23, y, z), p(x + a * 0.35, y - 0.019, z), p(x + a * 0.52, y - 0.041, z),
          p(x + a * 0.84, lerp(base, y, 0.64), z), p(x + a, shoulder(z), z)];
      }), (i, j) => i === 6 || j < 2 ? BLACK : j === 6 ? GLOSS : paint);
    // Ventilated sports seats. The wings taper in at the shoulders and
    // become a single head restraint; piping follows the bolster profile.
    const seat = [[0.29, -0.215, 0.241], [0.45, -0.249, 0.253], [0.63, -0.306, 0.225], [0.791, -0.357, 0.259],
      [0.863, -0.39, 0.211], [0.92, -0.404, 0.135], [1.046, -0.432, 0.121], [1.073, -0.44, 0.091]];
    const cushion = (x, y, z, a) => p(0.365 + a * x, y, z);
    k.surf(seat.map(([y, z, a]) => [[-0.94, -0.063], [-1, 0.015], [-0.83, 0.101], [-0.694, 0.096],
      [-0.625, 0.073], [-0.54, 0.021], [0, 0.018], [0.54, 0.021], [0.625, 0.073], [0.694, 0.096],
      [0.83, 0.101], [1, 0.015], [0.94, -0.063], [-0.94, -0.063]].map(([x, dz]) =>
      cushion(x, y, z + dz * (y > 0.91 ? 0.68 : 1), a))),
    (_, j) => j === 3 || j === 8 ? paint : j === 5 || j === 6 ? leather : j === 12 ? carbon : BLACK);
    box(k, BLACK, p(0.365, 1.056, -0.435), 0.208, 0.057, 0.12, hi ? 0.026 : 0);
    box(k, leather, p(0.365, 0.266, 0.002), 0.473, 0.115, 0.475, hi ? 0.047 : 0);
    if (hi) {
      for (const q of sides) {
        box(k, paint, p(0.365 + q * 0.084, 0.856, -0.353), 0.083, 0.036, 0.028, 0.012);
        box(k, SEAM, p(0.365 + q * 0.084, 0.856, -0.337), 0.068, 0.022, 0.008);
      }
      for (let i = 0; i < 6; i++) box(k, BLACK, p(0.365, 0.458 + i * 0.059, -0.22 - i * 0.019), 0.243, 0.004, 0.008);
      tube(k, carbon, [p(0.713, 0.473, -0.335), p(0.691, 0.55, 0.156), p(0.718, 0.665, 0.335)], 0.024, 8);
      tube(k, BLACK, [screen(0.117, 0.073 * s), screen(0.115, 0.41 * s), screen(0.11, 0.82 * s)], 0.008, 8);
    }
  }
  // Engine bay, exposed ribs, rear window and wind deflector.
  k.surf(range(-2.094, -0.895, hi ? 16 : 4).map(z => w.map(u => top(Math.sign(u), z, Math.abs(u) * 0.507, 0.008))), GLOSS);
  box(k, GLASS, [0, 0.996, -0.628], 0.573, 0.251, 0.012);
  box(k, GLOSS, [0, 1.116, -0.626], 0.59, 0.023, 0.028);
  if (!hi) return;
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      const z = -1.94 + i * 0.13;
      k.surf([z, z + 0.028, z + 0.076].map((a, j) => [0.264, 0.382, 0.479].map(u =>
        top(s, a, u, j === 1 ? 0.047 : 0.02))), (j) => j ? carbon : titanium);
    }
    box(k, carbon, [s * 0.122, 0.975, -1.505], 0.196, 0.079, 0.699, 0.033, [-0.061, 0, 0]);
    for (let i = 0; i < 4; i++) box(k, titanium, [s * 0.115, 1.011 + i * 0.01, -1.76 + i * 0.155], 0.158, 0.014, 0.024);
    tube(k, titanium, [[s * 0.427, 0.993, -1.885], [s * 0.242, 1.052, -1.515], [s * 0.324, 1.072, -1.1]], 0.019, 10);
  }
  // Right-hand drive: flattened wheel, shift paddles, three displays, red start flap.
  const hoop = range(0, TAU, 36).map(a => [-0.365 + 0.154 * Math.cos(a), 0.702 + Math.max(-0.119, Math.sin(a) * 0.148), 0.284 + 0.043 * Math.sin(a)]);
  tube(k, BLACK, hoop, 0.018);
  box(k, carbon, [-0.365, 0.697, 0.287], 0.285, 0.048, 0.031, 0.014);
  box(k, BLACK, [-0.365, 0.693, 0.267], 0.122, 0.112, 0.058, 0.022);
  box(k, gold, [-0.365, 0.694, 0.235], 0.029, 0.034, 0.006);
  for (const s of sides) {
    box(k, titanium, [-0.365 + s * 0.104, 0.729, 0.341], 0.032, 0.173, 0.011, 0, [0.25, 0, 0]);
    box(k, paint, [-0.365 + s * 0.08, 0.684, 0.265], 0.035, 0.032, 0.033, 0.011);
  }
  for (const [x, y, z, a, b] of [[-0.365, 0.704, 0.487, 0.292, 0.129], [0, 0.604, 0.425, 0.151, 0.205], [0.366, 0.66, 0.519, 0.271, 0.092]]) {
    box(k, GLOSS, [x, y, z], a, b, 0.029, 0.011, [0.26, 0, 0]);
    for (let i = 0; i < 4; i++) box(k, { color: i ? '#8195ad' : '#ef851f', em: EM.glow },
      [x - a * 0.24, y + (1.5 - i) * 0.017, z - 0.017 + (1.5 - i) * 0.0045], a * (i ? 0.224 : 0.374), 0.006, 0.003);
  }
  box(k, { color: '#da1d16' }, [0, 0.505, 0.248], 0.066, 0.038, 0.091, 0.008);
  box(k, BLACK, [0, 1.083, 0.183], 0.222, 0.062, 0.045, 0.017);
  box(k, M.LENS, [0, 1.083, 0.16], 0.193, 0.049, 0.006);
}

