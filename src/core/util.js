export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const dampAngle = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
export const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const pick = (a, r = Math.random) => a[(r() * a.length) | 0];
export const dist2 = (ax, az, bx, bz) => { const x = ax - bx, z = az - bz; return x * x + z * z; };

// Uniform bucket grid for quick "what is near here" queries.
export class Grid {
  constructor(cell) { this.c = cell; this.m = new Map(); }
  k(x, z) { return (Math.floor(x / this.c) + 4096) * 8192 + Math.floor(z / this.c) + 4096; }
  add(o, x0, z0, x1 = x0, z1 = z0) { const c = this.c; for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) { const k = (i + 4096) * 8192 + j + 4096; let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(o); } }
  remove(o, x0, z0, x1 = x0, z1 = z0) { const c = this.c; for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) { const a = this.m.get((i + 4096) * 8192 + j + 4096), n = a ? a.indexOf(o) : -1; if (n >= 0) a.splice(n, 1); } }
  clear() { this.m.clear(); }
  // Calls fn for each entry in cells touching the circle. Entries that span cells may repeat.
  near(x, z, r, fn) { const c = this.c; for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) { const a = this.m.get((i + 4096) * 8192 + j + 4096); if (a) for (let n = 0; n < a.length; n++) fn(a[n]); } }
}
