// Defender 110 OCTA Black. Metres, +z forward. Land Rover's L663 technical
// insert p.23 gives the tracks, height and length with/without the spare.
// Cross sections are fitted to its elevations and the OCTA Black press photos.
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { TAU, lerp, smooth } from '../core/util.js';
import { M, curve, range } from './carBody.js';
import { box } from './sportsCar.js';
import { badge } from './nameplate.js';
import { LIT } from './lamps.js';

const { GLOSS, BLACK, SEAM, RUBBER, GLASS, HEAD, DRL } = M;
const paint = { ...M.PAINT, metal: 0.32, rough: 0.29 };
const satin = { color: '#23262a', rough: 0.51, metal: 0.42 };
const graphite = { color: '#393d42', rough: 0.35, metal: 0.75 };
const edge = { color: '#70767a', rough: 0.31, metal: 0.8 };
const darkLens = { color: '#10151c', metal: 0.36, rough: 0.085 };
const red = { ...M.TAIL, color: '#bd1021' };
const both = [-1, 1], ax = [0, 0, Math.PI / 2], az = [Math.PI / 2, 0, 0];
const F = 1.764, R = F - 3.022, radius = 0.254 + 0.275 * 0.60;
const hinge = 1.035, post = -0.16, sill = 0.394, belt = 1.368;
const front = 2.32, back = -1.968, cowl = 1.077, header = 0.505;

export const DEFENDER = {
  name: 'Land Rover Defender 110 · OCTA Black', car: 1, cols: ['#141619'],
  L: 5.003, W: 2.064, H: 1.995, wb: F - R, m: 2510,
  acc: 7.92, power: 162, top: 58, braking: 11.5, grip: 9.85, steer: 0.545,
  eng: 0.82, offroad: true, dust: 0.105,
  // Game balance only. Small taps leave the body intact. Hard impacts can still wreck it.
  damageTaken: 0.18, damageThreshold: 3.5, impact: 1.75,
  ww: 0.275, wt: 10,
  wheels: [F, R].flatMap(z => both.map(s => [s * (z === F ? 0.88625 : 0.8849), radius, z, +(z === F)])),
  spare: [0, 1.153, -2.364], seat: [-0.394, 0.015, 0.099],
  plates: [[0, 0.799, 2.512, 0, 0], [0, 0.578, -2.318, 1, 0]],
  make: defender,
  doors: () => [{ side: -1, hx: -0.916, hz: hinge, turn: 1.105,
    zones: [[[post, 0.467], [hinge, 0.467], [hinge, belt], [post, belt]],
      [[post, belt], [hinge, belt], [0.47, 1.883], [post - 0.043, 1.883]]],
    whole: (x, y, z) => x > 0.875 && y > 1.368 && y < 1.648 && z > 0.545 && z < 1,
    out: y => lerp(0.79, 0.675, smooth(belt, 1.898, y)),
    card: { d: 0.058, y: belt, col: [0.013, 0.014, 0.016] } }],
};

