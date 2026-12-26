// Indian Creta facelift, 215/60 R17 alloys. Metres, +z forward.
// Hyundai India Creta owner's manual, dimensions (pp. 2-4), and creta.pdf
// pp. 3–4 for the lamp, grille and bumper details. Sections fitted by eye.
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { lerp, smooth, TAU } from '../core/util.js';
import { curve, M, range } from './carBody.js';
import { LIT } from './lamps.js';
import { badge } from './nameplate.js';
import { box } from './sportsCar.js';

const { PAINT, GLASS, BLACK, SEAM, GLOSS, CLAD, RUBBER, SILVER, CLEAR, LENS, HEAD, DRL } = M;
const silver = { color: '#afb2b6', metal: 0.58, rough: 0.37 };
const gunmetal = { color: '#4c5055', metal: 0.82, rough: 0.23 };
const dark = { color: '#191c21', metal: 0.55, rough: 0.28 };
const red = { ...M.TAIL, color: '#c31018' };
const both = [-1, 1];
const mirror = a => [...a.slice(1).reverse().map(v => -v), ...a];
const sorted = a => [...new Set(a.map(v => +v.toFixed(6)))].sort((a, b) => a - b);
const square = x => x * x;
const gaussian = x => Math.exp(-square(x));

export const CRETA = {
  L: 4.33, W: 1.79, H: 1.635, zf: 1.308, zr: -1.302, wr: 0.2159 + 0.215 * 0.60, ww: 0.215,
  sill: 0.275, doors: [0.797, -0.307, -1.356], hipZ: -0.092, pelvis: 0.699,
  // z coordinates of the rear and front screens at the centreline and
  // how far the edges sweep back from them to the pillar feet.
  cab: [-2.021, -1.682, 0.353, 1.109], kF: 0.243, kR: 0.218, roofW: 1.297, win: { a: 0.034 },
  belt: [[-1.827, 1.219], [-1.60, 1.241], [-1.344, 1.254], [-1.233, 1.247],
    [-0.944, 1.186], [-0.307, 1.146], [0.797, 1.086], [1.07, 1.086], [1.4, 1.066], [1.79, 1.004]],
  rail: [[-1.51, 1.493], [-1.32, 1.525], [-1, 1.553], [-0.535, 1.564],
    [-0.219, 1.562], [-0.005, 1.554], [0.11, 1.532], [0.42, 1.342]],
  // Centreline setbacks include space for the grille, number plates and guards.
  front: [[0.275, 0.13], [0.32, 0.076], [0.409, 0.05], [0.505, 0.044],
    [0.534, 0.036], [0.553, 0.02], [0.581, 0.019], [0.636, 0.036], [0.856, 0.048],
    [0.923, 0.059], [0.961, 0.072], [1.02, 0.11]],
  rear: [[0.275, 0.13], [0.345, 0.061], [0.465, 0.051], [0.497, 0.049], [0.555, 0.029],
    [0.606, 0.026], [0.641, 0.034], [0.678, 0.051], [0.748, 0.108], [0.81, 0.116], [0.882, 0.132],
    [0.945, 0.044], [1.075, 0.047], [1.136, 0.074], [1.211, 0.161]],
};
const { zf, zr, wr, sill, doors, cab, kF, kR } = CRETA;
const belt = curve(CRETA.belt), rail = curve(CRETA.rail);
const front = curve(CRETA.front), rear = curve(CRETA.rear);
const join = e => e > 0 ? 1.79 : -1.827;
const base = e => e > 0 ? cab[3] - kF : cab[0] + kR;
const top = e => e > 0 ? cab[2] - kF : cab[1] + kR;
const shoulder = z => 0.918 - 0.051 * z;
const rocker = z => 0.452 - 0.02 * z;
const waist = curve([[0.275, 0.751], [0.333, 0.811], [0.435, 0.831], [0.45, 0.83],
  [0.471, 0.846], [0.594, 0.866], [0.687, 0.864], [0.803, 0.842],
  [0.881, 0.847], [0.945, 0.857], [1.016, 0.842], [1.112, 0.81], [1.27, 0.76]]);
