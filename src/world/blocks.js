// Connaught Place block letters: a name plate on the buildings, a sign on a post at the corners, and "which block is this?".
// Letters and places come from OpenStreetMap (world.blocks). The look of the signs is my own, not copied from real ones.
import * as THREE from 'three';
import { city } from './shared.js';
import { Kit, instanced, kitMaterial } from '../core/kit.js';
import { lod } from '../core/lod.js';

const HI = { A: 'ए', B: 'बी', C: 'सी', D: 'डी', E: 'ई', F: 'एफ', G: 'जी', H: 'एच', K: 'के', L: 'एल', M: 'एम', N: 'एन', P: 'पी' };
const mid = p => { let x = 0, z = 0, a = 0; const n = p.length / 2; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const c = p[j] * p[i + 1] - p[i] * p[j + 1]; a += c; x += (p[j] + p[i]) * c; z += (p[j + 1] + p[i + 1]) * c; } return Math.abs(a) < 1 ? [p[0], p[1], 0] : [x / (3 * a), z / (3 * a), Math.abs(a / 2), n]; };
const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - ax - t * dx, z - az - t * dz); };

function sheet(names) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), at = {}; g.textBaseline = 'middle'; names.forEach((n, i) => {
    const x = (i % 4) * 512, y = (i / 4 | 0) * 256; at[n] = [x / 2048, 1 - (y + 256) / 1024, 0.25, 0.25]; g.fillStyle = '#123064'; g.fillRect(x, y, 512, 256); g.strokeStyle = '#f3efe2'; g.lineWidth = 7; g.strokeRect(x + 12, y + 12, 488, 232); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = '800 206px "Helvetica Neue",Arial,sans-serif'; g.fillText(n, x + 116, y + 140); g.textAlign = 'left'; g.font = '800 82px "Helvetica Neue",Arial,sans-serif'; g.fillText('BLOCK', x + 214, y + 80, 270); g.font = '700 64px "Kohinoor Devanagari","Noto Sans Devanagari",sans-serif'; g.fillStyle = '#ffd35c'; g.fillText(HI[n] + ' ब्लॉक', x + 214, y + 152, 270); g.fillStyle = '#dfe6f2'; g.font = '600 31px "Helvetica Neue",Arial,sans-serif'; g.fillText('CONNAUGHT PLACE', x + 214, y + 212, 272);
  }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, at };
}

export function buildBlocks(world, scene) {
  const list = []; for (const b of world.buildings) { const [x, z, a] = mid(b.p), R = Math.hypot(x, z); if (R < 120 || R > 420 || a < 260 || b.m) continue; let best = null, d = 1e9; for (const q of world.blocks) { const e = Math.hypot(q[1] - x, q[2] - z); if (e < d) { d = e; best = q; } } if (best && (b.g ? d < 125 : best[0] === 'P' && d < 75)) list.push({ b, l: best[0], x, z }); }
  world.blockAt = (x, z) => { let best = '', d = 24; for (const q of list) { const p = q.b.p; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const e = seg(x, z, p[j], p[j + 1], p[i], p[i + 1]); if (e < d) { d = e; best = q.l; } } } return best; };
  const { t, at } = sheet(world.blocks.map(b => b[0])), wall = [], post = [], quads = { p: [], n: [], u: [] };
  const plate = (x, y, z, nx, nz, w, l) => { const h = w / 2, tx = nz, tz = -nx, [u, v, du, dv] = at[l], P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + tx * a * w / 2, y + b * h / 2, z + tz * a * w / 2]), U = [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]]; for (const i of [0, 1, 2, 0, 2, 3]) { quads.p.push(...P[i]); quads.n.push(nx, 0, nz); quads.u.push(...U[i]); } };
  for (const q of list) { const p = q.b.p, spots = []; let A = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) A += p[j] * p[i + 1] - p[i] * p[j + 1]; const s = Math.sign(A);
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], L = Math.hypot(dx, dz); if (L < 3.6) continue; const nx = dz / L * s, nz = -dx / L * s, n = Math.max(1, Math.round(L / 6)); for (let k = 0; k < n; k++) { const f = (k + .5) / n, x = p[j] + dx * f, z = p[j + 1] + dz * f; if (world.buildSD(x + nx * 3, z + nz * 3) < 2) continue; let road = 0; for (let e = 3; e < 26 && !road; e += 2) { if (world.buildSD(x + nx * e, z + nz * e) < .5) break; if (world.roadSD(x + nx * e, z + nz * e) < 0) road = e; } if (road) spots.push({ x, z, nx, nz, w: L - road * .12 }); } }
    spots.sort((a, b) => b.w - a.w); const got = []; for (const e of spots) if (!got.some(g => Math.hypot(g.x - e.x, g.z - e.z) < 40 && g.nx * e.nx + g.nz * e.nz > .2 || Math.hypot(g.x - e.x, g.z - e.z) < 12)) got.push(e);
    for (const e of got) { const y = Math.min(q.b.h - .62, 9.6), w = 3.0; plate(e.x + e.nx * .24, y, e.z + e.nz * .24, e.nx, e.nz, w, q.l); wall.push([e.x + e.nx * .15, y, e.z + e.nz * .15, Math.atan2(e.nx, e.nz)]);
      // the post stands on the pavement in front of it
      let k = 0; for (let d = 3.4; d < 22 && !k; d += .4) { const x = e.x + e.nx * d, z = e.z + e.nz * d; if (world.roadSD(x, z) < 2.0) break; if (world.roadSD(x, z) < 3.2 && world.buildSD(x, z) > 2.4 && world.grassSD(x, z) > .6 && !world.keepClear.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) { const o = {}; world.posts.near(x, z, 1.6, c => { if (Math.hypot(c.x - x, c.z - z) < 1.3) o.no = 1; }); if (!o.no) k = [x, z]; } }
      if (k && !post.some(c => Math.hypot(c[0] - k[0], c[1] - k[1]) < 26)) { post.push([k[0], k[1], Math.atan2(e.nx, e.nz)]); for (const f of [1, -1]) plate(k[0] + e.nx * f * .05, 2.55, k[1] + e.nz * f * .05, e.nx * f, e.nz * f, 1.5, q.l); world.addPost(k[0], k[1], .1, 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(quads.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(quads.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(quads.u, 2)); const o = new THREE.Mesh(g, city(new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }), { fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.05,.75,uNight);' })); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o);
  const kit = kitMaterial(), a = new Kit().box(3.16, 1.66, 0.14, { color: '#e9e4d6', rough: 0.6, at: [0, 0, 0] }), b = new Kit().cyl(0.045, 0.05, 2.9, { color: '#8f979a', rough: 0.4, metal: 0.6, at: [0, 1.45, 0] }, 10).box(1.58, 0.83, 0.07, { color: '#0e2650', rough: 0.5, at: [0, 2.55, 0] }).cyl(0.07, 0.07, 0.05, { color: '#d9a514', rough: 0.4, at: [0, 2.92, 0] }, 10);
  if (wall.length) scene.add(instanced(a.geo(), kit, wall, q => q)); if (post.length) scene.add(lod(instanced(b.geo(), kit, post, q => [q[0], 0.15, q[1], q[2]]), 700, 120)); return { plates: wall.length, posts: post.length, blocks: list.map(q => q.l).join('') };
}
