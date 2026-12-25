// Indian Fortuner Legender 4x4, pearl white / black roof.
// Dimensions and trim: toyotabharat.com/documents/brochures/fortuner-mmc/legender-spec-brochure.pdf
// Section shapes estimated from Toyota's Legender brochure, pp. 6–7. +z forward, metres.
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { smooth, lerp } from '../core/util.js';
import { M, range, curve } from './carBody.js';
import { badge } from './nameplate.js';

const { PAINT, GLASS, BLACK, GLOSS, SEAM, CLAD, RUBBER, CHROME, SILVER, SMOKE, TAIL, DRL, CLEAR } = M;
const graphite = { color: '#393c40', metal: 0.7, rough: 0.27 };
const ruby = { ...TAIL, color: '#bc1015' };
const sides = [-1, 1], rad = Math.PI / 180;
const bump = x => Math.exp(-x * x);
const ordered = list => [...new Set(list.map(x => +x.toFixed(6)))].sort((a, b) => a - b);
const mirror = list => [...list.slice(1).reverse().map(x => -x), ...list];

export const LEGENDER = {
  L: 4.795, W: 1.855, H: 1.835, wr: 0.3876, ww: 0.265, zf: 1.4475, zr: -1.2975,
  sill: 0.33, pelvis: 0.835, hipZ: -0.062, doors: [0.825, -0.235, -1.175],
  cab: [-2.292, -1.956, 0.355, 1.106], kF: 0.265, kR: 0.257, roofW: 1.419, win: { a: 0.044 },
  // Bottom of the side glazing. The rise starts behind the back door handle,
  // then flattens above the wheel and falls away slightly towards the tail.
  belt: [[-2.4, 1.324], [-2.035, 1.359], [-1.39, 1.398], [-1.27, 1.397],
    [-1.166, 1.38], [-0.965, 1.302], [-0.84, 1.286], [-0.235, 1.255],
    [0.51, 1.217], [0.841, 1.209], [1.27, 1.193], [1.68, 1.178], [1.99, 1.15]],
  rail: [[-2, 1.74], [-1.699, 1.755], [-1.24, 1.783], [-0.71, 1.789], [-0.16, 1.779],
    [0.09, 1.75], [0.29, 1.692], [0.87, 1.29]],
  // Setbacks from the bumper extremities on the centreline, including the plate mounts.
  front: [[0.33, 0.093], [0.375, 0.026], [0.441, 0], [0.54, 0.009], [0.73, 0.016],
    [0.806, 0.008], [0.856, 0.012], [0.936, 0.042], [1.045, 0.056], [1.17, 0.114]],
  rear: [[0.33, 0.111], [0.395, 0.032], [0.5, 0], [0.654, 0.005], [0.717, 0.044],
    [0.76, 0.063], [0.819, 0.061], [0.925, 0.102], [1.06, 0.108], [1.104, 0.051],
    [1.16, 0.038], [1.243, 0.061], [1.36, 0.108]],
};

const { wr, zr, zf, sill, doors, cab, kF, kR } = LEGENDER;
const belt = curve(LEGENDER.belt), rail = curve(LEGENDER.rail);
const front = curve(LEGENDER.front), rear = curve(LEGENDER.rear);
const join = end => end > 0 ? 1.99 : -2.035;
const base = end => end > 0 ? cab[3] - kF : cab[0] + kR;
const top = end => end > 0 ? cab[2] - kF : cab[1] + kR;
const shoulder = z => 1.075 - 0.032 * z;
// Pairs of sill and roof coordinates for the side windows, from A to D.
const stations = [[base(1), top(1)], [0.751, 0.025], [0.692, -0.038], [0.58, -0.109],
  [0.24, -0.185], [-0.145, -0.211], [-0.323, -0.371], [-0.65, -0.635],
  [-0.84, -0.785], [-0.905, -0.842], [-0.965, -0.868], [-1.166, -0.915],
  [-1.294, -1.046], [-1.39, -1.119], [-1.84, -1.535], [-1.942, -1.611], [base(-1), top(-1)]];
const waist = curve([[0.33, 0.833], [0.394, 0.852], [0.49, 0.868], [0.545, 0.877],
  [0.562, 0.879], [0.595, 0.871], [0.715, 0.858], [0.84, 0.868], [0.955, 0.889],
  [1.055, 0.896], [1.11, 0.89], [1.19, 0.871], [1.33, 0.838], [1.42, 0.82]]);