const archW = 0.407, archH = 0.405, exponent = 2.39;
const power = t => Math.sign(t) * Math.abs(t) ** (2 / exponent);
const archDist = z => Math.min(Math.abs(z - zf), Math.abs(z - zr));
function width(z, y) {
  const dz = archDist(z), h = y - shoulder(z);
  const indent = smooth(0.67, 0.42, z) * smooth(-0.784, -0.51, z);
  const crease = (0.008 * gaussian((h - 0.013) / 0.024) - 0.01 * gaussian((h + 0.011) / 0.012)) * indent;
  const flare = smooth(0.792, 0.422, dz) * smooth(belt(z) + 0.07, belt(z) - 0.22, y);
  const arch = (Math.pow(dz / archW, exponent) + Math.pow(Math.max(0, y - wr) / archH, exponent)) ** (1 / exponent);
  const lip = 0.006 * gaussian((arch - 1.231) / 0.034);
  return lerp(waist(y + 0.044 * z), 0.881 - 0.039 * gaussian((y - 0.25) / 0.105), flare) + crease + lip;
}
const side = (s, z, y, d = 0) => [s * (width(z, y) + d), y, z];

// Sill, undercut and upper crease run through both doors. The rows below the
// crease converge above each wheel without dragging the crease up with them.
function rows(z, hi) {
  const dz = archDist(z), b = belt(z), line = shoulder(z);
  const bottom = dz <= archW + 1e-6 ? wr + archH * Math.max(0, 1 - (dz / archW) ** exponent) ** (1 / exponent) : sill;
  const mid = Math.max(bottom + 0.015, rocker(z));
  if (!hi) return [bottom, mid, lerp(mid, line, 0.47), line, lerp(line, b, 0.63), b];
  const a = Math.max(line - 0.044, mid + 0.005);
  return [bottom, lerp(bottom, mid, 0.52), mid, ...[0.047, 0.284, 0.47, 0.772, 1].map(t => lerp(mid, a, t)),
    line - 0.019, line - 0.01, line, line + 0.014, line + 0.035, lerp(line, b, 0.43), lerp(line, b, 0.75), b];
}
function flank(k, s, hi) {
  const zz = [join(-1), join(1), ...CRETA.belt.map(([z]) => z)];
  if (hi) zz.push(...stations.map(([b]) => b), ...doors, ...range(-0.88, 0.88, 13));
  for (const z of [zf, zr]) {
    const arc = range(0, Math.PI, hi ? 22 : 8).map(a => [power(Math.cos(a)), power(Math.sin(a))]);
    arc[arc.length - 1] = [-1, 0];
    const rim = [[1, 0, sill], ...arc, [-1, 0, sill]].map(([u, v, foot]) => {
      const lip = (r, d) => side(s, z + (archW + r) * u, foot ?? wr + (archH + r) * v, d);
      const p = lip(0, 0);
      zz.push(p[2]);
      if (hi && Math.abs(u) > 0.86 && z + u * (archW + 0.093) < join(1)) zz.push(z + u * (archW + 0.093));
      return [[s * 0.575, p[1], p[2]], lip(-0.006, 0.002), lip(0.005, 0.014),
        ...(hi ? [lip(0.046, 0.014), lip(0.064, 0.009)] : []), lip(0.068, 0.003)];
    });
    k.surf(rim, (_, j) => j ? CLAD : RUBBER, s < 0);
    k.surf(rim.map(([p]) => [p, [p[0], 0.318, z]]), RUBBER);
    if (hi) k.box(0.21, 0.096, 0.032, { ...RUBBER, at: [s * 0.754, 0.262, z - 0.423], rot: [-0.16, 0, 0] });
  }
  const cols = sorted(zz);
  k.surf(cols.map(z => rows(z, hi).map(y => side(s, z, y))), (i, j) =>
    j < (hi ? 2 : 1) && archDist((cols[i] + cols[i + 1]) / 2) > archW ? CLAD : PAINT, s > 0);
  const strip = hi ? [-0.844, -0.813, -0.736, -0.655, -0.482, 0, 0.562, 0.706, 0.798, 0.862]
    : [-0.844, -0.655, 0.706, 0.862];
  k.surf(strip.map(z => {
    const t = Math.max(0.03, smooth(-0.846, -0.647, z) * smooth(0.868, 0.644, z));
    const profile = hi ? [[0, 0.009], [0.015, 0.023], [0.069, 0.039], [0.078, 0.032], [0.087, 0.005]]
      : [[0, 0.009], [0.065, 0.039], [0.081, 0.032]];
    return profile
      .map(([y, d]) => side(s, z, 0.291 + y * t - z * 0.012, d));
  }), (_, j) => j === (hi ? 2 : 1) ? SILVER : gunmetal);
}

