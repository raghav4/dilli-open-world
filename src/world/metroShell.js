// Building blocks for the underground station: a mesh builder that remembers local tile
// coordinates, the indoor lighting shader, and one sheet that holds every sign and poster.
import * as THREE from 'three';
import { city } from './shared.js';
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _m = new THREE.Matrix4(), _N = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export class Shell {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.l = []; this.F = new THREE.Matrix4(); }
  frame(x = 0, z = 0, h = 0, y = 0) { this.F.makeRotationY(h).setPosition(x, y, z); return this; }
  put(x, y, z, nx, ny, nz, o) { const L = o.L ? o.L(x, y, z) : Math.abs(ny) > 0.5 ? [x, z] : Math.abs(nx) > Math.abs(nz) ? [z, y] : [x, y]; this.l.push(L[0], L[1], o.H || 0); _v.set(x, y, z).applyMatrix4(this.F); this.p.push(_v.x, _v.y, _v.z); _n.set(nx, ny, nz).transformDirection(this.F); this.n.push(_n.x, _n.y, _n.z); _c.set(o.color ?? '#fff'); this.c.push(_c.r, _c.g, _c.b); this.m.push(o.pat || 0, o.rough ?? 0.5, o.metal ?? 0, o.em ?? 0); }
  // Flat patch through four corners, turned to face N
  quad(a, b, c, d, N, o) { const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1, f = n[0] * N[0] + n[1] * N[1] + n[2] * N[2] < 0; n = n.map(t => t / l * (f ? -1 : 1)); for (const q of f ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) this.put(...q, ...n, o); return this; }
  // Level rectangle with holes cut out: [x0,x1,z0,z1]
  slab(x0, x1, z0, z1, y, up, o, holes = [], cuts = []) { const X = [x0, x1], Z = [z0, z1]; for (const h of holes) { X.push(h[0], h[1]); Z.push(h[2], h[3]); } Z.push(...cuts); const S = (A, lo, hi) => [...new Set(A.filter(t => t >= lo && t <= hi))].sort((a, b) => a - b), xs = S(X, x0, x1), zs = S(Z, z0, z1); for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) { const mx = (xs[i] + xs[i - 1]) / 2, mz = (zs[j] + zs[j - 1]) / 2; if (holes.some(h => mx > h[0] && mx < h[1] && mz > h[2] && mz < h[3])) continue; this.quad([xs[i - 1], y, zs[j - 1]], [xs[i], y, zs[j - 1]], [xs[i], y, zs[j]], [xs[i - 1], y, zs[j]], [0, up, 0], typeof o === 'function' ? o(mx, mz) : o); } return this; }
  wall(x0, z0, x1, z1, y0, y1, N, o) { return this.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], N, o); }
  add(g, o) { g = g.index ? g.toNonIndexed() : g; const s = o.scale ?? 1; _m.compose(new THREE.Vector3(...(o.at || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.rot || [0, 0, 0]))), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); _N.getNormalMatrix(_m); const P = g.attributes.position, N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(_m); b.fromBufferAttribute(N, i).applyMatrix3(_N).normalize(); this.put(a.x, a.y, a.z, b.x, b.y, b.z, o); } return this; }
  box(w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
  cyl(r1, r2, h, o, seg = 16) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), o); }
  // Round bar between two points
  bar(a, b, r, o, seg = 8) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg, 1, true).applyQuaternion(_q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()).clone()); return this.add(g, { ...o, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] }); }
  geo() { const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); A('position', this.p, 3); A('normal', this.n, 3); A('aCol', this.c, 3); A('aMat', this.m, 4); A('aL', this.l, 3); g.computeBoundingSphere(); return g; }
}
// uIn: 0 while the street is still in view, 1 once we are properly underground
export const IN = { uIn: { value: 0 }, uLit: { value: new THREE.Color(1.16, 1.12, 1.04) } };
const LIGHTS = /* glsl */`
float strips(vec2 q,float b){ float sx=1.3-abs(fract(q.x/2.6)-.5)*2.6, sy=abs(fract(q.y/2.4)-.5)*2.4; return smoothstep(.09+b,.09-b,sx)*(1.-smoothstep(.92-b,.92+b,sy))*(.18/(.18+b*1.4)); }`;
// Everything here is lit by its own ceiling lights below ground, and by the sun near the stair mouth
export const IND = /* glsl */`{ float ind=smoothstep(-.5,-3.4,vCW.y), dk=mix(1.-ind,1.,uIn); reflectedLight.directDiffuse*=dk; reflectedLight.directSpecular*=dk*mix(1.,.5,ind);
  vec3 wn=inverseTransformDirection(normal,viewMatrix); float e=wn.y>0.?mix(.60,1.,wn.y):mix(.60,.50,-wn.y); e*=.92+.16*texture2D(uNoise,vCW.xz*.021+vCW.y*.05).r;
  reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,uLit*e*diffuseColor.rgb*(1.-metalnessFactor)*mix(1.,.72,uIn),ind); reflectedLight.indirectSpecular*=mix(1.,mix(.22,1.,uIn),ind); `;