// 275/60 R20. Five bolt hub, ten slotted pockets, notched tyre shoulders.
// Axial widths and radial distances get scaled by the vehicle's wheel transform.
export function defenderWheel(hi) {
  const k = new Kit(), ring = range(0, TAU, hi ? 48 : 18);
  const revolve = (section, m) => k.surf(section.map(([r, x]) =>
    ring.map(a => [x, r * Math.cos(a), r * Math.sin(a)])), m, true);
  const shoulder = hi ? [[0.588, 0.404], [0.64, 0.461], [0.72, 0.493], [0.796, 0.502],
    [0.81, 0.49], [0.827, 0.5], [0.903, 0.478], [0.958, 0.399], [0.971, 0.288]]
    : [[0.59, 0.425], [0.83, 0.5], [1, 0.36]];
  revolve([...shoulder.map(([r, x]) => [r, -x]), ...shoulder.slice().reverse()], { color: '#1b1b1e', rough: 0.88 });
  if (hi) for (let i = 0; i < 42; i++) {
    const mat = new THREE.Matrix4().makeRotationX(i * TAU / 42);
    for (const s of both) {
      k.box(0.244, 0.073, 0.103, { ...BLACK, mat, at: [s * 0.324, 0.954, s * 0.027], rot: [0, s * 0.23, -s * 0.186] });
      k.box(0.197, 0.038, 0.101, { ...BLACK, mat, at: [s * 0.104, 0.978, -s * 0.021], rot: [0, -s * 0.37, 0] });
    }
  }
  for (const s of both) {
    const disc = (r, x, depth, m, n = hi ? 32 : 12) =>
      k.cyl(r, r, depth, { ...m, at: [x * s, 0, 0], rot: ax }, n);
    revolve([[0.622, s * 0.427], [0.605, s * 0.451], [0.566, s * 0.445], [0.548, s * 0.23]], graphite);
    disc(0.555, 0.205, 0.032, SEAM);
    disc(0.386, 0.326, 0.128, satin);
    if (!hi) continue;
    revolve([[0.389, s * 0.354], [0.379, s * 0.43], [0.342, s * 0.406], [0.303, s * 0.381]], graphite);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.Matrix4().makeRotationX(i * TAU / 10);
      k.box(0.102, 0.231, 0.084, { ...graphite, mat, at: [s * 0.377, 0.475, 0] });
      k.box(0.025, 0.195, 0.015, { ...edge, mat, at: [s * 0.422, 0.47, -0.039] });
      k.cyl(0.047, 0.047, 0.019, { ...GLOSS, mat, at: [s * 0.395, 0.259, 0], rot: ax }, 8);
      if (!(i % 2)) k.cyl(0.027, 0.027, 0.052, { ...edge, mat, at: [s * 0.413, 0.149, 0], rot: ax }, 6);
    }
    disc(0.101, 0.408, 0.057, GLOSS, 18);
    disc(0.053, 0.439, 0.007, graphite, 12);
  }
  return k;
}

// Shared cross sections keep the clamshell, doors and end panels connected.
const bodyW = curve([[sill, 0.869], [0.454, 0.899], [0.54, 0.904], [0.565, 0.89],
  [0.648, 0.889], [0.677, 0.91], [0.86, 0.927], [1.064, 0.941], [1.214, 0.94],
  [1.268, 0.934], [1.291, 0.924], [1.35, 0.881], [belt, 0.861]]);
const levels = [sill, 0.454, 0.535, 0.565, 0.648, 0.677, 0.86, 1.064, 1.214, 1.268, 1.291, 1.35, belt];
const shell = (s, z, y, d = 0) => [s * (bodyW(y) + d), y, z];
const hoodZ = curve([[sill, 2.282], [0.454, 2.384], [0.53, 2.45], [0.648, 2.5015],
  [0.86, 2.487], [0.94, 2.458], [1.18, 2.425], [1.26, 2.392], [1.331, 2.361], [belt, 2.343]]);
const gateZ = curve([[sill, -2.161], [0.465, -2.283], [0.528, -2.3115], [0.65, -2.305],
  [0.733, -2.27], [0.788, -2.193], [1.13, -2.183], [belt, -2.155]]);
