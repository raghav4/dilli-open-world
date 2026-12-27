// What is left on the ground when somebody goes down: blood that spreads slowly from under them, and the money they
// had on them. Nobody can be hurt at a place of worship or a memorial, so neither is ever seen there.
import * as THREE from 'three';
import { city } from '../world/shared.js';

const POOLS = 48, CASH = 40, TAU = Math.PI * 2, R = Math.random;

// When the blood reaches each spot, from 0 at the wound to 1 for never: a rough round pool with two or three thin
// streams that run ahead of it. Four of them on one sheet.
function flow() {
  const N = 256, S = N * 2, d = new Uint8Array(S * S * 4);
  for (let v = 0; v < 4; v++) {
    const wob = Array.from({ length: 5 }, (_, i) => [i + 2, 0.13 / (i * 0.5 + 1), v * 2.1 + i * 1.7]), runs = [[0, 0.95, 0.075], [2.2 + v * 0.7, 0.62, 0.06], ...(v % 2 ? [[4.4 - v * 0.3, 0.5, 0.05]] : [])];
    const F = new Float32Array(N * N).fill(1); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = Math.hypot(x, y), a = Math.atan2(x, y); let e = 0; for (const [n, k, o] of wob) e += Math.sin(a * n + o) * k; F[j * N + i] = r / (0.62 * (1 + e)); }
    for (const [a, len, w] of runs) for (let k = 0; k <= 160; k++) { const u = k / 160, b = a + Math.sin(u * 5 + v) * 0.16 * u, cx = Math.sin(b) * len * u, cy = Math.cos(b) * len * u, q = w * (1 - u * 0.45) * (1 + 0.18 * Math.sin(u * 21 + v)); for (let j = Math.max(0, ((cy - q + 1) / 2 * N | 0) - 1), J = Math.min(N - 1, ((cy + q + 1) / 2 * N | 0) + 1); j <= J; j++) for (let i = Math.max(0, ((cx - q + 1) / 2 * N | 0) - 1), I = Math.min(N - 1, ((cx + q + 1) / 2 * N | 0) + 1); i <= I; i++) { const D = Math.hypot((i + 0.5) / N * 2 - 1 - cx, (j + 0.5) / N * 2 - 1 - cy) / q; if (D < 1) F[j * N + i] = Math.min(F[j * N + i], 0.22 + u * 0.62 + D * D * 0.14); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = ((j + (v >> 1) * N) * S + i + (v & 1) * N) * 4, edge = Math.min(i, j, N - 1 - i, N - 1 - j) < 3; d[o] = edge ? 255 : Math.min(255, F[j * N + i] * 255); d[o + 1] = d[o + 2] = 0; d[o + 3] = 255; }
  }
  const t = new THREE.DataTexture(d, S, S); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// a made-up note: the value and a border, and nobody's face, because it lies in the dirt
function note() { const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d'); g.fillStyle = '#a9b39d'; g.fillRect(0, 0, 256, 112); g.fillStyle = '#7f927a'; g.fillRect(0, 0, 54, 112); g.fillRect(226, 0, 30, 112); g.strokeStyle = '#4e6150'; g.lineWidth = 6; g.strokeRect(5, 5, 246, 102); g.strokeStyle = 'rgba(60,85,66,.35)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(140, 56, 12 + i * 7, 0, 7); g.stroke(); } g.fillStyle = '#2d4435'; g.font = '800 58px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₹500', 140, 59); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function wad() { // a bundle and a few loose ones round it
  const L = [new THREE.BoxGeometry(0.156, 0.03, 0.068).translate(0, 0.022, 0)]; for (const [x, z, a, y, t] of [[0.09, 0.05, 0.5, 0.006, 0.05], [-0.10, 0.03, -0.7, 0.008, -0.06], [0.02, -0.08, 0.2, 0.007, 0.04], [-0.05, 0.10, 1.3, 0.010, 0.07]]) L.push(new THREE.PlaneGeometry(0.156, 0.068).rotateX(-Math.PI / 2 + t).rotateY(a).translate(x, y, z));
  const g = new THREE.BufferGeometry(), A = { position: [], normal: [], uv: [] }; for (const q of L) { const u = q.toNonIndexed(); for (const k in A) A[k].push(...u.attributes[k].array); } for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], n)); return g;
}

