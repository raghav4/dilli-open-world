// Vehicle lamps that glow: finds the tail lamps and police lights on each model, adds reversing lamps beside
// them, and draws the soft halo you see around a lit lamp plus the coloured light a police bar throws on the road.
import * as THREE from 'three';
import { EM } from '../core/kit.js';
import { U } from '../world/shared.js';

export const LIT = { rev: 8, livery: 9 };
// three quick red flashes, then three blue, a little over once a second
export const STROBE = 'float sPh=fract(uTime*1.25), sOn=step(fract(sPh*6.),.56), sR=sOn*step(sPh,.5), sB=sOn*step(.5,sPh);';

// where the surface is, looking at the back of the vehicle from behind
function backAt(P, x, y) {
  let best = null; for (let i = 0; i < P.length; i += 9) { const ax = P[i], ay = P[i + 1], bx = P[i + 3], by = P[i + 4], cx = P[i + 6], cy = P[i + 7], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const z = u * P[i + 2] + v * P[i + 5] + (1 - u - v) * P[i + 8]; if (best === null || z < best) best = z; } return best;
}
// adds reversing lamps to the kit and says where everything is
export function fitLamps(near, far, T) {
  const P = near.p, M = near.m, out = { tail: [], rev: [], red: [], blue: [] }, box = (em, want) => { const b = [9, -9, 9, -9, 9, -9]; let n = 0; for (let i = 0, j = 3; i < P.length; i += 3, j += 4) { if (Math.floor(M[j] + 0.5) !== em || !want(P[i], P[i + 1], P[i + 2])) continue; n++; for (let k = 0; k < 3; k++) { b[k * 2] = Math.min(b[k * 2], P[i + k]); b[k * 2 + 1] = Math.max(b[k * 2 + 1], P[i + k]); } } return n ? b : null; };
  const wide = !T.bike && T.wheels.length > 3;
  for (const s of [-1, 1]) { const b = box(EM.tail, (x, y, z) => z < 0 && x * s > 0.16 && y > 0.42); if (!b) continue; const x = (b[0] + b[1]) / 2, y = (b[2] + b[3]) / 2; out.tail.push([x, y, (backAt(P, x, y) ?? b[4]) - 0.03, Math.min(0.5, 0.20 + (b[3] - b[2]) * 0.5)]);
    const rev = box(LIT.rev, (x, y, z) => z < 0 && x * s > 0);
    if (rev) {
      out.rev.push([(rev[0] + rev[1]) / 2, (rev[2] + rev[3]) / 2, rev[4] - 0.03, 0.24]);
      continue;
    }
    if (!wide) continue; const w = Math.min(0.13, (b[1] - b[0]) * 0.5), h = Math.min(0.05, Math.max(0.032, (b[3] - b[2]) * 0.2)), cx = s > 0 ? b[0] + (b[1] - b[0]) * 0.42 : b[1] - (b[1] - b[0]) * 0.42, cy = b[2] + (b[3] - b[2]) * 0.24, z0 = backAt(P, cx - w / 2, cy), z1 = backAt(P, cx + w / 2, cy); if (z0 === null || z1 === null) continue;
    const o = { color: '#dfe4e6', rough: 0.12, em: LIT.rev, at: [cx, cy, (z0 + z1) / 2 - 0.004], rot: [0, -Math.atan2(z1 - z0, w), 0] }; near.box(w, h, 0.014, o); far.box(w * 1.1, h * 1.2, 0.03, o); out.rev.push([cx, cy, (z0 + z1) / 2 - 0.04, 0.30]); }
  if (!out.tail.length) { const b = box(EM.tail, (x, y, z) => z < 0); if (b) { const x = (b[0] + b[1]) / 2, y = (b[2] + b[3]) / 2; out.tail.push([x, y, b[4] - 0.02, 0.24]); } }
  for (const [n, e] of [['red', EM.red], ['blue', EM.blue]]) { const b = box(e, () => true); if (b) out[n].push([(b[0] + b[1]) / 2, (b[2] + b[3]) / 2 + 0.02, (b[4] + b[5]) / 2, 0.95]); } return out;
}

