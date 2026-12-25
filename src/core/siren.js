// The Delhi Police siren, "tyuu-tyuu-tyuu". The numbers were measured from a recording of a real one: every 457 ms the
// pitch jumps to about 840 Hz in some 30 ms and slides down to about 650, and the tone is close to a plain whistle with
// weak overtones. Switching on gives a longer falling chirp first. The sound itself is worked out here; no recording is used.
import { clamp, lerp } from './util.js';

const EACH = 0.457, UP = 0.030, HIGH = 840, LOW = 650, FIRST = 0.72;
const slide = (t, from, to, T, bend = 0.38) => { const e = Math.exp(-T / bend); return to + (from - to) * (Math.exp(-t / bend) - e) / (1 - e); };
const cycle = t => t < UP ? lerp(LOW, HIGH, (1 - Math.cos(Math.PI * t / UP)) / 2) : slide(t - UP, HIGH, LOW, EACH - UP);
const first = t => t < 0.06 ? lerp(2300, 1040, t / 0.06) : slide(t - 0.06, 1040, LOW, FIRST - 0.06, 0.30);
// loudness of each overtone (dB under the main tone) at four pitches
const AT = [660, 687, 738, 803], DB = [[0, 0, 0, 0], [-14, -18, -34, -34], [-25, -23, -25, -18], [-27, -33, -36, -33], [-39, -43, -46, -47], [-48, -50, -47, -44], [-50, -46, -44, -50]];
const level = (h, f) => { const d = DB[h]; let i = 0; while (i < 2 && f > AT[i + 1]) i++; return Math.pow(10, lerp(d[i], d[i + 1], clamp((f - AT[i]) / (AT[i + 1] - AT[i]))) / 20); };
export function sirenWave(rate, secs, pitch, loop) {
  const N = Math.round(secs * rate), out = new Float32Array(N); let turns = 0; if (loop) for (let i = 0; i < N; i++) turns += pitch(i / rate) / rate;
  const fit = loop ? Math.round(turns) / turns : 1; let p = 0; for (let i = 0; i < N; i++) { const f = pitch(i / rate) * fit; let v = 0; for (let h = 0; h < 7; h++) v += level(h, f) * Math.sin(2 * Math.PI * (h + 1) * p + h * h); p = (p + f / rate) % 1; out[i] = v * 0.75 * (loop ? 1 : Math.min(1, i / rate / 0.05)); } return out; // whole turns in a loop, so it joins without a click
}
export const DELHI = { loop: r => sirenWave(r, EACH, cycle, true), first: r => sirenWave(r, FIRST, first, false) };

export class Sirens {
  constructor(C, out) {
    this.C = C; this.out = out; const buf = d => { const b = C.createBuffer(1, d.length, C.sampleRate); b.copyToChannel(d, 0); return b; }; this.loop = buf(DELHI.loop(C.sampleRate)); this.first = buf(DELHI.first(C.sampleRate)); this.on = new Set();
    // the street answering back
    this.echo = C.createGain(); this.echo.gain.value = 0.30; const wet = C.createBiquadFilter(); wet.type = 'lowpass'; wet.frequency.value = 1900; wet.connect(out); for (const [t, g, side] of [[0.11, 0.5, -0.6], [0.23, 0.32, 0.6], [0.41, 0.18, -0.2]]) { const d = C.createDelay(1), a = C.createGain(), p = C.createStereoPanner(); d.delayTime.value = t; a.gain.value = g; p.pan.value = side; this.echo.connect(d).connect(a).connect(p).connect(wet); }
    this.voices = Array.from({ length: 3 }, () => { const f = C.createBiquadFilter(), p = C.createStereoPanner(), g = C.createGain(); f.type = 'lowpass'; f.frequency.value = 6000; g.gain.value = 0; f.connect(g); g.connect(p).connect(out); g.connect(this.echo); return { f, p, g, src: [], car: null }; });
  }
  play(V, b, at, loop, from = 0) { const s = this.C.createBufferSource(); s.buffer = b; s.loop = loop; s.connect(V.f); s.start(at, from); V.src.push(s); return s; }
  // list: { car, d (metres), pan, away (m/s, + going away), own }
  update(list) {
    const n = this.C.currentTime, set = (p, v, t = 0.08) => p.setTargetAtTime(v, n, t), near = list.filter(q => q.d < 380).sort((a, b) => a.d - b.d).slice(0, this.voices.length); for (const c of this.on) if (!list.some(q => q.car === c)) this.on.delete(c);
    for (const V of this.voices) if (V.car && !near.some(q => q.car === V.car)) { V.car = null; V.free = n + 0.25; set(V.g.gain, 0, 0.04); for (const s of V.src) s.stop(n + 0.25); V.src = []; }
    for (const q of near) {
      let V = this.voices.find(v => v.car === q.car); if (!V) { V = this.voices.find(v => !v.car && !(v.free > n)); if (!V) continue; V.car = q.car; if (this.on.has(q.car)) this.play(V, this.loop, n, true, Math.random() * EACH); else { this.play(V, this.first, n + 0.01, false); this.play(V, this.loop, n + 0.01 + FIRST, true); } this.on.add(q.car); }
      for (const s of V.src) set(s.playbackRate, clamp(343 / (343 + q.away), 0.85, 1.18), 0.1);
      set(V.f.frequency, 9000 / (1 + q.d * 0.03)); set(V.p.pan, clamp(q.pan, -0.85, 0.85)); set(V.g.gain, (q.own ? 0.17 : 0.26 / (1 + Math.pow(q.d / 20, 1.5))) * clamp((380 - q.d) / 120), 0.05);
    }
  }
}