const endZ = (e, u, y) => {
  const z = e > 0 ? hoodZ(y) : gateZ(y);
  // Roll the last 15% of each panel around to the flank.
  const t = Math.abs(u);
  return lerp(z, e > 0 ? front : back, 1 - Math.sqrt(Math.max(0, 1 - t ** 9)));
};
const outer = (e, u, y, d = 0) => [bodyW(y) * u, y, endZ(e, u, y) + e * d];
const sym = list => [...list.slice(1).reverse().map(x => -x), ...list];
const pw = t => Math.sign(t) * Math.abs(t) ** 0.713;
const archW = 0.479, archH = 0.538;
function flank(k, s, hi) {
  const cols = [[back, sill], [-1.892, sill], [-0.592, sill], [post, sill], [0.455, sill],
    [hinge, sill], [1.179, sill], [front, sill]];
  for (const z of [R, F]) {
    const arc = range(0, Math.PI, hi ? 24 : 8).map(a => [pw(Math.cos(a)), pw(Math.sin(a))]);
    arc[arc.length - 1] = [-1, 0];
    // Lip, raised land, chamfer, then a broad radius into the shoulder.
    const section = hi ? [[-0.008, 0.994], [0, 1.021], [0.016, 1.032], [0.039, 1.029],
      [0.048, 1.017], [0.091, 1.002], [0.135, 0.966], [0.17, 0.933]]
      : [[0, 1.022], [0.048, 1.03], [0.17, 0.933]];
    const opening = [[1, 0, sill], ...arc, [-1, 0, sill]];
    const well = opening.map(([u, v, bottom]) => {
      const y0 = bottom ?? radius + v * archH;
      cols.push([z + archW * u, y0]);
      return [[s * 0.613, y0, z + archW * u], ...section.map(([r, x]) => {
        // Shorten the flare where the wheel meets the front bumper.
        const dz = u * (archW + r * (z === F && u > 0 ? 0.435 : 1));
        const y = bottom ?? radius + v * (archH + r);
        const t = smooth(0.06, 0.17, r);
        return [s * lerp(x, bodyW(y) + 0.002, t), y, z + dz];
      })];
    });
    k.surf(well, (i, j) => !j ? RUBBER : j <= (hi ? 3 : 1) ? satin : paint);
    k.surf(well.map(([p]) => [p, [p[0], 0.345, z]]), RUBBER);
    if (hi) k.box(0.014, 0.628, 0.953, { ...RUBBER, at: [s * 0.729, 0.666, z] });
  }
  // At a wheel opening, compress only the rows below the shoulder.
  const rows = hi ? levels : [sill, 0.648, 1.064, 1.291, belt];
  k.surf(cols.sort((a, b) => a[0] - b[0]).map(([z, bottom]) => rows.map(y =>
    shell(s, z, y < 1.064 ? lerp(bottom, 1.064, (y - sill) / (1.064 - sill)) : y))),
    (i, j) => rows[j] < 0.648 ? satin : paint, s > 0);
}

// Nested radiused outlines give the window rubber, headlamp lenses and
// inset grille actual depth. The map projects each loop onto its own panel.
function rounded(k, map, sections, mats, fill, hi = true) {
  const n = hi ? 4 : 1, columns = hi ? 4 : 1;
  // Sample both edges at the same height. Carry those rows across the
  // curved glass so light travels continuously over the whole pane.
  const loops = sections.map(([w, h, r, depth], index) => {
    const x = w / 2 - r, y = h / 2 - r;
    const arc = range(0, Math.PI / 2, n).map(a => [x + r * Math.cos(a), y + r * Math.sin(a)]);
    const rows = [...arc.slice().reverse().map(([u, v]) => [u, -v]),
      ...range(-y, y, columns).slice(1, -1).map(v => [w / 2, v]), ...arc];
    const grid = rows.map(([u, v]) => range(-u, u, columns).map(t => map(t, v, depth)));
    if (fill && index === sections.length - 1) k.surf(grid, fill, true);
    return [...grid[0], ...grid.slice(1).map(row => row.at(-1)),
      ...grid.at(-1).slice(0, -1).reverse(), ...grid.slice(0, -1).reverse().map(row => row[0])];
  });
  k.surf(loops, i => mats[i]);
}
function surround(k, map, w, h, r, sections, mat, hi, fill) {
  rounded(k, map, sections.map(([d, z]) => [w - 2 * d, h - 2 * d, Math.max(0.001, r - d), z]), mat, fill, hi);
}