// Sample a common bumper surface for the body, the grille and all the optics.
// u runs from the centreline to the tangency with the side, in either direction.
function face(e, u, y, d = 0) {
  const a = Math.abs(u), z = join(e);
  let setback = e > 0 ? front(y) : rear(y);
  if (e < 0) {
    const pocket = smooth(0.659, 0.748, y) * smooth(0.944, 0.888, y);
    setback -= 0.046 * pocket * smooth(0.349, 0.476 + 0.46 * (y - 0.821), a);
  }
  const roll = Math.sqrt(Math.max(0, 1 - a ** (e > 0 ? 5.2 : 5.8))) * (1 - 0.133 * u * u);
  return [width(z, y) * u + u ** 5 * d, y, lerp(z, e * (CRETA.L / 2 - setback), roll) + e * d * Math.sqrt(Math.max(0, 1 - a ** 10))];
}
const crown = u => 1 - u ** 4;
const cap = (e, u) => belt(join(e)) - (e > 0 ? 0.042 : 0.055) * crown(u);
function bumper(k, hi, e, U) {
  const levels = hi ? e > 0
    ? [sill, 0.32, 0.409, 0.467, 0.515, 0.557, 0.581, 0.603, 0.636, 0.72, 0.793, 0.856, 0.884, 0.91, 0.943]
    : [sill, 0.345, 0.497, 0.555, 0.606, 0.641, 0.678, 0.748, 0.815, 0.882, 0.917, 0.945, 1.013, 1.075, 1.136]
    : e > 0 ? [sill, 0.354, 0.505, 0.57, 0.857] : [sill, 0.36, 0.582, 0.759, 0.942];
  const seam = rows(join(e), hi);
  k.surf(U.map(u => [...levels, cap(e, u)].map((y, i) =>
    face(e, u, lerp(y, seam[i], smooth(0.972, 1, Math.abs(u)))))),
    (i, j) => levels[j + 1] <= (e > 0 ? 0.409 : 0.497) ? CLAD : PAINT, e < 0);
  k.surf(U.map(u => [face(e, u, sill), [u * 0.662, 0.25, e * 1.73]]), RUBBER);
}

