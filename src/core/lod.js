// Small things are switched off when they are too far away to matter, and stop casting shadows sooner.
const L = [];
export const lod = (o, far, shade = far) => { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); const s = o.boundingSphere || o.geometry.boundingSphere; L.push({ o, x: s.center.x, z: s.center.z, r: s.radius, far, shade, cast: o.castShadow }); return o; };
let lx = 1e9, lz = 1e9;
export function lodUpdate(x, z) { if (Math.hypot(x - lx, z - lz) < 6) return; lx = x; lz = z; for (const q of L) { const d = Math.hypot(q.x - x, q.z - z) - q.r; q.o.visible = d < q.far; q.o.castShadow = q.cast && d < q.shade; } }
