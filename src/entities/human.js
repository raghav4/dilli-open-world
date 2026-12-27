// People. Scanned-quality bodies from the Microsoft Rocketbox library (MIT licence), prepared by
// pipeline/build_people.mjs. Skeletons are posed here and the bending happens on the graphics card.
import * as THREE from 'three';
import { city, cityDepth } from '../world/shared.js';
import { clamp, lerp } from '../core/util.js';
import { makeHats, HAT_NAMES, makeArms, ARM_NAMES, GUNS } from './hats.js';

const NB = 22, ROWS = 300, SRC = ['walk', 'run', 'idle', 'phone', 'talk', 'sit'], PROC = SRC.length, TAU = Math.PI * 2, LOD = [11, 27], CAP = [26, 48, 90];
const PELVIS = 0, SPINE = [1, 2, 3], NECK = 4, HEAD = 5, ARM = [[6, 7, 8, 9], [10, 11, 12, 13]], LEG = [[14, 15, 16, 17], [18, 19, 20, 21]];
export const _c = new THREE.Color();
export const rgb = h => { _c.set(h); return [_c.r, _c.g, _c.b]; };
export const SKINS = ['#8d5a3b', '#a56b46', '#7f5033', '#b67c55', '#744830', '#c08a62', '#94603f', '#9c6544'];

// ---- loading
const f16 = (b, [o, n]) => new Int16Array(b, o, n), f32 = (b, [o, n]) => new Float32Array(b, o, n), u16 = (b, [o, n]) => new Uint16Array(b, o, n), u8 = (b, [o, n]) => new Uint8Array(b, o, n), s8 = (b, [o, n]) => new Int8Array(b, o, n);
const qmul = (o, i, a, j, b, k) => { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3]; o[i] = ax * bw + aw * bx + ay * bz - az * by; o[i + 1] = ay * bw + aw * by + az * bx - ax * bz; o[i + 2] = az * bw + aw * bz + ax * by - ay * bx; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; };
export async function loadPeople(base = 'people/') {
  const [J, bin] = await Promise.all([fetch(base + 'people.json').then(r => r.json()), fetch(base + 'people.bin').then(r => r.arrayBuffer())]), L = new THREE.TextureLoader(); const tex = (f, srgb) => L.loadAsync(base + f + '.webp').then(t => { t.anisotropy = 6; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; });
  for (const k in J.clips) for (const s of ['m', 'f']) { const c = J.clips[k][s], q = f16(bin, c.q), W = c.W = new Float32Array(c.n * NB * 4), l = new Float32Array(4); for (let f = 0; f < c.n; f++) for (let b = 0; b < NB; b++) { const i = (f * NB + b) * 4; for (let e = 0; e < 4; e++) l[e] = q[i + e] / 32767; const p = J.parent[b]; if (p < 0) W.set(l, i); else qmul(W, i, W, (f * NB + p) * 4, l, 0); } c.P = f32(bin, c.p); }
  await Promise.all(J.people.map(async p => { [p.map, p.mask, p.normal] = await Promise.all([tex(p.id, true), tex(p.id + 'm'), tex(p.id + 'n')]); }));
  return { ...J, bin };
}

// ---- drawing
const BONE = /* glsl */`uniform highp sampler2D uBones; attribute vec4 aBi,aBw; attribute float iRow;
mat4 bend(){ mat4 m=mat4(0.); int r=int(mod(iRow+.5,512.)); for(int k=0;k<4;k++){ if(aBw[k]<=0.) continue; int c=int(aBi[k]+.5)*3; vec4 a=texelFetch(uBones,ivec2(c,r),0),b=texelFetch(uBones,ivec2(c+1,r),0),d=texelFetch(uBones,ivec2(c+2,r),0); m+=aBw[k]*mat4(a.x,b.x,d.x,0.,a.y,b.y,d.y,0.,a.z,b.z,d.z,0.,a.w,b.w,d.w,1.); } return m; }`;
// Fingers have no bones of their own, so they are rolled round whatever is held. iRow carries 512 for a stick in the right hand,
// 1024 for a gun (first finger along the trigger) and 1536 for a gun in both hands. uHand: wrist, finger, palm and thumb directions, left then right
const CURL = /* glsl */`uniform vec3 uHand[8];
void curl(inout vec3 p,inout vec3 nn){ float g=floor((iRow+.5)/512.); if(g<.5) return; float l=0.,r=0.; for(int k=0;k<4;k++){ int b=int(aBi[k]+.5); if(b==9) l+=aBw[k]; else if(b==13) r+=aBw[k]; } bool R=r>.5; if(!R&&(l<.5||g<2.5)) return; int o=R?4:0; vec3 F=uHand[o+1],N=uHand[o+2],U=uHand[o+3],v=p-uHand[o]; float t=dot(v,F),n=dot(v,N),u=dot(v,U); if(t<.082||(t<.102&&n>.024)) return;
  float q=max(0.,t-.10)/.063, m=.003+.030*q*q, first=smoothstep(-.002,.002,u-mix(.033,.041,clamp((t-.09)/.05,0.,1.))), h=R?(g>1.5?mix(.029,.066,first):.029):.040, a=(t-.082)*1.08/h, d=h-(n-m), s=sin(a), c=cos(a); p=uHand[o]+F*(.082+d*s)+N*(.003+h-d*c)+U*u; float nf=dot(nn,F),nk=dot(nn,N); nn+=F*(nf*c-nk*s-nf)+N*(nf*s+nk*c-nk); }`;