// The fender swell dies out across the doors. Keep the upper crease independent
// of the wheel opening so highlights run continuously from headlamp to tail.
function width(z, y) {
  const dz = Math.min(Math.abs(z - zf), Math.abs(z - zr));
  const flare = smooth(0.845, 0.409, dz) * smooth(1.185, 0.882, y);
  const inset = smooth(0.76, 0.42, dz) * 0.016;
  return lerp(waist(y - inset), 0.914 - 0.026 * bump((y - 0.38) / 0.18), flare)
    + 0.009 * bump((y - shoulder(z)) / 0.042) - 0.012 * smooth(1.7, 2.05, Math.abs(z));
}
const side = (s, z, y, d = 0) => [s * (width(z, y) + d), y, z];

// Rounded-square wheel openings. Sample paint, rolled plastic lips and wheel
// wells from the same section so there is no daylight above a tyre.
const archW = 0.465, archH = 0.505, exponent = 2.55;
const archY = dz => wr + archH * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(dz) / archW, exponent)), 1 / exponent);
const power = x => Math.sign(x) * Math.pow(Math.abs(x), 2 / exponent);
function flankRows(z, hi) {
  const dz = Math.min(Math.abs(z - zr), Math.abs(z - zf));
  const y0 = dz <= archW + 1e-7 ? archY(dz) : sill, line = shoulder(z), b = belt(z);
  if (!hi) return [y0, lerp(y0, line, 0.32), lerp(y0, line, 0.75), line, lerp(line, b, 0.5), b];
  // Compress the lower courses above the arch instead of folding them
  // onto one another. The shoulder keeps the same height through each section.
  const lower = [sill, 0.395, 0.49, 0.545, 0.562, 0.594, 0.717, 0.84, 0.909, 0.94];
  const span = line - 0.042 - sill;
  return [...lower.map(y => lerp(y0, line - 0.042, (y - sill) / span)),
    line - 0.042, line - 0.021, line, line + 0.032, lerp(line, b, 0.59), b - 0.018, b];
}
function flanks(k, hi, s) {
  const zs = [join(-1), join(1), ...stations.filter((_, i) => hi || i % 2 === 0).map(([z]) => z)];
  if (hi) zs.push(...doors, ...range(join(-1), join(1), 16), ...LEGENDER.belt.map(p => p[0]).filter(z => z > join(-1)));
  for (const hub of [zr, zf]) {
    const arc = range(0, Math.PI, hi ? 20 : 8).map(t => [power(Math.cos(t)), power(Math.sin(t))]);
    arc[arc.length - 1] = [-1, 0];
    zs.push(...arc.map(([u]) => hub + u * archW));
    const rim = [[1, 0, sill], ...arc, [-1, 0, sill]].map(([u, v, y0]) => {
      const at = (r, d) => side(s, hub + u * (archW + r), y0 ?? wr + v * (archH + r), d);
      const p = at(0, 0);
      return [[s * 0.56, p[1], p[2]], at(-0.005, -0.013), at(0, 0.009),
        ...(hi ? [at(0.007, 0.014), at(0.03, 0.012)] : []), at(0.04, 0.001)];
    });
    k.surf(rim, (_, j) => j === 0 ? RUBBER : CLAD, s < 0);
    k.surf(rim.map(([p]) => [p, [p[0], 0.31, hub]]), RUBBER);
    k.box(0.265, 0.215, 0.036, { ...RUBBER, at: [s * 0.77, 0.352, hub - 0.472], rot: [-0.13, 0, 0] });
  }
  k.surf(ordered(zs).map(z => flankRows(z, hi).map(y => side(s, z, y))), PAINT, s > 0);
}

