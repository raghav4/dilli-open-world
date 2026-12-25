// Three-door Thar hardtop. Dimensions, track and 255/65 R18 tyres from Mahindra's
// LXT 4WD brochure. Coordinates are metres, +z forward, -x driver's side.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit } from '../core/kit.js';
import { M, range } from './carBody.js';
import { TAU, lerp } from '../core/util.js';

const { BLACK, CLAD, GLOSS, SEAM, GLASS, RUBBER, AMBER, HEAD, DRL, TAIL, SMOKE, CLEAR, CHROME } = M;
const SATIN = { ...M.PAINT, rough: 0.56, metal: 0.31 };
const GRAPHITE = { color: '#34383c', rough: 0.36, metal: 0.72 };
const EDGE = { color: '#777e83', rough: 0.29, metal: 0.83 };
const HARDTOP = { color: '#1c1e21', rough: 0.79 };
const FLARE = { color: '#242629', rough: 0.67 };
const RIM = { color: '#303337', rough: 0.29, metal: 0.83 };
const RED = { ...TAIL, color: '#c70e12' };
const FRONT = 1.265, REAR = FRONT - 2.45, R = (18 * 0.0254 + 2 * 0.255 * 0.65) / 2;
const SIDES = [1, -1], HINGE = 0.535, POST = -0.615;
const alongZ = [Math.PI / 2, 0, 0], alongX = [0, 0, Math.PI / 2];

export const THAR = {
  name: 'Mahindra Thar 4×4 · Stealth Black', car: 1, cols: ['#18191a'],
  L: 3.985, W: 1.82, H: 1.855, wb: FRONT - REAR, m: 1820,
  acc: 5.8, top: 47, grip: 8.6, steer: 0.51, eng: 0.74, offroad: true,
  // Gameplay tuning. Mass already determines impulse and knockback.
  damageTaken: 0.48, impact: 1.3, dust: 0.17,
  ww: 0.255, wt: 6, wheels: [FRONT, REAR].flatMap(z => SIDES.map(s => [s * 0.76, R, z, +(z === FRONT)])),
  spare: [0, 1.045, -1.941], seat: [-0.37, -0.075, -0.09],
  plates: [[0, 0.535, 1.999, 0, 0], [0, 0.494, -1.993, 1, 0]],
  make: thar,
  // The complete framed door, inner card, hinges and mirror are modelled separately.
  doors: () => [{ side: -1, hx: -0.792, hz: HINGE, turn: 1.13, zones: [], out: () => Infinity,
    whole: (x, y, z) => x > 0.678 && z > POST && z < HINGE && y > 0.512 && y < 1.752 &&
      (y < 1.17 || z < 0.534 - 0.375 * (y - 1.17)) }],
};