const VARY = 'varying vec3 vSk; varying vec4 vTo,vBo;', LUM = 'vec3(.2126,.7152,.0722)';
export class Crowd {
  constructor(scene, data) {
    this.d = data; this.bones = new Float32Array(NB * 3 * ROWS * 4); this.tex = new THREE.DataTexture(this.bones, NB * 3, ROWS, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.rows = 0; this.eye = new THREE.Vector3(); this.k = 1; /* how far fine detail reaches; set by the graphics level */ this.av = {}; this.meshes = [];
    const ub = { uBones: { value: this.tex } }, depth = cityDepth({ uniforms: ub, vPars: BONE, vPos: 'transformed=(bend()*vec4(position,1.)).xyz;' });
    for (const p of data.people) {
      const hand = Array.from({ length: 8 }, () => new THREE.Vector3()), o = { uniforms: { ...ub, uHand: { value: hand }, uMask: { value: p.mask }, uAvS: { value: new THREE.Vector3(...p.tint.skin).max(new THREE.Vector3(.05, .03, .02)) }, uAvC: { value: new THREE.Vector2(Math.max(.012, p.tint.top), Math.max(.012, p.tint.bot)) } }, vPars: BONE + CURL + 'attribute vec3 iSkin; attribute vec4 iTop,iBot;' + VARY, vNormal: 'mat4 sk=bend(); vec3 hp=position; curl(hp,objectNormal); objectNormal=mat3(sk)*objectNormal;', vPos: 'transformed=(sk*vec4(hp,1.)).xyz; vSk=iSkin; vTo=iTop; vBo=iBot;',
        fPars: VARY + 'uniform sampler2D uMask; uniform vec3 uAvS; uniform vec2 uAvC; vec3 mk; float hr;', fColor: `mk=texture2D(uMask,vMapUv).rgb; { vec3 c=diffuseColor.rgb; c*=mix(vec3(1.),vSk/uAvS,mk.r*.92); float l=dot(c,${LUM}); hr=(1.-mk.r)*(vMapUv.x>.8?1.:vMapUv.x>.4?1.-smoothstep(.035,.10,l):0.); c=mix(c,vTo.rgb*min(l/uAvC.x,2.4),mk.g*vTo.a); c=mix(c,vBo.rgb*min(l/uAvC.y,2.4),mk.b*vBo.a); c=mix(c,vec3(.007,.0055,.005)+c*mix(1.5,.45,smoothstep(.02,.12,l)),hr); diffuseColor.rgb=c; }`, fNormal: 'normal=normalize(mix(normal,nonPerturbedNormal,hr*.35)); { vec3 vd=normalize(vViewPosition); float nv=dot(normal,vd); if(hr>.5){ if(nv<0.){ normal=-normal; nv=-nv; } normal=normalize(normal+vd*max(0.,.30-nv)); } } /* strips of hair seen from behind must not face away, or they shine white */',
        fRough: 'roughnessFactor=mix(mix(.80,.90,max(mk.g,mk.b)),.52,mk.r); roughnessFactor=mix(roughnessFactor,.68,hr);', fEmis: `{ float e=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.); totalEmissiveRadiance+=diffuseColor.rgb*(uLampCol*.012*uNight+mk.r*vec3(.05,.012,.004)*e*uSunCol*(1.-uNight)*.5); }` };
      const mat = city(new THREE.MeshStandardMaterial({ map: p.map, normalMap: p.normal, normalScale: new THREE.Vector2(.9, .9), side: THREE.DoubleSide, alphaTest: .4, alphaToCoverage: true }), o), share = {}, qp = new THREE.InterleavedBuffer(f16(data.bin, p.pos), 4);
      share.position = new THREE.BufferAttribute(Float32Array.from({ length: p.n * 3 }, (_, i) => qp.array[(i / 3 | 0) * 4 + i % 3] / 16000), 3); share.normal = new THREE.BufferAttribute(s8(data.bin, p.nor), 4, true); share.uv = new THREE.BufferAttribute(u16(data.bin, p.uv), 2, true); share.aBi = new THREE.BufferAttribute(u8(data.bin, p.bi), 4); share.aBw = new THREE.BufferAttribute(u8(data.bin, p.bw), 4, true);
      const A = this.av[p.id] = { ...p, lods: [] }; A.rest = new Float32Array(p.bone.flatMap(b => b.slice(0, 3))); A.inv = new Float32Array(p.bone.flatMap(b => [-b[3], -b[4], -b[5], b[6]])); A.off = new Float32Array(NB * 3); const q = new THREE.Quaternion(), v = new THREE.Vector3(); for (let b = 1; b < NB; b++) { const a = p.bone[data.parent[b]]; v.set(p.bone[b][0] - a[0], p.bone[b][1] - a[1], p.bone[b][2] - a[2]).applyQuaternion(q.set(-a[3], -a[4], -a[5], a[6])); A.off.set([v.x, v.y, v.z], b * 3); }
      A.hand = hand; for (const s of [0, 1]) { const b = ARM[s][3], r = p.bone[b]; q.set(r[3], r[4], r[5], r[6]).multiply(new THREE.Quaternion().fromArray(data.clips.idle[p.sex].W, b * 4).conjugate()); hand[s * 4].set(r[0], r[1], r[2]); hand[s * 4 + 1].set(0, -1, 0).applyQuaternion(q); hand[s * 4 + 2].set(s ? 1 : -1, 0, 0).applyQuaternion(q); hand[s * 4 + 3].set(0, 0, 1).applyQuaternion(q); }
      p.lod.forEach((ix, k) => { const g = new THREE.BufferGeometry(); for (const n in share) g.setAttribute(n, share[n]); g.setIndex(new THREE.BufferAttribute(u16(data.bin, ix), 1)); const cap = CAP[k], at = {}; for (const [n, s] of [['iRow', 1], ['iSkin', 3], ['iTop', 4], ['iBot', 4]]) { at[n] = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, at[n]); } const m = new THREE.InstancedMesh(g, mat, cap); m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); const e = { m, at, n: 0, cap }; A.lods.push(e); this.meshes.push(e); });
    }
    this.hats = makeHats(scene); this.arms = makeArms(scene); this.M = new THREE.Matrix4(); this.H = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.P = new THREE.Vector3(); this.S = new THREE.Vector3(); this.R = new Float32Array(NB * 4); this.X = new Float32Array(NB * 3);
  }
  begin(cam) { this.rows = 0; for (const e of this.meshes) e.n = 0; for (const n of HAT_NAMES) this.hats[n].n = 0; for (const n of ARM_NAMES) this.arms[n].n = 0; if (cam) this.eye.copy(cam.position); }
  // h: { av, x,y,z,h, tilt, roll, scale, pose, skin:[r,g,b], top/bot:[r,g,b,strength], hat, hatCol, arm: what is in the right hand }
  draw(h) {
    const A = this.av[h.av] || this.av.m08; if (this.rows >= ROWS) return; const d = Math.hypot(h.x - this.eye.x, h.y + 1 - this.eye.y, h.z - this.eye.z) / (this.zoom || 1); let k = h.isPlayer || d < LOD[0] * this.k ? 0 : d < LOD[1] * this.k ? 1 : 2; while (k < 2 && A.lods[k].n >= CAP[k]) k++; const e = A.lods[k]; if (e.n >= e.cap) return;
    const row = this.rows++, i = e.n++; this.pose(A, h.pose, row, h.hold, h.scale || 1); this.E.set(h.tilt || 0, h.h, h.roll || 0); const s = h.scale || 1; this.M.compose(this.P.set(h.x, h.y, h.z), this.Q.setFromEuler(this.E), this.S.set(s, s, s)); e.m.setMatrixAt(i, this.M); e.at.iRow.array[i] = row + (h.arm ? !GUNS[h.arm] ? 512 : h.hold?.side && h.hold.only === undefined ? 1536 : 1024 : 0); e.at.iSkin.array.set(h.skin, i * 3); const t = e.at.iTop.array, b = e.at.iBot.array; for (let j = 0; j < 3; j++) { t[i * 4 + j] = h.top ? h.top[j] : 0; b[i * 4 + j] = h.bot ? h.bot[j] : 0; } t[i * 4 + 3] = h.top ? h.top[3] ?? 1 : 0; b[i * 4 + 3] = h.bot ? h.bot[3] ?? 1 : 0;
    if (h.hat && (this.k === 1 || h.isPlayer || d < 100 * this.k)) { const T = this.hats[h.hat]; if (T.n < T.cap) { const o = (row * NB * 3 + HEAD * 3) * 4, B = this.bones; this.H.set(B[o], B[o + 1], B[o + 2], B[o + 3], B[o + 4], B[o + 5], B[o + 6], B[o + 7], B[o + 8], B[o + 9], B[o + 10], B[o + 11], 0, 0, 0, 1); this.H.multiply(_m.makeTranslation(A.rest[HEAD * 3], A.rest[HEAD * 3 + 1], A.rest[HEAD * 3 + 2])); this.H.premultiply(this.M); T.m.setMatrixAt(T.n, this.H); T.m.setColorAt(T.n, _c.setRGB(...(h.hatCol || [1, 1, 1]))); T.n++; } }
    if (h.arm && !h.bare) { const T = this.arms[h.arm]; if (T.n < T.cap) { const o = (row * NB * 3 + ARM[1][3] * 3) * 4, B = this.bones, G = GUNS[h.arm];
      if (!A.grip) { const [, , , , w, F, N, U] = A.hand, at = (y, z, f, n, u) => new THREE.Matrix4().makeBasis(_u.crossVectors(y, z), y, z).setPosition(_A.copy(w).addScaledVector(F, f).addScaledVector(N, n).addScaledVector(U, u)); /* through the closed fist; a gun lies along the fingers, sights on the thumb side */ A.gun = at(F, U, .112, .031, .012); A.grip = at(_v.copy(U).multiplyScalar(.95).addScaledVector(F, .31).normalize(), _D.copy(U).multiplyScalar(.31).addScaledVector(F, -.95).normalize(), .082, .031, .016); }
      this.H.set(B[o], B[o + 1], B[o + 2], B[o + 3], B[o + 4], B[o + 5], B[o + 6], B[o + 7], B[o + 8], B[o + 9], B[o + 10], B[o + 11], 0, 0, 0, 1).multiply(G ? A.gun : A.grip).premultiply(this.M); T.m.setMatrixAt(T.n++, this.H); if (G) { const e = this.H.elements, t = h.tip ||= [0, 0, 0]; for (let j = 0; j < 3; j++) t[j] = e[12 + j] + e[4 + j] * G[0] + e[8 + j] * G[1]; } } }
  }
  // a stick lying on the ground
  prop(name, x, y, z, h, tilt = Math.PI / 2) { const T = this.arms[name]; if (T.n >= T.cap) return; this.E.set(tilt, h, 0); this.H.compose(this.P.set(x, y, z), this.Q.setFromEuler(this.E), this.S.set(1, 1, 1)); T.m.setMatrixAt(T.n++, this.H); }
  end() { this.tex.needsUpdate = true; for (const e of this.meshes) { e.m.count = e.n; e.m.visible = e.n > 0; if (e.n) { e.m.instanceMatrix.needsUpdate = true; for (const a in e.at) e.at[a].needsUpdate = true; } } for (const n of HAT_NAMES) { const T = this.hats[n]; T.m.count = T.n; T.m.visible = T.n > 0; if (T.n) { T.m.instanceMatrix.needsUpdate = true; if (T.m.instanceColor) T.m.instanceColor.needsUpdate = true; } } for (const n of ARM_NAMES) { const T = this.arms[n]; T.m.count = T.n; T.m.visible = T.n > 0; if (T.n) T.m.instanceMatrix.needsUpdate = true; } }
  // Blend the active animations into one skeleton and write it to the bone texture
  pose(A, p, row, hold, size) {
    const C = this.d.clips, R = this.R, X = this.X; R.fill(0); let px = 0, py = 0, pz = 0, tot = 0; const w = p.w;
    const add = (Q, o, k) => { for (let b = 0; b < NB; b++) { const i = b * 4, j = o + i, s = R[i] * Q[j] + R[i + 1] * Q[j + 1] + R[i + 2] * Q[j + 2] + R[i + 3] * Q[j + 3] < 0 ? -k : k; R[i] += Q[j] * s; R[i + 1] += Q[j + 1] * s; R[i + 2] += Q[j + 2] * s; R[i + 3] += Q[j + 3] * s; } };
    for (let s = 0; s < PROC; s++) { if (w[s] < .004) continue; const c = C[SRC[s]][A.sex]; let f; if (c.loop) f = ((p.ph / TAU - .25) % 1 + 1) % 1 * c.n; else { const u = (p.t / c.dur) % 2, t = (u + 2) % 2; f = (t > 1 ? 2 - t : t) * (c.n - 1); } const a = Math.floor(f) % c.n, b = c.loop ? (a + 1) % c.n : Math.min(a + 1, c.n - 1), k = f - Math.floor(f); add(c.W, a * NB * 4, w[s] * (1 - k)); add(c.W, b * NB * 4, w[s] * k); const P = c.P, u = w[s] * A.leg; px += (P[a * 3] * (1 - k) + P[b * 3] * k) * u; py += (P[a * 3 + 1] * (1 - k) + P[b * 3 + 1] * k) * u; pz += (P[a * 3 + 2] * (1 - k) + P[b * 3 + 2] * k) * u; tot += w[s]; }
    if (w[PROC] > .004) { add(joints(C.idle[A.sex].W, p), 0, w[PROC]); py += A.rest[1] * w[PROC]; tot += w[PROC]; }
    if (tot < .004) { add(C.idle[A.sex].W, 0, 1); py = A.rest[1]; tot = 1; } if (p.up > .02) { const I = C.idle[A.sex].W, [, up, fo, ha] = ARM[1], mix = (b, Q) => { const i = b * 4, s = (R[i] * Q[0] + R[i + 1] * Q[1] + R[i + 2] * Q[2] + R[i + 3] * Q[3] < 0 ? -1 : 1) * p.up * tot; for (let j = 0; j < 4; j++) R[i + j] = R[i + j] * (1 - p.up) + Q[j] * s; }; qmul(_d, 0, rx(_a, -1.15), 0, rz(_b, -.55), 0); mix(up, (qmul(_q, 0, _d, 0, I, up * 4), _q)); qmul(_a, 0, _d, 0, rx(_b, -1.05), 0); mix(fo, (qmul(_q, 0, _a, 0, I, fo * 4), _q)); mix(ha, (qmul(_q, 0, _a, 0, I, ha * 4), _q)); } X[0] = px / tot; X[1] = py / tot; X[2] = pz / tot; if (hold) this.reach(A, hold, size); const B = this.bones, V = A.inv, par = this.d.parent; let o = row * NB * 12;
    for (let b = 0; b < NB; b++, o += 12) {
      const i = b * 4, l = 1 / (Math.hypot(R[i], R[i + 1], R[i + 2], R[i + 3]) || 1); R[i] *= l; R[i + 1] *= l; R[i + 2] *= l; R[i + 3] *= l;
      if (b) { const j = par[b], q = j * 4, x = A.off[b * 3], y = A.off[b * 3 + 1], z = A.off[b * 3 + 2], qx = R[q], qy = R[q + 1], qz = R[q + 2], qw = R[q + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); X[b * 3] = X[j * 3] + x + qw * tx + qy * tz - qz * ty; X[b * 3 + 1] = X[j * 3 + 1] + y + qw * ty + qz * tx - qx * tz; X[b * 3 + 2] = X[j * 3 + 2] + z + qw * tz + qx * ty - qy * tx; }
      qmul(_q, 0, R, i, V, i); const x = _q[0], y = _q[1], z = _q[2], n = _q[3], a = 1 - 2 * (y * y + z * z), c = 2 * (x * y - z * n), d = 2 * (x * z + y * n), e = 2 * (x * y + z * n), f = 1 - 2 * (x * x + z * z), g = 2 * (y * z - x * n), r = 2 * (x * z - y * n), s = 2 * (y * z + x * n), t = 1 - 2 * (x * x + y * y), u = A.rest[b * 3], v = A.rest[b * 3 + 1], m = A.rest[b * 3 + 2];
      B[o] = a; B[o + 1] = c; B[o + 2] = d; B[o + 3] = X[b * 3] - (a * u + c * v + d * m); B[o + 4] = e; B[o + 5] = f; B[o + 6] = g; B[o + 7] = X[b * 3 + 1] - (e * u + f * v + g * m); B[o + 8] = r; B[o + 9] = s; B[o + 10] = t; B[o + 11] = X[b * 3 + 2] - (r * u + s * v + t * m);
    }
  }
}
// Put hands and feet exactly where they belong. hold: hand / foot = [x, y, z] of the left wrist and ankle measured from
// the body's own origin (the right side is mirrored), knee / elbow = the way the joint points, yaw / pitch = how the hand lies on a grip, side = palm inwards instead of down, left = the same four for a left hand that does something else, toe = foot tilt, only = just the left (0) or right (1) side
Crowd.prototype.reach = function (A, hold, size) {
  const R = this.R, X = this.X, par = this.d.parent, I = this.d.clips.idle[A.sex].W; for (let b = 0; b < NB; b++) { const i = b * 4, l = 1 / (Math.hypot(R[i], R[i + 1], R[i + 2], R[i + 3]) || 1); for (let j = 0; j < 4; j++) R[i + j] *= l; }
  const at = b => { const j = par[b]; _v.set(A.off[b * 3], A.off[b * 3 + 1], A.off[b * 3 + 2]).applyQuaternion(_r.fromArray(R, j * 4)); for (let e = 0; e < 3; e++) X[b * 3 + e] = X[j * 3 + e] + _v.getComponent(e); }; for (let b = 1; b < NB; b++) at(b);
  const get = (b, v) => v.fromArray(X, b * 3), turn = (b, to, a, c) => { _r.setFromUnitVectors(get(c, _u).sub(get(a, _v)).normalize(), to); _s.fromArray(R, b * 4).premultiply(_r).toArray(R, b * 4); };
  const limb = (a, b, c, t, pole, s) => { get(a, _A); const la = get(b, _u).distanceTo(_A), lb = get(c, _v).distanceTo(_u); _D.set(t[0] * s, t[1], t[2]).divideScalar(size).sub(_A); const d = Math.min(_D.length(), la + lb - 0.004); _D.normalize(); _P.set(pole[0] * s, pole[1], pole[2]); _P.addScaledVector(_D, -_P.dot(_D)).normalize(); const k = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1); _K.copy(_A).addScaledVector(_D, la * k).addScaledVector(_P, la * Math.sqrt(1 - k * k)); _T.copy(_A).addScaledVector(_D, d);
    turn(a, _N.copy(_K).sub(_A).normalize(), a, b); at(b); at(c); turn(b, _N.copy(_T).sub(_K).normalize(), b, c); at(c); };
  for (let q = 0; q < 2; q++) { if (hold.only !== undefined && hold.only !== q) continue; const s = q ? -1 : 1, H = q ? hold : hold.left || hold; if (hold.foot) { const [th, ca, ft, to] = LEG[q]; limb(th, ca, ft, hold.foot, hold.knee, s); _s.setFromEuler(_e.set(hold.toe || 0, s * (hold.out || 0), 0)); for (const b of [ft, to]) _r.fromArray(I, b * 4).premultiply(_s).toArray(R, b * 4); }
    if (hold.hand) { const [, up, fo, ha] = ARM[q]; limb(up, fo, ha, H.hand, H.elbow, s); /* fingers over the grip, palm down */ const a = H.yaw * s, c = Math.cos(H.pitch), n = Math.sin(H.pitch); _F.set(Math.sin(a) * c, -n, Math.cos(a) * c); if (hold.side) /* or palm inwards, thumb up, round the butt of a gun */ _N.set(-s, 0, 0).addScaledVector(_F, _F.x * s).normalize(); else _N.set(Math.sin(a) * -n, -c, Math.cos(a) * -n); _T.crossVectors(_F, _N).negate(); _m.makeBasis(_u.copy(_N).multiplyScalar(-s), _v.copy(_F).negate(), _T.multiplyScalar(s)); _s.setFromRotationMatrix(_m); _r.fromArray(I, ha * 4).premultiply(_s).toArray(R, ha * 4); } }
};
const _v = new THREE.Vector3(), _u = new THREE.Vector3(), _A = new THREE.Vector3(), _D = new THREE.Vector3(), _P = new THREE.Vector3(), _K = new THREE.Vector3(), _T = new THREE.Vector3(), _N = new THREE.Vector3(), _F = new THREE.Vector3(), _r = new THREE.Quaternion(), _s = new THREE.Quaternion(), _e = new THREE.Euler();
const _m = new THREE.Matrix4(), _q = new Float32Array(4), J = new Float32Array(NB * 4), _a = new Float32Array(4), _b = new Float32Array(4), _d = new Float32Array(4);
// Hand-set joint angles, bent away from the relaxed standing pose
const rx = (o, a) => { o[0] = Math.sin(a / 2); o[1] = o[2] = 0; o[3] = Math.cos(a / 2); return o; }, rz = (o, a) => { o[0] = o[1] = 0; o[2] = Math.sin(a / 2); o[3] = Math.cos(a / 2); return o; };
function joints(I, p) {
  const put = (b, q) => qmul(J, b * 4, q, 0, I, b * 4); J.set(I.subarray(0, NB * 4)); SPINE.forEach((b, i) => put(b, rx(_a, p[8] * (i + 1) / 3))); put(NECK, rx(_a, p[8] + p[9] * .5)); put(HEAD, rx(_a, p[8] + p[9]));
  for (let s = 0; s < 2; s++) { const [cl, up, fo, ha] = ARM[s], sh = p[4 + s * 2], el = p[5 + s * 2], out = p[10 + s] * (s ? -1 : 1); put(cl, rx(_a, p[8])); qmul(_d, 0, rx(_a, p[8] - sh), 0, rz(_b, out), 0); put(up, _d); qmul(_a, 0, _d, 0, rx(_b, -el), 0); put(fo, _a); put(ha, _a);
    const [th, ca, ft, to] = LEG[s], hp = p[s * 2], kn = p[1 + s * 2]; put(th, rx(_a, -hp)); rx(_a, kn - hp); put(ca, _a); put(ft, _a); put(to, _a); } return J;
}

