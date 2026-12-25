// Where the seven landmarks really stand, and what has to make room for them. Outlines are from OpenStreetMap.
// Everything that needs the ground opened up (stepwell, sunken court, bowls, temple tank) is listed in CUTS.
const T = 2.5824; // Bangla Sahib faces north-east
export const BANGLA = { x: -1036.65, z: 717.25, h: T, s: Math.sin(T), c: Math.cos(T), pool: [52, 122, -24, 44], yard: [-34, 134, -44, 56] };
export const inBangla = (x, z) => { const dx = x - BANGLA.x, dz = z - BANGLA.z; return [dx * BANGLA.c - dz * BANGLA.s, dx * BANGLA.s + dz * BANGLA.c]; }, outBangla = (a, b) => [BANGLA.x + a * BANGLA.c + b * BANGLA.s, BANGLA.z - a * BANGLA.s + b * BANGLA.c];
export const BAOLI = { x: 519.45, top: 766.5, run: 0.40, rise: 0.14, end: 725, n: 103, W: [6.95, 6.0, 4.9, 4.1], south: 771.5, north: 723.3, rim: 6.3, l2: -4.6, water: -13.35 };
export const SAMRAT = { x: -301.7, foot: 654, head: 620.5, tan: Math.tan(28.6 * Math.PI / 180), court: [21.6, 623.5, 646], deep: -3.4, cz: 636, R: 15 };
export const JAI = [[-309.6, 665.9], [-291.5, 666.1]], RAM = [[-307.2, 690.0], [-308.5, 718.4]], MISRA = [-324.45, 575], HANUMAN = [-458.9, 263.9], FLAG = [-28.7, 77.4], CHARKHA = [-251.4, 151.0], PALIKA = [-94.2, 177.6, -1.95];
// lawn over the underground car park beside the charkha (its outline in the map)
const MUSEUM = [-179.5, 250.2, -167.9, 231.6, -172.3, 227.2, -160.5, 212.6, -168.8, 203.6, -164.8, 200, -136.4, 172, -144.5, 162.8, -139.4, 158.2, -133.7, 153.3, -130.8, 155.9, -121.2, 147.2, -125.6, 142, -120.2, 136.6, -106.4, 123.2, -102.2, 122.3, -94.8, 121.3, -89.1, 114.3, -89, 106, -113.7, 79, -119.3, 77.7, -126.2, 79, -135.4, 87.3, -148.8, 99.5, -157.8, 107.7, -163.3, 102.5, -170.6, 111, -168, 113.7, -174, 118.7, -180, 124.4, -189.2, 114.9, -218.8, 138.4, -224, 142.4, -234.2, 130.4, -261.5, 144.1, -264.5, 148.9, -264.2, 155.3];

const [px0, px1, pz0, pz1] = BANGLA.pool, pc = outBangla((px0 + px1) / 2, (pz0 + pz1) / 2);
// oriented rectangles [x, z, half width, half depth, heading] and circles [x, z, radius]
export const CUTS = { rects: [[BAOLI.x, (BAOLI.north + BAOLI.south) / 2, BAOLI.W[1], (BAOLI.south - BAOLI.north) / 2, 0], [SAMRAT.x, (SAMRAT.court[1] + SAMRAT.court[2]) / 2, SAMRAT.court[0], (SAMRAT.court[2] - SAMRAT.court[1]) / 2, 0], [pc[0], pc[1], (px1 - px0) / 2, (pz1 - pz0) / 2, T], [BAOLI.x, 721.6, 2.2, 1.75, 0]], circles: [...JAI.map(([x, z]) => [x, z, 4.25]), [BAOLI.x, 717.5, 4.4]] };
const f = v => { const s = v.toFixed(4); return s; };
export const CUT_GLSL = `bool dug(vec2 w){ vec2 d; ${CUTS.rects.map(([x, z, a, b, h]) => `d=w-vec2(${f(x)},${f(z)}); if(abs(d.x*${f(Math.cos(h))}-d.y*${f(Math.sin(h))})<${f(a)}&&abs(d.x*${f(Math.sin(h))}+d.y*${f(Math.cos(h))})<${f(b)}) return true;`).join(' ')} ${CUTS.circles.map(([x, z, r]) => `d=w-vec2(${f(x)},${f(z)}); if(dot(d,d)<${f(r * r)}) return true;`).join(' ')} return false; }`;

// Steps of the bowls: down through the gaps between the marble gores
export const bowlY = r => -1.5 + 4.533 - Math.sqrt(4.533 * 4.533 - Math.min(r, 4.1) ** 2), gapY = r => r > 4.2 ? 0.15 : r < 2.2 ? -1.75 : 0.15 - 0.19 * Math.ceil((4.2 - r) / 0.2 - 1e-6), isGore = a => Math.floor(((a / Math.PI * 6 + 0.5) % 12 + 12) % 12) % 2 === 1;
export const stepY = z => BAOLI.rise * -Math.min(BAOLI.n, Math.max(0, Math.ceil((BAOLI.top - z) / BAOLI.run - 1e-6))) + 0.15;
export const rampY = z => 0.15 + 0.2 * Math.max(0, Math.floor((SAMRAT.foot - z) / (0.2 / SAMRAT.tan)));

