// Finds a buildable forecourt for every petrol pump on the map. OpenStreetMap gives the place and the
// brand; the forecourt must also touch a road and miss every building, so each one is slid along the
// nearest roads until the largest rectangle fits, staying as close as possible to the mapped spot.
const inRing = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const segDist = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((x - ax) * dx + (z - az) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const area = p => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a / 2); }, r2 = v => Math.round(v * 100) / 100;

export function fuelSites(pumps, world) {
  const out = [], rings = []; world.buildings.forEach((b, i) => { for (const g of b.g || [b]) if (g.p) rings.push({ p: g.p, i, a: area(g.p) }); });
  for (const f of pumps) {
    const [cx, cz] = f.c, near = rings.filter(r => { let d = 1e9; for (let i = 0, j = r.p.length - 2; i < r.p.length; j = i, i += 2) d = Math.min(d, segDist(cx, cz, r.p[j], r.p[j + 1], r.p[i], r.p[i + 1])); return d < 75 || inRing(cx, cz, r.p); });
    const roads = world.roads.filter(r => r.h !== 'pedestrian'), segs = []; for (const r of roads) for (let i = 2; i < r.p.length; i += 2) if (segDist(cx, cz, r.p[i - 2], r.p[i - 1], r.p[i], r.p[i + 1]) < 60) segs.push({ r, a: [r.p[i - 2], r.p[i - 1]], b: [r.p[i], r.p[i + 1]] });
    const blocked = (x, z, m) => near.some(r => { if (r.a < 45) return false; if (inRing(x, z, r.p)) return true; for (let i = 0, j = r.p.length - 2; i < r.p.length; j = i, i += 2) if (segDist(x, z, r.p[j], r.p[j + 1], r.p[i], r.p[i + 1]) < m) return true; return false; });
    let best = null; for (const s of segs) {
      const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); if (L < 1) continue; const ux = (s.b[0] - s.a[0]) / L, uz = (s.b[1] - s.a[1]) / L;
      for (let t = 0; t <= L; t += 1.5) for (const side of [1, -1]) for (const D of [17, 15, 13, 11, 9.5]) { const nx = uz * side, nz = -ux * side, o = s.r.w / 2 + D / 2 - 0.8, x = s.a[0] + ux * t + nx * o, z = s.a[1] + uz * t + nz * o, off = Math.hypot(x - cx, z - cz); if (off > 34) continue;
        for (const W of [28, 25, 22, 19, 16]) { const score = Math.min(W, 25) * 0.55 + D * 0.8 - off * 1.1 + (s.r.w > 7 ? 3 : 0); if (best && score <= best.score) break;
          let ok = true; for (let a = -W / 2; ok && a <= W / 2; a += 2) for (let b = -D / 2; b <= D / 2; b += 2) { const px = x + ux * a + nx * b, pz = z + uz * a + nz * b; if (blocked(px, pz, 1.2)) { ok = false; break; } if (b > -D / 2 + 1.5 && segs.some(q => q.r.w > 6 && segDist(px, pz, ...q.a, ...q.b) < q.r.w / 2 - 0.4)) { ok = false; break; } }
          if (ok && world.metro.some(m => { const dx = m[0] - x, dz = m[1] - z; return Math.abs(dx * ux + dz * uz) < W / 2 + 7 && Math.abs(dx * nx + dz * nz) < D / 2 + 7; })) ok = false;
          if (ok && out.some(q => Math.hypot(q.x - x, q.z - z) < (q.w + W) / 2 + 2)) ok = false;
          if (ok) { best = { score, x: r2(x), z: r2(z), h: r2(Math.atan2(-nx, -nz)), w: W, d: D, off: r2(off), road: s.r.n || s.r.h }; break; } } }
    }
    if (best) { const { score, ...s } = best; out.push({ ...s, b: f.b, n: f.n }); } else console.log('no room for', f.n, f.c);
  }
  return out;
}