// Each wheel is instanced, including the full-size spare. Unit width and radius,
// x is the axle. The tread has staggered shoulder blocks and broken centre ribs.
export function tharWheel(hi) {
  const k = new Kit(), ring = range(0, TAU, hi ? 48 : 16);
  const wall = { color: '#202124', rough: 0.88 }, tread = { color: '#191a1c', rough: 0.94 };
  const profile = hi ? [[0.575, 0.4], [0.64, 0.46], [0.69, 0.486], [0.73, 0.489],
    [0.74, 0.503], [0.755, 0.503], [0.77, 0.49], [0.875, 0.48], [0.932, 0.436],
    [0.961, 0.376], [0.968, 0.29]] : [[0.57, 0.4], [0.78, 0.5], [0.95, 0.44], [1, 0.32]];
  const revolve = (rows, mat, flip = true) => k.surf(rows.map(([r, x]) => ring.map(a => [x, r * Math.cos(a), r * Math.sin(a)])), mat, flip);
  revolve([...profile.map(([r, x]) => [r, -x]), ...profile.slice().reverse()], (i) => i === profile.length - 1 ? RUBBER : wall);
  if (hi) for (let i = 0; i < 40; i++) {
    const mat = new THREE.Matrix4().makeRotationX(i * TAU / 40);
    for (const s of SIDES) {
      k.box(0.257, 0.048, 0.117, { ...tread, mat, at: [s * 0.298, 0.973, s * 0.024], rot: [0, s * 0.117, -s * 0.15] });
      k.box(0.145, 0.04, 0.129, { ...tread, mat, at: [s * 0.08, 0.98, s * 0.025], rot: [0, -s * 0.21, 0] });
    }
  }
  for (const s of SIDES) {
    const disc = (r, x, d, m, n = hi ? 32 : 12) => k.cyl(r, r, d, { ...m, at: [x * s, 0, 0], rot: alongX }, n);
    revolve([[0.606, s * 0.423], [0.587, s * 0.446], [0.555, s * 0.41], [0.529, s * 0.11]], i => i === 0 ? EDGE : RIM, s < 0);
    disc(0.54, 0.105, 0.03, SEAM);
    if (hi) disc(0.374, 0.155, 0.038, GRAPHITE);
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.Matrix4().makeRotationX(i * TAU / 5);
      for (const q of hi ? SIDES : [0]) {
        k.box(0.13, 0.421, hi ? 0.094 : 0.15, { ...RIM, at: [s * 0.323, 0.357, q * 0.082], rot: [q * 0.221, 0, -s * 0.22], mat });
        if (hi) k.box(0.015, 0.367, 0.036, { ...EDGE, at: [s * 0.39, 0.36, q * 0.104], rot: [q * 0.221, 0, -s * 0.22], mat });
      }
      if (hi) k.cyl(0.025, 0.025, 0.045, { ...EDGE, at: [s * 0.383, 0.11, 0.078], rot: alongX, mat }, 6);
    }
    disc(0.187, 0.318, 0.112, RIM, 16);
    disc(0.087, 0.389, 0.032, GLOSS, 12);
    if (hi) disc(0.059, 0.407, 0.01, GRAPHITE, 12);
  }
  return k;
}

// Four rounded corners, starting at the upper right. Nested loops model the
// reveal round each pane, so neither the window seals nor glass float on a wall.
function outline(w, h, r, n) {
  const points = [];
  for (let i = 0; i < 4; i++) {
    const sx = i === 0 || i === 3 ? 1 : -1, sy = i < 2 ? 1 : -1;
    for (const a of range(i * TAU / 4, (i + 1) * TAU / 4, n))
      points.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]);
  }
  return [...points, points[0]];
}