const glassW = t => 0.861 - 0.119 * t + 0.021 * Math.sin(t * Math.PI);
const sideZ = (e, h) => e > 0 ? lerp(cowl, header, h) : back + 0.037 * h;
function windowPoint(s, z, h, d = 0) {
  return [s * (glassW(h) + d), belt + 0.52 * h, z];
}
function screen(e, u, h) {
  const z = sideZ(e, h), bow = e > 0 ? 0.166 : -0.182;
  return [u * glassW(h), belt + 0.52 * h, z + bow * (1 - Math.abs(u) ** 5)];
}
function glasshouse(k, hi, U) {
  const glass = hi ? GLASS : darkLens;
  const H = hi ? [0, 0.05, 0.19, 0.46, 0.725, 0.93, 1] : [0, 0.5, 1];
  for (const e of both) {
    k.surf(U.map(u => H.map(h => screen(e, u, h))), (i, j) =>
      (hi && (!j || j === H.length - 2)) || Math.abs(U[i] + U[i + 1]) > 1.82 ? GLOSS : glass, e < 0);
  }
  for (const s of both) {
    // A-pillar, framed front and rear doors, square signature panel and rear quarter.
    const boundaries = [[cowl, header], [post, post - 0.043], [-0.907, -0.907],
      [-1.136, -1.136], [-1.56, -1.56], [back, sideZ(-1, 1)]];
    for (let i = 0; i < boundaries.length - 1; i++) {
      const [a, b] = boundaries[i], [c, d] = boundaries[i + 1];
      const map = (u, h, o = 0) => windowPoint(s, lerp(lerp(a, b, h), lerp(c, d, h), u), h, o);
      if (i === 3 || !hi) {
        k.surf([0, 1].map(u => H.map(h => map(u, h))), i === 3 ? paint : GLOSS, s < 0);
        continue;
      }
      rounded(k, (x, y, depth) => map(x + 0.5, y + 0.5, depth),
        [[1, 1, 0, 0], [0.906, 0.906, 0.053, 0.002], [0.866, 0.866, 0.075, -0.009]],
        [GLOSS, SEAM], glass);
    }
    if (hi) {
      const diamond = (u, v) => windowPoint(s, -1.433 + u, 0.24 + v / 0.52, 0.008);
      k.surf([0.035, 0.043].map(r => range(0, TAU, 4).map(a => diamond(r * Math.cos(a), r * Math.sin(a)))), edge);
      k.surf([-0.0025, 0.0025].map(d => H.map(h => windowPoint(s, -1.315 + d, h, 0.005))), SEAM);
    }
  }
  // Rounded roof shoulders and inset alpine lights above the quarter glass.
  const roof = (u, t) => {
    const edgeZ = lerp(screen(1, u, 1)[2], screen(-1, u, 1)[2], t);
    const rise = 0.088 * Math.sqrt(Math.max(0, 1 - u ** 12));
    return [0.742 * u, 1.888 + rise * (0.52 + 0.48 * Math.min(smooth(0, 0.076, t), smooth(1, 0.943, t))), edgeZ];
  };
  const ts = hi ? [0, 0.018, 0.042, 0.076, 0.14, 0.35, 0.58, 0.65, 0.7, 0.895, 0.926, 0.943, 0.975, 1] : [0, 0.14, 0.91, 1];
  k.surf(U.map(u => ts.map(t => roof(u, t))), (i, j) => {
    const u = Math.abs(U[i] + U[i + 1]) / 2, t = ts[j];
    if (hi && u > 0.92 && u < 0.997 && t >= 0.65 && t < 0.926) return darkLens;
    return u < 0.72 && t >= 0.14 && t < 0.58 ? GLOSS : paint;
  });
  for (const e of both) k.surf(U.map(u => [screen(e, u, 1), roof(u, e > 0 ? 0 : 1)]), paint, e < 0);
  if (hi) {
    for (const s of both) k.surf(ts.map(t => [0.741, 0.764, 0.803, 0.827].map((u, j) => {
      const p = roof(u * s, 0.078 + t * 0.846);
      p[1] += j === 0 || j === 3 ? 0 : Math.min(0.022, t * 0.48, (1 - t) * 0.48);
      return p;
    })), satin);
    k.surf([[-1.799, 1.995], [-1.753, 2.012], [-1.594, 1.975]].map(([z, y]) =>
      [[-0.038, 1.967, z], [-0.012, y, z], [0.012, y, z], [0.038, 1.967, z]]), GLOSS);
    for (const [a, b] of [[-0.825, -0.123], [0, 0.69]]) {
      k.surf(range(a, b, 10).map(u => [0.061, 0.086].map(h => {
        const p = screen(1, u, h + 0.036 * u);
        p[2] += 0.009;
        return p;
      })), BLACK);
    }
  }
}

