// Doors that open. The driver's door (and the bus's folding doors) are cut out of the finished body along
// the shut line, given an inner panel, and turned about their hinge on the graphics card.
import * as THREE from 'three';

const NAMES = ['position', 'normal', 'aCol', 'aMat'];
// clip a convex polygon by the line a->b in the (z, y) plane; keeps the left side, returns [inside, outside]
function slice(P, a, b) {
  const d = P.map(v => (b[0] - a[0]) * (v.position[1] - a[1]) - (b[1] - a[1]) * (v.position[2] - a[0])), I = [], O = [];
  for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, p = P[i], q = P[j], s = d[i], t = d[j]; if (s >= 0) I.push(p); if (s <= 0) O.push(p); if (s > 0 && t < 0 || s < 0 && t > 0) { const k = s / (s - t), m = {}; for (const n of NAMES) m[n] = p[n].map((v, c) => v + (q[n][c] - v) * k); m.aMat = p.aMat; I.push(m); O.push(m); } }
  return [I.length > 2 ? I : null, O.length > 2 ? O : null];
}
const ccw = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a < 0 ? p.slice().reverse() : p; };

// D: { side, zones: [[z, y], ...] convex outlines, out(y): how far out the skin is, whole(x, y, z): parts that ride along uncut, hx, hz, turn, card }
export function cutDoors(g, list) {
  const src = NAMES.map(n => g.attributes[n]), out = { position: [], normal: [], aCol: [], aMat: [], aDr: [] }, none = [0, 0, 0];
  const emit = (P, dr) => { for (let i = 2; i < P.length; i++) for (const v of [P[0], P[i - 1], P[i]]) { for (const n of NAMES) out[n].push(...v[n]); out.aDr.push(...dr); } };
  for (const D of list) D.z = D.zones.map(ccw);
  for (let i = 0; i < src[0].count; i += 3) {
    const T = [0, 1, 2].map(k => Object.fromEntries(NAMES.map((n, a) => { const A = src[a], z = A.itemSize; return [n, Array.from(A.array.slice((i + k) * z, (i + k + 1) * z))]; }))), x = (T[0].position[0] + T[1].position[0] + T[2].position[0]) / 3, y = (T[0].position[1] + T[1].position[1] + T[2].position[1]) / 3, z = (T[0].position[2] + T[1].position[2] + T[2].position[2]) / 3;
    let rest = [T]; for (const D of list) { const X = x * D.side; if (X <= 0) continue; const dr = [D.hx, D.hz, D.turn]; if (D.whole?.(X, y, z)) { emit(T, dr); rest = []; break; } if (X < D.out(y)) continue;
      for (const zone of D.z) { const next = []; for (let P of rest) { for (let e = 0; e < zone.length && P; e++) { const [a, b] = slice(P, zone[e], zone[(e + 1) % zone.length]); if (b) next.push(b); P = a; } if (!P) continue; emit(P, dr); if (D.card && y < D.card.y && T[0].aMat[3] < 0.5) emit(P.slice().reverse().map(v => ({ position: [v.position[0] - D.side * D.card.d, v.position[1], v.position[2]], normal: [-v.normal[0], -v.normal[1], -v.normal[2]], aCol: D.card.col, aMat: [0, 0.85, 0, 0] })), dr); } rest = next; } }
    for (const P of rest) emit(P, none);
  }
  const q = new THREE.BufferGeometry(); for (const n in out) q.setAttribute(n, new THREE.Float32BufferAttribute(out[n], out[n].length / (out.position.length / 3))); return q;
}
// aDr: hinge x, hinge z, full angle. iOp: how far this vehicle's door is open, 0 to 1
export const DOOR_PARS = 'attribute vec3 aDr; attribute float iOp;';
export const DOOR_NORMAL = 'if(aDr.z!=0.&&iOp>0.){ float a=aDr.z*iOp,s=sin(a),c=cos(a); objectNormal.xz=vec2(objectNormal.x*c+objectNormal.z*s,-objectNormal.x*s+objectNormal.z*c); }';
export const DOOR_POS = 'if(aDr.z!=0.&&iOp>0.){ float a=aDr.z*iOp,s=sin(a),c=cos(a); vec2 r=transformed.xz-aDr.xy; transformed.xz=aDr.xy+vec2(r.x*c+r.y*s,-r.x*s+r.y*c); }';