function thar(hi) {
  const k = new Kit();
  const box = (m, at, w, h, d, radius = 0, rot) => {
    if (hi && radius) k.add(new RoundedBoxGeometry(w, h, d, 1, radius), { ...m, at, rot });
    else k.box(w, h, d, { ...m, at, rot });
  };
  const disc = (m, at, r, d, rot = alongZ, n = hi ? 32 : 12) => k.cyl(r, r, d, { ...m, at, rot }, n);
  const strip = (loops, material, flip = false) => k.surf(loops, material, flip);
  const pane = (w, h, map, m, insetX, insetY, flip = false) => {
    const loop = (x, y, r, depth) => outline(w - 2 * x, h - 2 * y, r, hi ? 4 : 1).map(([u, v]) => map(u / w, v / h, depth));
    const edge = loop(0, 0, 0.002, 0), seal = loop(insetX, insetY, 0.061, 0);
    const glass = loop(insetX + 0.021, insetY + 0.021, 0.044, -0.013);
    strip([edge, seal], m, flip);
    strip([seal, glass], SEAM, flip);
    // Glass is a single convex face. A dark opaque replacement is used by the far mesh.
    const face = hi ? GLASS : GLOSS, p = map(0, 0, -0.013);
    for (let i = 0; i < glass.length - 1; i += 2) {
      const a = glass[i], b = glass[i + 1], c = glass[i + 2];
      k.quadPts(p, ...(flip ? [a, b, c] : [c, b, a]), face);
    }
  };

  // Two frame rails, axles and skid pan remain visible through the high arches.
  box(RUBBER, [0, 0.421, 0], 1.18, 0.214, 3.55);
  for (const s of SIDES) box(BLACK, [s * 0.427, 0.332, 0], 0.108, 0.145, 3.62);
  for (const z of [REAR, FRONT]) {
    disc(BLACK, [0, 0.37, z], 0.066, 1.48, alongX, 10);
    box(CLAD, [0, 0.334, z], 0.315, 0.216, 0.26, 0.073);
  }
  box(BLACK, [0, 0.491, 0], 1.53, 0.068, 1.42);
  box(GRAPHITE, [0, 0.345, 1.603], 0.964, 0.049, 0.544, 0.02, [-0.277, 0, 0]);
  if (hi) for (let i = -3; i <= 3; i++) box(SEAM, [i * 0.106, 0.328, 1.608], 0.051, 0.031, 0.32, 0, [-0.277, 0, 0]);

  // Bonnet with radiused outside edges and a broad raised central pressing.
  const hood = hi ? [[0, 0.028], [0.278, 0.026], [0.34, 0.022], [0.38, 0.01], [0.412, 0.006],
    [0.515, 0], [0.555, -0.008], [0.593, -0.035], [0.613, -0.085], [0.617, -0.134]]
    : [[0, 0.028], [0.515, 0], [0.602, -0.046], [0.617, -0.134]];
  const hoodSection = [...hood.slice(1).reverse().map(([x, y]) => [-x, y]), ...hood];
  const cuts = hi ? [[0.55, 1.181], [0.69, 1.19], [0.79, 1.19], [1.57, 1.149], [1.737, 1.142], [1.78, 1.132], [1.799, 1.108], [1.803, 1.061]]
    : [[0.55, 1.19], [1.74, 1.142], [1.803, 1.061]];
  strip(cuts.map(([z, y]) => hoodSection.map(([x, dy]) => [x * (1 + 0.055 * (1.8 - z)), y + dy, z])), SATIN);
  box(BLACK, [0, 0.818, 1.131], 1.212, 0.517, 1.276, 0.055);
  box(SATIN, [0, 1.074, 0.614], 1.49, 0.243, 0.19, 0.034);

  for (const s of SIDES) {
    // Wheel openings. A rounded-square crown flattens over the front tyre, with
    // a rounder arch at the rear. The inner return meets the black wheel tub.
    for (const front of [true, false]) {
      const z0 = front ? FRONT : REAR, power = front ? 0.655 : 0.879;
      const arc = range(0, Math.PI, hi ? 28 : 8);
      const lip = (x, dr, dy) => arc.map(a => {
        const c = Math.cos(a), t = Math.sign(c) * Math.pow(Math.abs(c), power);
        return [s * x, 0.41 + (0.502 + dy) * Math.pow(Math.sin(a), power), z0 + (0.488 + dr) * t];
      });
      const inner = lip(0.589, 0, 0);
      const outer = lip(front ? 0.63 : 0.787, 0.101, 0.115);
      const rows = hi ? [inner, lip(0.895, 0, 0), lip(0.91, 0.012, 0.012), lip(0.907, 0.059, 0.073),
        lip(0.883, 0.085, 0.104), lip(0.852, 0.096, 0.113), outer] : [inner, lip(0.91, 0, 0), lip(0.902, 0.08, 0.09), outer];
      strip(rows, i => i === 0 ? RUBBER : FLARE, s < 0);
      strip([inner, inner.map(([, , z]) => [0.589 * s, 0.399, z])], RUBBER, s < 0);
      // Upper quarter panel follows the opening all the way down to the sill.
      strip([outer, outer.map(([x, , z]) => [x, front ? 1.064 : 1.163, z])], SATIN, s < 0);
      if (hi) {
        box(RUBBER, [s * 0.765, 0.357, z0 - 0.512], 0.24, 0.206, 0.024, 0, [-0.077, 0, 0]);
        if (front) box(AMBER, [s * 0.909, 0.923, 1.55], 0.01, 0.03, 0.067, 0.004);
      }
    }
    box(SATIN, [s * 0.727, 0.785, 0.61], 0.123, 0.756, 0.148, 0.018);
    box(SATIN, [s * 0.728, 0.785, -0.633], 0.12, 0.756, 0.039, 0.009);
    box(SATIN, [s * 0.717, 0.462, -0.035], 0.137, 0.095, 1.362, 0.021);
    box(BLACK, [s * 0.802, 0.392, 0.003], 0.211, 0.078, 1.398, 0.03);
    if (hi) {
      for (let i = 0; i < 3; i++) box(GRAPHITE, [s * (0.849 + i * 0.022), 0.431, -0.02], 0.009, 0.004, 1.25);
      for (const z of [-0.46, 0.46]) box(SEAM, [s * 0.657, 0.359, z], 0.327, 0.041, 0.078);
    }

    // Full-length single door, with rolled lower edge and a beltline below the glass.
    const door = hi ? [[0.754, 0.513], [0.779, 0.536], [0.789, 0.61], [0.794, 0.916],
      [0.793, 1.048], [0.79, 1.067], [0.78, 1.085], [0.778, 1.15], [0.77, 1.17]]
      : [[0.761, 0.513], [0.794, 1.048], [0.77, 1.17]];
    strip([POST + 0.004, HINGE - 0.004].map(z => door.map(([x, y]) => [s * x, y, z])), SATIN, s > 0);
    box(BLACK, [s * 0.742, 0.845, -0.04], 0.058, 0.653, 1.141, 0.017);
    pane(1.14, 0.589, (u, v, d) => {
      const t = v + 0.5;
      return [s * (0.77 - 0.052 * t + d), 1.17 + 0.589 * t, lerp(POST + 0.005, 0.53 - 0.221 * t, u + 0.5)];
    }, SATIN, 0.048, 0.028, s < 0);
    pane(1.166, 0.61, (u, v, d) => [s * (0.786 - (v + 0.5) * 0.064 + d), 1.464 + v * 0.61, -1.198 + u * 1.166], HARDTOP, 0.098, 0.045, s < 0);
    // Fixed pillars behind the door seals, extending into the windscreen surround.
    strip([0, 1].map(t => {
      const x = 0.77 - 0.052 * t, y = 1.158 + 0.616 * t;
      return [[s * (x - 0.05), y, 0.539 - t * 0.22], [s * x, y, 0.539 - t * 0.22],
        [s * x, y, 0.598 - t * 0.255], [s * (x - 0.015), y, 0.619 - t * 0.271]];
    }), SATIN, s < 0);
    strip([0, 1].map(t => {
      const x = 0.775 - 0.056 * t, y = 1.145 + 0.624 * t;
      return [[s * (x - 0.069), y, POST], [s * x, y, POST], [s * (x - 0.009), y, POST + 0.022]];
    }), BLACK, s < 0);
    box(BLACK, [s * 0.713, 1.75, -0.16], 0.038, 0.036, 0.965);
    if (!hi) continue;
    box(SEAM, [s * 0.775, 1.177, -0.046], 0.018, 0.023, 1.117);
    box(SEAM, [s * 0.794, 1.006, -0.459], 0.023, 0.074, 0.19, 0.011);
    box(GRAPHITE, [s * 0.817, 1.024, -0.459], 0.042, 0.031, 0.184, 0.012);
    disc(EDGE, [s * 0.809, 0.989, -0.516], 0.012, 0.009, alongX, 8);
    for (const y of [0.659, 1.019]) {
      box(GRAPHITE, [s * 0.798, y, HINGE - 0.038], 0.015, 0.065, 0.082, 0.007);
      disc(BLACK, [s * 0.814, y, HINGE], 0.016, 0.087, [0, 0, 0], 10);
      for (const a of [-0.016, 0.016]) disc(EDGE, [s * 0.808, y + a, HINGE - 0.059], 0.006, 0.008, alongX, 6);
    }
    // Mirror stalk, two-piece housing and silvered face.
    box(BLACK, [s * 0.812, 1.195, 0.413], 0.168, 0.066, 0.102, 0.024, [0, 0, s * 0.59]);
    box(CLAD, [s * 0.929, 1.303, 0.407], 0.19, 0.188, 0.108, 0.039, [0, s * 0.185, 0]);
    box(GLOSS, [s * 0.92, 1.303, 0.358], 0.186, 0.181, 0.035, 0.016, [0, s * 0.185, 0]);
    box(CHROME, [s * 0.916, 1.303, 0.34], 0.155, 0.151, 0.008, 0.004, [0, s * 0.185, 0]);
    box(CLAD, [s * 0.696, 0.94, -0.201], 0.055, 0.062, 0.483, 0.019);
  }

  // Near-vertical windscreen, rear hatch glass and ribbed removable hardtop.
  pane(1.54, 0.638, (u, v, d) => {
    const t = v + 0.5;
    return [u * (1.54 - 0.104 * t), 1.162 + 0.628 * t, 0.615 - t * 0.276 + d + 0.016 * (1 - 4 * u * u)];
  }, SATIN, 0.067, 0.055, true);
  pane(1.565, 0.613, (u, v, d) => [u * (1.565 - 0.119 * (v + 0.5)), 1.465 + v * 0.613, -1.781 - d], HARDTOP, 0.133, 0.048);
  box(HARDTOP, [0, 1.799, -0.718], 1.473, 0.089, 2.167, 0.042);
  if (hi) {
    for (let i = -2; i <= 2; i++) box(CLAD, [i * 0.244, 1.842, -0.798], 0.114, 0.026, 1.737, 0.012);
    for (const s of SIDES) {
      box(BLACK, [s * 0.735, 1.784, -0.714], 0.026, 0.022, 2.13, 0.007);
      box(SEAM, [s * 0.34, 1.257, 0.603], 0.567, 0.015, 0.019, 0, [0, 0, -0.048]);
      box(BLACK, [s * 0.34 - 0.097, 1.235, 0.63], 0.323, 0.019, 0.018, 0, [0, 0, 0.157]);
      box(GRAPHITE, [s * 0.407, 1.21, 0.85], 0.063, 0.016, 0.132, 0.007);
      box(BLACK, [s * 0.621, 1.065, 1.666], 0.044, 0.135, 0.061, 0.014, [0, 0, s * 0.24]);
      box(GRAPHITE, [s * 0.644, 1.08, 1.666], 0.021, 0.077, 0.042, 0.006);
    }
    for (let i = -9; i <= 9; i++) box(SEAM, [i * 0.021, 1.219, 0.752], 0.011, 0.006, 0.078);
    cabin(k, box, disc);
  }
  nose(k, box, disc, hi);
  tail(k, box, disc, hi);
  return k;
}

