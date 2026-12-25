// Builds every vehicle outside the browser: catches errors, holes (NaN) and size mistakes.
// Run: node pipeline/check_vehicles.mjs
import { TYPES } from '../src/entities/vehicleModels.js';
let bad = 0;
for (const t in TYPES) for (const hi of [true, false]) { const T = TYPES[t], k = T.make(hi), P = k.p, lo = [9, 9, 9], up = [-9, -9, -9]; let nan = 0; for (let i = 0; i < P.length; i++) { if (!Number.isFinite(P[i]) || !Number.isFinite(k.n[i])) nan++; lo[i % 3] = Math.min(lo[i % 3], P[i]); up[i % 3] = Math.max(up[i % 3], P[i]); } if (nan) bad++; console.log(t.padEnd(8), hi ? 'near' : 'far ', String(P.length / 9).padStart(6), 'triangles', 'size', [2, 0, 1].map(i => (up[i] - lo[i]).toFixed(2)).join(' x '), 'listed', [T.L, T.W, T.H].join(' x '), nan ? 'BROKEN ' + nan : ''); }
process.exit(bad ? 1 : 0);