// Angular coordinate around each bumper. Beyond 90 degrees continue down
// the flank in centimetres for wraparound lenses and panel joints.
function face(end, w, y, d = 0) {
  const a = Math.abs(w), s = Math.sign(w), z0 = join(end);
  if (a >= 90) return side(s, z0 - end * (a - 90) / 100, y, d);
  const u = Math.sin(a * rad), c = Math.cos(a * rad);
  let inset = end > 0 ? front(y) : rear(y);
  if (end > 0) {
    // The painted cheeks roll in below the lamps and out around the fog pockets.
    inset += smooth(22, 54, a) * (0.054 * bump((y - 0.735) / 0.117) - 0.031 * bump((y - 0.858) / 0.044));
    inset += 0.031 * smooth(35, 74, a) * smooth(0.545, 0.389, y);
  } else {
    // Trapezoidal recess below the black tailgate garnish.
    inset -= 0.053 * smooth(17 + (y - 0.9) * 38, 23 + (y - 0.9) * 38, a)
      * smooth(0.82, 0.93, y) * smooth(1.105, 1.058, y);
    inset += 0.033 * smooth(35, 61, a) * bump((y - 0.69) / 0.085);
  }
  const z = lerp(z0, end * (LEGENDER.L * 0.5 - inset), c ** 0.83);
  return [s * (u * width(z0, y) + d * u ** 3), y, z + end * d * c];
}
const noseY = curve([[0, 1.082], [19, 1.085], [32, 1.093], [55, 1.119], [75, 1.145], [90, belt(join(1))]]);
const cap = (end, a) => end > 0 ? noseY(Math.abs(a)) : lerp(1.337, belt(join(-1)), Math.sin(a * rad) ** 2);
function bumper(k, hi, end, angles) {
  const levels = hi ? (end > 0 ? [sill, 0.373, 0.407, 0.441, 0.49, 0.54, 0.627, 0.717, 0.769,
    0.806, 0.842, 0.862, 0.889, 0.929, 0.982, 1.045] : [sill, 0.395, 0.5, 0.654, 0.682,
    0.717, 0.76, 0.819, 0.871, 0.925, 1.06, 1.087, 1.104, 1.16, 1.243, 1.302])
    : [sill, 0.44, 0.7, 0.846, 1.057];
  const seam = flankRows(join(end), hi);
  k.surf(angles.map(w => [...levels, cap(end, w)].map((y, i) =>
    face(end, w, lerp(y, seam[i], smooth(78, 90, Math.abs(w)))))), PAINT, end < 0);
  k.surf(angles.map(w => [face(end, w, sill), [Math.sin(w * rad) * 0.715, 0.33, end * 1.8]]), BLACK);
}