function bonnet(k, hi, U) {
  const hood = (u, t) => {
    const a = outer(1, u, belt), b = screen(1, u, 0);
    const edge = Math.abs(u), plateau = 1 - smooth(0.405, 0.525, edge);
    const fold = 0.013 * smooth(0.52, 0.632, edge) * (1 - smooth(0.65, 0.77, edge));
    const crown = 0.041 * plateau + fold + 0.012 * (1 - u ** 4);
    return [a[0], belt + crown * Math.sin(Math.PI * t) ** 0.58, lerp(a[2], b[2], t)];
  };
  const ts = hi ? [0, 0.028, 0.074, 0.18, 0.37, 0.61, 0.785, 0.927, 1] : [0, 0.34, 0.72, 1];
  k.surf(U.map(u => ts.map(t => hood(u, t))), paint);
  k.surf(U.map(u => [outer(-1, u, belt), screen(-1, u, 0)]), paint);
  if (!hi) return;
  for (const s of both) {
    // Anti-slip pads stamped into the outer wings.
    const pad = (u, t, d) => {
      const p = hood(s * u, t);
      p[1] += d;
      return p;
    };
    k.surf([0.696, 0.818, 0.928].map(u => ts.slice(1).map(t => pad(u, t, 0.006))), satin);
    for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) {
      const u = 0.74 + j * 0.071, t = 0.091 + i * 0.059, r = (i + j) % 2 ? 0.014 : -0.014;
      k.quadPts(pad(u - 0.026, t - r, 0.009), pad(u - 0.022, t - r + 0.008, 0.009),
        pad(u + 0.026, t + r, 0.009), pad(u + 0.022, t + r - 0.008, 0.009), graphite);
    }
    k.surf([0.631, 0.636].map(u => ts.map(t => pad(u, t, 0.003))), SEAM);
  }
}

