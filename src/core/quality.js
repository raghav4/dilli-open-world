// The graphics settings, and how the game picks one by itself.
// High is the full picture. Medium leaves out what is only a few pixels tall. Low is for computers with weak graphics chips.
export const RANK = ['low', 'medium', 'high'];
export const Q = {
  // top, min: how many pixels are drawn per screen point; the picture is always rebuilt at full size. screen: the same for the last step (glow, colour, grain)
  high: { top: 1.7, min: 0.95, screen: 2, traffic: 92, peds: 120, grass: 1, haze: 1, sun: [2048, 320, 2], post: { msaa: 4, ao: true, rays: true }, lod: { far: 1, shade: 1, city: 1, tree: 1, size: 0, cast: 1e9 }, cars: { R: 330, k: 1 }, crowd: 1, reach: 130 },
  medium: { top: 1.2, min: 0.75, screen: 1.5, traffic: 68, peds: 85, grass: 0.5, haze: 1, sun: [2048, 220, 2], post: { msaa: 4, ao: true, rays: true }, lod: { far: 0.65, shade: 0.6, city: 0.75, tree: 0.65, size: 180, cast: 90 }, cars: { R: 240, k: 0.65 }, crowd: 0.7, reach: 110 },
  low: { top: 0.9, min: 0.5, screen: 1, traffic: 36, peds: 40, grass: 0, haze: 1.3, sun: [1024, 200, 1], post: { msaa: 0, ao: false, rays: false }, lod: { far: 0.4, shade: 0.35, city: 0.45, tree: 0.4, size: 100, cast: 50 }, cars: { R: 170, k: 0.4 }, crowd: 0.4, reach: 75 },
};
// What one frame costs next to High, each at its smallest picture size. Measured in Connaught Place, see docs/FINDINGS.md.
export const COST = { high: 1, medium: 0.6, low: 0.25 };

// Chips known to manage High. They always get it: a timing taken while the computer is busy with something else once put an M5 on Low.
export const strong = (gpu = '') => { const m = /Apple M(\d+)( Pro| Max| Ultra)?/.exec(gpu); return m ? !!m[2] || +m[1] > 3 : /RTX/i.test(gpu); };
// a first guess from the name of the graphics chip; the timing below corrects it
export function guess(gpu = '') {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'low';
  if (strong(gpu)) return 'high';
  if (/Radeon (Pro )?(RX|W)/i.test(gpu)) return 'high';
  if (/GTX|Quadro|Radeon Pro (5[3-9]00M|Vega)|Intel.*Arc|Apple/i.test(gpu)) return 'medium';
  return 'low';
}
// ms: a frame just timed at this level's smallest picture size -> the best level that should still run smoothly.
// A busy computer times too slow but never too fast, so going below the guess takes a much worse time than staying.
export function pick(ms, level) { return [...RANK].reverse().find(l => ms / COST[level] * COST[l] <= (l === level ? 40 : 25)) || 'low'; }

// Watches the time between frames while you play and says what to change.
export class Pace {
  constructor() { this.list = []; this.clear(); }
  // from, was: picture size and speed before the current round of cuts. up: size before the last raise. roof: a size that proved too big.
  clear() { this.list.length = 0; this.sum = this.bad = this.good = this.stuck = this.wait = this.from = this.was = this.up = this.hold = 0; this.roof = 9; }
  // raw: milliseconds since the last frame. Returns the typical frame of the last second and a half, or 0 while it is still counting.
  add(raw) {
    if (raw > 1500) { this.list = []; this.sum = 0; return 0; } // the tab was in the background
    this.list.push(raw); this.sum += raw; if (this.sum < 1500 || this.list.length < 6) return 0;
    const m = this.list.sort((a, b) => a - b)[this.list.length >> 1]; this.list = []; this.sum = 0; return m;
  }
  // s: { m, pr, min, cap, level, auto } -> { pr } to change the picture size, { level } to go down a setting, or null
  next({ m, pr, min, cap, level, auto }) {
    if (this.wait > 0) { this.wait--; return null; } // a new setting needs a moment to settle
    const down = auto && level !== 'low' && RANK[RANK.indexOf(level) - 1], drop = () => { this.clear(); this.wait = 1; return { level: down }; }, slow = () => down && m > 36 && ++this.bad > (m > 70 ? 2 : 5); // about 4 seconds when it is hardly playable, 9 when it is only slow
    if (m > 23) {
      this.good = 0;
      if (this.up) { pr = this.roof = this.up; this.up = 0; this.hold = 40; return { pr }; } // the last raise was too much: go back, and stay there for a minute
      if (this.stuck > 0) { this.stuck--; return slow() ? drop() : null; }
      if (pr > min + 0.001) { if (!this.from) { this.from = pr; this.was = m; } return { pr: m > 45 ? min : Math.max(min, pr * Math.min(0.92, Math.max(0.65, Math.sqrt(18 / m)))) }; }
      if (this.from > pr && m > this.was * 0.93) { pr = this.from; this.from = 0; this.stuck = 20; return { pr }; } // fewer pixels did not help, so the graphics chip is not what is slow: keep the picture sharp
      return slow() ? drop() : null;
    }
    this.bad = this.from = 0; if (this.hold > 0) this.hold--; else this.roof = 9;
    if (m < 17.5) { if (++this.good > 2) this.up = 0; const top = Math.min(cap, this.roof); if (this.good > 4 && pr < top - 0.01) { this.good = 0; this.up = pr; return { pr: Math.min(top, pr * 1.07) }; } }
    return null;
  }
}
// The game moves on in steps of at most a twentieth of a second. A slow frame takes several, so the city does not go into slow motion.
export const steps = raw => { const t = Math.min(0.25, raw / 1000), n = Math.max(1, Math.ceil(t / 0.05 - 1e-6)); return [n, t / n]; };
