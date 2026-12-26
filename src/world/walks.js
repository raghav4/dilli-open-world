// Footpaths outside the parks, laid as paving where the map has them, and the canals, tanks and pools.
// Lines and outlines are from OpenStreetMap; the paving pattern and the stone edging are my own choice.
import * as THREE from 'three';
import { city, mapUV } from './shared.js';
import { KERB } from './worldData.js';
import { CUT_GLSL } from './sites.js';
import { lod } from '../core/lod.js';

const TILE = 300;
export function buildWalks(world, T, scene) {
  const tiles = new Map(), at = (x, z) => { const k = Math.floor(x / TILE) + ',' + Math.floor(z / TILE); let t = tiles.get(k); if (!t) tiles.set(k, t = { p: [], u: [] }); return t; }; const Y = KERB + 0.014;
  world.walks.forEach((q, n) => {
    const p = q.p, m = p.length / 2, hw = q.w / 2, L = [], R = [], S = [0], kind = q.k === 's' ? 3 : p[1] > 1880 ? 2 : (n * 7919 % 10) < 6 ? 0 : 1; if (m < 2) return;
    for (let i = 0; i < m; i++) { const dir = (a, b) => { const x = p[b * 2] - p[a * 2], z = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }; const a = i ? dir(i - 1, i) : dir(0, 1), b = i < m - 1 ? dir(i, i + 1) : a, tx = a[0] + b[0], tz = a[1] + b[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, k = hw / Math.max(0.45, nx * -a[1] + nz * a[0]); L.push([p[i * 2] + nx * k, p[i * 2 + 1] + nz * k]); R.push([p[i * 2] - nx * k, p[i * 2 + 1] - nz * k]); if (i) S.push(S[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1])); }
    for (let i = 1; i < m; i++) { const t = at(p[i * 2 - 2], p[i * 2 - 1]); for (const [v, s, u] of [[L[i - 1], S[i - 1], hw], [L[i], S[i], hw], [R[i], S[i], -hw], [L[i - 1], S[i - 1], hw], [R[i], S[i], -hw], [R[i - 1], S[i - 1], -hw]]) { t.p.push(v[0], Y, v[1]); t.u.push(s, u, hw + kind * 100); } }
  });
  const mat = city(new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { uniforms: { tP: { value: T.paver.map } }, vPars: 'attribute vec3 aU; varying vec3 vU3;', vPos: 'vU3=aU;', fPars: 'varying vec3 vU3; uniform sampler2D tP; uniform vec4 uPit;' + CUT_GLSL, fColor: /* glsl */`{ if(dug(vCW.xz)) discard; // the stepwell and the sunken courts are open
      vec2 pd=vCW.xz-uPit.xy, pl=vec2(pd.x*uPit.w-pd.y*uPit.z,pd.x*uPit.z+pd.y*uPit.w); if(abs(pl.x)<1.96&&pl.y>-3.31&&pl.y<3.1) discard; // the metro stairs nearest to the player are open
      float kind=floor(vU3.z/100.+.001), hw=vU3.z-kind*100., ed=hw-abs(vU3.y); if(texture2D(uMap,${mapUV('vCW.xz')}).r*255.-128.<1.) discard; float near=1.-smoothstep(14.,60.,distance(vCW,uEye)); vec4 n=texture2D(uNoise,vCW.xz*.09),m=texture2D(uNoise,vCW.xz*.6); vec3 c;
      if(kind<.5){ c=texture2D(tP,vU3.xy*.36).rgb*vec3(1.02,.97,.92); }
      else if(kind<1.5){ vec2 q=vU3.xy/vec2(.6,.6), f=abs(fract(q)-.5); float j=smoothstep(.465,.485,max(f.x,f.y)); c=vec3(.36,.345,.315)*(.82+.3*fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5)); c*=1.-.45*j*near; }
      else if(kind<2.5){ vec2 q=vU3.xy/vec2(.9,.45); q.x+=mod(floor(q.y),2.)*.5; vec2 f=abs(fract(q)-.5); float j=smoothstep(.47,.488,max(f.x,f.y)); c=mix(vec3(.36,.155,.105),vec3(.45,.235,.165),fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5)); c*=1.-.4*j*near; }
      else { float s=fract(vU3.x/.32); c=vec3(.40,.375,.33)*mix(.62,1.08,smoothstep(.0,.16,s)); }
      c*=.72+.42*n.r+.18*m.g; float kb=1.-smoothstep(.115,.13,ed); float jt=smoothstep(.0,.03,abs(fract(vU3.x/.9)-.5)); c=mix(c,vec3(.43,.41,.37)*(.75+.4*m.r)*mix(.5,1.,jt),kb); c=mix(c,vec3(.24,.20,.145),smoothstep(.52,.78,n.g)*.45); diffuseColor.rgb=c; }` });
  for (const t of tiles.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(t.p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(t.u, 3)); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(lod(o, 650)); }
  return water(world, scene);
}

