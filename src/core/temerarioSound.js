// Flat-plane V8. Run the oscillators at one full four-stroke cycle (two
// revolutions). The eighth partial gives four firing pulses per revolution.
// The quieter, uneven sidebands keep the banks audible below the exhaust note.
import { clamp, damp, smooth } from './util.js';

// Approximate road speeds at redline (m/s), not claimed production ratios.
const limits = [21, 32, 44, 57, 69, 81, 90, 97];
export class TemerarioSound {
  constructor(audio) {
    this.audio = audio;
    const c = audio.ctx;
    this.start = this.last = c.currentTime;
    this.gear = this.boost = this.load = 0;
    this.rpm = 820;
    this.sources = [];
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.out.connect(audio.master);
    const filter = (type, freq, q, dest) => {
      const f = c.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      f.connect(dest);
      return f;
    };
    const source = (node, level, dest) => {
      const gain = c.createGain();
      gain.gain.value = level;
      node.connect(gain).connect(dest);
      this.sources.push(node);
      node.start();
      return gain.gain;
    };
    const noise = (dest, level) => {
      const n = c.createBufferSource();
      n.buffer = audio.noise;
      n.loop = true;
      return source(n, level, dest);
    };
    const bank = (partials, dest, level) => {
      const a = new Float32Array(65), b = new Float32Array(65);
      for (const [order, amplitude] of partials) {
        // Shorter pressure pulses contribute the raspy high harmonics.
        for (let i = 1; i * order < a.length; i++) {
          const j = i * order, k = amplitude / i ** 1.18;
          a[j] += k * Math.cos(i * 0.81);
          b[j] += k * Math.sin(i * 0.81);
        }
      }
      const osc = c.createOscillator();
      osc.setPeriodicWave(c.createPeriodicWave(a, b));
      osc.frequency.value = this.rpm / 120;
      const volume = source(osc, level, dest);
      return { pitch: osc.frequency, volume };
    };
    const pipe = filter('peaking', 162, 1.2, this.out);
    pipe.gain.value = 4;
    this.exhaust = filter('lowpass', 580, 0.75, pipe);
    this.body = bank([[1, 0.09], [2, 0.18], [3, 0.11], [4, 0.51], [6, 0.13], [8, 1], [12, 0.22]], this.exhaust, 0.78);
    this.inlet = filter('bandpass', 1100, 0.7, this.out);
    this.intake = bank([[4, 0.33], [7, 0.18], [8, 1], [9, 0.15], [16, 0.48], [24, 0.22]], this.inlet, 0);
    // Slight cycle scatter, plus pressure noise gated by the firing pulses.
    const jitter = filter('lowpass', 54, 0.7, this.body.pitch);
    jitter.connect(this.intake.pitch);
    noise(jitter, 3.5);
    const rush = c.createGain();
    rush.connect(this.inlet);
    noise(rush, 0.32);
    rush.gain.value = 0.16;
    const gate = c.createOscillator();
    this.pulses = gate.frequency;
    source(gate, 0.13, rush.gain);
    this.turbo = filter('bandpass', 2700, 3.2, this.out);
    this.hiss = noise(this.turbo, 0);
    this.whistle = c.createOscillator();
    this.spool = source(this.whistle, 0, this.out);
    audio.burst({ t: 0.24, f: 340, to: 92, g: 0.29, Q: 0.56 });
  }
  update(v) {
    const a = this.audio, now = a.ctx.currentTime;
    const dt = clamp(now - this.last, 0, 0.1), age = now - this.start;
    this.last = now;
    const f = v.fwd, speed = Math.abs(f), reverse = f < -0.5 || v.rev;
    const load = v.brake && !v.hand ? 0 : clamp(reverse ? -v.thr : v.thr);
    const old = this.gear;
    // Overlap the shift points so the gearbox doesn't hunt whilst coasting.
    while (this.gear < 7 && speed > limits[this.gear] * 0.993) this.gear++;
    while (this.gear > 0 && speed < limits[this.gear - 1] * 0.69) this.gear--;
    if (this.gear !== old) {
      this.shift = now;
      this.up = this.gear > old;
      if (this.up && load > 0.3) {
        a.burst({ f: 490, to: 106, g: 0.27, t: 0.115, Q: 0.75 });
        a.tone(129, 0.105, 0.115, 'sine', 54);
      }
    }
    const elapsed = now - (this.shift ?? -1);
    const cut = this.up && elapsed < 0.088, blip = !this.up && elapsed < 0.118;
    const idle = 982 + Math.sin(now * 15) * 16 + Math.sin(now * 27) * 11;
    const startup = 1840 * smooth(0, 0.115, age) * smooth(0.87, 0.125, age);
    const shaft = 10000 * speed / (reverse ? 26 : limits[this.gear]);
    const launch = load * (v.freeRev ? 9000 : reverse ? 500 : 2150);
    const target = Math.max(idle + startup, idle + launch, shaft + (blip ? 440 : 0));
    this.rpm = damp(this.rpm, Math.min(10000, target), cut ? 30 : v.freeRev ? 3.4 : 12, dt);
    const r = this.rpm / 10000, boost = load * smooth(0.19, 0.71, r);
    if (this.load > 0.5 && load < 0.1 && this.boost > 0.25) {
      a.burst({ t: 0.29, f: 4200, to: 1160, g: this.boost * 0.123, Q: 1.7 });
      a.tone(142, 0.105, 0.07 * this.boost, 'triangle', 63, 0.073);
    }
    this.load = load;
    this.boost = damp(this.boost, boost, load ? 5.6 : 3.4, dt);
    const bite = cut ? 0.1 : blip ? 0.94 : Math.max(load, startup / 2050);
    const limit = r > 0.988 && Math.sin(now * 81) > 0;
    a.set(this.body.pitch, this.rpm / 120, 0.013);
    a.set(this.intake.pitch, this.rpm / 120, 0.013);
    a.set(this.pulses, this.rpm / 15, 0.013);
    a.set(this.exhaust.frequency, 391 + r * 2200 + bite * 1700, 0.037);
    a.set(this.inlet.frequency, 516 + r * 1770, 0.038);
    a.set(this.intake.volume, 0.05 + 0.72 * bite * r, 0.021);
    a.set(this.turbo.frequency, 1750 + this.boost * 3500);
    a.set(this.hiss, 0.14 * this.boost);
    a.set(this.whistle.frequency, 1020 + 1730 * this.boost);
    a.set(this.spool, 0.02 * this.boost);
    const gain = 0.136 + 0.138 * bite + r * 0.084;
    a.set(this.out.gain, gain * (limit || cut ? 0.37 : 1), 0.013);
  }
  stop() {
    const now = this.audio.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, now, 0.023);
    for (const node of this.sources) node.stop(now + 0.18);
    this.sources[0].onended = () => this.out.disconnect();
  }
}