// Window pillars need independent rake. A and D follow their screens, B
// is nearly upright, and C slopes forward into the black roof surround.
const roofWidth = z => 0.712 - 0.029 * smooth(0.54, 1, Math.abs((z + 0.8) / 0.89));
const crown = x => 1 - x ** 4;
function pillar(s, bottomZ, topZ, h, d = 0) {
  const b = belt(bottomZ), w = lerp(width(bottomZ, b), roofWidth(topZ), h);
  const arc = Math.sin(Math.PI * h);
  const rake = 0.059 * smooth(0.2, 0.78, bottomZ) - 0.021 * smooth(-1.5, -2, bottomZ);
  return [s * (w + 0.019 * arc + d), lerp(b, rail(topZ), h), lerp(bottomZ, topZ, h) + rake * arc];
}
function screen(end, u, h) {
  const [w, y, z] = pillar(1, base(end), top(end), h);
  const rise = end > 0 ? lerp(0.023, 0.045, h) : lerp(-0.022, 0.039, h);
  const bow = (end > 0 ? kF : kR) + 0.031 * Math.sin(Math.PI * h);
  return [u * w, y + rise * crown(u), z + end * bow * (1 - Math.abs(u) ** 3.6)];
}
function bonnet(end, w, t) {
  const a = face(end, w, cap(end, w)), u = Math.sin(w * rad), b = screen(end, u, 0);
  const p = a.map((v, i) => lerp(v, b[i], t));
  if (end > 0) {
    const z = lerp(join(1), base(1), t), y = belt(z);
    const fold = Math.abs(u) - lerp(0.48, 0.715, t);
    const ridge = 0.023 * bump(fold / 0.073) - 0.014 * bump((fold + 0.095) / 0.087);
    p[0] += u * (width(z, y) - lerp(width(join(1), belt(join(1))), width(base(1), belt(base(1))), t));
    p[1] += y - lerp(belt(join(1)), belt(base(1)), t)
      + Math.sin(Math.PI * t) * (0.021 * crown(u) + ridge);
  }
  return p;
}
function roof(u, t) {
  const a = screen(1, u, 1), b = screen(-1, u, 1), z = lerp(top(1), top(-1), t);
  return [u * roofWidth(z), rail(z) + lerp(0.045, 0.039, t) * crown(u), lerp(a[2], b[2], t)];
}
function upper(k, hi, angles) {
  const glass = hi ? GLASS : GLOSS;
  const ts = hi ? [0, 0.028, 0.08, 0.17, 0.3, 0.5, 0.68, 0.825, 0.926, 1] : [0, 0.38, 0.77, 1];
  for (const end of sides) {
    bumper(k, hi, end, angles);
    k.surf(angles.map(w => (end > 0 ? ts : [0, 0.67, 1]).map(t => bonnet(end, w, t))), PAINT, end < 0);
    const hs = hi ? [0, 0.055, 0.24, 0.5, 0.74, 0.933, 1] : [0, 0.5, 1];
    k.surf(angles.map(w => hs.map(h => screen(end, Math.sin(w * rad), h))), (i, j) =>
      j === 0 || j === hs.length - 2 || Math.abs(angles[i] + angles[i + 1]) / 2 > (end > 0 ? 65 : 62)
        ? GLOSS : glass, end < 0);
  }
  k.surf(angles.map(w => ts.map(t => roof(Math.sin(w * rad), t))), GLOSS);
  const frame = new Set([0, 5, 11, 15]);
  for (const s of sides) {
    k.surf(stations.filter((_, i) => hi || i % 2 === 0).map(([b, t], i) => {
      if (!hi) return [0, 0.5, 1].map(v => pillar(s, b, t, v));
      const h = [0.926, 0.786, 0.848, 0.881][i] ?? (i >= 14 ? 0.828 : 0.886);
      return [0, 0.04, 0.43, h, 1].map(v => pillar(s, b, t, v));
    }), (i, j) => !hi || frame.has(i) || j === 3 || j === 0 ? GLOSS : GLASS, s < 0);
    if (hi) {
      k.surf(stations.slice(1).map(([b, t]) => [0, 0.013].map(d => {
        const p = pillar(s, b, t, 0, 0.004);
        p[1] += d;
        return p;
      })), CHROME, s < 0);
      // Fixed divider for the small triangular pane in the second door.
      k.surf([-0.011, 0.011].map(d => ts.map(t => pillar(s, -0.884 + d, -0.85 + d, t * 0.898, 0.004))), GLOSS);
      k.surf(ts.map(t => [0, 0.006].map(d => {
        const p = bonnet(1, s * lerp(69, 85, t), t);
        p[0] += s * d; p[1] += 0.002;
        return p;
      })), SEAM);
    }
    // Flush silver rails with radiused feet on the black roof.
    k.surf(ts.map(t => {
      const f = Math.min(smooth(0, 0.17, t), smooth(1, 0.81, t));
      return [[0.81, 0], [0.816, 0.027], [0.85, 0.034], [0.886, 0.021], [0.893, 0]].map(([u, h]) => {
        const p = roof(u * s, 0.055 + 0.897 * t);
        p[1] += h * f + 0.002;
        return p;
      });
    }), SILVER, s > 0);
  }
  // Tapered spoiler wraps the D-pillars and carries the high stop lamp.
  const spoiler = angles.map(w => {
    const u = Math.sin(w * rad), [x, y, z] = screen(-1, u, 1);
    const tip = -2.194 + 0.116 * u ** 4;
    return [[x, y - 0.002, z + 0.046], [x * 1.032, y + 0.008, z - 0.07],
      [x * 1.037, y + 0.01, tip + 0.019], [x * 1.027, y + 0.002, tip],
      [x * 1.02, y - 0.035, tip + 0.01], screen(-1, u, 0.865)];
  });
  k.surf(hi ? spoiler : spoiler.map(([a, , , d, , f]) => [a, d, f]), GLOSS);
  for (const [a, b, c, d, e, f] of [spoiler[0], spoiler.at(-1)]) {
    k.quadPts(a, b, e, f, GLOSS).quadPts(b, c, d, e, GLOSS);
  }
  if (!hi) return;
  k.box(0.286, 0.015, 0.012, { ...TAIL, at: [0, 1.777, -2.195] });
  k.surf([[-1.62, 1.808, 0.033], [-1.592, 1.862, 0.013], [-1.456, 1.815, 0.006]].map(
    ([z, y, w]) => [[-0.032, 1.778, z], [-w, y, z], [w, y, z], [0.032, 1.778, z]]), GLOSS);
  for (const [end, start, stop] of [[1, -0.83, -0.13], [1, -0.09, 0.58], [-1, -0.14, 0.455]]) {
    k.surf(range(start, stop, 10).map(u => [0, 0.024].map(d => {
      const p = screen(end, u, 0.075 + d + 0.043 * u);
      p[2] += end * 0.009;
      return p;
    })), BLACK);
  }
}