// Map lamps and intakes onto the rounded nose and tail. Keep the depth of
// each bevel relative to the bumper so the light signatures stay unbroken.
function mount(e, x, y) {
  return (u, v, d) => {
    const h = y + v, a = (x + u) / bodyW(h);
    return [x + u, h, endZ(e, a, h) + e * d];
  };
}
function grille(k, hi, w, h, y, cols, rows) {
  const point = mount(1, 0, y);
  surround(k, point, w, h, 0.024, [[0, 0.006], [0.012, 0.024], [0.024, 0.01]], [graphite, GLOSS], hi);
  k.surf(range(-w / 2 + 0.012, w / 2 - 0.012, 4).map(x =>
    range(-h / 2 + 0.012, h / 2 - 0.012, hi ? 8 : 2).map(v => point(x, v, 0.009))), SEAM);
  if (!hi) return;
  const dx = (w - 0.082) / cols, dy = (h - 0.036) / rows;
  for (let i = 0; i < rows; i++) {
    const v = (i - (rows - 1) / 2) * dy;
    const row = (i % 2 ? cols - 1 : cols);
    for (let j = 0; j < row; j++) {
      const u = (j - (row - 1) / 2) * dx;
      k.surf([0.39, 0.51].map(r => range(0, TAU, 6).map(a =>
        point(u + r * dx * Math.cos(a), v + r * dy * Math.sin(a), 0.017))), graphite);
    }
  }
}
function nose(k, hi) {
  grille(k, hi, 0.911, 0.127, 1.149, 16, 1);
  grille(k, hi, 1.023, 0.357, 0.819, 19, 6);
  box(k, satin, [0, 0.799, 2.488], 0.537, 0.149, 0.038, hi ? 0.014 : 0);
  if (hi) {
    const start = k.p.length;
    badge(k, 'DEFENDER', [0, 1.273, 2.41], 0.732, 0.051);
    for (let i = start; i < k.p.length; i += 3) k.p[i + 2] = hoodZ(k.p[i + 1]) + 0.006;
    k.add(new THREE.SphereGeometry(1, 18, 8), { ...graphite, at: [0.339, 1.147, 2.459], scale: [0.071, 0.039, 0.016] });
    k.add(new THREE.SphereGeometry(1, 16, 8), { ...GLOSS, at: [0.339, 1.147, 2.464], scale: [0.065, 0.033, 0.016] });
    for (let i = 0; i < 2; i++) k.box(0.662, 0.018, 0.02, { ...BLACK, at: [0, 1.018 + i * 0.032, 2.46] });
    for (let i = -11; i <= 11; i++) k.box(0.023, 0.027, 0.013,
      { ...SEAM, at: [i * 0.034, 0.527, 2.45], rot: [0.49, 0, 0] });
    box(k, GLOSS, [0, 0.467, 2.393], 0.238, 0.073, 0.065, 0.021, [0.585, 0, 0]);
  }
  for (const s of both) {
    const lamp = mount(1, s * 0.676, 1.103);
    surround(k, lamp, 0.371, 0.267, 0.04, [[0, 0.005], [0.012, 0.018], [0.026, 0.014]],
      [GLOSS, graphite], hi, darkLens);
    // Truncated circular daytime light guide and the two horizontal pixels.
    const cx = -s * 0.036;
    k.surf([0.091, 0.106].map(r => range(Math.PI * 0.88, TAU + Math.PI * 0.12, hi ? 28 : 10)
      .map(a => lamp(cx + r * Math.cos(a), 0.033 + r * Math.sin(a), 0.029))), DRL);
    for (const dy of [0.013, 0.061]) k.surf([0.093, 0.143].map(dx => [-0.012, 0.012]
      .map(d => lamp(s * dx, dy + d, 0.028))), DRL);
    const fog = mount(1, s * 0.674, 0.795);
    surround(k, fog, 0.277, 0.139, 0.037, [[0, 0.007], [0.013, 0.023], [0.027, 0.012]], [satin, GLOSS], hi, SEAM);
    if (!hi) continue;
    k.surf([[0.05, 0.025], [0.044, 0.034], [0.029, 0.041], [0.002, 0.046]].map(([r, d]) =>
      range(0, TAU, 20).map(a => lamp(cx + r * Math.cos(a), 0.023 + r * Math.sin(a), d))),
      i => [graphite, M.LENS, M.BALL][i]);
    for (let i = -1; i <= 1; i++) k.surf([-0.014, 0.014].map(x => [-0.017, 0.017].map(y =>
      fog(x + s * 0.043 * i, y, 0.022))), HEAD);
    box(k, GLOSS, [s * 0.647, 0.613, 2.461], 0.179, 0.08, 0.05, 0.019);
    box(k, graphite, [s * 0.644, 0.606, 2.482], 0.106, 0.026, 0.038, 0.009);
  }
}
function tail(k, hi) {
  box(k, GLOSS, [0, 0.578, -2.294], 0.559, 0.165, 0.037, hi ? 0.015 : 0);
  k.cyl(0.15, 0.154, 0.177, { ...BLACK, at: [0, 1.153, -2.247], rot: az }, 16);
  box(k, GLOSS, [0, 1.905, -2.111], 0.356, 0.048, 0.092, hi ? 0.014 : 0);
  k.box(0.299, 0.018, 0.012, { ...red, at: [0, 1.905, -2.158] });
  for (const s of both) {
    const post = mount(-1, s * 0.682, 1.075);
    k.surf([-0.087, 0, 0.087].map(u => range(-0.301, 0.27, 9).map(v => post(u, v, 0.004))), GLOSS);
    for (const [x, y, w] of [[0.679, 1.173, 0.129], [0.679, 0.967, 0.129], [0.826, 1.047, 0.067], [0.826, 0.966, 0.067]]) {
      const map = mount(-1, x * s, y);
      surround(k, map, w, w * 1.06, w * 0.274, [[0, 0.007], [w * 0.085, 0.024], [w * 0.18, 0.024]],
        [darkLens, red], hi, M.SMOKE);
    }
    k.surf([-0.037, 0.037].map(u => [-0.009, 0.009].map(v => post(u, v, 0.012))), { ...M.LENS, em: LIT.rev });
    const reflector = mount(-1, s * 0.662, 0.616);
    k.surf(range(-0.098, 0.098, 6).map(u => [-0.009, 0.009].map(v => reflector(u, v, 0.009))), { color: '#9a1822' });
    if (!hi) continue;
    k.surf([0.583, 0.59].map(u => range(0.774, belt, 14).map(y => mount(-1, s * u, y)(0, 0, 0.007))), SEAM);
    box(k, BLACK, [s * 0.52, 0.427, -2.195], 0.295, 0.123, 0.174, 0.036);
    for (const x of [0.458, 0.58]) {
      const pipe = (u, v, d) => [s * (x + u + v * 0.24), 0.425 + v, -2.292 - d];
      surround(k, pipe, 0.115, 0.086, 0.022, [[0, -0.088], [0.001, 0.016], [0.011, 0.018], [0.013, -0.007]],
        [GLOSS, graphite, BLACK], true, SEAM);
    }
  }
  if (hi) {
    box(k, BLACK, [0.517, 1.071, -2.193], 0.039, 0.203, 0.054, 0.012);
    k.add(new THREE.SphereGeometry(1, 16, 8), { ...graphite, at: [-0.507, 0.878, -2.195], scale: [0.064, 0.033, 0.011] });
  }
}

