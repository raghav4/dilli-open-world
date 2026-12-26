import { M } from './carBody.js';

// A few stamped metal nameplates, drawn in the same body batch as the panels.
const glyphs = {
  B: ['000969877655046482816000'], P: ['00096987755404'], S: ['89691907054473818000'], C: ['89691907022080'],
  M: ['0009458980'], A: ['004980', '2464'], H: ['0009', '8089', '0484'],
  I: ['4049'], N: ['00098089'], D: ['00095987725000'], R: ['00096987856404', '4480'],
  X: ['0980', '0089'], F: ['000989', '0474'], O: ['200207296987826020'], U: ['090220608289'], E: ['89090080', '0474'],
  L: ['090080'], G: ['87692907022060828444'], T: ['0989', '4049'], '4': ['6960', '690383'], '×': ['1771', '1177'],
};
export function badge(k, name, at, w, h, side = 0) {
  const advance = w / name.length, line = h * 0.14;
  const point = (i, x, y) => {
    const u = (i + x / 10 - name.length / 2) * advance, v = (y / 9 - 0.5) * h;
    return [at[0] + (side ? 0 : at[2] < 0 ? -u : u), at[1] + v, at[2] - side * u];
  };
  [...name].forEach((letter, i) => {
    for (const path of glyphs[letter]) for (let j = 2; j < path.length; j += 2) {
      const a = point(i, path[j - 2], path[j - 1]), b = point(i, path[j], path[j + 1]);
      const dx = side ? side * (a[2] - b[2]) : b[0] - a[0], dy = b[1] - a[1];
      const r = line / (2 * Math.hypot(dx, dy));
      const p = (v, d) => [v[0] - (side ? 0 : d * dy * r), v[1] + d * dx * r, v[2] + side * d * dy * r];
      k.quadPts(p(a, -1), p(b, -1), p(b, 1), p(a, 1), M.SILVER);
    }
  });
}