// A ribbon is specified by [angle, lower edge, upper edge]. Sample along
// both axes so the trim follows the pressed metal around the bumper.
function ribbons(k, hi, end) {
  return (m, d, rows) => {
    const lo = curve(rows), up = curve(rows.map(([a, , y]) => [a, y]));
    const steps = Math.max(1, Math.ceil(Math.max(...rows.map(r => r[2] - r[1])) / (hi ? 0.045 : 0.16)));
    const ws = [rows[0][0]];
    for (const [w] of rows.slice(1)) {
      const prev = ws.at(-1);
      ws.push(...range(prev, w, Math.ceil((w - prev) / (hi ? 4.5 : 12))).slice(1));
    }
    // Give the trim clearance over the more widely spaced facets of the distant mesh.
    const offset = hi ? d : d + 0.014;
    for (const s of sides) k.surf(ws.map(w => range(lo(w), up(w), steps).map(y =>
      face(end, s * w, y, offset))), m, s !== end);
  };
}

function emblem(k, hi, end, y, size) {
  const [, , z] = face(end, 0, y, hi ? 0.028 : 0.045);
  if (!hi) {
    k.add(new THREE.CircleGeometry(1, 12), { ...SILVER, scale: [size, size * 0.69, 1],
      at: [0, y, z], rot: [end > 0 ? -0.31 : 0.26, 0, 0] });
    return;
  }
  const oval = (w, h, dy, depth) => k.add(new THREE.TorusGeometry(1, 0.107, 4, 24), {
    ...CHROME, scale: [size * w, size * h, 0.045], at: [0, y + dy * size, z + end * depth],
  });
  k.add(new THREE.SphereGeometry(1, 16, 6), {
    ...GLOSS, at: [0, y, z - end * 0.007], scale: [size * 1.17, size * 0.844, 0.008],
  });
  oval(1, 0.684, 0, 0);
  oval(0.816, 0.235, 0.29, 0.002);
  oval(0.235, 0.61, 0.006, 0.003);
}