const CAP = 520;
export class Halos {
  constructor(scene) {
    const g = new THREE.PlaneGeometry(2, 2); this.a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iC', this.c);
    // iC.w: 0 steady, 1 red strobe, 2 blue strobe; 11 and 12 the same lying on the road
    this.o = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uNight: U.uNight },
      vertexShader: `attribute vec4 iA,iC; varying vec2 vQ; varying vec3 vC; varying float vF; uniform float uTime,uNight; void main(){ vQ=position.xy; ${STROBE} float k=mod(iC.w,10.); vF=iC.w>9.5?(k<.5?2.:1.):0.; vC=iC.rgb*(k<.5?1.:k<1.5?sR:sB); vec4 p; if(vF>.5) p=viewMatrix*vec4(iA.xyz+vec3(position.x,0.,position.y)*iA.w,1.); else { p=viewMatrix*vec4(iA.xyz,1.); float d=length(p.xyz); p.xyz*=1.-min(.30,d*.3)/max(d,.01); p.xy+=position.xy*(iA.w+d*.0061/projectionMatrix[1][1]); } gl_Position=projectionMatrix*p; if(dot(vC,vC)<1e-6) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `varying vec2 vQ; varying vec3 vC; varying float vF; void main(){ float r=length(vQ); if(r>1.) discard; float e=1.-r, a=vF>.5? e*e*(vF>1.5?1.:smoothstep(.02,.22,r))*1.2 : pow(e,2.2)*.75+exp(-r*r*46.)*1.8; gl_FragColor=vec4(vC*a,1.); }`, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), CAP);
    const I = new THREE.Matrix4(); for (let i = 0; i < CAP; i++) this.o.setMatrixAt(i, I); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.count = 0; scene.add(this.o); this.n = 0; this.v = new THREE.Vector3();
  }
  begin() { this.n = 0; }
  put(x, y, z, r, R, G, B, w = 0) { if (this.n >= CAP) return; this.a.setXYZW(this.n, x, y, z, r); this.c.setXYZW(this.n++, R, G, B, w); }
  // lamps of one vehicle: M its matrix, L from fitLamps, brake and reverse 0/1, siren 0/1
  car(v, M, L, cam, d, on, night, dm) {
    const day = 1 - night, back = -(Math.sin(v.h) * (cam.x - v.x) + Math.cos(v.h) * (cam.z - v.z)) / Math.max(1, d), face = Math.min(1, Math.max(0, back * 1.7)), V = this.v, far = Math.min(1, 24 / Math.max(24, d));
    if (face > 0.02) { L.tail.forEach((q, i) => { if (dm && dm[q[0] >= 0 ? 2 : 3] > 0.62) return; const k = v.brake ? 0.55 + night * 0.10 : on * 0.10; if (k < 0.02) return; V.set(q[0], q[1], q[2]).applyMatrix4(M); const e = k * face; this.put(V.x, V.y, V.z, q[3] * (v.brake ? 1.25 : 0.8), e, e * 0.010, e * 0.006); });
      if (v.rev) for (const q of L.rev) { if (dm && dm[q[0] >= 0 ? 2 : 3] > 0.62) continue; V.set(q[0], q[1], q[2]).applyMatrix4(M); const e = (0.34 - night * 0.10) * face; this.put(V.x, V.y, V.z, q[3] * (1 - night * 0.25), e, e * 0.94, e * 0.82); }
      if (night > 0.25 && d < 70 && (v.brake || v.rev)) { const s = Math.sin(v.h), c = Math.cos(v.h), o = v.T.L / 2 + 0.9, e = night * (v.brake ? 0.055 : 0.075); this.put(v.x - s * o, v.y + 0.03, v.z - c * o, 2.1, e, v.brake ? e * 0.03 : e * 0.95, v.brake ? e * 0.02 : e * 0.82, 10); } }
    if (v.siren) { for (const [l, w, r, g, b] of [[L.red, 1, 1, 0.012, 0.008], [L.blue, 2, 0.05, 0.16, 1]]) for (const q of l) { V.set(q[0], q[1], q[2]).applyMatrix4(M); const e = 0.62 + night * 0.75; this.put(V.x, V.y, V.z, q[3] * (0.75 + night * 0.65), r * e, g * e, b * e, w); if (d < 160) { const s = Math.sin(v.h), c = Math.cos(v.h), t = q[0] * 3.2, p = (0.05 * day + 0.27 * night) * far; this.put(v.x + c * t, v.y + 0.035, v.z - s * t, 9.5, r * p, g * p, b * p, 10 + w); } } }
  }
  end() { this.o.count = this.n; this.o.visible = this.n > 0; this.a.needsUpdate = this.c.needsUpdate = true; }
}
