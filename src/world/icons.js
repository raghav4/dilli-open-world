// Landmarks modelled from photographs: Statesman House, LIC Jeevan Bharati, Regal and the
// Palika Bazaar dome. docs/FINDINGS.md lists the photos and what was taken from each.
import * as THREE from 'three';
import { city } from './shared.js';
import { Kit, kitMaterial, instanced } from '../core/kit.js';
import { Mesher, flat, lin } from './buildings.js';

const D = Math.PI / 180;

// Letters on a clear background, for signs that are cut out rather than painted on a board
export function letters(text, { w = 2048, h = 256, color = '#111', font = '700 190px Georgia,"Times New Roman",serif', spacing = '0px', bg = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = color; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = spacing; g.fillText(text, w / 2, h / 2 + 8, w * 0.96);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const letterMat = (map, glow = 0.0) => city(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.5, side: THREE.DoubleSide }), { fEmis: `totalEmissiveRadiance+=diffuseColor.rgb*uNight*${glow.toFixed(2)};` });

export function buildIcons(world, T, scene, wallMat) {
  const kit = kitMaterial({ side: THREE.DoubleSide });
  const put = (o, shadow = true) => { o.castShadow = shadow; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; scene.add(o); return o; };
  statesman(); lic(); regal(); palika();

  // ------------------------------------------------------------------ Statesman House
  function statesman() {
    const C = [279, 268], M = new Mesher(), k = new Kit(), buff = lin('#d9c09c'), stone = { color: '#d6bb95', rough: 0.88 }, cream = { color: '#e6dcc6', rough: 0.7 }, FH = 4.15, OUT = 20.4, IN = 8.4;
    const P = (a, r) => [C[0] + Math.sin(a * D) * r, C[1] - Math.cos(a * D) * r]; // a = compass bearing
    const arc = (a0, a1, r, y0, y1, st, fh = FH, col = buff, seed = 0.37) => { // a0<a1 faces out, a0>a1 faces in
      const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 3.2)), L = Math.abs(a1 - a0) * D * r, s = a1 > a0 ? 1 : -1;
      for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, m = (p + q) / 2 * D, A = P(p, r), B = P(q, r), u = L * i / n, v = L * (i + 1) / n; M.quad([A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [B[0], y0, B[1]], [Math.sin(m) * s, 0, -Math.cos(m) * s], [[u, y0, L, y1], [u, y1, L, y1], [v, y1, L, y1], [v, y0, L, y1]], [st, seed, fh, 0], col); }
    };
    const ring = (a0, a1, r0, r1, y, up, col = buff) => { const n = Math.max(1, Math.ceil((a1 - a0) / 4)); for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, A = P(p, r0), B = P(p, r1), E = P(q, r1), F = P(q, r0), W = [[0, 9, 9, 99], [2, 9, 9, 99], [2, 9, 9, 99], [0, 9, 9, 99]]; const [a, b, c, d] = up ? [A, F, E, B] : [A, B, E, F]; M.quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], [0, up ? 1 : -1, 0], W, [9, 0.3, 3, 0], col); } };
    const cheek = (a, first, y0, y1, r0 = IN, r1 = OUT) => { const [A, B] = first ? [P(a, r0), P(a, r1)] : [P(a, r1), P(a, r0)], L = r1 - r0, s = first ? -1 : 1; M.quad([A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [B[0], y0, B[1]], [Math.cos(a * D) * s, 0, Math.sin(a * D) * s], [[0, y0, L, y1], [0, y1, L, y1], [L, y1, L, y1], [L, y0, L, y1]], [10, 0.5, FH, 0], buff); };
    const sills = [], hoods = [];
    // floors per sector, from the mapped tiers; the back rises to 17 floors, 72 m
    const tiers = [[28, 45, 10], [45, 60, 11], [60, 94, 13], [94, 112, 15], [112, 154, 16], [154, 205, 17], [205, 247, 16], [247, 266, 15], [266, 299, 13], [299, 315, 11], [315, 329, 10]];
    tiers.forEach(([a0, a1, f], i) => {
      const top = f * FH + 1.6, prev = tiers[i - 1]?.[2] ?? 9.4, next = tiers[i + 1]?.[2] ?? 9.4; arc(a0, a1, OUT, 0, top, 10); arc(a1, a0, IN, 0, top, 10); ring(a0, a1, IN, OUT, top, true);
      if (prev < f) cheek(a0, true, i ? prev * FH + 1.6 : 0, top); if (next < f) cheek(a1, false, i < tiers.length - 1 ? next * FH + 1.6 : 0, top);
      arc(a0, a1, OUT + 0.35, top - 1.5, top - 1.05, 9); ring(a0, a1, OUT, OUT + 0.35, top - 1.05, true); ring(a0, a1, OUT, OUT + 0.35, top - 1.5, false);
      const L = (a1 - a0) * D * OUT, n = Math.max(1, Math.floor(L / 3 + 0.25)); for (let w = 0; w < n; w++) { const a = a0 + (a1 - a0) * (w + 0.5) / n; for (let y = 2; y < f; y++) { sills.push([...P(a, OUT + 0.24), y * FH, a]); hoods.push([...P(a, OUT + 0.16), y * FH, a]); } }
      // open concrete frame crowning each tier
      for (let a = a0 + 2; a < a1 - 1; a += 5.2) { const p = P(a, OUT - 0.5); k.box(0.5, 1.7, 0.9, { ...stone, at: [p[0], top + 0.85, p[1]], rot: [0, -a * D, 0] }); } arc(a0, a1, OUT + 0.05, top + 1.7, top + 2.25, 9); arc(a1, a0, OUT - 1.1, top + 1.7, top + 2.25, 9); ring(a0, a1, OUT - 1.1, OUT + 0.05, top + 2.25, true); ring(a0, a1, OUT - 1.1, OUT + 0.05, top + 1.7, false);
    });
    { const f = h => p => [p[0], p[2] + h, p[1], Math.PI - p[3] * D]; put(instanced(new THREE.BoxGeometry(2.45, 0.6, 0.62), kitStone(), sills, f(0.62), { cull: false })); put(instanced(new THREE.BoxGeometry(2.45, 0.24, 0.5), kitStone(), hoods, f(3.18), { cull: false })); }
    // the tall recess in the front, its two rounded buttresses and their red line trim
    const a0 = 329 - 360, a1 = 28, aM = (a0 + a1) / 2, BY = 32.4; arc(a0, a1, 14.8, 0, BY, 13, 2.07, lin('#6d6a62')); arc(a1, a0, IN, BY - 4, 9.4 * FH + 4, 10); cheek(a0, false, 0, BY, 14.8, OUT); cheek(a1, true, 0, BY, 14.8, OUT);
    for (const s of [-1, 1]) { const a = aM + s * 17.5, c = P(a, 16.2), R = 3.7; k.add(new THREE.CylinderGeometry(R, R, BY, 40, 1, true), { ...stone, color: '#d0b28c', at: [c[0], BY / 2, c[1]] }); for (let i = 0; i < 9; i++) { const t = (a - 64 + i * 16) * D; k.box(0.12, BY, 0.12, { color: '#a98c68', rough: 0.9, at: [c[0] + Math.sin(t) * R, BY / 2, c[1] - Math.cos(t) * R], rot: [0, -t, 0] }); }
      for (const [y0, y1, w] of [[10, 29.5, 58], [12, 27.5, 44], [14, 25.5, 30]]) { const pts = [], cr = Math.min(3, (y1 - y0) / 3), cw = w * 0.45; const corner = (cx, cy, q) => { for (let i = 0; i <= 5; i++) { const t = (q + i / 5) * Math.PI / 2; pts.push([cx + Math.cos(t) * cw, cy + Math.sin(t) * cr]); } }; corner(w - cw, y1 - cr, 0); corner(-w + cw, y1 - cr, 1); corner(-w + cw, y0 + cr, 2); corner(w - cw, y0 + cr, 3); const cv = new THREE.CatmullRomCurve3(pts.map(([d, y]) => { const t = (a + d) * D; return new THREE.Vector3(c[0] + Math.sin(t) * (R + 0.06), y, c[1] - Math.cos(t) * (R + 0.06)); }), true, 'catmullrom', 0.1); k.add(new THREE.TubeGeometry(cv, 110, 0.13, 5, true), { color: '#9c3a26', rough: 0.7 }); } }
    // flared underside, then the lettered band
    for (let i = 0; i < 6; i++) { const r = 15.8 + i * 0.98, y = BY - 5.2 + i * 0.87; arc(a0, a1, r, y, y + 0.87, 9); ring(a0, a1, r - 0.98, r, y, false); }
    const bT = 9.4 * FH + 1.6; arc(a0 - 2, a1 + 2, 21.5, BY, BY + 6, 9); ring(a0 - 2, a1 + 2, 20.6, 21.5, BY, false); ring(a0 - 2, a1 + 2, 20.6, 21.5, BY + 6, true); arc(a0 - 2, a1 + 2, 21.75, BY + 0.35, BY + 0.8, 9); arc(a0 - 2, a1 + 2, 21.75, BY + 5.3, BY + 5.8, 9); arc(a0, a1, 20.9, BY + 6, bT, 10, 2.8); ring(a0, a1, IN, 20.9, bT, true);
    for (let a = a0 + 2; a < a1; a += 5.2) { const p = P(a, 20.4); k.box(0.5, 1.6, 0.8, { ...stone, at: [p[0], bT + 0.8, p[1]], rot: [0, -a * D, 0] }); } arc(a0, a1, 20.95, bT + 1.6, bT + 2.1, 9); arc(a1, a0, 19.9, bT + 1.6, bT + 2.1, 9); ring(a0, a1, 19.9, 20.95, bT + 2.1, true);
    { const g = new THREE.BufferGeometry(), p = [], n = [], u = [], s0 = aM + 25, s1 = aM - 25, N = 24; for (let i = 0; i < N; i++) { const q = [i / N, (i + 1) / N], A = q.map(t => s0 + (s1 - s0) * t); for (const [j, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const v = P(A[j], 21.56); p.push(v[0], BY + 1.6 + y * 2.9, v[1]); n.push(Math.sin(A[j] * D), 0, -Math.cos(A[j] * D)); u.push(q[j], y); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); put(new THREE.Mesh(g, letterMat(letters('STATESMAN HOUSE', { w: 2048, h: 320, font: '700 215px Georgia,"Times New Roman",serif', spacing: '14px', color: '#1c1611' }))), false); }
    arc(-86, -63, OUT + 0.45, 9.2, 48, 13, 2.07, lin('#7d8f99')); ring(-86, -63, OUT, OUT + 0.45, 48, true); // glass strip on the west side
    // columned porch and steps
    const pr = 26.4; for (let i = 0; i < 11; i++) { const p = P(a0 - 6 + (a1 - a0 + 12) * i / 10, pr); k.cyl(0.36, 0.44, 7.2, { ...cream, at: [p[0], 3.9, p[1]] }, 18).box(1.15, 0.4, 1.15, { ...cream, at: [p[0], 7.65, p[1]] }).box(1.2, 0.35, 1.2, { ...cream, at: [p[0], 0.4, p[1]] }); world.addPost(p[0], p[1], 0.5, 8); }
    const cr = lin('#e6dcc6'); arc(a0 - 9, a1 + 9, pr + 0.9, 7.85, 9.3, 9, 3, cr); arc(a1 + 9, a0 - 9, pr - 0.9, 7.85, 9.3, 9, 3, cr); ring(a0 - 9, a1 + 9, pr - 0.9, pr + 0.9, 9.3, true, cr); ring(a0 - 9, a1 + 9, pr - 0.9, pr + 0.9, 7.85, false, cr); for (let i = 0; i < 3; i++) { arc(a0 - 9, a1 + 9, pr + 2.1 - i * 0.5, 0, 0.18 * (i + 1), 9, 3, cr); ring(a0 - 9, a1 + 9, 14.8, pr + 2.1 - i * 0.5, 0.18 * (i + 1), true, cr); }
    for (let i = 0; i < 6; i++) { const A = P(a0 + (a1 - a0) * i / 6, 14.8), B = P(a0 + (a1 - a0) * (i + 1) / 6, 14.8); world.addWall(...A, ...B, 40); }
    put(M.mesh(wallMat)); put(new THREE.Mesh(k.geo(), kit));
  }
  function kitStone() { return city(new THREE.MeshStandardMaterial({ color: '#dcc39e', map: T.plaster.map, roughness: 0.9 }), { fColor: 'diffuseColor.rgb*=.78+.4*texture2D(uNoise,vec2(vCW.x+vCW.z,vCW.y)*.09).g;' }); }

  // ------------------------------------------------------------------ LIC Jeevan Bharati
  function lic() {
    const A = [-169.77, 328.89], B = [-60.95, 365.83], len = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], n = [d[1], -d[0]], M = new Mesher(), k = new Kit(), ry = Math.atan2(-d[1], d[0]);
    const P = (s, t) => [A[0] + d[0] * s - n[0] * t, A[1] + d[1] * s - n[1] * t]; // s along the front, t back from it
    const agra = lin('#b9705a'), glass = lin('#75848a'), pale = lin('#cfc5b2'), H = 46, S = 12, G = 13;
    const wall = (pts, y0, y1, st, fh, col, vb = y0) => { let tot = 0, u = 0; const Q = pts.map(p => P(...p)); for (let i = 1; i < Q.length; i++) tot += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L], h = y1 - vb, len = st === G ? L : tot, u0 = st === G ? 0 : u; M.quad([a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]], N, [[u0, y0 - vb, len, h], [u0, h, len, h], [u0 + L, h, len, h], [u0 + L, y0 - vb, len, h]], [st, 0.42 + i * 0.01, fh, 0], col); u += L; } };
    const block = (poly, y0, y1, st, fh, col, roof = col) => { wall([...poly, poly[0]], y0, y1, st, fh, col); const f = poly.flatMap(p => P(...p)); flat(M, f, null, y1, true, roof, 0.4); if (y0 > 1) flat(M, f, null, y0, false, roof, 0.4); };
    const rect = (s0, s1, t0, t1) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
    // two lower levels of shops and open decks
    for (const [y, t] of [[0, 4], [4.4, 2.6]]) wall([[7, t], [101, t]], y, y + 3.9, 8, 3.9, pale); for (const y of [3.9, 8.3]) { block([[6, -1.2], [102, -1.2], [102, 15], [6, 15]], y, y + 0.5, 9, 3, pale); const m = P(54, -1.15); k.box(95, 0.9, 0.08, { color: '#5a6266', rough: 0.4, metal: 0.4, at: [m[0], y + 0.95, m[1]], rot: [0, ry, 0] }); }
    wall([[101, 15], [7, 15]], 0, H - 6, 1, 3.6, pale);
    // the faceted glass wings, with a gap between them
    block([[12, 5], [22, 0.6], [31, 5.5], [41, 1.6], [50, 7.5], [50, 14], [12, 14]], 8.8, H, G, 1.86, glass, pale); block([[63, 8.5], [72, 2.2], [81, 6], [91, 0.8], [99, 5], [99, 14], [63, 14]], 8.8, H - 2.5, G, 1.86, glass, pale);
    // blank red Agra sandstone: end slabs, a free-standing pier and two service cores
    for (const [s0, s1, t0, t1, y1] of [[0, 4.6, -3, 5, 53], [6.4, 13, 0.5, 15.5, 49], [98.4, len, -1.5, 15, 53], [46, 53, 9, 15.8, 56], [59, 66, 9, 15.8, 58]]) block(rect(s0, s1, t0, t1), 0, y1, S, 3, agra);
    // the 98 m pergola, with its single round column
    const W = 98, Dp = 15, y0 = 49.6, n1 = 28, m1 = 4, T0 = -1.5, st = { color: '#c9cdcb', rough: 0.45, metal: 0.4 }; const sp = (s, t, y) => { const p = P(s, t); return new THREE.Vector3(p[0], y, p[1]); }; const S0 = 8, up = new THREE.Vector3(0, 1, 0);
    const bar = (a, b, r) => { const v = b.clone().sub(a), L = v.length(), g = new THREE.CylinderGeometry(r, r, L, 5, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v.normalize())); const c = a.clone().add(b).multiplyScalar(0.5); k.add(g, { ...st, at: [c.x, c.y, c.z] }); };
    const X = i => S0 + i * W / n1, Z = j => T0 - Dp / 2 + j * Dp / m1; for (let j = 0; j <= m1; j++) for (const y of [y0, y0 + 2.4]) bar(sp(X(0), Z(j), y), sp(X(n1), Z(j), y), 0.13); for (let i = 0; i <= n1; i++) for (const y of [y0, y0 + 2.4]) bar(sp(X(i), Z(0), y), sp(X(i), Z(m1), y), 0.1); for (let i = 0; i < n1; i++) for (let j = 0; j <= m1; j++) bar(sp(X(i), Z(j), i % 2 ? y0 : y0 + 2.4), sp(X(i + 1), Z(j), i % 2 ? y0 + 2.4 : y0), 0.07); for (let i = 0; i <= n1; i += 2) for (let j = 0; j < m1; j++) bar(sp(X(i), Z(j), j % 2 ? y0 : y0 + 2.4), sp(X(i), Z(j + 1), j % 2 ? y0 + 2.4 : y0), 0.07);
    const c = P(56.5, -2.6); k.cyl(1.15, 1.15, y0, { color: '#d9d0bd', rough: 0.75, at: [c[0], y0 / 2, c[1]] }, 28).cyl(1.5, 1.2, 0.8, { color: '#d9d0bd', rough: 0.75, at: [c[0], y0 - 0.4, c[1]] }, 28); world.addPost(c[0], c[1], 1.2, 40);
    put(M.mesh(wallMat)); put(new THREE.Mesh(k.geo(), kit));
  }

  // ------------------------------------------------------------------ Regal
  function regal() { // on the Regal Building front that faces the Outer Circle; position set by hand, the map does not name it
    const b = world.buildings.find(q => q.n === 'Regal Building'); if (!b) return; const A = [-240.73, 229.87], B = [-203.65, 272.77], L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [d[1], -d[0]], H = b.h, g = new THREE.Group(), k = new Kit(), white = { color: '#e4dfd3', rough: 0.85 }, W = 27;
    g.position.set(A[0] + d[0] * L * 0.55, 0, A[1] + d[1] * L * 0.55); g.rotation.y = Math.atan2(n[0], n[1]); // local +z faces the street, +x runs to the viewer's right
    k.box(W, H + 0.6, 0.9, { ...white, at: [0, (H + 0.6) / 2, 0.45] }).box(W + 0.8, 0.5, 1.5, { ...white, at: [0, H + 0.4, 0.6] }).box(W, 1.7, 0.6, { ...white, at: [0, H + 1.4, 0.4] }).box(W + 0.2, 0.4, 1.3, { ...white, at: [0, 5.9, 0.6] }).box(W + 0.06, 1.1, 1, { color: '#5b2a20', rough: 0.9, at: [0, 0.55, 0.47] });
    for (let i = 0; i < 9; i++) k.box(0.55, H - 6.4, 0.4, { ...white, at: [-W / 2 + 0.6 + i * (W - 1.2) / 8, (H + 5.9) / 2 - 0.2, 1.05] });
    for (let i = 0; i < 8; i++) { const x = -W / 2 + 0.6 + (i + 0.5) * (W - 1.2) / 8; k.box(2.3, 2.7, 0.1, { color: '#141b1d', rough: 0.12, metal: 0.2, at: [x, 7.9, 0.92] }).box(2.3, 0.07, 0.16, { color: '#8a8d88', at: [x, 8.6, 0.95] }); for (const q of [-0.4, 0.4]) k.box(0.07, 2.7, 0.16, { color: '#8a8d88', at: [x + q, 7.9, 0.95] }); }
    const arch = (x, w, h, col) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, Math.PI, false); s.lineTo(-w, 0); k.add(new THREE.ShapeGeometry(s, 16), { color: col, rough: 0.7, at: [x, 0.02, 0.96] }).add(new THREE.TorusGeometry(w + 0.16, 0.15, 6, 24, Math.PI), { ...white, at: [x, h, 0.98] }); }; arch(-8.2, 1.9, 2.7, '#1a1512'); arch(8.2, 1.9, 2.7, '#1a1512'); k.box(4.2, 3.7, 0.1, { color: '#120e0c', at: [0, 1.85, 0.94] }).box(14, 2.3, 0.5, { color: '#efece4', rough: 0.6, at: [0, 4.75, 1.2] });
    const m = new THREE.Mesh(k.geo(), kit); m.castShadow = m.receiveShadow = true; g.add(m); const sign = (t, w, h, y, z, gl) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), letterMat(t, gl)); q.position.set(0, y, z); g.add(q); return q; };
    sign(letters('REGAL', { w: 1024, h: 256, font: '900 225px Georgia,"Times New Roman",serif', color: '#1c3f9e', spacing: '12px' }), 10.4, 2.5, 4.72, 1.47, 1.6); sign(letters('REGAL   THEATRE', { w: 2048, h: 200, font: '800 150px "Helvetica Neue",Arial,sans-serif', color: '#f2efe8', spacing: '26px' }), 16, 1.5, H + 3, 0.5, 0.8);
    const poster = (x, a, b, title) => { const c = document.createElement('canvas'); c.width = 384; c.height = 256; const q = c.getContext('2d'), G = q.createLinearGradient(0, 0, 384, 256); G.addColorStop(0, a); G.addColorStop(1, b); q.fillStyle = G; q.fillRect(0, 0, 384, 256); q.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 4; i++) { const cx = 60 + i * 88; q.beginPath(); q.ellipse(cx, 100, 26, 34, 0, 0, 7); q.fill(); q.fillRect(cx - 40, 138, 80, 70); } q.fillStyle = '#fff3c4'; q.font = '900 44px Impact,Arial'; q.textAlign = 'center'; q.fillText(title, 192, 240, 370); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.2), city(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), { fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.35;' })); o.position.set(x, 2.5, 0.98); g.add(o); }; poster(-4.2, '#d9431e', '#f0b429', 'DILLI NIGHTS'); poster(4.2, '#123a6b', '#3bb0a5', 'MONSOON EXPRESS'); poster(-11.8, '#7a1f4f', '#e36414', 'CIRCLE 1931'); poster(11.8, '#20342a', '#c9b04a', 'YAAR RICKSHAW');
    g.updateMatrixWorld(true); g.traverse(o => { o.matrixAutoUpdate = false; }); scene.add(g);
  }

  // ------------------------------------------------------------------ Palika Bazaar: the low ribbed dome in the lawn
  function palika() {
    const [x, z] = [-96, 250], k = new Kit(), R = 10, conc = { color: '#cfc8b8', rough: 0.85 }; k.add(new THREE.SphereGeometry(R, 40, 10, 0, 6.2832, 0, 1.15), { ...conc, scale: [1, 0.42, 1], at: [0, -0.55, 0] }).cyl(R * 0.94, R * 0.98, 0.9, { ...conc, color: '#b9ae99', at: [0, 0.45, 0] }, 40); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; k.add(new THREE.TorusGeometry(R + 0.05, 0.16, 5, 14, 1.15), { ...conc, color: '#ded7c7', scale: [1, 0.42, 1], mat: new THREE.Matrix4().makeRotationY(a), at: [0, -0.55, 0], rot: [0, 0, Math.PI / 2 - 1.15] }); } k.cyl(1.2, 1.4, 0.5, { ...conc, at: [0, 3.75, 0] }, 20);
    const m = new THREE.Mesh(k.geo(), kit); m.position.set(x, 0.15, z); put(m); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = (i + 1) / 18 * 6.2832; world.addWall(x + Math.cos(a) * R * 0.97, z + Math.sin(a) * R * 0.97, x + Math.cos(b) * R * 0.97, z + Math.sin(b) * R * 0.97, 1.4); }
  }
}