function details(k, s, hi) {
  // Two-part mirror shell, short pedestal and reflective insert.
  box(k, BLACK, [s * 0.899, 1.414, 0.713], 0.155, 0.052, 0.077, hi ? 0.014 : 0);
  box(k, paint, [s * 0.963, 1.496, 0.71], 0.184, 0.18, 0.133, hi ? 0.046 : 0);
  if (!hi) return;
  box(k, M.LENS, [s * 0.963, 1.499, 0.645], 0.16, 0.139, 0.014, 0.007);
  k.box(0.112, 0.009, 0.011, { ...M.CLEAR, at: [s * 0.982, 1.462, 0.775] });
  const seam = (z, lo, hi) => k.surf([-0.003, 0.003].map(d =>
    range(lo, hi, 38).map(y => shell(s, z(y) + d, y, 0.0035))), SEAM);
  for (const z of [post, hinge]) seam(() => z, 0.464, belt);
  seam(y => -1.315 + 0.197 * smooth(1.293, 0.98, y), 1.075, belt);
  k.surf([-0.002, 0.002].map(d => [-0.685, hinge].map(z => shell(s, z, 0.467 + d, 0.003))), SEAM);
  for (const z of [0.035, -0.965]) {
    k.add(new THREE.SphereGeometry(1, 12, 6), { ...SEAM, at: [s * 0.94, 1.195, z], scale: [0.006, 0.049, 0.079] });
    box(k, satin, [s * 0.963, 1.19, z], 0.042, 0.039, 0.224, 0.013);
    k.box(0.006, 0.013, 0.025, { ...GLOSS, at: [s * 0.984, 1.19, z + 0.08] });
  }
  // The vertical louvres follow the door crease behind each front flare.
  const vent = (u, v, d) => shell(s, 1.119 + u, 1.091 + v + u * 0.173, d);
  surround(k, vent, 0.145, 0.368, 0.031, [[0, 0.004], [0.009, 0.011], [0.016, 0.009]], [satin, GLOSS], hi, SEAM);
  for (let i = -6; i <= 6; i++) k.surf([-0.051, 0.051].map(u =>
    [-0.004, 0.004].map(d => vent(u, i * 0.023 + d, 0.014))), graphite);
  k.box(0.045, 0.023, 1.797, { ...graphite, at: [s * 0.894, 0.571, 0.245] });
  box(k, BLACK, [s * 0.908, 0.393, 1.188], 0.096, 0.114, 0.203, 0.019);
}