function grille(k, y, w, count) {
  // Stagger the crest of each wave against the trough of the next row.
  k.surf(range(-w, w, count * 4).map((a, i) => {
    const h = y + [0, 0.009, 0, -0.009][i % 4];
    return [face(1, a, h - 0.005, 0.013), face(1, a, h + 0.002, 0.018), face(1, a, h + 0.005, 0.013)];
  }), i => i % 4 < 2 ? graphite : { ...graphite, color: '#26282c' });
}
function fascia(k, hi) {
  const band = ribbons(k, hi, 1);
  band(GLOSS, 0.005, [[0, 0.886, 1.08], [14, 0.882, 1.08], [28, 0.873, 1.086], [33, 0.936, 1.089],
    [49, 0.94, 1.103], [61, 0.964, 1.118], [79, 1.057, 1.132], [90, 1.107, 1.138], [101, 1.151, 1.154]]);
  band(graphite, 0.012, [[26, 0.879, 0.892], [28.2, 0.868, 0.997], [32.5, 0.958, 1.074],
    [37, 1.025, 1.082], [63, 1.086, 1.107], [90, 1.127, 1.132]]);
  band(DRL, 0.016, [[33, 0.943, 0.95], [39, 0.945, 0.958], [56, 0.961, 0.975],
    [62, 0.981, 0.999], [69, 1.05, 1.067], [78, 1.091, 1.094]]);
  emblem(k, hi, 1, 0.939, 0.097);
  if (hi) {
    for (let i = 0; i < 4; i++) grille(k, 0.908 + 0.039 * i, 26 + i, 10);
    for (const [a, y, w] of [[36, 0.988, 2], [42.5, 0.996, 2.5], [50, 1.006, 2.8], [58.7, 1.018, 3]]) {
      band(M.LENS, 0.013, [[a - w, y - 0.018, y + 0.015], [a, y - 0.03, y + 0.028], [a + w, y - 0.022, y + 0.02]]);
      band(M.BALL, 0.018, [[a - w * 0.84, y - 0.013, y + 0.012], [a, y - 0.022, y + 0.024],
        [a + w * 0.84, y - 0.016, y + 0.019]]);
      // Waterfall light guides descend to the common lower strip.
      const x = a - w - 0.9;
      band(DRL, 0.022, [[x, y - 0.02, y - 0.006], [x + 0.9, y - 0.041, y + 0.007],
        [x + 3.1, y + 0.038, y + 0.046]]);
    }
  }
  // Lower intake, diagonal piano-black cheeks and the projecting skid plate.
  band(GLOSS, 0.006, [[0, 0.366, 0.807], [21, 0.379, 0.802], [27, 0.387, 0.783],
    [33, 0.388, 0.698], [47, 0.378, 0.497], [57, 0.369, 0.455], [78, 0.366, 0.456], [87, 0.368, 0.389]]);
  if (hi) band(SEAM, 0.009, [[0, 0.461, 0.786], [18, 0.46, 0.78], [24, 0.463, 0.759],
    [30, 0.465, 0.616], [37, 0.472, 0.478]]);
  band(BLACK, 0.009, [[0, 0.329, 0.428], [28, 0.328, 0.45], [48, 0.326, 0.429], [72, 0.336, 0.411], [90, 0.332, 0.368]]);
  band(SILVER, hi ? 0.017 : 0.038, [[0, 0.33, 0.45], [21, 0.332, 0.45], [28, 0.336, 0.437], [36, 0.347, 0.352]]);
  band(GLOSS, 0.009, [[43, 0.725, 0.729], [46, 0.664, 0.768], [53, 0.552, 0.797],
    [66, 0.508, 0.819], [70, 0.511, 0.802], [72, 0.539, 0.758]]);
  if (!hi) return;
  for (let i = 0; i < 8; i++) grille(k, 0.485 + i * 0.038, 34 - i * 1.6, 16 - i);
  band(graphite, 0.017, [[27, 0.741, 0.772], [32, 0.588, 0.695], [41, 0.456, 0.552], [49, 0.436, 0.447]]);
  band(SEAM, 0.021, [[14, 0.422, 0.433], [24, 0.419, 0.431], [27, 0.416, 0.418]]);
  band(CLEAR, 0.018, [[47, 0.415, 0.43], [55, 0.414, 0.438], [73, 0.428, 0.447], [79, 0.44, 0.444]]);
  for (let i = 0; i < 7; i++) {
    const w = 49 + 3.9 * i, y = 0.425 + i * 0.002;
    band(M.HEAD, 0.02, [[w, y - 0.007, y + 0.007], [w + 2.5, y - 0.007, y + 0.007]]);
  }
  for (const s of sides) {
    const at = face(1, s * 57, 0.657, 0.021);
    k.add(new THREE.SphereGeometry(1, 12, 8), { ...CLEAR, at, scale: [0.034, 0.034, 0.023] });
    k.add(new THREE.SphereGeometry(0.02, 10, 6), { ...M.BALL, at: face(1, s * 57, 0.657, 0.035) });
  }
}