// Paired positions on the belt and roof. A steep B-pillar, small fixed pane
// behind the rear door and broad silver arch over the quarter panel.
const stations = [
  [base(1), top(1)], [0.771, 0.044], [0.688, -0.02], [0.56, -0.076], [0.2, -0.15],
  [-0.263, -0.302], [-0.345, -0.393], [-0.661, -0.693], [-0.944, -0.957],
  [-1.042, -0.998], [-1.066, -1.024], [-1.16, -1.075], [-1.233, -1.132],
  [-1.294, -1.198], [-1.344, -1.26], [-1.6, -1.363], [base(-1), top(-1)],
];
const roofWidth = z => 0.649 - 0.03 * smooth(-1.03, -1.464, z) - 0.024 * smooth(-0.28, 0.11, z);
function pillar(s, b, t, h, d = 0) {
  const arc = Math.sin(h * Math.PI), y = belt(b);
  const x = lerp(width(b, y), roofWidth(t), h) + 0.021 * arc;
  return [s * (x + d), lerp(y, rail(t), h), lerp(b, t, h) + arc * (b > 0.7 ? 0.018 : -0.008)];
}
function glass(e, u, h) {
  const [x, y, z] = pillar(1, base(e), top(e), h);
  const bend = (e > 0 ? kF : kR) + 0.024 * Math.sin(h * Math.PI);
  const rise = lerp(e > 0 ? 0.018 : -0.047, 0.039, h);
  return [x * u, y + rise * crown(u), z + e * bend * (1 - Math.abs(u) ** 3.8)];
}
function hood(e, u, t) {
  const a = face(e, u, cap(e, u)), b = glass(e, u, 0);
  const p = a.map((v, i) => lerp(v, b[i], t));
  const z = lerp(join(e), base(e), t), y = belt(z), v = Math.abs(u);
  const bulge = Math.sin(Math.PI * t);
  const fold = v - lerp(0.43, 0.679, t);
  p[0] += u * (width(z, y) - lerp(width(join(e), belt(join(e))), width(base(e), belt(base(e))), t));
  p[1] += y - lerp(belt(join(e)), belt(base(e)), t);
  if (e > 0) p[1] += bulge ** 0.69 * (0.031 * crown(u) + 0.022 * gaussian(fold / 0.068)
    - 0.009 * gaussian((fold + 0.094) / 0.064) + 0.011 * gaussian((v - 0.244) / 0.06));
  return p;
}
function roof(u, t) {
  const z = lerp(top(1), top(-1), t);
  const y = rail(z) + (0.056 - 0.017 * Math.abs(2 * t - 1) ** 6) * crown(u);
  return [u * roofWidth(z), y, lerp(glass(1, u, 1)[2], glass(-1, u, 1)[2], t)];
}
function upper(k, hi, U) {
  const H = hi ? [0, 0.066, 0.238, 0.502, 0.748, 0.922, 1] : [0, 0.51, 1];
  const ts = hi ? [0, 0.051, 0.126, 0.25, 0.425, 0.57, 0.69, 0.79, 0.886, 0.95, 1] : [0, 0.47, 1];
  for (const e of both) {
    const deck = e > 0 ? ts : hi ? [0, 0.25, 0.66, 1] : [0, 1];
    k.surf(U.map(u => deck.map(t => hood(e, u, t))), PAINT, e < 0);
    k.surf(U.map(u => H.map(h => glass(e, u, h))), (i, j) =>
      !hi || !j || j === H.length - 2 || Math.abs(U[i] + U[i + 1]) > (e > 0 ? 1.89 : 1.79) ? GLOSS : GLASS, e < 0);
    if (!hi) continue;
    for (const [lo, hi] of e > 0 ? [[-0.84, -0.10], [0.01, 0.686]] : [[-0.53, 0.035]]) {
      k.surf(range(lo, hi, 10).map(u => [0.087, 0.122].map(h => {
        const p = glass(e, u, h + u * (e > 0 ? 0.024 : -0.097));
        p[2] += e * 0.011;
        return p;
      })), BLACK);
    }
  }
  k.surf(U.map(u => ts.map(t => roof(u, t))), (i, j) =>
    Math.abs(U[i] + U[i + 1]) < 1.6 && ts[j] < 0.79 ? GLOSS : PAINT);
  for (const s of both) {
    // Side windows taper into the rear pillar. Keep a narrow rubber reveal
    // between the glass edge and the silver strip that sweeps down behind it.
    const heights = [0.878, 0.78, 0.842, 0.874, 0.883, 0.886, 0.886, 0.88, 0.86,
      0.843, 0.84, 0.806, 0.753, 0.666, 0.532, 0.27, 0.2];
    const frames = new Set([0, 5, 9, 13, 14, 15]);
    k.surf(stations.map(([b, t], i) => {
      const h = heights[i];
      return (hi ? [0, 0.048, h * 0.54, h, h + 0.039, 1] : [0, h, 1]).map(v => pillar(s, b, t, v));
    }), (i, j) => {
      if (i === 15) return PAINT;
      if (j === (hi ? 4 : 1) || i === 14) return silver;
      if (i === 0) return PAINT;
      return !hi || j === 0 || j === 3 || frames.has(i) ? GLOSS : GLASS;
    }, s < 0);
    if (!hi) continue;
    // Roof rails taper into the roof skin near the windscreen and spoiler.
    k.surf(ts.map(t => [0.843, 0.862, 0.904, 0.921].map((u, i) => {
      const p = roof(u * s, 0.08 + t * 0.876);
      p[1] += i === 0 || i === 3 ? -0.004 : 0.043 * Math.min(1, t * 8, (1 - t) * 8);
      return p;
    })), (_, j) => j === 1 ? SILVER : silver);
    k.surf([0.858, 0.863].map(u => ts.map(t => {
      const p = hood(1, u * s, t);
      p[1] += 0.002;
      return p;
    })), SEAM);
  }
  // Spoiler and recessed high stop light share the end of the roof.
  k.surf(U.map(u => {
    const [x, y, z] = roof(u, 1), lip = 0.147 - 0.092 * u ** 4;
    return [[x, y - 0.01, z + 0.061], [x, y + 0.013, z], [x * 0.993, y - 0.006, z - lip],
      [x * 0.993, y - 0.046, z - lip], [x, y - 0.063, z]];
  }), (i, j) => j === 3 ? GLOSS : j === 2 && Math.abs(U[i] + U[i + 1]) < 0.44 ? red : PAINT);
  if (hi) {
    k.surf([[-1.425, 0.006], [-1.404, 0.046], [-1.367, 0.044], [-1.23, 0.005]].map(([z, h]) => {
      const y = roof(0, (-z + cab[2]) / (cab[2] - cab[1]))[1];
      return [[-0.04, y - 0.013, z], [-0.008, y + h, z], [0.008, y + h, z], [0.04, y - 0.013, z]];
    }), PAINT);
  }
}