// ---- poses. Angles: hipL kneeL hipR kneeR | shoulderL elbowL shoulderR elbowR | lean head armOutL armOutR
export const newPose = () => { const p = new Float32Array(12); p.w = new Float32Array(PROC + 1); p.w[2] = 1; p.ph = 0; p.t = 0; return p; };
export const clonePose = q => { const p = newPose(); p.set(q); if (q.w) { p.w.set(q.w); p.ph = q.ph; p.t = q.t; } return p; };
const T = new Float32Array(12), G = new Float32Array(PROC + 1);
const go = (p, k, i, v = 1) => { G.fill(0); G[i] = v; k = clamp(k); for (let j = 0; j <= PROC; j++) p.w[j] = lerp(p.w[j], G[j], k); return 0; };
const set = (p, k, a) => { T.set(a); const fresh = p.w[PROC] < .05, q = fresh ? 1 : clamp(k); for (let i = 0; i < 12; i++) p[i] = lerp(p[i], T[i], q); go(p, k, PROC); return 0; };
// One full step cycle covers this many metres
export const stride = (run, scale = 1) => lerp(1.5, 3.15, run) * scale;
// time, hip height, hip distance from where the feet were, tilt, joint angles
const RISE = [[0, .11, -.93, -1.571, [.15, .3, -.1, .5, .4, .4, -.3, .6, 0, .1, .9, .7]], [.30, .14, -.93, -.38, [1.22, .40, 1.32, 1.0, -.75, .15, -.8, .2, .22, .1, .32, .32]], [.50, .20, -.88, -.02, [1.85, 2.0, 1.65, 1.6, -.4, .3, -.85, .15, .35, 0, .25, .35]], [.70, .42, -.76, .32, [2.02, 2.28, 1.55, 2.02, .75, .5, .45, .7, .35, -.2, .12, .15]], [1, .93, -.55, 0, [.05, .1, -.05, .08, .08, .25, .06, .3, .02, 0, .06, .06]]];
export const POSE = {
  walk(p, ph, run, k = 1) { p.ph = ph; G.fill(0); G[0] = 1 - run; G[1] = run; k = clamp(k); for (let j = 0; j <= PROC; j++) p.w[j] = lerp(p.w[j], G[j], k); return 0; },
  idle(p, t, k) { p.t = t; return go(p, k, 2); }, phone(p, t, k) { p.t = t; return go(p, k, 3); }, talk(p, t, k) { p.t = t; return go(p, k, 4); }, sit(p, t, k) { p.t = t; return go(p, k, 5); },
  seat(p, t, k) { return set(p, k, [1.5, 1.45, 1.42, 1.4, .55, .75, .5, .8, .02, Math.sin(t) * .06, .05, .05]); },
  // feet forward on the pedals, above the floor; and the same in the back seat, hands in the lap
  car(p, steer, k) { return set(p, k, [1.74, .98, 1.68, .88, .98 + steer * .2, .62, .98 - steer * .2, .62, -.10, 0, .02, .02]); },
  back(p, t, k) { return set(p, k, [1.78, 1.34, 1.70, 1.26, .55, .75, .5, .8, .02, Math.sin(t) * .06, .05, .05]); },
  drive(p, steer, k) { return set(p, k, [1.66, 1.62, 1.62, 1.55, 1.0 + steer * .25, .5, 1.0 - steer * .25, .5, .05, 0, -.05, -.05]); },
  scoot(p, steer, k) { return set(p, k, [1.42, 1.38, 1.42, 1.38, .86 + steer * .12, .34, .86 - steer * .12, .34, .12, -.04, .06, .06]); },
  cruise(p, steer, k) { return set(p, k, [1.22, 1.32, 1.22, 1.32, 1.08 + steer * .12, .30, 1.08 - steer * .12, .30, .10, -.03, .16, .16]); },
  ride(p, k) { return set(p, k, [1.15, 1.55, 1.15, 1.55, .95, .3, .95, .3, .28, -.15, .12, .12]); },
  // down on the haunches, still or creeping along; and folded over behind a dashboard
  crouch(p, ph, m, k) { const s = Math.sin(ph) * m, c = Math.cos(ph) * m; set(p, k, [1.30 + s * .32 + (1 - m) * .15, 2.02 + Math.max(0, c) * .25, 1.30 - s * .32 - (1 - m) * .15, 2.02 + Math.max(0, -c) * .25 + (1 - m) * .08, .62 - s * .2, 1.05, .62 + s * .2, 1.05, .46, 0, .14, .14]); return -.42; },
  // thrown forward against the belt, into the airbag
  jolt(p, k) { return set(p, k, [1.74, .98, 1.68, .88, 1.12, .70, 1.12, .70, .20, .44, .06, .06]); },
  duck(p, k) { return set(p, k, [1.76, 1.70, .90, .80, .75, 1.5, .75, 1.5, 1.02, .28, .05, .05]); },
  jump(p, k) { return set(p, k, [.7, 1.1, .1, .6, .9, .9, -.5, .9, .12, 0, .5, .5]); },
  // over a wall: reach up, pull and swing a leg over, drop
  climb(p, t, k) { const a = clamp(t / .34), b = clamp((t - .34) / .3), c = clamp((t - .68) / .32), m = (x, y, z, w) => lerp(lerp(lerp(x, y, a), z, b), w, c); return set(p, k, [m(.2, 1.5, 1.9, .5), m(.3, 1.9, 1.5, .7), m(-.2, .25, 1.3, .2), m(.3, .7, 1.9, .6), m(2.5, 1.5, .35, .7), m(.5, 1.5, .25, .8), m(2.6, 1.6, .45, .6), m(.5, 1.5, .3, .8), m(-.05, .30, .62, .12), m(-.25, 0, -.2, .1), m(.08, .1, .25, .3), m(.08, .1, .2, .3)]); },
  punch(p, t, right) { const e = Math.sin(Math.min(1, t) * Math.PI), a = .7 + e * .75, b = 1.9 - e * 1.75; set(p, .45, [.3, .25, -.35, .3, right ? .7 : a, right ? 1.9 : b, right ? a : .7, right ? b : 1.9, .12 + e * .12, 0, .05, .05]); return -.03; },
  // a boot at somebody on the ground: leg back, then through. It lands at about .42
  kick(p, t, k = .5) { const a = clamp(t / .28), b = clamp((t - .28) / .14), c = clamp((t - .58) / .42), m = (x, y, z, w) => lerp(lerp(lerp(x, y, a), z, b), w, c); set(p, k, [m(.05, .20, .02, .05), m(.1, .38, .16, .1), m(-.05, -.75, .92, -.05), m(.1, 1.30, .16, .1), m(.1, .75, -.45, .1), m(.3, .75, .7, .3), m(.1, -.55, .65, .1), m(.3, .6, .75, .3), m(.02, .16, -.10, .02), m(0, .30, .42, .05), m(.08, .30, .38, .08), m(.08, .34, .40, .08)]); return -.02; },
  // a stick: up behind the head, then down across the body. t runs 0 to 1, the blow lands at about .55
  swing(p, t, k = .5) { const a = clamp(t / .42), b = clamp((t - .42) / .16), c = clamp((t - .72) / .28), m = (x, y, z, w) => lerp(lerp(lerp(x, y, a), z, b), w, c); set(p, k, [m(.2, .1, .55, .2), m(.25, .3, .5, .25), m(-.2, -.3, -.45, -.2), m(.3, .3, .45, .3), m(.6, 1.1, .2, .6), m(1.5, 1.2, 1.3, 1.5), m(.8, 2.75, .75, .8), m(1.5, 1.55, .10, 1.4), m(.06, -.14, .36, .08), m(0, .05, -.15, 0), m(.10, .30, .25, .10), m(.10, .35, -.12, .10)]); return -.02; },
  // fists up and weight on the front foot, waiting for an opening
  ready(p, t, k, arm) { const s = Math.sin(t * 3.1) * .05; return set(p, k, arm ? [.24 + s, .34, -.26 + s, .34, .55, 1.55, .85 + s, 1.75, .10, 0, .12, .28] : [.24 + s, .34, -.26 + s, .34, .85 + s, 1.85, .70 - s, 2.05, .13, .02, .06, .06]); },
  // both forearms up in front of the face
  guard(p, k) { set(p, k, [.30, .42, -.24, .42, 1.22, 2.10, 1.18, 2.20, .20, .08, -.10, -.10]); return -.03; },
  // knocked back by a blow
  reel(p, t, k) { const e = Math.sin(clamp(t) * Math.PI); return set(p, k, [.35 * e, .3 * e, -.4 * e, .5 * e, .5 + .5 * e, .7, -.4 * e, .6, -.34 * e, -.3 * e, .5 * e + .1, .6 * e + .1]); },
  // on both knees, hands together; hands joined 0 to 1
  kneel(p, k, plead = 1) { set(p, k, [.12, 1.66, .06, 1.62, lerp(.15, .95, plead), lerp(.3, 1.72, plead), lerp(.12, .95, plead), lerp(.3, 1.72, plead), .22, .20, lerp(.06, -.22, plead), lerp(.06, -.22, plead)]); return -.44; },
  // hung up by the belt: folded over it, arms and legs loose
  hang(p, t, k) { const s = Math.sin(t * 1.7) * .12; return set(p, k, [.55 + s, .55, .25 - s, .75, 1.35 + s, .25, 1.20 - s, .35, 1.25, -.90, .12, .14]); },
  // out of breath, hands on his knees
  tired(p, t, k) { const s = Math.sin(t * 5.2) * .05; return set(p, k, [.36, .58, .18, .62, .80 + s, .42, .74 + s, .46, .62 + s, -.34, .10, .10]); },
  // the one behind on a motorcycle leaning out to hit something
  pillion(p, t, k) { const a = clamp(t / .4), b = clamp((t - .4) / .18), m = (x, y, z) => lerp(lerp(x, y, a), z, b); return set(p, k, [1.05, 1.45, 1.05, 1.45, .8, .5, m(1.2, 2.5, .8), m(1.1, 1.3, .12), m(.1, -.1, .32), 0, .15, m(.4, .75, .55)]); },
  lying(p, k) { return set(p, k, [.15, .3, -.1, .5, .4, .4, -.3, .6, 0, .1, .9, .7]); },
  fall(p, t, k) { return set(p, k, [.5 + Math.sin(t * 9) * .6, .9, -.3 - Math.sin(t * 8) * .6, .7, 1.4 + Math.sin(t * 11) * .8, .6, .9 + Math.cos(t * 10) * .9, .5, -.1, .2, .9, .9]); },
  // getting up off your back: sit, gather the feet in, squat, stand. Returns how to place the body: tilt, height, metres forward
  rise(p, t) { const K = RISE; let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; const a = K[i - 1], b = K[i], u = clamp((t - a[0]) / (b[0] - a[0])), e = u * u * (3 - 2 * u), m = j => lerp(a[j], b[j], e); set(p, 1, a[4].map((v, j) => lerp(v, b[4][j], e))); const tilt = m(3), r = 0.93; return { tilt, y: m(1) - r * Math.cos(tilt), z: m(2) - r * Math.sin(tilt) }; },
  // both hands on somebody, haul them out, let go to the side
  pull(p, t, k) { const a = clamp(t / .35), b = clamp((t - .35) / .3), c = clamp((t - .7) / .3), m = (x, y, z, w) => lerp(lerp(lerp(x, y, a), z, b), w, c); return set(p, k, [m(.1, .55, .1, .05), m(.1, .6, .3, .1), m(0, -.35, .45, 0), m(.1, .35, .6, .1), m(.3, 1.45, 1.1, .2), m(.4, .12, .75, .3), m(.3, 1.4, 1.5, .2), m(.4, .15, .35, .3), m(.02, .38, -.08, .02), 0, m(.1, .08, .35, .08), m(.1, .08, .55, .08)]); },
  // hand to a door handle
  handle(p, t, k) { const e = Math.sin(clamp(t) * Math.PI * .5); return set(p, k, [.08, .12, -.10, .15, .15, .3, .35 + e * .55, .75 - e * .45, .06, .15, .06, .10]); },
  hands(p, t, k) { return set(p, k, [.05, .1, -.05, .05, 2.6, .7, 2.6, .7, .05, 0, .25, .25]); },
};