function tailgate(k, hi) {
  const band = ribbons(k, hi, -1);
  band(GLOSS, 0.009, [[0, 1.092, 1.157], [21, 1.099, 1.16], [43, 1.094, 1.17], [54, 1.078, 1.121]]);
  band(hi ? SMOKE : ruby, 0.012, [[18, 1.147, 1.158], [22, 1.123, 1.197], [39, 1.113, 1.222],
    [49, 1.059, 1.228], [66, 1.061, 1.233], [84, 1.112, 1.237], [105, 1.194, 1.239], [111, 1.225, 1.231]]);
  if (hi) band(ruby, 0.018, [[19, 1.15, 1.159], [23, 1.136, 1.185], [41, 1.13, 1.21], [58, 1.106, 1.219],
    [76, 1.112, 1.223], [96, 1.168, 1.225], [107, 1.218, 1.223]]);
  if (hi) band(SMOKE, 0.024, [[24, 1.158, 1.162], [33, 1.157, 1.186], [72, 1.158, 1.197], [98, 1.201, 1.203]]);
  emblem(k, hi, -1, 1.244, 0.067);
  band(BLACK, 0.01, [[0, 0.331, 0.451], [26, 0.33, 0.445], [45, 0.33, 0.365], [89, 0.331, 0.376]]);
  band(GLOSS, 0.009, [[43, 0.446, 0.453], [55, 0.39, 0.449], [65, 0.395, 0.492],
    [68, 0.399, 0.782], [72, 0.422, 0.736], [74, 0.486, 0.657]]);
  band({ color: '#9d1314', rough: 0.19 }, 0.015, [[44, 0.443, 0.449], [56, 0.401, 0.445], [65, 0.407, 0.449]]);
  if (!hi) return;
  band(CLEAR, 0.028, [[27, 1.162, 1.165], [47, 1.163, 1.183], [79, 1.176, 1.194], [94, 1.197, 1.199]]);
  band(graphite, 0.014, [[0, 0.363, 0.386], [26, 0.364, 0.384], [34, 0.367, 0.371]]);
  band(SEAM, 0.006, [[0, 0.724, 0.73], [34, 0.726, 0.732], [37, 0.74, 0.748],
    [40, 0.797, 0.813], [44, 0.882, 0.902], [46, 1.008, 1.026]]);
  band(SEAM, 0.009, [[45.7, 1.006, 1.351], [46.1, 1.008, 1.351]]);
  band(SEAM, 0.032, [[45.7, 1.079, 1.231], [46.1, 1.079, 1.231]]);
  badge(k, 'FORTUNER', face(-1, 0, 1.126, 0.021), 0.51, 0.024);
  const mark = k.p.length;
  badge(k, 'LEGENDER', [0, 0.968, -1], 0.171, 0.021);
  // Bend the lettering around the tailgate alongside the plate recess.
  for (let i = mark; i < k.p.length; i += 3) {
    const [x, , z] = face(-1, 32 + k.p[i] * 78, k.p[i + 1], 0.007);
    k.p[i] = x;
    k.p[i + 2] = z;
  }
}

function trim(k, hi, s) {
  // Tapered running boards with a ribbed step and a narrow outer lip.
  k.surf([[-0.819, 0.842], [-0.766, 0.933], [-0.66, 0.968], [0.799, 0.968],
    [0.913, 0.95], [0.978, 0.842]].map(([z, w]) =>
    [[0.78, 0.339], [w - 0.016, 0.326], [w, 0.316], [w, 0.28], [0.79, 0.268]]
      .map(([x, y]) => [s * x, y, z])), BLACK, s < 0);
  if (!hi) {
    k.surf([[-0.063, 0.21], [-0.013, 1], [0.017, 0.98], [0.069, 0.3]].map(([y, r]) =>
      range(0, 2 * Math.PI, 8).map(a => [s * (0.963 + 0.116 * r * Math.cos(a)), 1.302 + y,
        0.699 + 0.064 * r * Math.sin(a)])), i => i ? PAINT : GLOSS);
    return;
  }
  for (const x of [0.904, 0.925, 0.946]) k.box(0.008, 0.006, 1.585, { ...graphite, at: [s * x, 0.33, 0.071] });
  const line = (path, d = 0.004, thickness = 0.0023) => {
    for (let i = 1; i < path.length; i++) {
      const [z0, y0] = path[i - 1], [z1, y1] = path[i], l = Math.hypot(z1 - z0, y1 - y0);
      k.surf(range(0, 1, Math.ceil(l / 0.028)).map(t => [-thickness / l, thickness / l].map(o =>
        side(s, lerp(z0, z1, t) - (y1 - y0) * o, lerp(y0, y1, t) + (z1 - z0) * o, d))), SEAM);
    }
  };
  const [a, b, c] = doors;
  line([[a, belt(a)], [a, 0.485], [a - 0.012, 0.447], [a - 0.05, 0.43], [-0.756, 0.43],
    ...range(0.13, 1.36, 12).map(t => [zr + 0.543 * power(Math.cos(t)), wr + 0.58 * power(Math.sin(t))]),
    [c, 1.123], [c, belt(c)]], 0.006);
  line([[b, 0.43], [b, belt(b)]]);
  for (const z of [-0.088, -0.994]) {
    const y = shoulder(z) + 0.023, [x] = side(s, z, y);
    k.add(new THREE.SphereGeometry(1, 14, 7), { ...graphite, at: [x, y, z], scale: [0.005, 0.027, 0.094] });
    k.surf(range(-1, 1, 12).map(u => range(0, 2 * Math.PI, 8).map(v => {
      const f = Math.sqrt(1 - u * u);
      return [x + s * (0.006 + 0.015 * f + 0.012 * f * Math.cos(v)), y + 0.016 * f * Math.sin(v), z + 0.114 * u];
    })), CHROME);
  }
  if (s > 0) {
    const round = t => Math.sign(t) * Math.sqrt(Math.abs(t));
    line(range(0, 2 * Math.PI, 32).map(t => [-1.59 + 0.094 * round(Math.cos(t)), 1.113 + 0.082 * round(Math.sin(t))]));
  }
  // Body-colour cap, smoked base and clear repeater.
  k.box(0.135, 0.039, 0.076, { ...GLOSS, at: [s * 0.881, 1.241, 0.719], rot: [0, 0, s * 0.24] });
  const pod = [[-1, 0.04], [-0.85, 0.71], [-0.5, 0.94], [-0.2, 1], [-0.05, 1],
    [0.08, 1], [0.44, 0.908], [0.79, 0.663], [0.97, 0.31], [1, 0.04]];
  k.surf(pod.map(([h, r]) => range(0, 2 * Math.PI, 20).map(t => [
    s * (0.966 + 0.116 * r * Math.cos(t)), 1.302 + 0.078 * h,
    0.699 + 0.064 * r * Math.sin(t) - 0.014 * Math.cos(t)])),
    (i, j) => i === 4 && j < 8 ? CLEAR : i >= 5 ? PAINT : GLOSS);
  k.add(new THREE.SphereGeometry(1, 14, 8), { ...CHROME, at: [s * 0.966, 1.301, 0.647],
    scale: [0.099, 0.056, 0.014], rot: [0, s * 0.15, 0] });
}