function trim(k, s, hi) {
  const pod = (u, a) => {
    const r = Math.sqrt(Math.max(0, 1 - u ** 4));
    return [s * (0.902 + u * 0.103), 1.166 + 0.071 * r * power(Math.sin(a)) - u * 0.009,
      0.568 + 0.086 * r * power(Math.cos(a)) - u * 0.024];
  };
  const U = hi ? mirror([0, 0.32, 0.61, 0.81, 0.951, 1]) : [-1, -0.69, 0.69, 1];
  k.surf(U.map(u => range(0, TAU, hi ? 16 : 6).map(a => pod(u, a))), (_, j) =>
    j < (hi ? 6 : 3) ? PAINT : BLACK);
  k.box(0.133, 0.039, 0.132, { ...GLOSS, at: [s * 0.824, 1.106, 0.567] });
  if (!hi) return;
  k.surf(U.map(u => [0.953, 1.008, 1.043].map(n => pod(u * 0.86, n * Math.PI))), LENS);
  k.surf(U.map(u => [-0.166, -0.025].map(a => {
    const p = pod(0.32 + u * 0.636, a);
    p[2] += 0.003;
    return p;
  })), CLEAR);
  const seam = (z, low, high) => k.surf([-0.0026, 0.0026].map(d =>
    range(low, high, 27).map(y => side(s, z(y) + d, y, 0.0035))), SEAM);
  for (const z of doors.slice(0, 2)) seam(() => z, rocker(z), belt(z));
  seam(y => doors[2] + 0.173 * smooth(1.223, 0.782, y), 0.794, belt(doors[2]));
  k.surf(range(-0.845, doors[0], 20).map(z => [-0.002, 0.002].map(d =>
    side(s, z, rocker(z) + d, 0.004))), SEAM);
  for (const z of [-0.104, -1.083]) {
    const y = 1.001 - 0.054 * z, x = width(z, y);
    k.add(new THREE.SphereGeometry(1, 16, 6), { ...gunmetal, at: [s * (x + 0.001), y, z], scale: [0.009, 0.039, 0.078] });
    box(k, SILVER, [s * (x + 0.018), y, z], 0.033, 0.032, 0.222, 0.013, [0.052, 0, 0]);
    k.box(0.004, 0.008, 0.024, { ...GLOSS, at: [s * (x + 0.035), y, z + 0.065] });
  }
  if (s > 0) k.surf([0.082, 0.086].map(r => range(0, TAU, 28).map(a =>
    side(s, -1.562 + r * power(Math.cos(a)), 1.024 + r * power(Math.sin(a)), 0.004))), SEAM);
}

// Each station gives lateral position, bottom and top. Subdivide before
// projection so wraparound lenses follow the corners of the body.
function bands(k, hi, e) {
  return (mat, depth, stations, rows = 1, backing = null) => {
    const samples = [];
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      const count = Math.ceil((b[0] - a[0]) * (hi ? (b[0] > 0.8 ? 30 : 14) : 5));
      for (let j = 0; j < count; j++) samples.push(a.map((v, m) => lerp(v, b[m], j / count)));
    }
    samples.push(stations.at(-1));
    for (const s of both) {
      const grid = samples.map(([u, lo, high]) =>
        range(lo, high, hi ? rows : Math.min(rows, 2)).map(y => face(e, s * u, y, depth)));
      k.surf(grid, mat, e !== s);
      // Return raised trim to the skin so it has a solid edge in profile.
      if (hi && backing) {
        for (const edge of [0, rows]) k.surf(grid.map((col, i) =>
          [col[edge], face(e, s * samples[i][0], col[edge][1])]), backing);
        for (const i of [0, grid.length - 1]) if (samples[i][0])
          k.surf(grid[i].map(p => [p, face(e, s * samples[i][0], p[1])]), backing);
      }
    }
  };
}