export const shellMaterial = (side = THREE.FrontSide) => city(new THREE.MeshStandardMaterial({ side }), {
  uniforms: IN, lamp: false, vPars: 'attribute vec3 aCol,aL; attribute vec4 aMat; varying vec3 vKc,vL; varying vec4 vKm;', vPos: 'vKc=aCol; vKm=aMat; vL=aL;', fPars: `varying vec3 vKc,vL; varying vec4 vKm; uniform float uIn; uniform vec3 uLit; float glo=0.; vec3 em_=vec3(0.); ${LIGHTS}`,
  fColor: /* glsl */`{ vec3 c=vKc; float pt=floor(vKm.x+.5); vec2 q=vL.xy, fw=fwidth(q)+1e-4; vec4 nz=texture2D(uNoise,q*.31); em_=vKc*vKm.w;
    if(pt==1.){ vec2 t=q/.6; vec2 g=(.5-abs(fract(t)-.5))*.6; float j=1.-smoothstep(.003,.003+max(fw.x,fw.y)*1.3,min(g.x,g.y)); j*=clamp(.012/max(fw.x,fw.y),0.,1.); float sp=texture2D(uNoise,q*2.3).g; float id=texture2D(uNoise,floor(t)*.137+.21).r; c*=.88+.20*id+.09*(sp-.5)+.16*(texture2D(uNoise,q*8.7).b-.5)*clamp(.02/max(fw.x,fw.y),0.,1.)+.04*nz.r; c*=1.-.42*j; glo=1.-.5*j; }
    else if(pt==2.){ vec2 t=vec2(q.x/1.2,(vCW.y+7.5)/.775); vec2 g=(.5-abs(fract(t)-.5))*vec2(1.2,.775); float j=1.-smoothstep(.004,.004+max(fw.x,fw.y)*1.3,min(g.x,g.y)); j*=clamp(.016/max(fw.x,fw.y),0.,1.); c*=.93+.12*texture2D(uNoise,floor(t)*.211).r; c*=1.-.45*j; float fl=vCW.y>-7.6?-7.5:vCW.y>-13.?-12.9:-18.9; c*=mix(.74,1.06,smoothstep(0.,2.4,vCW.y-fl)); }
    else if(pt==3.){ vec2 t=q/vec2(1.3,.6); vec2 g=(.5-abs(fract(t)-.5))*vec2(1.3,.6); float j=1.-smoothstep(.005,.005+max(fw.x,fw.y)*1.3,min(g.x,g.y)); j*=clamp(.02/max(fw.x,fw.y),0.,1.); c*=1.-.4*j; em_+=vec3(1.,.97,.9)*3.4*strips(q,max(.012,max(fw.x,fw.y)*.6)); }
    else if(pt==4.){ vec2 g=fract(q/.06)-.5; float d=smoothstep(.34,.24,length(g)); float fd=clamp(.03/max(fw.x,fw.y),0.,1.); c*=mix(.9,.72+.42*d,fd); }
    else if(pt==5.){ float s=fract(q.y/.65); c*=.75+.5*nz.r; c*=mix(1.,.62,step(.62,s)*step(abs(q.x),1.3)); }
    else if(pt==6.){ c*=.62+.5*nz.r+.3*texture2D(uNoise,q*.07).g; c*=1.-.4*smoothstep(.55,.8,texture2D(uNoise,vec2(q.x*.4,q.y*.05)).g); }
    diffuseColor.rgb=c; }`,
  fRough: 'roughnessFactor=vKm.y;', fNormal: 'metalnessFactor=vKm.z;', fEmis: 'totalEmissiveRadiance+=em_;',
  fEnd: IND + /* glsl */`
    if(vL.z>.1&&wn.y>.6){ vec3 V=normalize(uEye-vCW), R=reflect(-V,vec3(0.,1.,0.)); float fr=.06+.8*pow(1.-max(V.y,0.),4.); vec2 o=R.xz/max(R.y,.05)*vL.z; mat2 W=mat2(dFdx(vCW.xz),dFdy(vCW.xz)); float dt=determinant(W); if(abs(dt)>1e-12){ mat2 J=mat2(dFdx(vL.xy),dFdy(vL.xy))*inverse(W); float far_=length(o); reflectedLight.indirectSpecular+=vec3(1.,.97,.9)*3.*strips(vL.xy+J*o,.04+far_*.009)*fr*glo*ind*exp(-far_*.022); } } }`,
});
// People and trains use ordinary materials; signs are lit from behind
export class Signs {
  constructor(w = 4096, h = 4096) { this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext('2d'); this.x = this.y = this.row = 0; this.map = {}; this.g.textBaseline = 'middle'; }
  // Reserve a panel w x h metres and paint it
  make(id, w, h, k, draw) { if (this.map[id]) return; const W = Math.round(w * k), H = Math.round(h * k); if (this.x + W + 4 > this.cv.width) { this.x = 0; this.y += this.row + 4; this.row = 0; } const g = this.g; g.save(); g.translate(this.x, this.y); g.beginPath(); g.rect(0, 0, W, H); g.clip(); draw(g, W, H); g.restore(); this.map[id] = [this.x / this.cv.width, 1 - (this.y + H) / this.cv.height, (this.x + W) / this.cv.width, 1 - this.y / this.cv.height, w, h]; this.x += W + 4; this.row = Math.max(this.row, H); if (this.y + H > this.cv.height) console.warn('sign sheet full', id); }
  texture() { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
}
export class Panels {
  constructor(signs) { this.s = signs; this.p = []; this.n = []; this.u = []; this.F = new THREE.Matrix4(); }
  frame(x = 0, z = 0, h = 0, y = 0) { this.F.makeRotationY(h).setPosition(x, y, z); return this; }
  // A sign centred at x,y,z in the current frame, facing local heading ry; two makes it readable from behind too
  put(id, x, y, z, ry = 0, two = false, k = 1) { const m = this.s.map[id]; if (!m) throw new Error('no sign ' + id); const [u0, v0, u1, v1, w, h] = m; for (const r of two ? [ry, ry + Math.PI] : [ry]) { const c = Math.cos(r), s = Math.sin(r), o = two ? 0.045 : 0; _n.set(s, 0, c).transformDirection(this.F); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const t = (a - 0.5) * w * k; _v.set(x + c * t + s * o, y + (b - 0.5) * h * k, z - s * t + c * o).applyMatrix4(this.F); this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.u.push(a ? u1 : u0, b ? v1 : v0); } } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeBoundingSphere(); return g; }
}
export const signMaterial = (map, k = 0.85) => city(new THREE.MeshStandardMaterial({ map, roughness: 0.35 }), { uniforms: IN, lamp: false, fPars: 'uniform float uIn; uniform vec3 uLit;', fEmis: `totalEmissiveRadiance+=diffuseColor.rgb*${k.toFixed(2)};`, fEnd: IND + ' }' });