function interior(k) {
  const leather = { color: '#382024', rough: 0.71 };
  k.box(1.49, 0.074, 3.12, { ...BLACK, at: [0, 0.475, -0.53] });
  for (const s of sides) {
    for (const z of [-0.082, -0.966, -1.678]) {
      const x = s * 0.35, h = z < -1 ? 1.033 : 1.076;
      k.box(0.491, 0.157, 0.476, { ...leather, at: [x, 0.692, z + 0.18] });
      k.box(0.482, 0.708, 0.138, { ...leather, at: [x, h, z - 0.133], rot: [-0.199, 0, 0] });
      k.box(0.241, 0.148, 0.102, { ...BLACK, at: [x, h + 0.419, z - 0.217], rot: [-0.15, 0, 0] });
    }
  }
  k.box(1.485, 0.222, 0.411, { ...BLACK, at: [0, 1.091, 0.814] });
  k.box(0.23, 0.152, 0.025, { ...GLOSS, at: [0, 1.133, 0.604], rot: [-0.181, 0, 0] });
  k.add(new THREE.TorusGeometry(0.18, 0.017, 8, 24), { ...BLACK, at: [-0.35, 1.198, 0.542], rot: [0.45, 0, 0] });
  k.box(0.302, 0.052, 0.048, { ...BLACK, at: [-0.35, 1.197, 0.543] });
  k.box(0.221, 0.056, 0.034, { ...BLACK, at: [0, 1.659, 0.38] });
}

export function legender(hi) {
  const k = new Kit();
  const angles = mirror(hi ? range(0, 90, 24) : [0, 18, 33, 47, 62, 72, 90]);
  k.box(1.38, 0.148, 3.95, { ...RUBBER, at: [0, 0.39, 0] });
  // The solid rear axle and differential are visible below the high bumper.
  k.box(1.45, 0.098, 0.091, { ...BLACK, at: [0, 0.339, zr] });
  if (hi) {
    k.add(new THREE.SphereGeometry(1, 10, 6), { ...BLACK, scale: [0.169, 0.131, 0.157], at: [0, 0.36, zr] });
    k.cyl(0.039, 0.039, 0.31, { ...graphite, at: [-0.568, 0.318, -2.136], rot: [Math.PI / 2, 0, 0] }, 12);
    k.cyl(0.033, 0.033, 0.012, { ...SEAM, at: [-0.568, 0.318, -2.293], rot: [Math.PI / 2, 0, 0] }, 12);
  }
  for (const s of sides) {
    flanks(k, hi, s);
    trim(k, hi, s);
  }
  upper(k, hi, angles);
  fascia(k, hi);
  tailgate(k, hi);
  if (hi) interior(k);
  return k;
}