// The italic H and oval are stamped into the centre grille and rear garnish.
function emblem(k, e, y, w, h, d) {
  const point = (x, v) => face(e, x * w, y + h * v, d);
  k.surf([0.89, 1].map(r => range(0, TAU, 38).map(a => point(r * Math.cos(a), r * Math.sin(a)))), SILVER);
  for (const s of both) k.surf([0, 1].map(t => range(0, 1, 6).map(v => {
    const x = lerp(0.151, 0.689, v) + 0.197 * t;
    return point(-e * s * x, s * (0.906 - 1.446 * v - 0.084 * t));
  })), SILVER);
  k.surf(range(-0.424, 0.424, 8).map(x => [-0.136, 0.136].map(v => point(x, v + 0.11 * e * x))), SILVER);
}

function nose(k, hi) {
  const band = bands(k, hi, 1);
  // Broad black surround, raised vertical ribs and three rows of stepped
  // black-chrome blades, with a central opening for the badge.
  band(dark, 0.007, [[0, 0.598, 0.919], [0.581, 0.598, 0.919], [0.644, 0.607, 0.911], [0.661, 0.629, 0.912]], 6);
  band(SEAM, 0.012, [[0, 0.612, 0.901], [0.525, 0.612, 0.901], [0.552, 0.616, 0.848], [0.56, 0.625, 0.843]], 4);
  if (hi) {
    for (const u of [0.154, 0.423, 0.555]) {
      const y = u > 0.53 ? 0.84 : 0.896;
      band(gunmetal, 0.026, [[u - 0.011, 0.612, y], [u + 0.01, 0.612, y]], 4);
      band(dark, 0.03, [[u - 0.009, 0.614, y], [u + 0.004, 0.614, y]], 4);
    }
    for (const y of range(0.69, 0.872, 3)) band(BLACK, 0.016, [[0, y, y + 0.004], [0.544, y, y + 0.004]]);
    for (const [a, b] of [[0, 0.145], [0.166, 0.409], [0.435, 0.625]]) {
      for (const y of [0.683, 0.776, 0.865]) {
        if (!a && y === 0.776) continue;
        const end = a > 0.43 && y > 0.83 ? 0.542 : b;
        const blade = (dy, height, mat, d) => band(mat, d, [[a, y + dy, y + dy + height],
          [end - 0.031, y + dy, y + dy + height], [end, y + dy + 0.009, y + dy + height + 0.003]]);
        blade(-0.017, 0.027, dark, 0.032);
        blade(0.004, 0.009, gunmetal, 0.036);
        blade(0.011, 0.003, silver, 0.038);
      }
    }
    band(gunmetal, 0.021, [[0, 0.607, 0.613], [0.534, 0.607, 0.613], [0.644, 0.615, 0.622]]);
    emblem(k, 1, 0.784, 0.126, 0.052, 0.038);
    k.cyl(0.013, 0.013, 0.014, { ...LENS, rot: [Math.PI / 2, 0, 0], at: face(1, 0, 0.715, 0.016) }, 10);
  } else {
    for (const y of [0.68, 0.781, 0.863]) band(gunmetal, 0.032, [[0, y, y + 0.018], [0.558, y, y + 0.018]]);
  }

  // Each end of the horizon bar steps down twice, around the three
  // indicator segments. The main lamps are in separate lower housings.
  band(GLOSS, 0.016, [[0, 0.877, 0.936], [0.532, 0.877, 0.94], [0.549, 0.814, 0.941],
    [0.716, 0.817, 0.947], [0.948, 0.845, 0.962], [0.993, 0.953, 0.979]], 3);
  band(DRL, 0.027, [[0, 0.902, 0.921], [0.402, 0.902, 0.921]]);
  band(DRL, 0.027, [[0.421, 0.902, 0.921], [0.548, 0.902, 0.922], [0.555, 0.838, 0.922], [0.649, 0.839, 0.926]], 2);
  band(DRL, 0.027, [[0.677, 0.907, 0.927], [0.844, 0.916, 0.937], [0.862, 0.857, 0.939],
    [0.939, 0.863, 0.949], [0.974, 0.946, 0.957]], 2);
  if (hi) for (const u of [0.684, 0.741, 0.796]) {
    const y = 0.844 + (u - 0.684) * 0.089;
    band(CLEAR, 0.025, [[u, y, y + 0.047], [u + 0.044, y + 0.004, y + 0.051]]);
  }
  band(CLAD, 0.011, [[0, 0.283, 0.56], [0.686, 0.283, 0.56], [0.732, 0.291, 0.572],
    [0.932, 0.349, 0.575], [0.979, 0.351, 0.446], [1, 0.346, 0.422]], 5);
  band(BLACK, 0.017, [[0.715, 0.55, 0.733], [0.732, 0.485, 0.774], [0.778, 0.413, 0.788],
    [0.917, 0.419, 0.798], [0.929, 0.421, 0.799]], 7);
  band(GLOSS, 0.022, [[0.73, 0.558, 0.732], [0.746, 0.558, 0.76], [0.768, 0.558, 0.771], [0.914, 0.557, 0.784]], 4);
  for (const y of [0.574, 0.668]) {
    band(HEAD, 0.028, [[0.75, y, y + 0.048], [0.768, y, y + 0.077], [0.892, y, y + 0.087]], 3);
    if (hi) {
      band(CLEAR, 0.032, [[0.76, y + 0.01, y + 0.025], [0.89, y + 0.01, y + 0.025]]);
      for (const x of [0.771, 0.804, 0.837, 0.87])
        band(LENS, 0.033, [[x, y + 0.028, y + 0.074], [x + 0.008, y + 0.028, y + 0.074]]);
    }
  }
  if (hi) for (const y of [0.44, 0.477, 0.514])
    band(dark, 0.023, [[0.808 - (y - 0.44) * 0.52, y, y + 0.012], [0.911, y, y + 0.012]]);
  skid(hi, 1, band);
  box(k, SEAM, face(1, 0, 0.553, -0.002), 0.519, 0.135, 0.038, hi ? 0.009 : 0);
}

