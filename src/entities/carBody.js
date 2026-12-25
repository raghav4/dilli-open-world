// Builds a car body from real measurements. The lower body is one skin that wraps round nose, sides
// and tail; the glasshouse sits on it; lamps, grilles and trim are laid on the skin so they follow
// its curve. +z forward, +x the car's left, y up from the road, metres.
import * as THREE from 'three';
import { Kit, EM } from '../core/kit.js';
import { clamp, lerp } from '../core/util.js';

export const M = {
  PAINT: { color: '#ffffff', paint: 1, rough: 0.40, metal: 0.18 }, GLASS: { color: '#0a0e0f', rough: 0.05, metal: 0, em: EM.glass }, GLOSS: { color: '#0a0b0c', rough: 0.10, metal: 0.1 }, BLACK: { color: '#151617', rough: 0.62 }, CLAD: { color: '#1d1e20', rough: 0.74 }, RUBBER: { color: '#0b0b0c', rough: 0.9 }, CHROME: { color: '#aab0b4', rough: 0.10, metal: 0.98 }, SILVER: { color: '#a9adb0', rough: 0.4, metal: 0.6 }, SEAM: { color: '#08090a', rough: 0.8 },
  LENS: { color: '#6f7880', rough: 0.10, metal: 0.88 }, HEAD: { color: '#78828a', rough: 0.16, metal: 0.92, em: EM.head }, BALL: { color: '#39424a', rough: 0.03, metal: 0.55, em: EM.head }, DRL: { color: '#dfe6ea', rough: 0.2, em: EM.head }, AMBER: { color: '#c9600f', rough: 0.2 }, TAIL: { color: '#86100d', rough: 0.12, em: EM.tail }, SMOKE: { color: '#2a0f10', rough: 0.10 }, CLEAR: { color: '#8f979c', rough: 0.10, metal: 0.75 }, WHITE: { color: '#eeeeea', rough: 0.4 },
};
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const lin = pts => z => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
// smooth curve through points (no overshoot)
export const curve = pts => { const n = pts.length, d = pts.map((p, i) => i ? (p[1] - pts[i - 1][1]) / (p[0] - pts[i - 1][0]) : 0), m = pts.map((_, i) => i === 0 ? d[1] : i === n - 1 ? d[i] : d[i] * d[i + 1] <= 0 ? 0 : 2 / (1 / d[i] + 1 / d[i + 1])); return z => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < n; i++) if (z <= pts[i][0]) { const a = pts[i - 1], b = pts[i], h = b[0] - a[0], t = (z - a[0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m[i - 1] + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m[i]; } return pts[n - 1][1]; }; };
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, RAD = Math.PI / 180, uniq = a => [...new Set(a.map(v => +v.toFixed(4)))].sort((x, y) => x - y);