function cabin(k, box, disc) {
  const fabric = { color: '#343538', rough: 0.95 };
  for (const s of SIDES) for (const z of [-0.09, -0.976]) {
    const x = s * 0.37;
    box(BLACK, [x, 0.633, z + 0.118], 0.449, 0.213, 0.434, 0.043);
    box(fabric, [x, 0.731, z + 0.132], 0.485, 0.121, 0.452, 0.042);
    box(fabric, [x, 1.044, z - 0.16], 0.48, 0.643, 0.131, 0.052, [-0.15, 0, 0]);
    for (const a of SIDES) {
      box(BLACK, [x + a * 0.201, 1.041, z - 0.112], 0.091, 0.559, 0.144, 0.044, [-0.15, 0, 0]);
      disc(EDGE, [x + a * 0.071, 1.39, z - 0.199], 0.009, 0.093, [0, 0, 0], 6);
    }
    box(fabric, [x, 1.478, z - 0.2], 0.264, 0.183, 0.125, 0.053);
  }
  box(CLAD, [0, 1.04, 0.49], 1.422, 0.267, 0.33, 0.043);
  box(BLACK, [0, 0.682, -0.015], 0.204, 0.33, 0.649, 0.029);
  box(GLOSS, [0, 1.152, 0.303], 0.279, 0.146, 0.043, 0.017, [-0.23, 0, 0]);
  box(BLACK, [0, 1.649, 0.343], 0.218, 0.073, 0.044, 0.019);
  for (const x of [-0.59, -0.093, 0.093, 0.59]) {
    disc(GRAPHITE, [x, 1.012, 0.324], 0.058, 0.028, alongZ, 16);
    disc(SEAM, [x, 1.012, 0.31], 0.049, 0.009, alongZ, 16);
  }
  for (const x of [-0.29, -0.45]) {
    disc(BLACK, [x, 1.161, 0.363], 0.087, 0.138, alongZ, 20);
    disc(CLEAR, [x, 1.161, 0.296], 0.067, 0.01, alongZ, 20);
  }
  k.add(new THREE.TorusGeometry(0.178, 0.018, 7, 28), { ...BLACK, at: [-0.37, 1.148, 0.195], rot: [0.379, 0, 0] });
  box(CLAD, [-0.37, 1.148, 0.195], 0.342, 0.047, 0.054, 0.019);
  box(BLACK, [-0.37, 1.145, 0.181], 0.168, 0.123, 0.076, 0.033);
  box(GRAPHITE, [-0.37, 1.04, 0.149], 0.051, 0.116, 0.024, 0, [0.379, 0, 0]);
}