// Both satin guards have a wide central slot and pressed outer cheeks.
function skid(hi, e, band) {
  const nose = e > 0, y = nose ? 0.365 : 0.412, h = nose ? 0.14 : 0.084;
  const w = nose ? 0.497 : 0.565, a = nose ? 0.678 : 0.731;
  band(silver, 0.025, [[0, 0.282, 0.534], [a - 0.033, 0.282, 0.534], [a, 0.288, 0.523],
    [a + 0.074, 0.296, 0.312]], 7, gunmetal);
  band(BLACK, 0.034, [[0, y, y + h], [w, y, y + h]], 3, BLACK);
  if (hi) {
    for (const t of [0.059, 0.197, 0.389]) band(dark, 0.04, [[t, y, y + h], [t + 0.015, y, y + h]], 3);
    for (const t of [0.33, 0.665]) band(gunmetal, 0.042, [[0, y + h * t, y + h * t + 0.009], [w, y + h * t, y + h * t + 0.009]]);
    band(gunmetal, 0.036, [[w + 0.027, 0.456, 0.497], [a - 0.053, 0.455, 0.497],
      [a - 0.035, 0.397, 0.478], [a + 0.032, 0.307, 0.335]]);
    band(SILVER, 0.032, [[0, 0.52, 0.534], [a - 0.026, 0.52, 0.534]]);
    if (nose) band(BLACK, 0.046, [[0, 0.38, 0.484], [0.097, 0.38, 0.484]], 3, BLACK);
  }
  if (!nose) band({ ...CLEAR, em: LIT.rev }, 0.051, [[0, 0.436, 0.465], [0.063, 0.436, 0.465]], 1, BLACK);
}