function cabin(k) {
  k.box(1.638, 0.055, 3.068, { ...BLACK, at: [0, 0.514, -0.437] });
  box(k, satin, [0, 1.229, 0.949], 1.533, 0.216, 0.4, 0.055);
  box(k, GLOSS, [0, 1.295, 0.731], 0.32, 0.196, 0.044, 0.012);
  k.box(0.238, 0.066, 0.039, { ...BLACK, at: [0, 1.767, 0.668] });
  k.add(new THREE.TorusGeometry(0.183, 0.017, 8, 30), { ...BLACK, rot: [0.37, 0, 0], at: [-0.394, 1.32, 0.663] });
  box(k, satin, [-0.394, 1.317, 0.664], 0.342, 0.079, 0.058, 0.016);
  for (const s of both) {
    for (const z of [0.099, -0.887]) {
      const x = s * 0.394;
      box(k, BLACK, [x, 0.813, z + 0.126], 0.523, 0.173, 0.517, 0.047);
      box(k, BLACK, [x, 1.185, z - 0.149], 0.514, 0.691, 0.149, 0.055, [-0.17, 0, 0]);
      box(k, BLACK, [x, 1.596, z - 0.223], 0.261, 0.176, 0.129, 0.042);
    }
    box(k, BLACK, [s * 0.724, 1.017, -1.632], 0.292, 0.459, 0.981, 0.066);
  }
  k.box(1.522, 0.123, 0.99, { ...BLACK, at: [0, 0.777, -1.612] });
}

function defender(hi) {
  const k = new Kit();
  const U = sym(hi ? [0, 0.13, 0.285, 0.409, 0.51, 0.566, 0.623, 0.685, 0.747, 0.811,
    0.862, 0.91, 0.946, 0.974, 0.99, 0.998, 1] : [0, 0.405, 0.689, 0.858, 0.968, 1]);
  const rows = hi ? [...levels, 0.739, 0.788, 0.94, 1.164, 1.331].sort((a, b) => a - b)
    : [sill, 0.535, 0.648, 0.788, 1.064, 1.268, 1.291, belt];
  k.box(1.48, 0.195, 4.333, { ...RUBBER, at: [0, 0.411, 0.09] });
  for (const hub of [R, F]) {
    k.cyl(0.073, 0.073, 1.74, { ...BLACK, at: [0, 0.396, hub], rot: ax }, 10);
    box(k, satin, [0, 0.376, hub], 0.38, 0.244, 0.316, hi ? 0.076 : 0);
  }
  for (const s of both) {
    flank(k, s, hi);
    details(k, s, hi);
    k.surf(U.map(u => rows.map(y => outer(s, u, y))), (i, j) => rows[j] < 0.648 ? satin : paint, s < 0);
    k.surf(U.map(u => [outer(s, u, sill), [u * 0.743, 0.317, s * 1.932]]), BLACK);
  }
  bonnet(k, hi, U);
  glasshouse(k, hi, U);
  nose(k, hi);
  tail(k, hi);
  if (hi) cabin(k);
  return k;
}