// A few stamped metal nameplates, drawn in the same body batch as the panels.
const glyphs = {
  M: ['0009458980'], A: ['004980', '2464'], H: ['0009', '8089', '0484'],
  I: ['4049'], N: ['00098089'], D: ['00095987725000'], R: ['00096987856404', '4480'],
  T: ['0989', '4049'], '4': ['6960', '690383'], '×': ['1771', '1177'],
};
function badge(k, name, at, w, h, side = 0) {
  const advance = w / name.length, line = h * 0.14;
  const point = (i, x, y) => {
    const u = (i + x / 10 - name.length / 2) * advance, v = (y / 9 - 0.5) * h;
    return [at[0] + (side ? 0 : at[2] < 0 ? -u : u), at[1] + v, at[2] - side * u];
  };
  [...name].forEach((letter, i) => {
    for (const path of glyphs[letter]) for (let j = 2; j < path.length; j += 2) {
      const a = point(i, path[j - 2], path[j - 1]), b = point(i, path[j], path[j + 1]);
      const dx = side ? side * (a[2] - b[2]) : b[0] - a[0], dy = b[1] - a[1];
      const r = line / (2 * Math.hypot(dx, dy));
      const p = (v, d) => [v[0] - (side ? 0 : d * dy * r), v[1] + d * dx * r, v[2] + side * d * dy * r];
      k.quadPts(p(a, -1), p(b, -1), p(b, 1), p(a, 1), M.SILVER);
    }
  });
}

