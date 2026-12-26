// Police cameras on poles. They stand at the signals, round the two circles of Connaught Place, at petrol pumps and
// outside government buildings; back lanes and most side streets have none. A camera that recognises you tells the
// police where you are for as long as you stay in its view, and it is a witness to what you do in front of it.
// Knock the pole and it goes blind until somebody repairs it.
import * as THREE from 'three';
import { Kit, kitMaterial, instanced } from '../core/kit.js';
import { city } from './shared.js';
import { local } from './breakables.js';

export const VIEW = 46; // metres a camera can recognise somebody from
const EYE = 5.35, GAP = 118; // how high it hangs, and how far apart they stand at least

function pole() {
  const k = new Kit(), g = { color: '#8d9396', rough: 0.42, metal: 0.6 }, w = { color: '#e4e6e4', rough: 0.35 }, d = { color: '#17191b', rough: 0.25 };
  k.cyl(0.062, 0.095, 5.6, { ...g, at: [0, 2.8, 0] }, 8).box(0.36, 0.03, 0.36, { ...g, at: [0, 0.015, 0] }).cyl(0.028, 0.028, 1.3, { ...g, at: [0, 5.48, 0], rot: [0, 0, Math.PI / 2] }, 6).box(0.34, 0.5, 0.2, { color: '#b9beba', rough: 0.5, at: [0, 1.75, -0.15] }).box(0.3, 0.02, 0.16, { ...d, at: [0, 2.01, -0.15] });
  for (const s of [-1, 1]) { const mat = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.3, s * 0.62, 0, 'YXZ')).setPosition(s * 0.56, 5.3, 0.02); // a white bullet camera with a sun hood, looking down the road
    k.box(0.13, 0.12, 0.36, { ...w, at: [0, 0, 0.05], mat }).box(0.17, 0.02, 0.46, { ...w, at: [0, 0.075, 0.09], mat }).cyl(0.048, 0.048, 0.03, { ...d, at: [0, 0, 0.24], rot: [Math.PI / 2, 0, 0], mat }, 12).cyl(0.018, 0.018, 0.2, { ...g, at: [0, 0.12, -0.03], mat }, 6); }
  k.cyl(0.11, 0.11, 0.11, { ...w, at: [0, 5.36, 0.16] }, 14).add(new THREE.SphereGeometry(0.1, 14, 8, 0, 6.2832, Math.PI / 2, Math.PI / 2), { ...d, at: [0, 5.305, 0.16] }).box(0.05, 0.05, 0.2, { ...g, at: [0, 5.42, 0.08] }); // the dome that turns to follow you
  return k;
}
function board() { // small blue notice at head height
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#0d3b86'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(9, 9, 238, 302); g.fillStyle = '#fff'; g.fillRect(66, 52, 104, 48); g.beginPath(); g.moveTo(170, 66); g.lineTo(200, 50); g.lineTo(200, 102); g.lineTo(170, 86); g.fill(); g.fillRect(84, 100, 12, 30); g.fillRect(60, 126, 60, 10); g.textAlign = 'center'; g.font = '800 42px Helvetica,Arial'; g.fillText('CCTV', 128, 190); g.font = '700 27px "Kohinoor Devanagari","Nirmala UI",sans-serif'; g.fillText('आप कैमरे की', 128, 236); g.fillText('नज़र में हैं', 128, 274);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Cctv {
  constructor(world, scene, breaks) {
    this.world = world; this.t = 0; this.eye = null; const L = this.list = [], W = world;
    const tidy = (x, z) => { // a clear bit of pavement near by, for the foot of the pole
      const p = {}; for (let d = 3; d < 27; d += 2) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832 + d, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, sd = W.roadSD(X, Z); if (sd < 0.55 || sd > 1.9 || W.buildSD(X, Z) < 1.3 || W.holy.peace(X, Z) || W.gov.within(X, Z, 0.6)) continue; p.x = X; p.z = Z; if (W.collide(p, 0.75, 0.2) || W.fuel?.some(f => Math.hypot(f.x - X, f.z - Z) < 9)) continue; return [X, Z]; } return null; };
    const want = (x, z, gap = GAP) => { if (L.some(c => Math.hypot(c.x - x, c.z - z) < gap)) return; const q = tidy(x, z); if (!q || L.some(c => Math.hypot(c.x - q[0], c.z - q[1]) < gap)) return; L.push({ x: q[0], z: q[1], h: Math.atan2(x - q[0], z - q[1]), on: true, hot: 0 }); };
    for (let i = 0; i < 6; i++) want(Math.sin(i * 1.0472 + 0.5) * 128, Math.cos(i * 1.0472 + 0.5) * 128); // Inner Circle
    for (const s of W.signals) want(s[0], s[1]);
    for (const q of W.gov.gates) if (q.on && !q.i) want(q.x, q.z, 95);
    for (const f of W.fuel || []) want(f.x, f.z);
    for (const r of W.roads) if (/^(trunk|primary|secondary|tertiary)$/.test(r.h) && r.w > 6) { const n = r.p.length; want(r.p[0], r.p[1], 125); want(r.p[n - 2], r.p[n - 1], 125); } // the big roads, where they meet others
    const at = c => [c.x, 0.15, c.z, c.h], kit = kitMaterial(), P = instanced(pole().geo(), kit, L, at); scene.add(P);
    const face = new THREE.PlaneGeometry(0.42, 0.525); face.translate(0, 2.55, 0.1); const S = instanced(face, city(new THREE.MeshStandardMaterial({ map: board(), roughness: 0.45, side: THREE.DoubleSide }), { fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.03,.35,uNight);' }), L, at, { shadow: false }); scene.add(S);
    const led = this.led = instanced(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial(), L, c => { const s = Math.sin(c.h), q = Math.cos(c.h); return [c.x + s * 0.28, 0.15 + 5.34, c.z + q * 0.28, c.h]; }, { shadow: false }); this.col = new THREE.Color(); L.forEach((_, i) => led.setColorAt(i, this.col.setRGB(0.5, 0.02, 0.02))); scene.add(led);
    L.forEach((c, i) => { c.i = i; c.b = breaks.add('cctv', c.x, 0.15, c.z, c.h, [{ mesh: P, i }, { mesh: S, i }, { mesh: led, i, local: local(0, 5.34, 0.28) }], { post: W.addPost(c.x, c.z, 0.13, 5.6), onLight: on => { c.on = on; this.paint(c); } }); });
  }
  paint(c) { const k = !c.on ? 0 : c.hot > 0 ? (this.t % 0.3 < 0.15 ? 6 : 0.6) : this.t % 2.4 < 0.2 ? 1.6 : 0.35; if (c.k === k) return; c.k = k; this.led.setColorAt(c.i, this.col.setRGB(k, k * 0.05, k * 0.04)); this.led.instanceColor.needsUpdate = true; }
  // the camera that can make out somebody at (x, z) from within r metres, if there is one
  sight(x, z, r = VIEW, y = 1.2) { let best = null, bd = Math.min(r, VIEW); for (const c of this.list) { if (!c.on) continue; const d = Math.hypot(c.x - x, c.z - z); if (d < bd && (d < 2 || this.world.ray(c.x, c.z, (x - c.x) / d, (z - c.z) / d, d, EYE, (y - EYE) / d) >= d - 0.6)) { bd = d; best = c; } } return best; }
  near(x, z, r) { return this.list.filter(c => c.on && Math.hypot(c.x - x, c.z - z) < r); }
  update(dt, P) { this.t += dt; for (const c of this.list) { if (c.hot > 0) c.hot -= dt; if (Math.abs(c.x - P.x) < 130 && Math.abs(c.z - P.z) < 130) this.paint(c); } }
}
