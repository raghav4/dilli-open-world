// Old stone, lime plaster and marble, plus the shapes monuments are built from: pointed and scalloped arches,
// walls with niches, and helpers to stand them up anywhere.
import * as THREE from 'three';
import { city } from './shared.js';

// kinds of surface, chosen per part (Kit option `kind`)
export const RUBBLE = 1, PLASTER = 2, MARBLE = 3, BLOCK = 4, LIME = 5, TILES = 6, FLAGS = 7, GRANITE = 8;
const mats = {};
// flood: how strongly floodlights wash the stone after dark
export const masonry = (flood = 0) => mats[flood] ||= city(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), {
  vPars: 'attribute vec3 aCol; attribute vec4 aMat; varying vec3 vKc; varying vec4 vKm;', vPos: 'vKc=aCol; vKm=aMat;',
  fPars: /* glsl */`varying vec3 vKc; varying vec4 vKm; float bump_=0.; float wear_=0.;
    vec2 stones(vec3 p,out float id){ vec3 i=floor(p),f=p-i; float a=9.,b=9.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){ vec3 g=vec3(x,y,z),c=mod(i+g,289.); float h=fract(sin(dot(c,vec3(12.71,31.17,7.47)))*4375.85); vec3 r=g+.12+.76*fract(vec3(h,h*57.31,h*113.7))-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h; } else if(d<b) b=d; } return sqrt(vec2(a,b)); }`,
  fColor: /* glsl */`{ vec3 q=vCW,c=vKc; float k=vKm.x,near=1.-smoothstep(22.,75.,distance(q,uEye));
    vec4 n1=texture2D(uNoise,vec2(q.x+q.z*.7,q.y+q.z*.2)*.047),n2=texture2D(uNoise,vec2(q.x-q.z*.8,q.y*.9+q.z*.35)*.31),st=texture2D(uNoise,vec2((q.x+q.z)*.42,q.y*.030)),n3=texture2D(uNoise,vec2(q.x*.9+q.z,q.y-q.x*.3)*1.7);
    if(k>.5&&k<1.5){ float id=.5; vec3 far=c*(.88+.24*n2.r); if(near>.01){ vec2 F=stones(q*vec3(3.2,8.0,3.2),id); float j=smoothstep(.02,.17,F.y-F.x); vec3 s=c*(.86+.26*fract(id*7.31)); s=mix(s,c*vec3(1.16,1.03,.86),step(.66,fract(id*3.7))*.5); s=mix(s,vec3(dot(c,vec3(.33)))*vec3(.98,.98,.97),step(.74,fract(id*11.3))*.5); s*=.82+.36*n3.g; far=mix(far,mix(c*.86,s,j),near); bump_=j*.005*near; } c=far; c*=1.-.17*smoothstep(.46,.74,st.g*.6+n1.r*.45); wear_=0.; }
    else if(k>1.5&&k<2.5){ c*=.78+.40*n1.g; c=mix(c,c*vec3(1.22,1.16,1.10)+.012,smoothstep(.52,.78,n2.g)*.55); c*=.92+.16*n3.r; c=mix(c,vec3(.060,.042,.034),smoothstep(.46,.76,st.r*.62+n1.b*.44)*.20); bump_=n3.g*.004*near; }
    else if(k>2.5&&k<3.5){ float v=abs(n1.r-.5+(n2.b-.5)*.22); c*=.94+.10*n2.g; c=mix(c,c*vec3(.83,.85,.88),(1.-smoothstep(.0,.045,v))*.45*near); c*=1.-.16*smoothstep(.55,.8,st.g*.6+n1.g*.4); }
    else if(k>3.5&&k<4.5){ float row=q.y/.34,o=floor(row); vec3 tn=normalize(cross(dFdx(q),dFdy(q))); float u=(abs(tn.x)>abs(tn.z)?q.z:q.x)/.72+.5*mod(o,2.); vec2 e=abs(vec2(fract(u),fract(row))-.5); float j=smoothstep(.490,.474,e.x)*smoothstep(.485,.455,e.y); c*=.84+.30*fract(sin(dot(vec2(floor(u),o),vec2(12.9,78.2)))*437.5); c*=.88+.24*n3.r; c*=mix(1.,mix(.55,1.,j),near); c*=1.-.35*smoothstep(.5,.8,st.r*.6+n1.g*.4); bump_=j*.008*near; }
    else if(k>4.5&&k<5.5){ c*=.88+.20*n2.r; c=mix(c,vec3(.125,.118,.108),smoothstep(.46,.74,st.g*.52+n1.r*.30+n3.r*.18)*.38); bump_=n3.g*.003*near; }
    else if(k>7.5){ vec3 g=floor(q*95.); float h=fract(sin(dot(mod(g,289.),vec3(12.71,31.17,7.47)))*4375.85),fine=1.-smoothstep(4.,16.,distance(q,uEye)); c*=mix(1.,.72+.56*h,fine); c*=.95+.10*n2.g; c*=1.-.12*smoothstep(.5,.8,st.g*.6+n1.r*.4); }
    else if(k>6.5){ float o=floor(q.x/.86),h1=fract(sin(o*12.9)*437.5),l=1.05+.7*h1,u=q.z/l+h1*7.; vec2 e=abs(vec2(fract(q.x/.86),fract(u))-.5); float id=fract(sin(dot(vec2(o,floor(u)),vec2(12.9,78.2)))*437.5),j=max(step(.487,e.x),step(.5-.013*.86/l,e.y)); c*=.80+.34*id; c=mix(c,c*vec3(1.16,1.22,1.18),step(.86,fract(id*9.7))); c*=mix(1.,.55,j*near); c*=.90+.18*n2.g; c*=1.-.18*smoothstep(.5,.8,n1.r); }
    else if(k>5.5){ vec2 r=vec2(q.x*.848+q.z*.531,-q.x*.531+q.z*.848); vec2 t=r/.9,e=abs(fract(t)-.5); c*=.90+.16*fract(sin(dot(floor(t),vec2(12.9,78.2)))*437.5); c*=mix(1.,.62,step(.487,max(e.x,e.y))*near); c*=.93+.12*n2.g; c*=1.-.14*smoothstep(.5,.8,n1.r); }
    else c*=.82+.32*n2.g;
    diffuseColor.rgb=c; }`,
  fRough: 'roughnessFactor=vKm.y;', fNormal: /* glsl */`metalnessFactor=vKm.z; if(bump_!=0.){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx); float dt=dot(sx,R1); vec3 g=sign(dt)*(dFdx(bump_)*R1+dFdy(bump_)*R2); normal=normalize(abs(dt)*normal-clamp(g,-abs(dt)*1.2,abs(dt)*1.2)); }`,
  fEmis: 'if(vKm.w>4.5) totalEmissiveRadiance+=vKc*(vKm.w>5.5?mix(.15,2.6,uNight):1.6);' + (flood ? ` else { vec3 fn=inverseTransformDirection(normal,viewMatrix); totalEmissiveRadiance+=diffuseColor.rgb*uNight*vec3(1.,.66,.36)*${flood.toFixed(2)}*(.62-.38*fn.y+.14*fn.x)*mix(1.15,.62,smoothstep(2.,46.,vCW.y)); }` : '') });