function nose(k, box, disc, hi) {
  // Deep grille with six vertical fins, inset round lamps and a separate bumper.
  box(SATIN, [0, 0.862, 1.758], 1.238, 0.491, 0.118, 0.053);
  box(SEAM, [0, 0.841, 1.817], 0.686, 0.357, 0.054, 0.026);
  box(SATIN, [0, 0.525, 1.852], 1.792, 0.228, 0.261, 0.053);
  box(GRAPHITE, [0, 0.534, 1.956], 1.242, 0.196, 0.073, 0.028);
  box(BLACK, [0, 0.535, 1.989], 0.539, 0.15, 0.014, 0.006);
  if (hi) {
    for (let i = -2; i <= 2; i++) box(CLAD, [0, 0.84 + i * 0.062, 1.847], 0.645, 0.014, 0.013);
    for (let i = -8; i <= 8; i++) box(BLACK, [i * 0.037, 0.84, 1.846], 0.006, 0.338, 0.008);
    badge(k, 'MAHINDRA', [0, 1.054, 1.82], 0.316, 0.034);
  }
  for (const s of SIDES) {
    for (let i = 0; i < 3; i++) {
      const x = s * (i + 0.5) * 0.096;
      if (!hi) box(GRAPHITE, [x, 0.84, 1.859], 0.019, 0.348, 0.021);
      else {
        const fin = [[0.668, 1.857], [0.704, 1.879], [0.787, 1.883], [0.95, 1.862], [1.013, 1.848]];
        k.surf(fin.map(([y, z]) => [[x - 0.012, y, 1.843], [x - 0.011, y, z], [x + 0.011, y, z], [x + 0.012, y, 1.843]]),
          (_, j) => j === 1 ? GRAPHITE : BLACK, true);
      }
    }
    box(CLAD, [s * 0.746, 0.546, 1.827], 0.308, 0.273, 0.298, 0.057);
    box(FLARE, [s * 0.754, 0.743, 1.807], 0.284, 0.246, 0.162, 0.044);
    box(GRAPHITE, [s * 0.474, 0.677, 1.879], 0.176, 0.163, 0.161, 0.034, [-0.34, 0, 0]);
    box(FLARE, [s * 0.754, 0.91, 1.746], 0.267, 0.189, 0.212, 0.044, [-0.3, 0, 0]);
    box(GLOSS, [s * 0.757, 0.911, 1.85], 0.174, 0.091, 0.037, 0.016, [-0.3, 0, 0]);
    box(CLEAR, [s * 0.757, 0.9, 1.873], 0.142, 0.042, 0.011, 0.005, [-0.3, 0, 0]);
    box(DRL, [s * 0.757, 0.93, 1.862], 0.142, 0.016, 0.014, 0.005, [-0.3, 0, 0]);
    const x = s * 0.491;
    disc(SEAM, [x, 0.947, 1.816], 0.129, 0.034);
    disc(HEAD, [x, 0.947, 1.837], 0.095, 0.022);
    disc(SEAM, [0.749 * s, 0.537, 1.972], 0.077, 0.029);
    disc(HEAD, [0.749 * s, 0.537, 1.988], 0.049, 0.008);
    if (!hi) continue;
    const ring = range(0, TAU, 40);
    k.surf([[0.13, 1.816], [0.123, 1.843], [0.111, 1.845], [0.101, 1.833], [0.096, 1.85], [0.092, 1.853],
      [0.085, 1.849], [0.077, 1.85], [0.062, 1.856], [0.048, 1.854], [0.042, 1.858]].map(([r, z]) =>
      ring.map(a => [x + r * Math.cos(a), 0.947 + r * Math.sin(a), z])),
    (i, j) => [SATIN, GRAPHITE, BLACK, SEAM, CHROME, DRL, GLOSS, j < 20 ? GRAPHITE : HEAD, CLEAR, GLOSS][i], true);
    k.add(new THREE.SphereGeometry(1, 18, 10), { ...M.BALL, at: [x, 0.947, 1.855], scale: [0.042, 0.042, 0.025] });
    k.add(new THREE.SphereGeometry(1, 12, 6), { ...CLEAR, at: [0.749 * s, 0.537, 1.989], scale: [0.043, 0.043, 0.012] });
    for (let i = -3; i <= 3; i++) box(GRAPHITE, [0.749 * s + i * 0.021, 0.656, 1.963], 0.009, 0.012, 0.041);
    badge(k, 'THAR', [s * 0.793, 1.071, 0.616], 0.129, 0.035, s);
  }
}

