// All sound is synthesised: engines, horns, tyres, crashes, steps, sirens, street hum and a
// small generative radio. No audio files.
import { clamp, lerp } from './util.js';
import { TemerarioSound } from './temerarioSound.js';
import { Sirens } from './siren.js';
// Clips kept on this computer only (src/sounds/local is not in the repository). Without them the game is simply quieter
const CLIPS = Object.fromEntries(Object.entries(import.meta.glob('../sounds/local/*.mp3', { eager: true, query: '?url', import: 'default' })).map(([k, url]) => [k.split('/').pop().slice(0, -4), url]));
export class Audio {
  constructor() { this.ctx = null; this.vol = 0.8; this.station = 0; this.next = 0; this.step = 0; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), M = this.master = C.createGain(); M.gain.value = this.vol; const cp = C.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; M.connect(cp).connect(C.destination);
    const nb = this.noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const bb = this.brown = C.createBuffer(1, C.sampleRate * 4, C.sampleRate), q = bb.getChannelData(0); for (let i = 0; i < q.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; q[i] = b * 3.5; }
    const loop = (buf, type, f, Q, g) => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = Q; const a = C.createGain(); a.gain.value = g; s.connect(fl).connect(a).connect(M); s.start(); return { s, fl, a }; };
    this.hum = loop(bb, 'lowpass', 420, 0.4, 0.22); this.air = loop(nb, 'bandpass', 2600, 0.6, 0.006); this.wind = loop(nb, 'bandpass', 700, 0.5, 0); this.skid = loop(nb, 'bandpass', 1500, 5, 0); this.road = loop(bb, 'bandpass', 180, 0.7, 0); this.rail = loop(bb, 'lowpass', 240, 0.8, 0); this.rail2 = loop(nb, 'bandpass', 3100, 2.5, 0);
    const e = this.eng = { g: C.createGain(), f: C.createBiquadFilter(), o: [] }; e.g.gain.value = 0; e.f.type = 'lowpass'; e.f.frequency.value = 500; e.f.Q.value = 1.2; const sh = C.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.6); } sh.curve = cv; for (const [t, m, g] of [['sawtooth', 1, .5], ['square', .5, .32], ['sawtooth', 2.01, .16], ['triangle', .25, .4]]) { const o = C.createOscillator(), a = C.createGain(); o.type = t; o.frequency.value = 40; a.gain.value = g; o.connect(a).connect(sh); o.start(); e.o.push([o, m]); } sh.connect(e.f).connect(e.g).connect(M);
    this.sir = new Sirens(C, M); this.clips = {}; for (const k in CLIPS) fetch(CLIPS[k]).then(r => r.arrayBuffer()).then(b => C.decodeAudioData(b)).then(b => { this.clips[k] = b; }).catch(() => {});
    const h = this.hornN = { g: C.createGain(), a: C.createOscillator(), b: C.createOscillator() }; h.g.gain.value = 0; h.a.type = h.b.type = 'sawtooth'; const hf = C.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 1300; hf.Q.value = 0.8; h.a.connect(hf); h.b.connect(hf); hf.connect(h.g).connect(M); h.a.start(); h.b.start();
    const ev = this.ev = { g: C.createGain(), a: C.createOscillator(), b: C.createOscillator() }; ev.g.gain.value = 0; ev.a.type = 'sine'; ev.b.type = 'triangle'; ev.a.connect(ev.g); ev.b.connect(ev.g); ev.g.connect(M); ev.a.start(); ev.b.start(); // the thin whine of a hub motor
    this.rad = C.createGain(); this.rad.gain.value = 0; const rf = C.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 160; this.rad.connect(rf).connect(M);
  }
  // plays a clip once and returns its length, or 0 when there is none or one is still going
  clip(k, g = 0.7) { const C = this.ctx, b = this.clips?.[k]; if (!b || this.playing) return 0; const s = this.playing = C.createBufferSource(), a = C.createGain(); a.gain.value = g; s.buffer = b; s.connect(a).connect(this.master); s.onended = () => { this.playing = null; }; s.start(); return b.duration; }
  hush() { if (this.playing) try { this.playing.stop(); } catch { /* it had ended */ } }
  set(p, v, t = 0.06) { p.setTargetAtTime(v, this.ctx.currentTime, t); }
  mute(m) { if (this.ctx) this.set(this.master.gain, m ? 0 : this.vol, 0.05); }
  burst({ t = 0.2, f = 800, Q = 1, g = 0.3, type = 'bandpass', to = f, buf = this.noise }) { if (!this.ctx) return; const C = this.ctx, n = C.currentTime, s = C.createBufferSource(), fl = C.createBiquadFilter(), a = C.createGain(); s.buffer = buf; s.loop = true; fl.type = type; fl.Q.value = Q; fl.frequency.setValueAtTime(f, n); fl.frequency.exponentialRampToValueAtTime(Math.max(30, to), n + t); a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(0.0008, n + t); s.connect(fl).connect(a).connect(this.master); s.start(n, Math.random()); s.stop(n + t + 0.02); }
  tone(f, t, g, type = 'sine', to = f, when = 0, out = this.master) { if (!this.ctx) return; const C = this.ctx, n = C.currentTime + when, o = C.createOscillator(), a = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + t); a.gain.setValueAtTime(0.0001, n); a.gain.linearRampToValueAtTime(g, n + 0.006); a.gain.exponentialRampToValueAtTime(0.0006, n + t); o.connect(a).connect(out); o.start(n); o.stop(n + t + 0.03); }
  crash(dv, d = 0) { const k = clamp(dv / 14) / (1 + d * 0.05); if (k < 0.03) return; this.burst({ t: 0.35 + k * 0.5, f: 1900, to: 220, Q: 0.5, g: 0.9 * k }); this.burst({ t: 0.3, f: 260, to: 60, type: 'lowpass', g: 1.1 * k }); for (let i = 0; i < 4; i++) this.tone(700 + Math.random() * 2400, 0.12 + Math.random() * 0.3, 0.05 * k, 'square', 400); }
  footstep(run) { this.burst({ t: 0.07, f: run ? 420 : 320, to: 120, type: 'lowpass', g: run ? 0.22 : 0.12 }); }
  punch(hit) { hit ? (this.burst({ t: 0.12, f: 500, to: 90, type: 'lowpass', g: 0.7 }), this.tone(130, 0.12, 0.4, 'sine', 60)) : this.burst({ t: 0.14, f: 900, to: 2200, Q: 1.5, g: 0.10 }); }
  // fist or boot on sheet metal
  // a fight: a swing through the air, wood on a body, wood on wood, a blow turned aside
  // a flat bang, then the gas hissing out through the cloth
  airbag(d = 0) { const k = 1 / (1 + d * 0.06); this.burst({ t: 0.05, f: 2600, to: 500, Q: 0.4, g: 1.5 * k }); this.burst({ t: 0.22, f: 320, to: 55, type: 'lowpass', g: 1.5 * k }); this.burst({ t: 2.2, f: 5200, to: 2400, Q: 0.5, g: 0.13 * k }); }
  whoosh(k = 1) { this.burst({ t: 0.20, f: 480, to: 1900, Q: 1.6, g: 0.20 * k }); }
  stick(hit) { this.burst({ t: 0.035, f: 2300, to: 900, Q: 1.1, g: 0.75 }); if (hit) { this.burst({ t: 0.13, f: 360, to: 70, type: 'lowpass', g: 0.95 }); this.tone(112, 0.12, 0.42, 'sine', 52); } this.tone(640, 0.05, 0.10, 'triangle', 420); }
  block() { this.burst({ t: 0.07, f: 620, to: 200, Q: 0.9, g: 0.55 }); this.tone(170, 0.07, 0.16, 'triangle', 95); }
  parry() { this.burst({ t: 0.03, f: 3400, to: 1500, Q: 1.4, g: 0.7 }); this.tone(820, 0.13, 0.16, 'triangle', 610); this.tone(1240, 0.09, 0.07, 'triangle', 980); }
  // guns, all made from noise: a hard crack, a thump under it and the street answering. d: metres away
  shot(kind, d = 0) { if (kind === 'scar') { const k = 1 / (1 + d * 0.03), far = clamp(1 - d / 110, 0.18, 1), on = (this.auto || 0) > this.ctx?.currentTime - 0.25; this.auto = this.ctx?.currentTime; /* one of many: short, and the street answers once */ this.burst({ t: 0.04, f: 3600 * far, to: 800, Q: 0.4, g: 1.15 * k }); this.burst({ t: 0.10, f: 460, to: 70, type: 'lowpass', g: 1.5 * k }); this.tone(135, 0.07, 0.42 * k, 'sine', 48); if (!on) { this.burst({ t: 0.6, f: 1100 * far, to: 170, Q: 0.35, g: 0.16 * k }); this.burst({ t: 1.2, f: 400, to: 90, type: 'lowpass', g: 0.12 * k }); } return; } const b = kind === 'katta' ? 1.35 : kind === 'rifle' ? 1.75 : 1, k = b / (1 + d * 0.035), far = clamp(1 - d / 90, 0.15, 1); this.burst({ t: 0.045, f: 4200 * far, to: 900, Q: 0.4, g: 1.5 * k }); this.burst({ t: 0.16 * b, f: 520 / b, to: 60, type: 'lowpass', g: 1.7 * k }); this.tone(150 / b, 0.11, 0.5 * k, 'sine', 45); this.burst({ t: 0.75, f: 1300 * far, to: 180, Q: 0.35, g: 0.20 * k }); this.burst({ t: 1.5, f: 420, to: 90, type: 'lowpass', g: 0.14 * k }); }
  bolt() { this.burst({ t: 0.05, f: 2100, to: 1100, Q: 1.8, g: 0.34 }); this.tone(760, 0.03, 0.05, 'square', 560, 0.02); setTimeout(() => { this.burst({ t: 0.06, f: 1500, to: 2500, Q: 1.8, g: 0.36 }); this.tone(1180, 0.03, 0.06, 'square', 820, 0.03); }, 190); }
  click() { this.burst({ t: 0.018, f: 3600, to: 2200, Q: 2.2, g: 0.42 }); this.tone(1700, 0.02, 0.05, 'square', 1100); }
  rack() { this.burst({ t: 0.05, f: 2600, to: 1500, Q: 1.6, g: 0.36 }); this.tone(980, 0.03, 0.04, 'square', 760, 0.09); this.tone(1420, 0.03, 0.06, 'square', 900, 0.12); }
  reload(t) { this.click(); this.tone(620, 0.04, 0.06, 'square', 420, t * 0.4); this.tone(480, 0.05, 0.08, 'square', 300, t * 0.62); }
  hitBody() { this.burst({ t: 0.08, f: 420, to: 110, type: 'lowpass', g: 0.6 }); }
  chip(d) { const k = 1 / (1 + d * 0.08); this.burst({ t: 0.05, f: 2800, to: 1100, Q: 1, g: 0.32 * k }); }
  ping(d) { const k = 1 / (1 + d * 0.06); this.burst({ t: 0.03, f: 3300, to: 1700, Q: 1.4, g: 0.55 * k }); this.tone(1350 + Math.random() * 900, 0.16, 0.07 * k, 'triangle', 900); }
  whiz() { const f = 2600 + Math.random() * 900; this.burst({ t: 0.10, f, to: f * 0.55, Q: 7, g: 0.45 }); }
  puncture(d) { const k = 1 / (1 + d * 0.06); this.burst({ t: 0.07, f: 1300, to: 240, Q: 0.6, g: 0.9 * k }); this.burst({ t: 1.3, f: 4600, to: 2200, Q: 1.1, g: 0.22 * k }); }
  slash(hit) { this.burst({ t: 0.10, f: 2400, to: 5200, Q: 2.4, g: 0.16 }); if (hit) this.burst({ t: 0.09, f: 700, to: 160, type: 'lowpass', g: 0.7 }); }
  crack() { for (const w of [0, 0.03, 0.07]) this.tone(1500 - w * 6000, 0.03, 0.14, 'square', 600, w); this.burst({ t: 0.09, f: 2600, to: 500, Q: 0.7, g: 0.8 }); }
  clatter(iron, d = 0) { const k = 1 / (1 + d * 0.12); [0, 0.13, 0.21, 0.27].forEach((w, i) => { this.tone(iron ? 1900 - i * 130 : 760 - i * 60, iron ? 0.16 : 0.05, (iron ? 0.09 : 0.12) * k * (1 - i * 0.2), 'triangle', iron ? 1500 : 480, w); }); }
  grunt(k = 1, p = 1) { if (!this.ctx) return; const f = (118 + Math.random() * 40) * p; this.tone(f, 0.19, 0.16 * k, 'sawtooth', f * 0.62); this.burst({ t: 0.16, f: 700 * p, to: 330, Q: 2.4, g: 0.26 * k }); }
  release(d = 0) { const k = 1 / (1 + d * 0.03); this.tone(980, 0.10, 0.16 * k, 'square', 420); this.burst({ t: 0.9, f: 900, to: 2600, Q: 3, g: 0.34 * k }); this.burst({ t: 0.16, f: 300, to: 80, type: 'lowpass', g: 0.9 * k }); }
  thud() { this.burst({ t: 0.16, f: 240, to: 70, type: 'lowpass', g: 0.8 }); this.tone(196, 0.22, 0.10, 'triangle', 150); this.tone(417, 0.10, 0.04, 'square', 380); }
  glass(k = 1) { for (let i = 0; i < 7; i++) this.tone(2400 + Math.random() * 4200, 0.05 + Math.random() * 0.16, 0.022 * k, 'triangle', 1900 + Math.random() * 2000, Math.random() * 0.28); this.burst({ t: 0.22, f: 5200, to: 3000, Q: 0.7, g: 0.16 * k }); }
  // car door: click of the handle, the latch letting go and a creak; then the slam. Buses hiss and fold
  handle() { this.burst({ t: 0.035, f: 3200, to: 1800, Q: 2, g: 0.35 }); this.tone(1250, 0.03, 0.05, 'square', 700); }
  doorOpen(bus, d = 0) { const k = 1 / (1 + d * 0.12); if (bus) { this.burst({ t: 0.55, f: 5200, to: 2300, Q: 0.6, g: 0.42 * k }); this.burst({ t: 0.30, f: 420, to: 160, type: 'lowpass', g: 0.35 * k }); [0.05, 0.33].forEach(w => this.tone(310, 0.07, 0.06 * k, 'square', 190, w)); return; } this.burst({ t: 0.07, f: 1500, to: 420, Q: 1.2, g: 0.75 * k }); this.tone(145, 0.09, 0.30 * k, 'triangle', 80); this.tone(520, 0.20, 0.020 * k, 'sawtooth', 690, 0.06); this.tone(780, 0.14, 0.012 * k, 'sawtooth', 930, 0.10); }
  doorShut(bus, d = 0) { const k = 1 / (1 + d * 0.12); if (bus) { this.burst({ t: 0.45, f: 2600, to: 4600, Q: 0.6, g: 0.34 * k }); this.tone(170, 0.12, 0.25 * k, 'square', 90, 0.32); this.tone(120, 0.14, 0.25 * k, 'sine', 60, 0.34); return; } this.burst({ t: 0.16, f: 340, to: 60, type: 'lowpass', g: 1.5 * k }); this.tone(92, 0.16, 0.55 * k, 'sine', 44); this.burst({ t: 0.05, f: 2100, to: 900, Q: 1, g: 0.5 * k }); this.tone(236, 0.06, 0.09 * k, 'square', 150, 0.012); this.burst({ t: 0.10, f: 900, to: 500, Q: 3, g: 0.10 * k }); }
  // settling on to a seat, a body landing on tarmac
  sit() { this.burst({ t: 0.16, f: 620, to: 180, type: 'lowpass', g: 0.28 }); this.tone(330, 0.10, 0.012, 'sawtooth', 250, 0.03); }
  land(v, d = 0) { const k = clamp(v / 6, 0.25, 1) / (1 + d * 0.10); this.burst({ t: 0.20, f: 260, to: 55, type: 'lowpass', g: 1.3 * k }); this.tone(78, 0.14, 0.5 * k, 'sine', 40); this.burst({ t: 0.32, f: 1500, to: 700, Q: 0.5, g: 0.16 * k }); }
  door() { this.burst({ t: 0.09, f: 300, to: 90, type: 'lowpass', g: 0.6 }); this.tone(180, 0.07, 0.15, 'square', 90); }
  ok() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 0.14, 'triangle', f, i * 0.09)); }
  bad() { [330, 277, 220, 165].forEach((f, i) => this.tone(f, 0.4, 0.16, 'sawtooth', f * 0.97, i * 0.16)); }
  tick() { this.tone(880, 0.06, 0.12, 'square'); } coin() { this.tone(988, 0.08, 0.12, 'square'); this.tone(1319, 0.22, 0.12, 'square', 1319, 0.08); }
  yell(k = 1) { const f = 300 + Math.random() * 260; this.tone(f, 0.28, 0.06 * k, 'sawtooth', f * 0.7); }
  // Someone else's horn, somewhere in the street. Each kind of vehicle has its own voice; pan is -1 left to 1 right.
  honk(type, d, pan = 0) {
    if (!this.ctx) return; const now = this.ctx.currentTime, g = 0.13 / (1 + d * d * 0.0018); if (g < 0.003) return; this.recent = (this.recent || []).filter(t => now - t < 0.7); if (this.recent.length > (d < 14 ? 9 : 5)) return; this.recent.push(now); const out = this.spot(pan, d), r = Math.random(), w = 0.985 + Math.random() * 0.03, say = (f, n, L, gap, k = 1, wave = 'sawtooth') => { for (let i = 0; i < n; i++) { this.tone(f * w, L, g * k, wave, f * w, i * (L + gap), out); this.tone(f * 1.26 * w, L, g * k * 0.6, 'square', f * 1.26 * w, i * (L + gap), out); } };
    if (type === 'erick') say(760, 1 + (r * 3 | 0), 0.10, 0.06, 0.7, 'square'); else if (type === 'auto') say(610, 2 + (r * 4 | 0), 0.09, 0.05, 0.9); else if (type === 'bike' || type === 'activa' || type === 'ola') say(type === 'bike' ? 545 : 590, 1 + (r * 4 | 0), 0.08 + r * 0.1, 0.05, 0.8); else if (type === 'bus' || type === 'truck') { if (r < 0.45) [1, 1.26, 1.5, 1.26, 1, 1.5].forEach((m, i) => this.tone(300 * m, 0.17, g * 1.2, 'sawtooth', 300 * m, i * 0.15, out)); else say(255, 1, 0.7 + r * 0.7, 0.1, 1.5); } else say({ taxi: 420, creta: 390, brezza: 400, ertiga: 410, police: 380, wagonr: 480, i10: 470 }[type] || 440, r < 0.3 ? 1 : 1 + (r * 3 | 0), r < 0.3 ? 0.5 + r * 2.4 : 0.15, 0.07);
  }
  // the two-note horn of an electric loco, and the roll and clatter of the coaches behind it
  trainHorn(d) { if (!this.ctx) return; const g = 0.16 / (1 + d * d * 0.0002), out = this.spot(0, d * 0.5); for (const [f, t, w] of [[311, 1.5, 0], [370, 1.5, 0], [311, 0.7, 1.75], [370, 0.7, 1.75]]) { this.tone(f, t, g, 'sawtooth', f * 0.99, w, out); this.tone(f * 1.005, t, g * 0.5, 'square', f, w, out); } }
  train(d, v) { if (!this.ctx) return; const g = clamp(1 - d / 170), n = this.ctx.currentTime; this.set(this.rail.a.gain, g * g * 0.9, 0.2); this.set(this.rail2.a.gain, g * g * 0.03, 0.2); if (g > 0.15 && n > (this.clackT || 0)) { const L = 24.2 / Math.max(4, v); this.clackT = n + L; for (const w of [0, 0.12, L * 0.38, L * 0.38 + 0.12]) this.tone(150, 0.07, 0.10 * g * g, 'square', 90, w); } }
  spot(pan, d) { const C = this.ctx, f = C.createBiquadFilter(), p = C.createStereoPanner(); f.type = 'lowpass'; f.frequency.value = 5200 / (1 + d * 0.035); p.pan.value = clamp(pan, -0.9, 0.9); f.connect(p).connect(this.master); setTimeout(() => p.disconnect(), 3500); return f; }
  // the horns that never stop, from streets you cannot see
  far(dt, night) { if (!this.ctx) return; if ((this.farT = (this.farT || 0) - dt) > 0) return; this.farT = (0.12 + Math.random() * 0.75) * (1 + night * 1.6); this.honkFar(); }
  honkFar() { const f = [545, 610, 440, 470, 400, 255, 760, 420][Math.random() * 8 | 0] * (0.97 + Math.random() * 0.06), n = 1 + (Math.random() * 3 | 0), L = Math.random() < 0.25 ? 0.6 : 0.13, g = 0.006 + Math.random() * 0.014, out = this.spot(Math.random() * 1.8 - 0.9, 110); for (let i = 0; i < n; i++) { this.tone(f, L, g, 'sawtooth', f, i * (L + 0.06), out); this.tone(f * 1.26, L, g * 0.6, 'square', f * 1.26, i * (L + 0.06), out); } }
  frame(s) { // s: { veh, speed, thr, slip, horn, sirens, night, talk }
    if (!this.ctx) return;
    const v = s.veh, e = this.eng, n = this.ctx.currentTime, r = Math.abs(s.speed);
    const spyder = v?.type === 'temerario' && v.hp > 0;
    if (spyder) {
      this.v8 ??= new TemerarioSound(this);
      this.v8.update(v);
    } else if (this.v8) {
      this.v8.stop();
      this.v8 = null;
    }
    if (v && !spyder && v.hp > 0 && !v.T.ev) {
      const gears = ['bus', 'truck', 'crane', 'carrier'].includes(v.type) ? [4, 9, 15, 24] : [6, 12, 20, 29, 60];
      let g = 0;
      while (g < gears.length - 1 && r > gears[g]) g++;
      const lo = g ? gears[g - 1] : 0, rpm = 0.28 + 0.72 * clamp((r - lo * 0.55) / (gears[g] - lo * 0.55));
      const f = 34 * v.T.eng * (0.8 + rpm * 2.3);
      for (const [o, m] of e.o) o.frequency.setTargetAtTime(f * m, n, 0.05);
      e.f.frequency.setTargetAtTime(260 + rpm * 900 + Math.abs(s.thr) * 700, n, 0.05);
      this.set(e.g.gain, 0.055 + Math.abs(s.thr) * 0.07 + rpm * 0.03);
    } else this.set(e.g.gain, 0);
    if (v?.T.ev) {
      this.ev.a.frequency.setTargetAtTime(260 + r * 92, n, 0.06);
      this.ev.b.frequency.setTargetAtTime(131 + r * 46.4, n, 0.06);
    }
    this.set(this.ev.g.gain, v?.T.ev && v.hp > 0 ? clamp(r / 5) * (0.0022 + Math.abs(s.thr) * 0.0055) : 0);
    this.set(this.skid.a.gain, v && r > 2 ? clamp((s.slip - 2.4) / 7) * 0.32 : 0);
    this.set(this.road.a.gain, v ? clamp(r / 30) * 0.5 : 0);
    this.set(this.wind.a.gain, v ? clamp(r / 42) * 0.12 : 0);
    // a big single: every firing stroke is its own soft thud
    if (v && v.T.thump && v.hp > 0) { const r = Math.abs(s.speed), g = [7, 13, 20, 27, 60].find(q => r < q), hz = 7.5 + 13 * clamp(r / g) + Math.abs(s.thr) * 2.5; if (!(this.thT > n - 0.2)) this.thT = n + 0.02; while (this.thT < n + 0.09) { const w = this.thT - n, k = 0.8 + Math.random() * 0.4; this.tone(74, 0.075, 0.30 * k, 'sine', 40, w); this.tone(148, 0.045, 0.10 * k * (0.6 + Math.abs(s.thr)), 'triangle', 84, w); this.thT += (0.94 + Math.random() * 0.12) / hz; } }
    if (v) { const f = { auto: 620, bike: 560, activa: 600, ola: 640, bus: 250, truck: 320, crane: 270, carrier: 215 }[v.type] || 430; this.hornN.a.frequency.value = f; this.hornN.b.frequency.value = f * 1.26; } this.set(this.hornN.g.gain, v && s.horn ? 0.16 : 0, 0.012); this.sir.update(s.sirens || []); this.set(this.hum.a.gain, lerp(0.24, 0.12, s.night)); this.radio(v ? 1 : 0);
  }
  radio(on) { // three little stations: tabla groove, film-song strings, late-night drone
    if (!this.station || !on) { this.set(this.rad.gain, 0, 0.1); this.next = 0; return; } this.set(this.rad.gain, 0.5, 0.2); const C = this.ctx, st = this.station, bpm = [0, 104, 126, 78][st], S = 60 / bpm / 4; if (!this.next || this.next < C.currentTime - 0.3) this.next = C.currentTime + 0.05;
    while (this.next < C.currentTime + 0.18) { const i = this.step++, w = this.next - C.currentTime, scale = [[], [0, 2, 4, 7, 9, 12, 14], [0, 1, 4, 5, 7, 8, 11, 12], [0, 3, 5, 7, 10, 12]][st], root = [0, 196, 220, 146.8][st], T = this.tone.bind(this), hz = k => root * Math.pow(2, k / 12), b = i % 16;
      const tab = (lo) => lo ? T(118, 0.3, 0.30, 'sine', 74, w, this.rad) : T(410, 0.09, 0.14, 'triangle', 330, w, this.rad); if ([0, 6, 10].includes(b)) tab(1); if ([2, 3, 5, 8, 11, 12, 14, 15].includes(b) && Math.random() < 0.82) tab(0);
      if (b === 0 || b === 8) T(hz(-12), S * 7, 0.12, 'triangle', hz(-12), w, this.rad); const bar = (i / 16 | 0) % 8; this.mel ??= 3; if (i % (st === 3 ? 4 : 2) === 0 && Math.random() < (st === 2 ? 0.78 : 0.6)) { this.mel = clamp(this.mel + ((Math.random() * 5 | 0) - 2), 0, scale.length - 1); if (b === 0) this.mel = bar % 2 ? 3 : 0; const f = hz(scale[this.mel] + (st === 2 ? 12 : 0)); T(f, S * (st === 3 ? 6 : 2.6), 0.10, st === 1 ? 'sawtooth' : 'triangle', f * (Math.random() < 0.15 ? 1.06 : 1), w, this.rad); if (st === 2) T(f * 1.005, S * 2.4, 0.05, 'sawtooth', f, w, this.rad); } this.next += S; }
  }
  nextStation() { this.station = (this.station + 1) % 4; this.tick(); return ['Radio off', 'Dilli Dhol 104.8', 'Purani Yaadein 98.1', 'Raat Baaki 91.3'][this.station]; }
}