export class Aftermath {
  constructor(G, scene) {
    this.G = G; this.pools = []; this.cash = []; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3(); this.Y = new THREE.Vector3(0, 1, 0);
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.aB = new THREE.InstancedBufferAttribute(new Float32Array(POOLS * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aB', this.aB); // aB: how far it has run, how strong, which of the four, how dry
    this.blood = new THREE.InstancedMesh(g, city(new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, metalness: 0.88, /* the light it throws back is red too, or it looks pink in the sun */ polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { uniforms: { tB: { value: flow() } }, vPars: 'attribute vec4 aB; varying vec4 vB; varying vec2 vQ;', vPos: 'vB=aB; vQ=(uv+vec2(mod(aB.z,2.),floor(aB.z*.5)))*.5;', fPars: 'varying vec4 vB; varying vec2 vQ; uniform sampler2D tB;',
      fColor: 'float fB=texture2D(tB,vQ).r, aE=1.-smoothstep(vB.x-.035,vB.x,fB); if(aE<.01) discard; float rB=smoothstep(vB.x-.20,vB.x,fB); diffuseColor=vec4(mix(vec3(.085,.0026,.0022),vec3(.115,.0042,.0034),rB)*mix(1.,.55,vB.w),aE*vB.y*mix(.97,.86,rB));', fRough: 'roughnessFactor=mix(mix(.56,.64,rB),.78,vB.w);' }), POOLS); this.blood.receiveShadow = true;
    this.notes = new THREE.InstancedMesh(wad(), city(new THREE.MeshStandardMaterial({ map: note(), roughness: 0.8, side: THREE.DoubleSide }), { fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*(.30+.22*sin(uTime*4.2))*mix(.9,.35,uNight);' }), CASH); this.notes.castShadow = true;
    for (const m of [this.blood, this.notes]) { m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); } this.blood.renderOrder = 3;
  }
  clear() { this.pools.length = this.cash.length = 0; }
  // most: 1 for the dead, less for somebody who will get up again
  bleed(x, z, y, most) {
    const W = this.G.world, g = W.groundY(x, z, y + 0.2); if (y > g + 0.6 || W.holy.peace(x, z)) return; let h = R() * TAU, best = -1, size = 1.1; const flat = a => { let d = 0.15; while (d < 1.1 && Math.abs(W.groundY(x + Math.sin(a) * d, z + Math.cos(a) * d, y + 0.2) - g) < 0.02 && W.buildSD(x + Math.sin(a) * d, z + Math.cos(a) * d) > 0) d += 0.12; return Math.min(d, 1.1); }; // it stops at a kerb and a wall, and runs where there is room
    let room = 1.1; for (let i = 0; i < 12; i++) { const a = h + i / 12 * TAU, d = flat(a); room = Math.min(room, d); if (d > best) { best = d; this._h = a; } } size = Math.max(0.42, Math.min(1.1, room / 0.62)); if (this.pools.length >= POOLS) this.pools.shift(); this.pools.push({ x, z, y: g + 0.012, h: this._h, size: size * (0.9 + R() * 0.2), t: 0, most, v: R() * 4 | 0 });
  }
  drop(x, z, y, sum) { const p = { x: x + (R() - 0.5) * 0.9, z: z + (R() - 0.5) * 0.9 }; this.G.world.collide(p, 0.3, y); if (this.cash.length >= CASH) this.cash.shift(); this.cash.push({ x: p.x, z: p.z, y: this.G.world.groundY(p.x, p.z, y + 0.2), h: R() * TAU, sum, t: 0 }); }
  spurt(p, n) { for (let i = 0; i < n; i++) this.G.fx.emit(p.x, p.y + 0.5 + R() * 0.6, p.z, p.vx * 0.3 + (R() - 0.5) * 2.4, 0.4 + R() * 1.8, p.vz * 0.3 + (R() - 0.5) * 2.4, 0.35 + R() * 0.3, 0.035, 0.05, [0.22, 0.012, 0.010], 0.85, 9); }
  update(dt) {
    const G = this.G, P = G.player; for (const p of G.peds.list) {
      if (p.st !== 'fall' && p.st !== 'down') { p.bled = 0; continue; } if (p.story) continue; const dead = p.hp <= 0; if (!dead && !p.sore) continue; if (!p.bled) { p.bled = 1; this.spurt(p, 7); }
      if (p.st !== 'down') continue; const s = 1.2 * (p.scale || 1), x = p.x - Math.sin(p.h) * s, z = p.z - Math.cos(p.h) * s; if (p.bled < 2) { p.bled = 2; this.bleed(x, z, p.y, dead ? 1 : 0.42); } if (dead && !p.paid) { p.paid = true; this.drop(p.x + Math.cos(p.h) * 0.9, p.z - Math.sin(p.h) * 0.9, p.y, 4000 + Math.floor(R() ** 1.6 * 41) * 100); }
    }
    if (P.hp > 0) this.mine = false; else if (!this.mine && P.st === 'fall' && P.t > 1.1) { this.mine = true; this.bleed(P.x - Math.sin(P.h) * 1.2, P.z - Math.cos(P.h) * 1.2, P.y, 1); }
    this.pools = this.pools.filter(q => (q.t += dt) < 100 && Math.hypot(q.x - P.x, q.z - P.z) < 150); this.pools.forEach((q, i) => { this.M.compose(this.P.set(q.x, q.y, q.z), this.Q.setFromAxisAngle(this.Y, q.h), this.S.set(q.size, 1, q.size)); this.blood.setMatrixAt(i, this.M); this.aB.setXYZW(i, 0.05 + 0.90 * q.most * (1 - Math.exp(-q.t / 6.5)), Math.min(1, (100 - q.t) / 12), q.v, Math.min(1, Math.max(0, (q.t - 30) / 50))); }); this.put(this.blood, this.pools.length); this.aB.needsUpdate = true;
    this.cash = this.cash.filter(q => { q.t += dt; if (P.st === 'foot' && P.hp > 0 && q.t > 0.4 && Math.hypot(q.x - P.x, q.z - P.z) < 1.25 && Math.abs(q.y - P.y) < 1.4) { P.money += q.sum; G.hud.message(`+₹${q.sum.toLocaleString('en-IN')}`, 2); G.audio.coin(); return false; } return q.t < 120; }); this.cash.forEach((q, i) => { const k = q.t > 110 && Math.floor(q.t * 5) % 2 ? 0.001 : 1.9 * Math.min(1, q.t * 5); this.M.compose(this.P.set(q.x, q.y + 0.01, q.z), this.Q.setFromAxisAngle(this.Y, q.h), this.S.set(k, k, k)); this.notes.setMatrixAt(i, this.M); if (Math.hypot(q.x - P.x, q.z - P.z) < 90) G.marks.push({ x: q.x, z: q.z, c: '#7be495', r: 5 }); }); this.put(this.notes, this.cash.length);
  }
  put(m, n) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; }
}