function tail(k, box, disc, hi) {
  box(SATIN, [0, 0.835, -1.733], 1.576, 0.653, 0.107, 0.037);
  box(SEAM, [0, 0.861, -1.786], 1.144, 0.583, 0.019, 0.009);
  box(SATIN, [0, 0.862, -1.794], 1.126, 0.569, 0.02, 0.009);
  box(CLAD, [0, 0.502, -1.842], 1.797, 0.224, 0.274, 0.048);
  box(GRAPHITE, [0, 0.497, -1.95], 1.122, 0.193, 0.069, 0.033);
  box(SEAM, [0, 0.494, -1.983], 0.538, 0.143, 0.014, 0.005);
  // Spare carrier and elevated brake lamp. The wheel itself stays rigid on impact.
  box(BLACK, [0, 1.158, -1.836], 0.117, 0.637, 0.056, 0.014);
  disc(GRAPHITE, [0, 1.045, -1.866], 0.123, 0.156);
  box(BLACK, [0, 1.488, -1.875], 0.264, 0.062, 0.128, 0.016);
  box(TAIL, [0, 1.491, -1.942], 0.225, 0.029, 0.011, 0.005);
  for (const s of SIDES) {
    const x = s * 0.681;
    box(GLOSS, [x, 0.937, -1.802], 0.199, 0.267, 0.104, 0.034);
    box(RED, [x, 0.937, -1.852], 0.172, 0.239, 0.031, 0.015);
    box(SMOKE, [x, 0.937, -1.869], 0.118, 0.179, 0.011, 0.005);
    box(TAIL, [s * 0.731, 0.491, -1.98], 0.153, 0.041, 0.016, 0.008);
    if (!hi) continue;
    box(CLEAR, [x, 0.903, -1.878], 0.093, 0.073, 0.009, 0.004);
    box(AMBER, [x, 0.994, -1.878], 0.093, 0.039, 0.009, 0.004);
    badge(k, 'THAR', [x, 0.958, -1.88], 0.095, 0.021);
    for (const q of SIDES) for (let i = -4; i <= 4; i++)
      box(RED, [x + q * 0.072, 0.937 + i * 0.022, -1.87], 0.014, 0.014, 0.006);
    box(BLACK, [s * 0.427, 1.742, -1.797], 0.123, 0.055, 0.048, 0.011);
    for (const x of [0.362, 0.53]) disc(BLACK, [x * s, 0.508, -1.984], 0.014, 0.009, alongZ, 10);
    badge(k, '4×4', [s * 0.791, 1.091, -1.615], 0.187, 0.053, s);
  }
  if (hi) {
    box(BLACK, [-0.481, 1.047, -1.823], 0.142, 0.043, 0.068, 0.013);
    for (const y of [0.732, 1.061]) box(GRAPHITE, [0.549, y, -1.817], 0.134, 0.047, 0.062, 0.012);
    for (let i = 0; i < 8; i++) box(CLAD, [0, 1.295 + i * 0.05, -1.769], 1.18, 0.002, 0.002);
    box(BLACK, [0.246, 1.303, -1.814], 0.481, 0.024, 0.021, 0, [0, 0, -0.084]);
    disc(EDGE, [-0.542, 0.353, -1.826], 0.044, 0.217, alongZ, 20);
    disc(SEAM, [-0.542, 0.353, -1.936], 0.036, 0.012, alongZ, 20);
    disc(BLACK, [0.793, 1.073, -0.812], 0.074, 0.013, alongX, 24);
    disc(GRAPHITE, [0.801, 1.073, -0.812], 0.062, 0.006, alongX, 24);
  }
}