export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// a frame standing at x, y, z whose front (+z) looks along heading h
export const at = (x, y, z, h = 0) => new THREE.Matrix4().makeRotationY(h).setPosition(x, y, z);
// pointed (or, with rise = half width, round) arch outline, from bottom left over the top to bottom right
export function arch(cx, y0, w, spring, rise, n = 6) {
  const h = w / 2, r = (rise * rise + h * h) / w, A = Math.acos(Math.max(-1, Math.min(1, (r - h) / r))), L = range(0, A, n).map(a => [r - h - Math.cos(a) * r, spring + Math.sin(a) * r]);
  return [[cx - h, y0], ...L.map(([x, y]) => [cx + x, y]), ...L.slice(0, -1).reverse().map(([x, y]) => [cx - x, y]), [cx + h, y0]];
}
// the scalloped arch of Mughal and Sikh buildings
export function scallop(cx, y0, w, spring, rise, lobes = 7, c = 0.09) {
  const base = arch(0, y0, w, spring, rise, 40).slice(1, -1), L = [0]; for (let i = 1; i < base.length; i++) L.push(L[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1])); const T = L.at(-1), n = lobes * 5, mid = [0, spring + rise * 0.2];
  const pts = range(0, 1, n).map(t => { let i = 1; while (i < L.length - 1 && L[i] < t * T) i++; const u = (t * T - L[i - 1]) / (L[i] - L[i - 1] || 1), x = base[i - 1][0] + (base[i][0] - base[i - 1][0]) * u, y = base[i - 1][1] + (base[i][1] - base[i - 1][1]) * u, dx = mid[0] - x, dy = mid[1] - y, l = Math.hypot(dx, dy) || 1, k = c * w * (1 - Math.abs(Math.sin(Math.PI * lobes * t))); return [cx + x + dx / l * k, y + dy / l * k]; });
  return [[cx - w / 2, y0], ...pts, [cx + w / 2, y0]];
}
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
const shape = (o, holes = []) => { const s = new THREE.Shape(o.map(p => new THREE.Vector2(...p))); s.holes = holes.map(h => new THREE.Path(h.map(p => new THREE.Vector2(...p)))); return new THREE.ShapeGeometry(s); };
// a flat wall in frame M with openings cut through it. holes: { p, d: depth, back: look of the back or null to see through }
export function pane(k, M, outline, holes, o) {
  const H = holes.map(h => Array.isArray(h) ? { p: h } : h), g = shape(outline, H.map(h => h.p)); k.add(g, { ...o.m, mat: M }); if (o.t && o.rear !== false) k.add(g, { ...(o.rear || o.m), mat: M, at: [0, 0, -o.t] });
  for (const h of H) { const d = h.d ?? o.t ?? 0.3, r = h.reveal || o.reveal || o.m; for (let i = 0; i < h.p.length; i++) { const a = h.p[i], b = h.p[(i + 1) % h.p.length]; k.quadPts([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -d], [a[0], a[1], -d], { ...r, mat: M }); } if (h.back) k.add(shape(h.p), { ...h.back, mat: M, at: [0, 0, -d] }); }
  if (o.t && o.edge !== false) for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; k.quadPts([a[0], a[1], 0], [a[0], a[1], -o.t], [b[0], b[1], -o.t], [b[0], b[1], 0], { ...(o.top && Math.min(a[1], b[1]) > 0.5 ? o.top : o.m), mat: M }); }
  return k;
}
// a flat strip that follows an arc, for pale edges and scales: centre, radii and angles in frame M
export const arcStrip = (k, M, cx, cy, r0, r1, a0, a1, z, o, n = 20) => { for (const [i, a] of range(a0, a1, n).slice(0, -1).entries()) { const b = a0 + (a1 - a0) * (i + 1) / n, P = (r, t) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r, z]; k.quadPts(P(r0, a), P(r1, a), P(r1, b), P(r0, b), { ...o, mat: M }); } return k; };
// ribbed onion dome. prof: [radius, height] from the bottom up
export function dome(k, x, y, z, s, prof, o, { ribs = 0, amp = 0.03, seg = 40, M } = {}) { const a = range(0, Math.PI * 2, seg); return k.surf(prof.map(([r, h]) => a.map(t => { const R = r * s * (1 + (ribs ? amp * Math.abs(Math.sin(t * ribs / 2)) * Math.min(1, r) : 0)), v = new THREE.Vector3(x + Math.sin(t) * R, y + h * s, z + Math.cos(t) * R); if (M) v.applyMatrix4(M); return [v.x, v.y, v.z]; })), o, true); }
export const ONION = [[0.86, 0], [0.96, 0.10], [1, 0.26], [0.99, 0.44], [0.92, 0.64], [0.79, 0.84], [0.60, 1.03], [0.39, 1.19], [0.21, 1.31], [0.10, 1.41], [0.05, 1.50]], CAP = [[1, 0], [0.99, 0.16], [0.93, 0.36], [0.82, 0.55], [0.64, 0.73], [0.42, 0.86], [0.20, 0.94], [0.05, 0.98]];
// put a finished kit into the scene
export function stand(scene, k, x = 0, y = 0, z = 0, h = 0, m = masonry(), cast = true) { const o = new THREE.Mesh(k.geo(), m); o.position.set(x, y, z); o.rotation.y = h; o.castShadow = cast; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; scene.add(o); return o; }