export function planSites(W) {
  const P = W.places; P.bangla = [-905, 690]; /* the road outside its gate: the yard itself is closed */ P.charkha = CHARKHA.slice(); P.flag = FLAG.slice(); P.palika = [-103, 173]; W.parks.push({ k: 'g', p: MUSEUM }); W.paths.push([-145.6, 103, -203.8, 155.4], [-180.5, 221.9, -174.9, 188.4], [-164.8, 200, -174.9, 188.4, -180.2, 182.4, -203.8, 155.4, -210.7, 147.6, -218.8, 138.4], [-180.2, 182.4, -124.1, 132.9], [-210.7, 147.6, -216.2, 152.9, -221.1, 147.8, -227.8, 154.1, -240.7, 152.5]); W.keepClear = [[-102, 174, 9], [-251.4, 151, 12]]; W.floorG = null; W.floors = [];
  // map buildings that these models replace: keep the outline for the minimap, draw nothing
  for (const b of W.buildings) { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } x /= b.p.length / 2; z /= b.p.length / 2; if (Math.hypot(x + 460, z - 263) < 6 || Math.hypot(x - 509, z - 774) < 4 || Math.hypot(x + 78, z - 238) < 6 || Math.hypot(x + 116, z - 255) < 6 || Math.hypot(x + 54, z - 272) < 6) { b.s = 11; b.m = 3; b.site = 1; } }
  const hit = (x, z, m) => Math.abs(x - BAOLI.x) < 7.2 + m && z > 703.5 - m && z < 772 + m || CUTS.rects.slice(1).some(([a, b, hw, hd, h]) => { const dx = x - a, dz = z - b, c = Math.cos(h), s = Math.sin(h); return Math.abs(dx * c - dz * s) < hw + m && Math.abs(dx * s + dz * c) < hd + m; }) || RAM.some(c => Math.hypot(x - c[0], z - c[1]) < 9.6 + m) || JAI.some(c => Math.max(Math.abs(x - c[0]), Math.abs(z - c[1])) < 7.6 + m) || Math.abs(x - MISRA[0]) < 10.8 + m && z > 567 - m && z < 594 + m || Math.abs(x - SAMRAT.x) < 4 + m && z > 619 - m && z < 657 + m || Math.abs(x - HANUMAN[0]) < 9 + m && z > 246 && z < 273 + m || Math.hypot(x - FLAG[0], z - FLAG[1]) < 6 + m || Math.hypot(x - CHARKHA[0], z - CHARKHA[1]) < 10 + m || Math.hypot(x, z) < 17 + m || Math.hypot(x - PALIKA[0] - 4, z - PALIKA[1] - 1.5) < 11.5 + m || [[-78, 238], [-116, 255], [-54, 272]].some(c => Math.hypot(x - c[0], z - c[1]) < 5 + m);
  W.trees = W.trees.filter(t => !hit(t[0], t[1], 1.6)); W.lamps = W.lamps.filter(t => !hit(t[0], t[1], 0.4)); W.parked = W.parked.filter(t => !hit(t[0], t[1], 2.4)); W.parks = W.parks.filter(p => !(p.k === 'w' && Math.hypot(p.p[0] - 519, p.p[1] - 736) < 20));
  // trees round the gurdwara's boundary wall, outside the surveyed map
  { const [a0, a1, b0, b1] = BANGLA.yard; let q = 77; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 74; i++) { const s = r() * 4 | 0, t = r(), o = 5 + r() * 16, a = s === 0 ? a0 - o * 0.4 : s === 1 ? a1 + o : a0 + (a1 - a0) * t, b = s === 2 ? b0 - o : s === 3 ? b1 + o : b0 + (b1 - b0) * t, [x, z] = outBangla(a, b); if (x < -1004 && !W.trees.some(e => Math.hypot(e[0] - x, e[1] - z) < 6)) W.trees.push([x, z, 0.85 + r() * 0.5]); } }
  // no lawn under the masonry: [x, z, half width, half depth] or [x, z, radius]
  W.paved = [[BAOLI.x, 741, 7.6, 37], [SAMRAT.x, 636.5, 23.4, 19.5], ...RAM.map(c => [...c, 10.4]), ...JAI.map(c => [...c, 6.4, 6.4]), [MISRA[0], 580.8, 11.6, 12.4], [0, 0, 16.2], [...FLAG, 5.2], [PALIKA[0] + 2, PALIKA[1] + 0.8, 13], [HANUMAN[0], 255, 17, 9.5]];
}