function tail(k, hi) {
  const band = bands(k, hi, -1);
  band(GLOSS, 0.012, [[0, 0.922, 1.108], [0.453, 0.923, 1.109], [0.553, 0.951, 1.11],
    [0.84, 0.957, 1.117], [0.975, 0.982, 1.123], [0.999, 1.067, 1.105]], 6);
  band(dark, 0.016, [[0, 1.071, 1.102], [0.765, 1.077, 1.107], [0.977, 1.083, 1.115]]);
  band(red, 0.022, [[0, 1.042, 1.063], [0.597, 1.045, 1.066], [0.6, 0.979, 1.066], [0.668, 0.98, 1.068]], 3);
  band(red, 0.023, [[0.703, 1.049, 1.068], [0.782, 1.05, 1.07], [0.788, 0.982, 1.07],
    [0.857, 0.985, 1.073], [0.919, 1.033, 1.078], [0.978, 1.058, 1.082]], 3);
  band(CLAD, 0.01, [[0, 0.286, 0.612], [0.772, 0.296, 0.616], [0.905, 0.318, 0.611],
    [0.954, 0.343, 0.584], [0.983, 0.371, 0.491], [1, 0.38, 0.486]], 6);
  band(GLOSS, 0.017, [[0.791, 0.411, 0.438], [0.833, 0.398, 0.575], [0.902, 0.399, 0.58], [0.924, 0.402, 0.566]], 4);
  band({ color: '#9c1018', rough: 0.16 }, 0.024, [[0.824, 0.419, 0.426], [0.851, 0.42, 0.567],
    [0.892, 0.421, 0.565], [0.905, 0.54, 0.547]], 4);
  skid(hi, -1, band);
  box(k, dark, face(-1, 0, 0.81, -0.007), 0.518, 0.139, 0.039, hi ? 0.008 : 0);
  if (!hi) return;
  for (const u of [0.602, 0.705, 0.79]) band(CLEAR, 0.025, [[u, 0.965, 0.975], [u + 0.063, 0.968, 0.978]]);
  band(SEAM, 0.021, [[0, 0.626, 0.631], [0.648, 0.626, 0.631], [0.678, 0.646, 0.651]]);
  band(SEAM, 0.025, [[0.675, 0.646, 1.133], [0.682, 0.649, 1.134]], 15);
  emblem(k, -1, 0.991, 0.082, 0.037, 0.022);
  k.cyl(0.012, 0.012, 0.014, { ...LENS, rot: [Math.PI / 2, 0, 0], at: face(-1, 0, 0.94, 0.016) }, 10);
  for (const [name, centre, w] of [['CRETA', 0.474, 0.16], ['SX', -0.496, 0.052]]) {
    const n = k.p.length;
    badge(k, name, [centre, 0.735, -2.08], w, 0.022);
    for (let i = n; i < k.p.length; i += 3) {
      const y = k.p[i + 1];
      k.p[i] -= 0.29 * (y - 0.735);
      k.p[i + 2] = face(-1, k.p[i] / width(join(-1), y), y, 0.008)[2];
    }
  }
}

function cabin(k) {
  const trim = { color: '#a69f91', rough: 0.84 }, leather = { color: '#373538', rough: 0.73 };
  box(k, BLACK, [0, 0.358, -0.46], 1.51, 0.084, 2.965);
  box(k, trim, [0, 0.886, 0.711], 1.465, 0.23, 0.424, 0.054);
  box(k, leather, [0, 1.014, 0.768], 1.492, 0.079, 0.518, 0.035);
  box(k, GLOSS, [-0.186, 1.061, 0.503], 0.697, 0.138, 0.046, 0.019, [-0.10, 0, 0]);
  box(k, dark, [0, 0.658, 0.135], 0.188, 0.19, 0.887, 0.033);
  box(k, BLACK, [0, 1.38, 0.585], 0.205, 0.059, 0.034);
  k.add(new THREE.TorusGeometry(0.164, 0.015, 6, 28), { ...BLACK, at: [-0.35, 1.064, 0.411], rot: [0.34, 0, 0] });
  box(k, BLACK, [-0.35, 1.058, 0.412], 0.328, 0.066, 0.067, 0.019);
  for (const s of both) {
    const x = s * 0.35;
    for (const z of [CRETA.hipZ, -0.922]) {
      box(k, trim, [x, 0.569, z + 0.117], 0.487, 0.154, 0.485, 0.055);
      box(k, leather, [x, 0.923, z - 0.157], 0.471, 0.59, 0.141, 0.054, [-0.182, 0, 0]);
      box(k, trim, [x, 0.925, z - 0.119], 0.381, 0.553, 0.091, 0.043, [-0.182, 0, 0]);
      box(k, leather, [x, 1.277, z - 0.215], 0.255, 0.167, 0.137, 0.049);
    }
  }
  k.box(1.449, 0.091, 0.747, { ...BLACK, at: [0, 0.934, -1.549] });
}

export function creta(hi) {
  const k = new Kit();
  const U = mirror(hi ? [0, 0.092, 0.183, 0.244, 0.318, 0.405, 0.482, 0.549, 0.604, 0.663,
    0.718, 0.785, 0.842, 0.891, 0.933, 0.965, 0.979, 0.992, 0.998, 1]
    : [0, 0.38, 0.688, 0.868, 0.958, 0.991, 1]);
  k.box(1.319, 0.135, 2.95, { ...RUBBER, at: [0, 0.267, -0.008] });
  for (const s of both) {
    bumper(k, hi, s, U);
    flank(k, s, hi);
    trim(k, s, hi);
  }
  upper(k, hi, U);
  nose(k, hi);
  tail(k, hi);
  if (hi) cabin(k);
  return k;
}