export function body(S, hi) {
  const { PAINT, GLASS, GLOSS, BLACK, CLAD, RUBBER, CHROME, SEAM, AMBER, CLEAR } = M, k = new Kit(); let seen = 0; const orient = () => { for (let t = seen; t < k.p.length; t += 9) { const P = k.p, N = k.n, cz = clamp((P[t + 2] + P[t + 5] + P[t + 8]) / 3, -S.L * 0.32, S.L * 0.32), dx = P[t] + P[t + 3] + P[t + 6], dy = P[t + 1] + P[t + 4] + P[t + 7] - 1.7, dz = P[t + 2] + P[t + 5] + P[t + 8] - 3 * cz; if ((N[t] + N[t + 3] + N[t + 6]) * dx + (N[t + 1] + N[t + 4] + N[t + 7]) * dy + (N[t + 2] + N[t + 5] + N[t + 8]) * dz >= 0) continue; for (let i = 0; i < 9; i++) N[t + i] = -N[t + i]; for (const A of [P, N]) for (let i = 3; i < 6; i++) { const q = A[t + i]; A[t + i] = A[t + i + 3]; A[t + i + 3] = q; } } seen = k.p.length; };
  const { L, W, H, wr, zf, zr, cab } = S, [c0, c1, c2, c3] = cab, E = L / 2, HW = W / 2, sill = S.sill ?? 0.21, AR = wr + (S.gap ?? 0.045), nf = S.nf ?? 2.8, nr = S.nr ?? 3.2, z0f = E - (S.kf ?? 0.6), z0r = -E + (S.kr ?? 0.45);
  const belt = curve(S.belt), Fz = (g => y => E - g(y))(curve(S.front)), Rz = (g => y => -E + g(y))(curve(S.rear)), prof = curve(S.prof ?? [[0, 0.945], [0.10, 0.978], [0.20, 0.990], [0.34, 0.976], [0.52, 0.984], [0.66, 0.996], [0.765, 1], [0.80, 0.985], [0.90, 0.970], [1, S.beltIn ?? 0.932]]);
  const flare = (y, z) => { let f = 0; for (const c of [zf, zr]) { const d = (Math.hypot(z - c, y - wr) - AR - 0.02) / 0.06; f += Math.exp(-d * d); } return f * (S.flare ?? 0.010); };
  const wide = (y, z) => HW * prof(clamp((y - sill) / (belt(z) - sill))) * (1 - 0.03 * Math.pow(Math.abs(z / E), 3)) + flare(y, z) - (S.flare ?? 0.010);
  // point on the lower body. front: w is degrees round from the centre line; past 90 it runs back along the side in cm
  const raw = (end, w, y) => { const q = w < 0 ? -1 : 1, a = Math.abs(w), z0 = end > 0 ? z0f : z0r, n = end > 0 ? nf : nr, tip = end > 0 ? Fz(y) : Rz(y); if (a >= 90) { const z = z0 - end * (a - 90) / 100; return [q * wide(y, z), y, z]; } const z = z0 + (tip - z0) * Math.pow(Math.cos(a * RAD), 2 / n); return [q * wide(y, z) * Math.pow(Math.sin(a * RAD), 2 / n), y, z]; };
  const on = (end, w, y, o = 0) => { const p = raw(end, w, y); if (!o) return p; const a = raw(end, w + 0.7, y), b = raw(end, w - 0.7, y); let nx = a[2] - b[2], nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nx * p[0] + nz * (p[2] - (end > 0 ? z0f - 0.4 : z0r + 0.4)) < 0) { nx = -nx; nz = -nz; } return [p[0] + nx * o, y, p[2] + nz * o]; };
  const arch = z => { let y = sill; for (const c of [zf, zr]) { const d = Math.abs(z - c); if (d < AR) y = Math.max(y, wr + Math.sqrt(AR * AR - d * d)); } return y; };

  const angAt = (end, z, y) => { const tip = end > 0 ? Fz(y) : Rz(y), z0 = end > 0 ? z0f : z0r, t = clamp((z - z0) / (tip - z0)); return Math.max(0.01, Math.acos(Math.pow(t, (end > 0 ? nf : nr) / 2)) / RAD); };
  // ---- lower body skin
  const angOf = (end, z) => { const tip = end > 0 ? Fz(0.4) : Rz(0.4), z0 = end > 0 ? z0f : z0r, t = clamp((z - z0) / (tip - z0)); return Math.acos(Math.pow(t, (end > 0 ? nf : nr) / 2)) / RAD; };
  const arcs = [zf, zr].flatMap(c => (hi ? range(-1, 1, 12) : range(-1, 1, 4)).map(t => c + Math.sin(t * Math.PI / 2) * AR)), sideZ = uniq([...range(z0r, z0f, hi ? 16 : 5), ...arcs.filter(z => z < z0f && z > z0r), ...(hi ? [c3, c0].filter(z => z < z0f && z > z0r) : [])]);
  const fa = uniq([...range(0, 90, hi ? 12 : 4), ...arcs.filter(z => z >= z0f).map(z => angOf(1, z))]).filter(a => a < 89.9), ra = uniq([...range(0, 90, hi ? 10 : 4), ...arcs.filter(z => z <= z0r).map(z => angOf(-1, z))]).filter(a => a < 89.9);
  const half = q => [...ra.map(a => y => raw(-1, q * a, y)), ...sideZ.map(z => y => [q * wide(y, z), y, z]), ...fa.slice().reverse().map(a => y => raw(1, q * a, y))], topOf = c => { let y = belt(c(0.7)[2]); for (let i = 0; i < 3; i++) y = belt(c(y)[2]); return y; }, FR = hi ? [0, 0.018, 0.10, 0.20, 0.32, 0.44, 0.56, 0.67, 0.74, 0.765, 0.795, 0.86, 0.94, 0.98, 1] : [0, 0.10, 0.5, 1];
  const low = S.clad ? CLAD : PAINT, skin = q => { const P = half(q).map(c => { const y0 = arch(c(0.36)[2]), y1 = topOf(c); return FR.map(f => c(lerp(y0, y1, f))); }); k.surf(P, (i, j) => FR[j] < 0.09 ? low : PAINT); }; skin(1); skin(-1);
  // bonnet and tail deck, filled from the edge of the skin back to the glass
  const deck = (end, to) => { const A = uniq([...range(0, 90, hi ? 12 : 4), ...(hi ? [72, 78] : [])]), cols = [...A.slice(1).reverse().map(a => -a), ...A], T = hi ? [0, 0.03, 0.09, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.25, 1]; k.surf(cols.map(a => { const y = topOf(v => raw(end, a, v)), e = raw(end, a, y), xr = e[0] / (wide(y, e[2]) || 1); return T.map(t => { const z = lerp(e[2], to, t), b = belt(z), ed = 1 - Math.pow(Math.abs(xr), 2.4), rib = (S.ribs ?? 0.012) * (end > 0 ? 1 : 0) * Math.exp(-Math.pow((Math.abs(xr) - 0.62) / 0.10, 2)) * sm(0, 0.25, t); return [xr * wide(b, z), b + (S.crown ?? 0.045) * ed * sm(0, 0.35, t) + rib, z]; }); }), PAINT); };
  deck(1, c3 - 0.02); if (c0 > -E + 0.02) deck(-1, c0 + 0.02);

  // ---- glasshouse
  const rail = curve(S.rail), kF = S.kF ?? 0.34, kR = S.kR ?? 0.20, gn = 2.7, RW = S.roofW / 2, zF = h => lerp(c3, c2, h) + 0.035 * Math.sin(Math.PI * h), zB = h => lerp(c0, c1, h) - (S.bulge ?? 0.03) * Math.sin(Math.PI * h), roofW = z => RW * (1 - 0.05 * sm(0.2, 1, Math.abs((z - (c1 + c2) / 2) / (c2 - c1) * 2)));
  const gp = (z, xr, h, o = 0) => { const b = belt(z), y = lerp(b + 0.004, rail(z), h), w = lerp(wide(b, z) * 0.985, roofW(z), Math.pow(h, 1.22)) + o; return [xr * w, y, z]; };
  const gF = (a, h, o) => { const c = Math.pow(Math.cos(a * RAD), 2 / gn), z = zF(h) - kF * (1 - c); return gp(z, Math.sign(a) * Math.pow(Math.abs(Math.sin(a * RAD)), 2 / gn), h, o); }, gR = (a, h, o) => { const c = Math.pow(Math.cos(a * RAD), 2 / 3.4), z = zB(h) + kR * (1 - c); return gp(z, Math.sign(a) * Math.pow(Math.abs(Math.sin(a * RAD)), 2 / 3.4), h, o); }, gS = (q, u, h, o) => gp(lerp(zF(h) - kF, zB(h) + kR, u), q, h, o);
  const PIL = S.pillars === 'black' ? GLOSS : PAINT, ROOF = S.roofM ?? PAINT, WN = S.win, lo = lin(WN.lo), hiL = lin(WN.hi), sym = a => [...a.slice().reverse().map(v => -v).filter(v => v), ...a];
  { const A = sym(hi ? [0, 14, 28, 42, 54, 60, 72, 90] : [0, 54, 60, 90]), R = hi ? [0, 0.04, 0.25, 0.5, 0.75, 0.93, 1] : [0, 0.05, 0.93, 1]; k.surf(A.map(a => R.map(h => gF(a, h))), (i, j) => { const a = Math.max(Math.abs(A[i]), Math.abs(A[i + 1])); return a > 60 ? PIL : j === R.length - 2 ? ROOF : a > 54 || j === 0 ? GLOSS : GLASS; }); }
  { const g = S.rearGlass ?? [0.10, 0.90, 56], A = sym(hi ? [0, 16, 32, 46, g[2], g[2] + 5, 78, 90] : [0, g[2], g[2] + 5, 90]), R = hi ? [0, g[0] - 0.035, g[0], 0.35, 0.65, g[1], 1] : [0, g[0], g[1], 1]; k.surf(A.map(a => R.map(h => gR(a, h))), (i, j) => { const a = Math.max(Math.abs(A[i]), Math.abs(A[i + 1])), h = (R[j] + R[j + 1]) / 2; return a > g[2] + 5 ? (S.dPillar ?? PAINT) : h > g[1] ? ROOF : h < g[0] - 0.035 ? PAINT : h < g[0] || a > g[2] ? GLOSS : GLASS; }); }
  const U = uniq([0, WN.a, ...WN.pillars.flat(), WN.b, 1, ...range(0, 1, hi ? 16 : 5), ...(hi ? WN.lo.map(p => p[0]) : [])]), inP = u => WN.pillars.some(([a, b]) => u > a && u < b);
  for (const q of [1, -1]) {
    k.surf(U.map(u => { const l = lo(u), t = Math.max(l + 0.004, hiL(u)); return [0, l, lerp(l, t, 0.5), t, 1].map(h => gS(q, u, h)); }), (i, j) => { const u = (U[i] + U[i + 1]) / 2, w = u > WN.a && u < WN.b; return j === 0 ? (w && S.sashBlack ? GLOSS : PAINT) : j === 3 ? (S.cant ?? ROOF) : w ? (inP(u) ? (S.bPillar ?? GLOSS) : GLASS) : u <= WN.a ? PIL : (S.dPillar ?? PAINT); });
    if (hi) { const V = U.filter(u => u >= WN.a && u <= WN.b); k.surf(V.map(u => [-0.028, 0].map(d => gS(q, u, lo(u) + d, 0.004))), S.beltChrome ? CHROME : GLOSS); k.surf(V.map(u => [0, 0.02].map(d => gS(q, u, Math.max(lo(u) + 0.004, hiL(u)) + d, 0.004))), GLOSS); }
  }
  { const A = sym(hi ? [0, 15, 30, 45, 60, 75, 90] : [0, 45, 90]), T = hi ? [0, 0.04, 0.12, 0.3, 0.5, 0.7, 0.88, 0.96, 1] : [0, 0.15, 0.85, 1]; k.surf(A.map(a => { const f = gF(a, 1), xr = f[0] / roofW(f[2]), s = Math.abs(xr), ar = Math.asin(Math.pow(Math.min(1, s), 1.7)) / RAD * (a < 0 ? -1 : 1), b = gR(ar, 1); return T.map(t => { const z = lerp(f[2], b[2], t); return [xr * roofW(z), rail(z) + (H - Math.max(...S.rail.map(p => p[1]))) * (1 - Math.pow(s, 2.6)) * sm(0, 0.2, t) * sm(0, 0.2, 1 - t) , z]; }); }), ROOF); }

  orient();
  // ---- under the skin
  k.box(W * 0.74, 0.10, L * 0.78, { ...RUBBER, at: [0, sill + 0.07, 0] });
  // Close the wheel wells against the chassis. The liner follows the upper
  // half of the opening, including the part that wraps around the bumper.
  for (const hub of [zf, zr]) {
    k.add(new THREE.CylinderGeometry(AR, AR, W * 0.54, hi ? 16 : 6, 1, false, 0, Math.PI),
      { ...RUBBER, at: [0, wr, hub], rot: [0, 0, Math.PI / 2] });
    const rim = range(0, Math.PI, hi ? 16 : 6).map(a => {
      const z = hub + AR * Math.cos(a), y = wr + AR * Math.sin(a);
      const end = z > z0f ? 1 : z < z0r ? -1 : 0;
      const x = end ? raw(end, angAt(end, z, y), y)[0] : wide(y, z);
      return [x - 0.003, y, z];
    });
    if (wr > sill) rim.unshift([rim[0][0], sill, hub + AR]);
    if (wr > sill) rim.push([rim.at(-1)[0], sill, hub - AR]);
    for (const q of [1, -1]) k.surf(rim.map(([x, y, z]) => [[q * W * 0.268, y, z], [q * x, y, z]]), RUBBER, q < 0);
  }
  // ---- tools for the face of each model
  const strip = (end, lo, hi_, o, m, gap = 0) => {
    const a = lo.length > 2 ? curve(lo) : lin(lo), b = hi_.length > 2 ? curve(hi_) : lin(hi_), w0 = Math.max(lo[0][0], hi_[0][0]) - gap * 60, w1 = Math.min(lo[lo.length - 1][0], hi_[hi_.length - 1][0]) + gap * 60, h = Math.max(...[w0, (w0 + w1) / 2, w1].map(w => b(w) - a(w))), rw = Math.min((w1 - w0) * 0.4, 3.2), rh = h > 0.035 && w1 - w0 > 3 ? Math.min(h * 0.45, 0.028) : 0, ends = hi && rh ? [0.03, 0.12, 0.3, 0.55].flatMap(t => [w0 + rw * t, w1 - rw * t]) : [];
    const ws = uniq([...range(w0, w1, hi ? Math.max(4, Math.ceil((w1 - w0) / 5)) : 3), ...ends, ...(hi ? lo.map(p => p[0]).filter(w => w > w0 && w < w1) : [])]), rows = hi ? Math.max(2, Math.ceil(h / 0.026)) : 1; return q => k.surf(ws.map(w => { const cap = topOf(y => raw(end, q * w, y)) - 0.006, d = Math.min(w - w0, w1 - w), cut = rh && d < rw ? rh * (1 - Math.sqrt(1 - Math.pow(1 - Math.max(0, d) / rw, 2))) : 0, y0 = a(clamp(w, w0 + gap * 60, w1 - gap * 60)) - gap + cut, y1 = b(clamp(w, w0 + gap * 60, w1 - gap * 60)) + gap - cut; return range(0, 1, rows).map(v => on(end, q * w, Math.min(cap, lerp(y0, y1, v)), o)); }), m);
  };
  const GAPS = new Set([GLOSS, M.LENS, M.TAIL, M.SMOKE, BLACK]), mir = p => [...p.slice().reverse().filter(v => v[0] > 0).map(v => [-v[0], v[1]]), ...p];
  const lay = (end, lo, h, m, o, qs) => { if (hi && GAPS.has(m) && o < 0.0065) { const g = strip(end, lo, h, 0.0022, SEAM, 0.0045); qs.forEach(g); } const f = strip(end, lo, h, o, m); qs.forEach(f); };
  const F = {
    hi, S, k, E, on, topOf: (end, w) => topOf(v => raw(end, w, v)),
    // a shape on both corners; lo and hi are [degrees, height] outlines
    pair(end, lo, h, m, o = 0.004) { lay(end, lo, h, m, o, [1, -1]); }, mid(end, w, lo, h, m, o = 0.004) { lay(end, [[-w, lo], [w, lo]], [[-w, h], [w, h]], m, o, [1]); }, span(end, lo, h, m, o = 0.004) { lay(end, mir(lo), mir(h), m, o, [1]); },
    // projector lamp: dark bowl, bright ring, glass ball
    proj(w, y, r, end = 1) { this.disc(end, w, y, r * 1.28, GLOSS, 0.011); this.disc(end, w, y, r * 1.12, CHROME, 0.013); this.disc(end, w, y, r * 0.94, M.BALL, 0.016); }, fog(w, y, r) { this.disc(1, w, y, r * 1.25, GLOSS, 0.008); this.disc(1, w, y, r, CLEAR, 0.012); },
    // strip up the rear corner beside the tailgate glass
    corner(a0, a1, h0, h1, m, o = 0.006) { for (const q of [1, -1]) k.surf(range(a0, a1, hi ? 4 : 1).map(a => range(h0, h1, hi ? 6 : 1).map(h => { const p = gR(q * a, h, o); p[2] -= o; return p; })), m); },
    disc(end, w, y, r, m, o = 0.008, both = true) { const s = Math.hypot(...[0, 2].map(i => raw(end, w + 1, y)[i] - raw(end, w, y)[i])) || 0.01; for (const q of both ? [1, -1] : [1]) k.surf([0.02, 0.6, 1].map(f => range(0, Math.PI * 2, hi ? 14 : 6).map(a => on(end, q * (w + Math.cos(a) * r * f / s), y + Math.sin(a) * r * f, o + (1 - f * f) * r * 0.18))), m); },
    // n bars across a grille opening
    bars(end, lo, h, n, th, m, o = 0.010) { if (!hi) return; const a = curve(mir(lo)), b = curve(mir(h)), w1 = Math.min(lo[lo.length - 1][0], h[h.length - 1][0]), ws = range(-w1, w1, 12); for (let i = 1; i <= n; i++) k.surf(ws.map(w => [-th / 2, th / 2].map(d => on(end, w, lerp(a(w), b(w), i / (n + 1)) + d, o))), m); },
    // staggered studs or mesh cells
    studs(end, lo, h, nx, ny, sx, sy, m, o = 0.010) { if (!hi) return; const a = lo.length > 2 ? curve(lo) : lin(lo), b = h.length > 2 ? curve(h) : lin(h), w1 = Math.min(lo[lo.length - 1][0], h[h.length - 1][0]) - 2; for (let j = 0; j < ny; j++) for (let i = -nx; i <= nx; i++) { const w = (i + (j % 2) * 0.5) / nx * w1; if (Math.abs(w) > w1) continue; const y = lerp(a(Math.abs(w)), b(Math.abs(w)), (j + 0.5) / ny); k.surf([-1, 0, 1].map(x => [[-1, x ? 0 : -1], [1, x ? 0 : 1]].map(([, v]) => on(end, w + x * sx, y + v * sy, o))), m); } },
  };
  // shut lines, handles, door mirrors
  if (hi) {
    const side = (q, z, y, o) => [q * (wide(y, z) + o), y, z], ln = (q, pts, o = 0.0032) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, nz = -dy / l * 0.0032, ny = dz / l * 0.0032; k.surf([[a[0] - nz, a[1] - ny, b[0] - nz, b[1] - ny], [a[0] + nz, a[1] + ny, b[0] + nz, b[1] + ny]].map(p => range(0, 1, Math.max(2, Math.ceil(l / 0.045))).map(t => side(q, lerp(p[0], p[2], t), lerp(p[1], p[3], t), o))), SEAM); } }, D = S.doors;
    for (const q of [1, -1]) { const yb = sill + 0.10, v = (z, a, b) => [[z, a], [z, b]], ra = AR + 0.065, ta = Math.asin(clamp((yb - wr) / ra, -1, 1)); ln(q, v(D[0], yb, belt(D[0]) - 0.005)); ln(q, v(D[1], yb, belt(D[1]) - 0.005)); ln(q, [[D[0], yb], [(D[0] + D[1]) / 2, yb], [D[1], yb], ...range(ta, Math.acos(clamp((D[2] - zr) / ra, -1, 1)), 8).map(t => [zr + Math.cos(t) * ra, wr + Math.sin(t) * ra]), [D[2] - 0.02, belt(D[2]) - 0.005]]); for (const z of S.handles) { const y = lerp(sill, belt(z), S.handleY ?? 0.80), p = side(q, z, y, 0); k.add(new THREE.SphereGeometry(1, 12, 8), { ...SEAM, scale: [0.006, 0.030, 0.062], at: [p[0], y, z] }).add(new THREE.CapsuleGeometry(0.0115, 0.13, 4, 8), { ...(S.handleChrome ? CHROME : PAINT), at: [p[0] + q * 0.020, y + 0.004, z], rot: [Math.PI / 2, 0, 0] }); }
      const mz = zF(0) - kF - (S.mirZ ?? 0.02), mx = wide(belt(mz), mz), my = belt(mz) + 0.105; const pod = (rx, ry, rz, m, ox = 0, oz = 0, e = 0.55) => k.surf([-1, -0.96, -0.85, -0.6, -0.2, 0.2, 0.6, 0.85, 0.96, 1].map(u => { const c = Math.max(0.05, Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), 0.5)), tp = 1 - 0.16 * (u + 1) / 2; return range(0, Math.PI * 2, 14).map(t => { const cs = Math.cos(t), sn = Math.sin(t); return [q * (mx + 0.112 + ox + u * rx), my + Math.sign(sn) * Math.pow(Math.abs(sn), e) * ry * c * tp, mz + oz - (u + 1) * 0.012 + Math.sign(cs) * Math.pow(Math.abs(cs), cs > 0 ? 1 : 0.4) * rz * c]; }); }), m); pod(0.098, 0.066, 0.052, S.mirror ?? PAINT); pod(0.088, 0.055, 0.010, { ...CHROME, rough: 0.03 }, 0, -0.047); pod(0.060, 0.007, 0.052, AMBER, 0.040, 0.006);
      k.box(0.11, 0.026, 0.050, { ...GLOSS, at: [q * (mx + 0.03), my - 0.062, mz - 0.005], rot: [0, 0, q * 0.30] }); }
    if (S.fuel !== false) k.surf([0.985, 1].map(f => range(0, Math.PI * 2, 18).map(a => side(-1, zr - 0.10 + Math.cos(a) * 0.075 * f, wr + AR + 0.20 + Math.sin(a) * 0.075 * f, 0.002))), SEAM);
    // bonnet shut line and wipers
    const tw = range(-86, 86, 44), ty = w => topOf(v => raw(1, w, v)); k.surf(tw.map(w => [-0.020, -0.013].map(d => on(1, w, ty(w) + d, 0.003))), SEAM); for (const [x, r] of [[-0.30, 0.10], [0.18, 0.13]]) k.box(0.50, 0.007, 0.012, { ...BLACK, at: [x, belt(c3) + 0.075, zF(0.10) - 0.012], rot: [0.5, 0, r] });
    // cabin
    const fl = sill + 0.13, pel = S.pelvis, sy = pel - 0.15, trim = S.trim ?? { color: '#7d7466', rough: 0.85 }, dark = { color: '#1c1b1a', rough: 0.8 }, fr = S.hipZ + 0.02, rr = S.hipZ - (S.legroom ?? 0.80), hb = Math.min(H - 0.26, sy + 0.72), seat = (x, w, z) => k.box(w, 0.16, 0.48, { ...trim, at: [x, sy, z + 0.20] }).box(w, hb - sy, 0.13, { ...trim, at: [x, (hb + sy) / 2, z - 0.10], rot: [-0.20, 0, 0] });
    for (const q of [1, -1]) { seat(q * 0.35, 0.47, fr - 0.12); k.box(0.24, 0.15, 0.08, { ...trim, at: [q * 0.35, hb + 0.05, fr - 0.27], rot: [-0.15, 0, 0] }); } seat(0, W * 0.70, rr); if (S.third) seat(0, W * 0.62, lerp(c0, c3, 0.09));
    const dz = zF(0) - kF * 0.6; k.box(W * 0.76, 0.20, 0.30, { ...dark, at: [0, belt(dz) - 0.12, dz - 0.16] }).box(W * 0.66, 0.02, 0.44, { ...dark, at: [0, belt(c3) - 0.024, dz - 0.03] }).box(W * 0.80, 0.02, Math.max(0.15, c1 - c0), { ...dark, at: [0, belt(c0) - 0.02, (c0 + c1) / 2 + 0.05] }).box(W * 0.78, 0.03, c3 - c0, { ...dark, at: [0, fl, (c0 + c3) / 2] }).add(new THREE.TorusGeometry(0.180, 0.015, 8, 24), { ...dark, at: [-0.35, belt(dz) + 0.02, dz - 0.36], rot: [0.45, 0, 0] }).box(0.24, 0.15, 0.02, { ...GLOSS, at: [0, belt(dz) + 0.03, dz - 0.27], rot: [-0.2, 0, 0] }).box(0.22, 0.055, 0.02, { ...dark, at: [0, rail(c2) - 0.05, c2 + 0.02] });
    k.cyl(0.020, 0.020, 0.14, { ...M.SILVER, at: [-HW * 0.55, sill + 0.012, -E + 0.20], rot: [Math.PI / 2, 0, 0] }, 8);
  }
  // plastic cladding round the arches and along the sills
  if (S.clad) for (const q of [1, -1]) { const w = S.cladW ?? 0.058, at = (z, y, o) => [q * (wide(y, z) + o), y, z]; for (const c of [zf, zr]) { const t0 = Math.asin(clamp((sill - wr) / (AR + w), -1, 1)); k.surf(range(t0, Math.PI - t0, hi ? 20 : 6).map(t => [[AR - 0.004, 0.002], [AR + 0.004, 0.012], [AR + w - 0.006, 0.011], [AR + w, 0.001]].map(([d, o]) => { const z = c + Math.cos(t) * d, y = Math.max(sill, wr + Math.sin(t) * d), e = z > z0f ? 1 : z < z0r ? -1 : 0; if (!e) return at(z, y, o); const p = on(e, q * angAt(e, z, y), y, o); return p; })), CLAD); } const zs = range(zr + AR + w * 0.4, zf - AR - w * 0.4, hi ? 10 : 2); k.surf(zs.map(z => [[0.004, 0], [0.012, 0.012], [0.115, 0.012], [0.125, 0.001]].map(([d, o]) => at(z, sill + d, o))), CLAD); }
  if (S.rails) for (const q of [1, -1]) { const zs = range(c2 - 0.12, c1 + 0.12, hi ? 8 : 2); k.surf(zs.map((z, i) => { const e = i === 0 || i === zs.length - 1 ? 0.004 : 0.045, x = q * roofW(z) * 0.93, y = rail(z) + 0.012; return [[x - 0.016, y], [x - 0.012, y + e], [x + 0.012, y + e], [x + 0.016, y]].map(p => [p[0], p[1], z]); }), S.rails); }
  if (S.spoiler) { const o = S.spoiler, A = sym(hi ? [0, 20, 40, 60, 74] : [0, 70]); k.surf(A.map(a => { const p = gR(a, 1), b = [p[0], p[1] + 0.012 + (H - rail(c1)) * 0.25 * Math.cos(a * RAD), p[2] + 0.06]; return [b, [p[0] * 0.98, b[1] + 0.006, p[2] - o], [p[0] * 0.98, b[1] - 0.022, p[2] - o + 0.005], [p[0], p[1] - 0.03, p[2] - 0.004]]; }), S.spoilerM ?? ROOF); if (hi) k.box(0.22, 0.014, 0.01, { ...M.TAIL, at: [0, rail(c1) + 0.012, c1 - o - 0.028] }); }
  if (S.antenna && hi) k.cyl(0.0025, 0.004, 0.40, { ...BLACK, at: [0, H + 0.13, S.antenna], rot: [S.antRot ?? -0.75, 0, 0] }, 5);
  S.face(F); orient(); return k;
}
// Outline of the driver's door: panel below the window line, window frame above it, sloping with the windscreen
export function driverDoor(S) {
  const belt = curve(S.belt), rail = curve(S.rail), [c0, c1, c2, c3] = S.cab, kF = S.kF ?? 0.34, kR = S.kR ?? 0.20, [z1, z0] = S.doors, HW = S.W / 2, y0 = (S.sill ?? 0.21) + 0.10, zAt = (u, h) => lerp(lerp(c3, c2, h) + 0.035 * Math.sin(Math.PI * h) - kF, lerp(c0, c1, h) - (S.bulge ?? 0.03) * Math.sin(Math.PI * h) + kR, u), a = S.win.a * 0.55, b0 = belt(z0) - 0.002, b1 = belt(z1) - 0.002, bz = Math.min(z1, zAt(a, 0)), top = 0.955, zt = zAt(a, top), yt = z => lerp(belt(z), rail(z), top), H = z => rail(z) - belt(z);
  return [{ side: -1, zones: [[[z0, y0], [z1, y0], [z1, b1], [z0, b0]], [[z0, b0], [bz, lerp(b0, b1, (bz - z0) / (z1 - z0))], [zt, yt(zt)], [z0, yt(z0)]]], out: y => { const h = clamp((y - b0) / H(z0)); return lerp(HW * 0.80, S.roofW / 2 * 0.88, h); }, whole: (x, y, z) => x > HW + 0.012 && y > b1 - 0.07 && z > z0 && z < z1 + 0.3, hx: -HW * 0.965, hz: z1, turn: 1.10, card: { d: 0.055, y: b1 - 0.01, col: [0.035, 0.032, 0.029] } }];
}
// Where the driver's hips and the plates go
export const plateZ = (S, end, y) => end > 0 ? S.L / 2 - curve(S.front)(y) : -(S.L / 2 - curve(S.rear)(y));