function water(world, scene) {
  const wet = city(new THREE.MeshStandardMaterial({ color: '#16241f', roughness: 0.07, metalness: 0.0, envMapIntensity: 1.25 }), { fColor: 'vec4 wn=texture2D(uNoise,vCW.xz*.012); diffuseColor.rgb=mix(vec3(.020,.040,.032),vec3(.045,.062,.040),wn.r);', fNormal: '{ float wt=uTime*.035, far=1.-smoothstep(30.,220.,distance(vCW,uEye)); vec4 a=texture2D(uNoise,vCW.xz*.11+vec2(wt,wt*.6)),b=texture2D(uNoise,vCW.xz*.27-vec2(wt*.7,wt)); normal=normalize(normal+(viewMatrix*vec4((a.r+b.g-1.)*.10*far,0.,(a.b+b.r-1.)*.10*far,0.)).xyz); }' }), edge = city(new THREE.MeshStandardMaterial({ roughness: 0.8 }), { fColor: 'vec4 en=texture2D(uNoise,vCW.xz*.4); diffuseColor.rgb=mix(vec3(.40,.20,.145),vec3(.52,.46,.38),step(.5,texture2D(uNoise,vCW.xz*.0021).r))*(.7+.5*en.r);' });
  let n = 0; for (const p of world.parks) { if (p.k !== 'w' || p.p.length < 6 || world.cut(p.p[0], p.p[1], 2)) continue; let a = 0; const m = p.p.length / 2, ring = []; for (let i = 0; i < m; i++) { const j = (i + 1) % m; a += p.p[i * 2] * p.p[j * 2 + 1] - p.p[j * 2] * p.p[i * 2 + 1]; ring.push(new THREE.Vector2(p.p[i * 2], p.p[i * 2 + 1])); } if (Math.abs(a / 2) < 60) continue; const s = Math.sign(a);
    const T = THREE.ShapeUtils.triangulateShape(ring, []), g = new THREE.BufferGeometry(), v = [], w = []; for (const t of T) { const [A, B, C] = t.map(i => ring[i]), up = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) < 0; for (const q of up ? [A, B, C] : [A, C, B]) v.push(q.x, KERB + 0.05, q.y); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const o = new THREE.Mesh(g, wet); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o);
    const e = [], en = [], quad = (P, N) => { for (const i of [0, 1, 2, 0, 2, 3]) { e.push(...P[i]); en.push(...N); } }; for (let i = 0; i < m; i++) { const A = ring[i], B = ring[(i + 1) % m], L = A.distanceTo(B); if (L < 0.05) continue; const nx = (B.y - A.y) / L * s, nz = -(B.x - A.x) / L * s, h = KERB + 0.24, W = 0.55, P = (q, k, y) => [q.x + nx * k, y, q.y + nz * k]; const f = s > 0 ? q => q : q => [q[1], q[0], q[3], q[2]]; quad(f([P(A, 0, h), P(B, 0, h), P(B, W, h), P(A, W, h)]), [0, 1, 0]); quad(f([P(A, W, h), P(B, W, h), P(B, W, 0.1), P(A, W, 0.1)]), [nx, 0, nz]); quad(f([P(A, 0, 0.1), P(B, 0, 0.1), P(B, 0, h), P(A, 0, h)]), [-nx, 0, -nz]); world.addWall(A.x + nx * W, A.y + nz * W, B.x + nx * W, B.y + nz * W, 0.6, false, 99); }
    { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(e, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(en, 3)); edge.side = THREE.DoubleSide; const o = new THREE.Mesh(q, edge); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(lod(o, 900, 90)); } n++; }
  return n;
}
