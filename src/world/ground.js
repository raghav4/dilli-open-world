// Asphalt, pavements, kerbs, lawns and painted road markings.
import * as THREE from 'three';
import { city, MAP_SIZE, MAP_Z, mapUV } from './shared.js';
import { lod } from '../core/lod.js';
import { KERB } from './worldData.js';
import { Grid } from '../core/util.js';
import { CUT_GLSL } from './sites.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COMMON = /* glsl */`
uniform sampler2D tA,tAn,tP,tPn,tG,tGn,tD,tDn;
vec4 cm; vec3 gN; float gR,slab=0.; uniform vec4 uPit; // the metro stairs nearest to the player are open
${CUT_GLSL}
bool pit(vec2 w){ if(dug(w)) return true; vec2 d=w-uPit.xy; vec2 l=vec2(d.x*uPit.w-d.y*uPit.z,d.x*uPit.z+d.y*uPit.w); return abs(l.x)<1.96&&l.y>-3.31&&l.y<3.1; }
vec3 nT(vec4 t,float s){ return vec3((t.x*2.-1.)*s,1.,(t.y*2.-1.)*s); }`;
const NORMAL = `normal=normalize((viewMatrix*vec4(normalize(gN),0.)).xyz);`;

export function buildGround(world, T, scene) {
  const uniforms = { tA: { value: T.asphalt.map }, tAn: { value: T.asphalt.nor }, tP: { value: T.paver.map }, tPn: { value: T.paver.nor }, tG: { value: T.grass.map }, tGn: { value: T.grass.nor }, tD: { value: T.dirt.map }, tDn: { value: T.dirt.nor } };
  const plane = new THREE.PlaneGeometry(MAP_SIZE + 1400, MAP_SIZE + 1400).rotateX(-Math.PI / 2).translate(0, 0, MAP_Z);
  const roadM = city(new THREE.MeshStandardMaterial({ roughness: 1 }), { uniforms, fPars: COMMON, fColor: /* glsl */`
    vec2 w=vCW.xz; if(pit(w)) discard; cm=texture2D(uMap,${mapUV('w')}); float sd=(cm.r*255.-128.)/15.8;
    vec4 n1=texture2D(uNoise,w*.011),n2=texture2D(uNoise,w*.07+.3); float near=1.-smoothstep(25.,90.,distance(vCW,uEye));
    vec3 a=texture2D(tA,w*.31).rgb; a=mix(a,texture2D(tA,w.yx*.083+.2).rgb,.45);
    float patchy=smoothstep(.62,.66,n1.g)*.35+smoothstep(.58,.8,n1.r)*.25; a*=1.-patchy*.55; a*=.82+n2.r*.4;
    float dust=smoothstep(-1.7,-.05,sd); a=mix(a,vec3(.33,.28,.215)*(.6+n2.g*.7),dust*.5);
    float crack=smoothstep(.012,.0,abs(n2.b-.5+(n1.a-.5)*.05))*smoothstep(.45,.6,n1.r); a*=1.-crack*.45*near;
    float oil=smoothstep(.70,.80,n2.g)*smoothstep(.4,.6,n1.b); a*=1.-oil*.35;
    a*=mix(.55,1.,smoothstep(0.,1.6,cm.b*10.2));
    diffuseColor.rgb=a; vec4 an=texture2D(tAn,w*.31); gN=nT(an,.9*near); gR=mix(.93,.5,oil*.7)-patchy*.12;`,
    fRough: 'roughnessFactor=gR;', fNormal: NORMAL });
  const road = new THREE.Mesh(plane, roadM); road.receiveShadow = true; road.matrixAutoUpdate = false; scene.add(road);

  const walkM = city(new THREE.MeshStandardMaterial({ roughness: 1 }), { uniforms, fPars: COMMON, fColor: /* glsl */`
    vec2 w=vCW.xz; cm=texture2D(uMap,${mapUV('w')}); float sd=(cm.r*255.-128.)/15.8; if(sd<.02||pit(w)) discard;
    float gs=(cm.g*255.-128.)/15.8; vec4 n1=texture2D(uNoise,w*.013),n2=texture2D(uNoise,w*.09); float near=1.-smoothstep(25.,100.,distance(vCW,uEye));
    float cp=1.-smoothstep(318.,326.,length(w));
    vec3 p=texture2D(tP,w*.5).rgb*.88; vec4 pn=texture2D(tPn,w*.5);
    vec3 d=mix(texture2D(tD,w*.23).rgb,texture2D(tD,w.yx*.061).rgb,.5); vec4 dn=texture2D(tDn,w*.23);
    { float wd=cm.b*10.2; float arc=cp*(1.-smoothstep(3.45,3.6,wd))*step(.03,wd); vec2 sl=abs(fract(w/.95)-.5)*.95; float jn=smoothstep(.462,.472,max(sl.x,sl.y)); vec3 sc=vec3(.135,.14,.145)*(.75+.5*n2.r+.35*texture2D(uNoise,floor(w/.95)*.137).r); float warm=smoothstep(.47,.53,texture2D(uNoise,floor(w/70.)*.219+.37).r+(length(w)<215.?.06:-.04)); sc=mix(sc,vec3(.40,.20,.13)*(.75+.5*n2.r+.3*texture2D(uNoise,floor(w/.95)*.137).r),warm); float strip=max(1.-smoothstep(.10,.12,abs(wd-1.15)),1.-smoothstep(.10,.12,abs(wd-2.75))); sc=mix(sc,vec3(.42,.40,.36),strip*(1.-warm)); sc=mix(sc,vec3(.62,.46,.12),warm*(1.-smoothstep(.13,.15,abs(wd-2.0)))*(.7+.3*step(.3,fract(w.x*9.))*step(.3,fract(w.y*9.)))); sc*=1.-.35*jn*near; p=mix(p,sc,arc); slab=arc; }
    float pave=max(cp,1.-smoothstep(3.6,3.9,sd)); float scrub=smoothstep(.70,.82,n1.g)*(1.-pave)*.7*smoothstep(2.,5.,cm.b*10.2);
    vec3 g=mix(texture2D(tG,w*.45).rgb,texture2D(tG,w.yx*.13).rgb,.5); vec4 gn=texture2D(tGn,w*.45);
    g=mix(g,g*vec3(1.28,1.08,.8),smoothstep(.45,.8,n1.r)); vec3 yd=texture2D(tA,w*.27).rgb*1.25; yd=mix(yd,vec3(.30,.265,.21),.22+.25*n2.g); vec2 cj=abs(fract(w/3.1)-.5); float cjn=smoothstep(.488,.496,max(cj.x,cj.y))*near; vec3 cc=vec3(.335,.32,.295)*(.72+.42*n2.r+.16*texture2D(uNoise,floor(w/3.1)*.173).g)*(1.-.45*cjn);
    float wB=cm.b*10.2, useC=1.-smoothstep(1.75,1.95,wB+(n2.r-.5)*.2); yd=mix(yd,cc,useC); float eg=(n2.g-.5)*1.6+(n1.b-.5)*5.+(texture2D(uNoise,w*.33).r-.5)*.7, tar=1.-smoothstep(5.2,6.1,wB+eg), bare=1.-tar; // tarmac fades out into earth with a ragged edge
      vec3 er=d*mix(vec3(1.06,.97,.84),vec3(.80,.72,.60),smoothstep(.35,.7,n1.b)); float lit=smoothstep(.60,.74,texture2D(uNoise,w*.61).g*.6+n1.a*.45); er=mix(er,vec3(.20,.13,.07),lit*.45*near); float thin=smoothstep(.40,.66,n1.r*.55+texture2D(uNoise,w*.21).b*.5)*bare*(1.-pave); d=mix(yd,er,bare); dn=mix(vec4(.5,.5,dn.zw),dn,.25+.75*bare); scrub=max(scrub,thin*.62);
    float grassy=1.-smoothstep(-.10,.12,gs+(n2.b-.5)*.35); grassy=max(grassy,scrub*.85);
    vec3 c=mix(d,p,pave); c=mix(c,g,grassy);
    float stain=smoothstep(.5,.85,n1.r*.55+n2.r*.5); c*=1.-stain*.26*(1.-grassy); c*=.86+n2.g*.26;
    c=mix(c,vec3(.33,.12,.07),smoothstep(.80,.88,n2.a*.6+n2.g*.5)*.35*pave*(1.-grassy));
    c*=mix(.5,1.,smoothstep(0.,2.4,cm.b*10.2));
    diffuseColor.rgb=c; gN=mix(mix(nT(dn,.8),nT(pn,1.),pave),nT(gn,1.1),grassy); gN=mix(vec3(0.,1.,0.),gN,near); gR=mix(mix(.95,mix(pn.z,.38+.25*n2.g,slab),pave),.96,grassy); gN=mix(gN,vec3(0.,1.,0.),slab*.85);`,
    fRough: 'roughnessFactor=gR;', fNormal: NORMAL });
  const walk = new THREE.Mesh(plane, walkM); walk.position.y = KERB; walk.updateMatrix(); walk.matrixAutoUpdate = false; walk.receiveShadow = true; scene.add(walk);
  scene.add(...kerbs(world), ...markings(world));
  return { road, walk };
}

// Follow the road outline with marching squares and stand a kerb stone along it.
function kerbs(world) {
  const tiles = new Map(); let pos, nor, uv; const at = (x, z) => { const k = Math.floor(x / 300) + ',' + Math.floor(z / 300); let t = tiles.get(k); if (!t) tiles.set(k, t = { pos: [], nor: [], uv: [] }); ({ pos, nor, uv } = t); }; const S = 1, B = world.bounds, nx = Math.ceil((B.x1 - B.x0) / S), nz = Math.ceil((B.z1 - B.z0) / S);
  let prev = new Float32Array(nx + 1), cur = new Float32Array(nx + 1); for (let i = 0; i <= nx; i++) prev[i] = world.roadSD(B.x0 + i * S, B.z0);
  const P = [0, 0, 0, 0, 0, 0, 0, 0];
  const strip = (ax, az, bx, bz) => { at(ax, az); // road lies on the left of a->b
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.02) return; const ox = -dz / L, oz = dx / L; const along = Math.abs(dx) > Math.abs(dz) ? [ax, bx] : [az, bz], w = 0.17, h = KERB + 0.012;
    const q = (a, b, c, d, n, u) => { for (const v of [a, b, c, a, c, d]) { pos.push(...v); nor.push(...n); } uv.push(u[0], 0, u[0], 1, u[1], 1, u[0], 0, u[1], 1, u[1], 0); };
    q([ax, 0, az], [ax, h, az], [bx, h, bz], [bx, 0, bz], [-ox, 0, -oz], along); q([ax, h, az], [ax + ox * w, h, az + oz * w], [bx + ox * w, h, bz + oz * w], [bx, h, bz], [0, 1, 0], along);
  };
  for (let j = 1; j <= nz; j++) {
    const z = B.z0 + j * S; for (let i = 0; i <= nx; i++) cur[i] = world.roadSD(B.x0 + i * S, z);
    for (let i = 0; i < nx; i++) {
      const a = prev[i], b = prev[i + 1], c = cur[i + 1], d = cur[i], m = (a < 0) + (b < 0) * 2 + (c < 0) * 4 + (d < 0) * 8; if (m === 0 || m === 15) continue;
      const x = B.x0 + i * S, y = z - S; P[0] = x + S * a / (a - b); P[1] = y; P[2] = x + S; P[3] = y + S * b / (b - c); P[4] = x + S * d / (d - c); P[5] = y + S; P[6] = x; P[7] = y + S * a / (a - d);
      const e = (s, t) => { let ax = P[s * 2], az = P[s * 2 + 1], bx = P[t * 2], bz = P[t * 2 + 1]; const mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / L, oz = (bx - ax) / L; if (world.roadSD(mx + ox * 0.4, mz + oz * 0.4) < world.roadSD(mx - ox * 0.4, mz - oz * 0.4)) strip(bx, bz, ax, az); else strip(ax, az, bx, bz); };
      if (m === 5) { e(0, 1); e(2, 3); } else if (m === 10) { e(0, 3); e(1, 2); } else { const s = []; if ((a < 0) !== (b < 0)) s.push(0); if ((b < 0) !== (c < 0)) s.push(1); if ((c < 0) !== (d < 0)) s.push(2); if ((d < 0) !== (a < 0)) s.push(3); e(s[0], s[1]); }
    }
    [prev, cur] = [cur, prev];
  }
  const m = city(new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), { vPars: 'varying vec2 vK;', vPos: 'vK=uv;', fPars: 'varying vec2 vK;', fColor: /* glsl */`
    float st=step(.5,fract(vK.x/1.6)); vec4 kn=texture2D(uNoise,vCW.xz*.21),kb=texture2D(uNoise,vCW.xz*.006);
    vec3 stone=vec3(.46,.43,.39)*(.75+kn.r*.5); vec3 paint=mix(vec3(.045),vec3(.72,.56,.10),st); float worn=smoothstep(.48,.78,kn.g*.6+kn.b*.45); float on=step(.30,kb.g);
    vec3 kc=mix(stone,paint,on*(1.-worn*.75)); float jt=smoothstep(.0,.03,abs(fract(vK.x/.8)-.5)); diffuseColor.rgb=kc*mix(.45,1.,jt)*mix(.7,1.,vK.y);` });
  return [...tiles.values()].map(t => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t.uv, 2)); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; return lod(mesh, 700); });
}

function markings(world) {
  const tiles = new Map(), Y = 0.012; let pos, col; const tile = (x, z) => { const k = Math.floor(x / 300) + ',' + Math.floor(z / 300); let t = tiles.get(k); if (!t) tiles.set(k, t = { pos: [], col: [] }); ({ pos, col } = t); };
  const quad = (x, z, ux, uz, len, wid, c = 0) => { tile(x, z); const hx = ux * len / 2, hz = uz * len / 2, wx = -uz * wid / 2, wz = ux * wid / 2; for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) { pos.push(x + hx * a + wx * b, Y, z + hz * a + wz * b); col.push(c); } };
  const J = new Grid(24), near = (x, z) => { let hit = false; J.near(x, z, 0, j => { if (Math.hypot(j[0] - x, j[1] - z) < j[2] + 3) hit = true; }); return hit; }; for (const j of world.junctions) { const r = j[2] + 3; J.add(j, j[0] - r, j[1] - r, j[0] + r, j[1] + r); }
  const zeb = (x, z) => world.crossings.some(c => Math.abs(c[0] - x) < 4 && Math.abs(c[1] - z) < 4);
  for (const r of world.roads) {
    if (!/secondary|tertiary/.test(r.h) || r.w < 7) continue; const lanes = r.l, p = r.p, lw = r.w / lanes; let s = 0;
    const offs = []; for (let k = 1; k < lanes; k++) offs.push(-r.w / 2 + k * lw);
    for (let i = 2; i < p.length; i += 2) { const L = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (L < 0.05) continue; const ux = (p[i] - p[i - 2]) / L, uz = (p[i + 1] - p[i - 1]) / L;
      for (let d = 0; d < L; d += 1.5) { const seg = Math.min(1.5, L - d), m = d + seg / 2, x = p[i - 2] + ux * m, z = p[i - 1] + uz * m; s += seg; if (near(x, z) || zeb(x, z)) continue; if (s % 9 < 3) for (const o of offs) quad(x - uz * o, z + ux * o, ux, uz, seg, 0.13); for (const e of [-1, 1]) { const o = e * (r.w / 2 - 0.35), ex = x - uz * o, ez = z + ux * o; if (world.roadSD(ex - uz * e * 0.8, ez + ux * e * 0.8) > 0.1) quad(ex, ez, ux, uz, seg + 0.02, 0.11, 1); } } }
  }
  for (const c of world.crossings) { const ux = Math.sin(c[2]), uz = Math.cos(c[2]); for (let o = -c[3] / 2 + 0.5; o < c[3] / 2 - 0.3; o += 1) quad(c[0] - uz * o, c[1] + ux * o, ux, uz, 3.2, 0.5); }
  for (const c of world.signals) { const ux = Math.sin(c[2]), uz = Math.cos(c[2]); quad(c[0] - ux * 0.5, c[1] - uz * 0.5, -uz, ux, c[3] - 0.8, 0.4); }
  const m = city(new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { vPars: 'attribute float aC; varying float vC;', vPos: 'vC=aC;', fPars: 'varying float vC;', fColor: /* glsl */`
    vec4 mn=texture2D(uNoise,vCW.xz*.37),mb=texture2D(uNoise,vCW.xz*.03); float mrd=(texture2D(uMap,${mapUV('vCW.xz')}).r*255.-128.)/15.8; if(mrd>-.02) discard;
    diffuseColor.rgb=mix(vec3(.72,.71,.67),vec3(.70,.55,.16),vC*.0)*(.8+mn.r*.3); diffuseColor.a=(1.-smoothstep(.42,.72,mn.b*.55+mb.r*.5))*.86;` });
  return [...tiles.values()].map(t => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(t.col, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(t.pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.matrixAutoUpdate = false; return lod(mesh, 600); });
}
export { mergeGeometries };
