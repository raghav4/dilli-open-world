// Turns footprints into buildings. One facade shader draws every wall: windows are cut into
// the wall with real depth, have rooms behind them, and light up at night.
import * as THREE from 'three';
import { openShopfronts, crossesShop } from './shopPlan.js';
import { city } from './shared.js';
import { KERB, inPoly } from './worldData.js';
import { rng, clamp } from '../core/util.js';
import { lod } from '../core/lod.js';
import { Kit, kitMaterial, instanced } from '../core/kit.js';
import { makeSigns, makeAds, SIGN_COLS, SIGN_ROWS, AD_COUNT } from './signs.js';

const PAINT = { // wall colours by style, sRGB
  0: ['#e9e4d8', '#ece8df', '#e4ddcd'], 1: ['#a9a396', '#b7b0a1', '#9b968c', '#c2b8a3', '#8f8a82'], 2: ['#6f7a80', '#5b6b75', '#7c8078', '#8a7f70'],
  3: ['#d9c9a5', '#cdb48c', '#c9a78e', '#b9c0b0', '#dcd6c8', '#c98f6b', '#a9b7bd', '#e0d2b0', '#b5654a', '#d3bfae', '#98553f'], 4: ['#b98a6a', '#c7b08c', '#a8644a', '#cdbfa3', '#b5a58c'], 5: ['#efe9dc'], 6: ['#8b8f90'], 7: ['#a5523a'],
};
const FACADE = {
  vPars: 'attribute vec4 aW,aS; attribute vec3 aC; varying vec4 vW; varying vec4 vS; varying vec3 vC,vN0;',
  vPos: 'vW=aW; vS=aS; vC=aC; vN0=normal;',
  fPars: /* glsl */`
    varying vec4 vW; varying vec4 vS; varying vec3 vC,vN0; uniform sampler2D tPl,tPn; vec3 fEm; float fRo,fMe; vec3 fNo;
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    // look into a box-shaped room behind the glass
    vec3 room(vec2 p,vec3 r,vec2 sz,float dep,vec2 id,float shop,out float lit){
      vec3 ir=1./(abs(r)+1e-4)*sign(r+1e-6); float tx=((r.x>0.?sz.x:0.)-p.x)*ir.x, ty=((r.y>0.?sz.y:0.)-p.y)*ir.y, tz=dep*ir.z; float t=min(tx,min(ty,tz)); vec3 q=vec3(p,0.)+r*t;
      float a=h21(id+7.),b=h21(id+13.); vec3 wall=mix(vec3(.62,.55,.42),mix(vec3(.38,.5,.52),vec3(.66,.45,.34),a),b*.6); vec3 c=wall;
      if(t==ty) c=r.y>0.?vec3(.72):vec3(.24,.19,.14); else if(t==tz){ if(shop>.5){ vec2 g=vec2(q.x/.17,q.y/.40); vec2 gi=floor(g),gf=fract(g); float k=h21(gi+id*3.), hue=h21(id+floor(gi.y*.5)+4.); vec3 goods=mix(vec3(.62,.52,.40),.5+.42*cos(6.283*(hue+k*.22+vec3(0.,.33,.67))),.55)*(.55+.6*k); c=mix(vec3(.30,.21,.13),goods,step(.10,gf.x)*step(.10,gf.y)*step(gf.y,.45+.45*k)*step(.12,k)); c*=1.-.35*step(2.5,q.y); } else { c*=.8; c=mix(c,vec3(.2,.13,.08),step(abs(q.x-sz.x*(.3+.4*a)),.55)*step(q.y,2.1)*step(.45,b)); } }
      else if(shop>.5){ vec2 g=vec2(q.z/.5,q.y/.4); float k=h21(floor(g)+id); c=mix(c*.6,mix(vec3(.55,.45,.34),.5+.4*cos(6.283*(k*.3+a+vec3(.1,.4,.7))),.5),step(.1,fract(g.y))*.7); }
      c*=1.-.5*q.z/dep; lit=step(shop>.5?.12:.52,h21(id+floor(uTime*.004+a*9.)*.0+21.)); return c; }`,
  fColor: /* glsl */`
    float st=floor(vS.x+.5), seed=vS.y, fh=vS.z; vec3 V=normalize(uEye-vCW), N=normalize(vN0), Tn=abs(N.y)>.9?vec3(1.,0.,0.):normalize(cross(N,vec3(0.,1.,0.))); vec3 vt=vec3(dot(V,Tn),V.y,max(dot(V,N),.12));
    float u=vW.x,v=vW.y,len=vW.z,hh=vW.w; fEm=vec3(0.); fRo=.9; fMe=0.; fNo=N;
    vec4 g1=texture2D(uNoise,vec2(u*.021+seed*3.,v*.006)), g2=texture2D(uNoise,vec2(u*.11+seed,v*.018)), g3=texture2D(uNoise,vec2(u,v)*.05+seed);
    vec3 pl=texture2D(tPl,vec2(u,v)*.25).rgb; vec4 pn=texture2D(tPn,vec2(u,v)*.25); vec3 wall=vC*pl; float px=max(fwidth(u),fwidth(v)); float nearF=1.-smoothstep(.02,.07,px);
    fNo=normalize(N+(Tn*(pn.x*2.-1.)+vec3(0.,1.,0.)*(pn.y*2.-1.))*.35*nearF);
    if(st<8.5||st>9.5){
      float bw=3.2,hw=.7,y0=.95,y1=2.45,dep=.2,mul=2.,fr=.06,blank=0.,shop=0.; vec3 trim=wall,gl=vec3(.025,.032,.036); float curtain=0.;
      float cy=floor(max(v,0.)/fh), floors=floor(hh/fh+.05); bool top=cy>=floors;
      if(st<.5){ bw=3.7; hw=1.42; y0=.62; y1=min(fh-.55,3.5); dep=.20; trim=vec3(.93,.91,.86); mul=8.; fr=.032; }
      else if(st<1.5){ bw=3.4; hw=1.7; y0=.95; y1=2.75; dep=.42; mul=3.; }
      else if(st<2.5){ bw=3.0; hw=1.5; y0=.85; y1=fh; dep=.03; mul=2.; curtain=1.; }
      else if(st<3.5){ bw=2.9+seed*.7; hw=.52+fract(seed*7.)*.38; y0=.95; y1=2.35; dep=.17; }
      else if(st<4.5){ bw=3.3; hw=1.05; y0=.85; y1=2.55; dep=.3; mul=3.; }
      else if(st<5.5){ bw=2.6; hw=.45; y0=.6; y1=2.5; dep=.3; mul=1.; }
      else if(st<6.5){ blank=1.; }
      else if(st<7.5){ bw=4.; hw=2.; y0=1.15; y1=3.1; dep=.6; mul=4.; }
      else if(st>9.5){ if(st<10.5){ bw=3.; hw=.84; y0=1.05; y1=min(fh-.6,2.95); dep=.62; mul=2.; } else if(st<12.5) blank=1.; else { bw=1.55; hw=.775; y0=0.; y1=fh; dep=.02; mul=1.; curtain=1.; fr=.035; } }
      else { bw=3.7; hw=1.6; y0=.0; y1=3.05; dep=.25; mul=3.; shop=1.; }
      if(vS.w>.5&&cy<.5){ shop=1.; bw=3.6; hw=1.6; y0=.0; y1=min(2.75,fh-.35); dep=.25; mul=3.; curtain=0.; }
      float n=max(1.,floor(len/bw+.25)); float cw=len/n; hw=min(hw,cw*.5-(hw>bw*.49?0.:.25)); float cx=floor(clamp(u/cw,0.,n-.001)); vec2 id=vec2(cx+floor(seed*977.),cy+floor(seed*331.)); vec2 p=vec2(u-cx*cw,v-cy*fh);
      float r0=h21(id); if(len<1.7||v<0.) blank=1.; if(st>2.5&&st<3.5&&shop<.5&&r0<.13) blank=1.; if(top&&curtain<.5||st>10.5&&st<12.5) blank=1.;
      // painted bands and trim
      if(st<.5){ float m=max(abs(p.x-cw*.5)-hw,max(y0-p.y,p.y-y1)); wall=mix(trim*pl*vC*1.04,wall,smoothstep(.17,.19,m)); wall*=1.-.35*(1.-smoothstep(0.,.05,abs(m-.19))); float lv=smoothstep(.02,.0,abs(p.y-.3))*.0; wall*=1.-lv; }
      if(st<.5){ float pe=min(p.x,cw-p.x); float pi1=1.-smoothstep(.20,.215,pe); wall=mix(wall,vC*pl*1.10,pi1); wall*=1.-.42*(1.-smoothstep(0.,.07,abs(pe-.25)))*nearF; wall*=1.-.25*(1.-smoothstep(0.,.03,abs(pe-.08)))*pi1*nearF; }
      if(st>9.5&&st<10.5){ float m=max(abs(p.x-cw*.5)-hw,max(y0-p.y,p.y-y1)); wall*=mix(1.12,.92,smoothstep(.28,.32,m)); wall*=1.-.3*(1.-smoothstep(0.,.05,abs(m-.30)))*nearF; wall*=mix(vec3(1.),vec3(1.05,.95,.88),g3.r); wall*=1.-.22*(1.-smoothstep(0.,.03,min(abs(fract(v/1.38)-.5),1.)*1.38))*nearF; }
      if(st>11.5&&st<12.5){ float row=floor(v/.62); float jt=min(abs(fract(v/.62)-.5)*.62,abs(fract(u/1.25+row*.5)-.5)*1.25); wall*=.86+.26*h21(vec2(row,floor(u/1.25+row*.5+.5))+3.); wall*=1.-.45*(1.-smoothstep(.0,.03,.31-abs(fract(v/.62)-.5)*.62))*nearF; wall*=vec3(1.18,1.06,1.); }
      if(st>.5&&st<1.5){ wall*=.93+.07*step(.5,fract(u/cw*2.)); wall*=1.-.35*(1.-smoothstep(.0,.03,abs(fract(u/1.7)-.5)*1.7))*nearF*.5; }
      if(st>3.5&&st<4.5){ float pil=step(cw*.5-.35,abs(p.x-cw*.5)); wall=mix(wall,vC*vec3(.80,.60,.50)*pl,pil); float br=smoothstep(.0,.08,fract(v*4.))*.12; wall*=.9+br; }
      if(st>6.5&&st<7.5){ wall*=.9+.12*smoothstep(0.,.05,fract(v*2.2)); }
      float inx=abs(p.x-cw*.5)-hw, iny=max(y0-p.y,p.y-y1), m0=max(inx,iny); float open=(1.-blank)*(1.-smoothstep(-px*.5,px*.5+.001,m0));
      if(open>.001){
        vec2 q=p-vt.xy/vt.z*dep; float qx=abs(q.x-cw*.5)-hw; bool ribbon=hw>=cw*.5-.01; vec3 wc; float wr=.08,wm=0.; vec3 we=vec3(0.);
        if((!ribbon&&qx>0.)||q.y<y0||q.y>y1){ wc=wall*(q.y<y0?.95:q.y>y1?.34:.58); wr=.9; }
        else {
          float along=(q.x-(cw*.5-hw))/(2.*hw)*mul; float fx=abs(fract(along+.5)-.5)*2.*hw/mul; float fy=min(q.y-y0,y1-q.y); float tran=abs(q.y-mix(y0,y1,.72)); float ed=min(fx,min(fy,shop>.5?tran:(st<.5||st>2.5?tran:9.))); if(st<.5){ float rows=5.; float ry=abs(fract((q.y-y0)/(y1-y0)*rows+.5)-.5)*(y1-y0)/rows; float third=min(abs(q.x-cw*.5+hw*.34),abs(q.x-cw*.5-hw*.34)); ed=min(min(fx,ry),min(min(third,min(fy,tran))-.045,9.)); }
          float fm=1.-smoothstep(fr-px*.5,fr+px*.5+.001,ed); float lit; vec3 rr=normalize(vec3(-vt.x,-vt.y,vt.z)); vec3 rc=room(vec2(clamp(q.x,0.,cw),clamp(q.y,0.,fh)),rr,vec2(cw,fh),shop>.5?5.:3.6,id,shop,lit);
          float closed=shop>.5?step(h21(id+3.),.16):0.; float cur=shop<.5&&curtain<.5?step(.62,h21(id+5.))*step(q.x,cw*.5+hw*(h21(id+6.)*1.6-.6)):0.;
          vec3 cc=mix(vec3(.55,.42,.3),.4+.35*cos(6.28*(h21(id+9.)+vec3(0.,.3,.6))),.6)*(.75+.25*sin(q.x*42.)); rc=mix(rc,cc,cur);
          vec3 warm=mix(vec3(1.,.70,.38),vec3(.85,.95,1.),step(.62,h21(id+2.)));
          we=rc*warm*lit*mix(shop>.5?.34:.0,shop>.5?1.15:.8,uNight)+rc*mix(.05,.004,uNight)*(1.-lit)*(1.-uNight); wc=gl; wr=.06;
          if(st<.5&&q.y>mix(y0,y1,.8)){ float bl=h21(vec2(floor(seed*41.),floor(cx/3.))); rc=bl>.72?vec3(.20,.12,.30):bl>.5?vec3(.62,.60,.54):bl>.4?vec3(.42,.10,.08):rc; wc=mix(wc,rc*.6,step(.4,bl)); wr=mix(wr,.8,step(.4,bl)); }
          if(curtain>.5){ vec3 tint=st>12.5?vec3(.13,.19,.22)*(.75+.5*h21(id+17.)):mix(vec3(.10,.16,.19),mix(vec3(.10,.13,.10),vec3(.17,.13,.09),step(.6,seed)),step(.33,seed)); float sp=1.-step(y0,p.y); wc=tint*mix(1.,.8,sp); wm=.78; wr=.07+.05*r0; we*=(1.-sp)*mix(.35,1.,uNight); fNo=normalize(N+(vec3(h21(id+1.),h21(id+2.),h21(id+4.))-.5)*.02); }
          vec3 fc=shop>.5?vec3(.13,.11,.10):st<.5?vec3(.80,.78,.73):st>2.5&&st<3.5?mix(vec3(.72,.70,.66),vec3(.22,.13,.08),step(.5,fract(seed*13.))):vec3(.30,.31,.32); if(curtain>.5) fc=vec3(.22,.24,.25);
          wc=mix(wc,fc,fm); wm*=1.-fm; wr=mix(wr,.5,fm); we*=1.-fm;
          if(closed>.5){ float sl=.5+.5*sin(q.y*70.); wc=mix(vec3(.36,.38,.40),mix(vec3(.12,.28,.36),vec3(.45,.13,.10),step(.5,r0)),.6)*(.65+.35*mix(.6,sl,nearF)); wr=.6; wm=.2; we=vec3(0.); }
        }
        wall=mix(wall,wc,open); fRo=mix(fRo,wr,open); fMe=mix(fMe,wm,open); fEm+=we*open; if(open>.5) fNo=curtain>.5?fNo:N;
      }
      // dirt: rain streaks under sills and parapets, black mould near the top, dust at the base
      float notGlass=1.-open; float streak=smoothstep(.50,.80,g2.r*.65+g1.g*.4); float under=blank>.5?0.:smoothstep(hw+.25,hw-.1,abs(p.x-cw*.5))*smoothstep(y0-1.1,y0,p.y)*step(p.y,y0); wall*=1.-notGlass*(streak*.24+under*streak*.45);
      float topd=smoothstep(2.4,0.,hh-v); wall*=1.-notGlass*topd*smoothstep(.36,.66,g2.g)*.42; 
    }
    wall=mix(wall,wall*vec3(.70,.60,.50),smoothstep(1.3,0.,v)*(.35+.5*g3.r)*step(.0,8.6-abs(st-9.)*.0)); wall*=mix(.80,1.,smoothstep(0.,1.5,v)); wall*=.90+.2*g3.g; diffuseColor.rgb=wall;`,
  fRough: 'roughnessFactor=fRo;', fNormal: 'normal=normalize((viewMatrix*vec4(fNo,0.)).xyz); metalnessFactor=fMe;', fEmis: 'totalEmissiveRadiance+=fEm;',
};

export class Mesher { constructor() { this.p = []; this.n = []; this.w = []; this.s = []; this.c = []; }
  quad(a, b, c, d, n, w, s, col) { const { p, n: N, w: W, s: S, c: C } = this; for (const [v, k] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { p.push(v[0], v[1], v[2]); N.push(n[0], n[1], n[2]); W.push(w[k][0], w[k][1], w[k][2], w[k][3]); S.push(...s); C.push(...col); } }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(this.w, 4)); g.setAttribute('aS', new THREE.Float32BufferAttribute(this.s, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 3)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m; } }

export const edgesOf = r => { const o = []; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, L = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]); if (L > 0.02) o.push({ ax: r[i], az: r[i + 1], bx: r[j], bz: r[j + 1], L, nx: (r[j + 1] - r[i + 1]) / L, nz: -(r[j] - r[i]) / L }); } return o; };
function miter(E, d) { return E.map((e, i) => { const q = E[(i + E.length - 1) % E.length], k = 1 + e.nx * q.nx + e.nz * q.nz, s = Math.min(1 / Math.max(k, 0.35), 2.2) * d; return [e.ax + (e.nx + q.nx) * s, e.az + (e.nz + q.nz) * s]; }); }
function band(M, E, y0, y1, out, col, seed, inner = 0) { // a moulding or slab that runs around the wall
  const O = miter(E, out), I = miter(E, -inner), s = [9, seed, 3, 0], w = (a, b, y) => [[0, y, b, 99], [0, y + .1, b, 99], [b, y + .1, b, 99], [b, y, b, 99]];
  E.forEach((e, i) => { const j = (i + 1) % E.length, a = O[i], b = O[j], c = I[i], d = I[j], W = w(0, e.L, 3); M.quad([a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]], [e.nx, 0, e.nz], W, s, col); M.quad([a[0], y1, a[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [b[0], y1, b[1]], [0, 1, 0], W, s, col); M.quad([c[0], y0, c[1]], [a[0], y0, a[1]], [b[0], y0, b[1]], [d[0], y0, d[1]], [0, -1, 0], W, s, col); });
}
export function flat(M, p, holes, y, up, col, seed, st = 9) {
  const V = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; }, c = V(p), h = (holes || []).map(V), all = c.concat(...h); let T; try { T = THREE.ShapeUtils.triangulateShape(c, h); } catch { return; }
  for (const t of T) { const [a, b, d] = t.map(i => all[i]); const cr = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x), v = (cr > 0) === up ? [a, d, b] : [a, b, d]; for (const q of v) { M.p.push(q.x, y, q.y); M.n.push(0, up ? 1 : -1, 0); M.w.push(q.x, 5 + Math.abs(q.y), 99, 999); M.s.push(st, seed, 3, 0); M.c.push(...col); } }
}
export const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

// The ends of each colonnade: paired columns, a round-arched window and a banded stone arch below
function blockEnds(world) {
  const out = []; for (const b of world.buildings) if (b.c) for (const c of b.c) { const n = c.length / 2, at = (i, sgn) => { const j = i + sgn; if (j < 0 || j >= n) return; const x = c[i * 2], z = c[i * 2 + 1], dx = c[j * 2] - x, dz = c[j * 2 + 1] - z, L = Math.hypot(dx, dz); if (L < 6.4) return; const ux = dx / L, uz = dz / L, px = x + ux * 3.05, pz = z + uz * 3.05, nx = uz * sgn, nz = -ux * sgn; if (out.some(e => Math.hypot(e[0] - px, e[1] - pz) < 13)) return; out.push([px, pz, Math.atan2(nx, nz), b.h]); };
    at(0, 1); at(n - 1, -1); for (let i = 1; i < n - 1; i++) { const a = Math.atan2(c[i * 2] - c[i * 2 - 2], c[i * 2 + 1] - c[i * 2 - 1]), q = Math.atan2(c[i * 2 + 2] - c[i * 2], c[i * 2 + 3] - c[i * 2 + 1]); if (Math.abs(Math.sin((a - q) / 2)) > 0.4) { at(i, 1); at(i, -1); } } }
  return out;
}
function pavilion(H) {
  const k = new Kit(), w = { color: '#e3ddcf', rough: 0.85 }, w2 = { color: '#d6cfbf', rough: 0.88 }, A = 4.3, up = H - A - 0.9;
  for (const s of [-2.25, 2.25]) { k.box(0.92, A, 1.0, { ...w2, at: [s, A / 2, -0.15] }); for (let i = 0; i < 8; i++) k.box(1.0, 0.44, 1.08, { ...w, at: [s, 0.27 + i * 0.52, -0.15] }); }
  const sh = new THREE.Shape(); sh.moveTo(-1.8, 1.9); sh.lineTo(-1.8, A); sh.lineTo(1.8, A); sh.lineTo(1.8, 1.9); sh.lineTo(1.45, 1.9); sh.absarc(0, 2.35, 1.45, 0, Math.PI, false); sh.lineTo(-1.45, 1.9); sh.closePath(); k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false, curveSegments: 14 }), { ...w, at: [0, 0, -0.45] });
  for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9 * Math.PI; k.box(0.05, 0.75, 0.02, { color: '#a59d8c', at: [Math.cos(t) * 1.86, 2.35 + Math.sin(t) * 1.86, 0.262], rot: [0, 0, t - Math.PI / 2] }); }
  k.box(5.7, 0.42, 1.15, { ...w, at: [0, A + 0.2, 0.05] }).box(5.5, up + 0.6, 0.3, { ...w, at: [0, A + 0.3 + up / 2, 0.02] });
  for (const s of [-2.38, -1.78, 1.78, 2.38]) k.cyl(0.19, 0.235, up - 0.75, { ...w, at: [s, A + 0.8 + (up - 0.75) / 2, 0.42] }, 14).box(0.56, 0.42, 0.56, { ...w2, at: [s, A + 0.6, 0.4] }).box(0.52, 0.2, 0.52, { ...w, at: [s, A + up + 0.13, 0.42] });
  const top = A + up - 1.55, arch = r => { const q = new THREE.Shape(); q.moveTo(-r, A + 1.0); q.lineTo(r, A + 1.0); q.lineTo(r, top); q.absarc(0, top, r, 0, Math.PI, false); q.closePath(); return q; }; k.add(new THREE.ShapeGeometry(arch(1.32), 16), { ...w2, at: [0, 0, 0.185] }).add(new THREE.ShapeGeometry(arch(1.12), 16), { color: '#1b2422', rough: 0.12, metal: 0.15, at: [0, 0, 0.2] }).add(new THREE.TorusGeometry(1.3, 0.09, 6, 20, Math.PI), { ...w, at: [0, top, 0.2] });
  for (const x of [-0.38, 0.38]) k.box(0.06, top - A + 0.05, 0.05, { color: '#d9d3c4', at: [x, (top + A + 1.0) / 2, 0.22] }); for (let i = 1; i < 6; i++) { const t = i / 6 * Math.PI; k.box(0.045, 1.08, 0.05, { color: '#d9d3c4', at: [Math.cos(t) * 0.55, top + Math.sin(t) * 0.55, 0.22], rot: [0, 0, t - Math.PI / 2] }); } for (const y of [A + 1.45, A + 1.95, top]) k.box(2.2, 0.06, 0.05, { color: '#d9d3c4', at: [0, y, 0.22] });
  k.box(5.9, 0.75, 1.3, { ...w, at: [0, H - 0.35, 0.15] }).box(6.2, 0.22, 1.6, { ...w, at: [0, H + 0.12, 0.2] }).box(5.2, 2.0, 0.9, { ...w2, at: [0, H + 1.2, 0.02] }).box(5.6, 0.22, 1.25, { ...w, at: [0, H + 2.25, 0.08] }).box(3.0, 0.9, 0.8, { ...w, at: [0, H + 2.8, 0] }).box(3.4, 0.18, 1.05, { ...w, at: [0, H + 3.3, 0.04] }).box(1.7, 1.2, 0.12, { color: '#cfc8b8', rough: 0.9, at: [0, H + 1.2, 0.48] }); return k.geo();
}

export function buildCity(world, T, scene) {
  const mat = city(new THREE.MeshStandardMaterial(), { ...FACADE, uniforms: { tPl: { value: T.plaster.map }, tPn: { value: T.plaster.nor } } });
  const C = 240, chunks = new Map(), at = (x, z) => { const k = Math.floor(x / C) + ',' + Math.floor(z / C); if (!chunks.has(k)) chunks.set(k, new Mesher()); return chunks.get(k); };
  const signs = { p: [], n: [], u: [] }, ads = { p: [], n: [], u: [] }, ac = [], tanks = [], huts = [], plants = [], r = rng(1931);
  const ends = blockEnds(world);
  world.shops = [];
  const roadNear = (x, z, nx, nz) => { for (let d = 2; d < 15; d += 2) if (world.roadSD(x + nx * d, z + nz * d) < 0) return true; return false; };
  const sheet = (S, e, u0, u1, y0, y1, out, col, row, cols, rows) => { const P = t => [e.ax + (e.bx - e.ax) * t / e.L + e.nx * out, e.az + (e.bz - e.az) * t / e.L + e.nz * out], a = P(u0), b = P(u1), U0 = (col + 0.01) / cols, U1 = (col + 0.99) / cols, V0 = 1 - (row + 0.985) / rows, V1 = 1 - (row + 0.015) / rows; const q = [[a, y0, U1, V0], [a, y1, U1, V1], [b, y1, U0, V1], [a, y0, U1, V0], [b, y1, U0, V1], [b, y0, U0, V0]]; for (const [p, y, uu, vv] of q) { S.p.push(p[0], y, p[1]); S.n.push(e.nx, 0, e.nz); S.u.push(uu, vv); } };
  const shopSigns = (E, y0, y1, prob, out = 0.14) => { for (const e of E) { if (e.L < 4) continue; const n = Math.max(1, Math.round(e.L / 7.4)), w = e.L / n; for (let k = 0; k < n; k++) if (r() < prob) { if (out > 0.2) { const t = (k + 0.5) * w / e.L, x = e.ax + (e.bx - e.ax) * t, z = e.az + (e.bz - e.az) * t; if (ends.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.9 + Math.min(3.2, w / 2 - 0.25))) continue; } const i = (r() * 44) | 0; if (out > .2 && crossesShop(world.shops, e, k * w, (k + 1) * w)) continue; sheet(signs, e, k * w + 0.25, Math.min(k * w + 0.25 + 6.4, (k + 1) * w - 0.25), y0, y1, out, i % SIGN_COLS, (i / SIGN_COLS) | 0, SIGN_COLS, SIGN_ROWS); } } };

  for (const b of world.buildings) {
    let cx = 0, cz = 0; for (let i = 0; i < b.p.length; i += 2) { cx += b.p[i]; cz += b.p[i + 1]; } cx /= b.p.length / 2; cz /= b.p.length / 2; b.cx = cx; b.cz = cz;
    const M = at(cx, cz), st = b.s, H = b.h, base = b.m || 0, seed = b.v, pal = PAINT[st] || PAINT[3], col = lin(b.w ? '#e6e1d4' : pal[(seed * 997 | 0) % pal.length]), E = edgesOf(b.p), rings = [E, ...(b.o || []).map(edgesOf)];
    let ext = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { ext = Math.min(ext, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } world.bgrid.add(b, ext, z0, x1, z1); b.box = [ext, z0, x1, z1];
    const wall = (E, y0, y1, S, col, vb = y0) => { for (const e of E) { const w = [[0, y0 - vb, e.L, y1 - vb], [0, y1 - vb, e.L, y1 - vb], [e.L, y1 - vb, e.L, y1 - vb], [e.L, y0 - vb, e.L, y1 - vb]]; M.quad([e.ax, y0, e.az], [e.ax, y1, e.az], [e.bx, y1, e.bz], [e.bx, y0, e.bz], [e.nx, 0, e.nz], w, S(e), col); } };
    const solid = (E, h) => { for (const e of E) world.addWall(e.ax, e.az, e.bx, e.bz, h); };
    if (st === 11) { if (base < 2.5) for (const q of rings) solid(q, H); continue; } // drawn in icons.js
    if (st === 6) { flat(M, b.p, b.o, H, true, lin('#77797a'), seed); flat(M, b.p, b.o, H - 0.3, false, lin('#9a9c9d'), seed); band(M, E, H - 0.3, H, 0.02, lin('#8d8f90'), seed); for (const e of E) if (e.L > 3) for (let t = 1; t < e.L; t += 9) { const x = e.ax + (e.bx - e.ax) * t / e.L - e.nx * 0.5, z = e.az + (e.bz - e.az) * t / e.L - e.nz * 0.5; huts.push([x, H / 2 - 0.15, z, 0.3, H - 0.3, 0.3, 0]); world.addPost(x, z, 0.2, H); } continue; }
    if (b.g) { // Connaught Place block: arcade below, plastered upper floors above
      const A = 4.3, white = lin('#e8e2d4'), fh = Math.min(4.6, (H - A - 0.6)), fl = H > 14 ? 3.6 : fh;
      for (const g of b.g) { const G = [openShopfronts(world, edgesOf(g.p), H), ...(g.o || []).map(edgesOf)]; for (const q of G) { wall(q, 0, A, e => [8, (seed + e.ax * 0.013) % 1, A, 0], lin('#d8cdb8')); solid(q, H); } shopSigns(G[0].filter(e => { const x = e.ax * .5 + e.bx * .5 + e.nx * 1.5, z = e.az * .5 + e.bz * .5 + e.nz * 1.5; return inPoly(x, z, b.p); }), 3.15, 3.95, 0.93); }
      const arc = E.filter(e => b.c.some(c => { for (let i = 2; i < c.length; i += 2) if (Math.abs(c[i - 2] - e.ax) + Math.abs(c[i - 1] - e.az) < 0.1 && Math.abs(c[i] - e.bx) + Math.abs(c[i + 1] - e.bz) < 0.1) return true; })); shopSigns(arc, A + 0.12, A + 0.92, 0.85, 0.24); for (const e of arc) for (let t = 1; t < e.L - 0.5; t += 0.9 + r() * 1.1) if (r() < 0.8) plants.push([e.ax + (e.bx - e.ax) * t / e.L - e.nx * 0.75, H + 0.85, e.az + (e.bz - e.az) * t / e.L - e.nz * 0.75, r() * 6, 0.55 + r() * 0.75]);
      flat(M, b.p, b.o, A, false, white, seed); for (const q of rings) wall(q, A, H, () => [0, seed, fl, 0], col, A + 0.45);
      band(M, E, A - 0.12, A + 0.32, 0.16, white, seed); band(M, E, H - 0.12, H + 0.28, 0.5, white, seed, 0.3); if (H > 14) for (let y = A + 0.45 + fl; y < H - 1; y += fl) band(M, E, y - 0.1, y + 0.06, 0.18, white, seed);
      wall(E, H + 0.28, H + 1.05, () => [9, seed, 3, 0], white); band(M, E, H + 1.05, H + 1.17, 0.1, white, seed, 0.3);
    } else {
      const lv = Math.max(1, Math.round((H - base) / (st === 2 ? 3.7 : st === 1 ? 3.5 : 3.2))), fh = (H - base) / lv, front = E.map(e => base < 1 && (st === 1 || st === 3 || st === 4 || st === 2) && e.L > 5 && roadNear((e.ax + e.bx) / 2, (e.az + e.bz) / 2, e.nx, e.nz) && (st !== 3 || seed > 0.35 || Math.hypot(cx, cz) < 340)); const F = new Map(E.map((e, i) => [e, front[i]]));
      for (const q of rings) { wall(q, base, H, e => [st, seed, fh, F.get(e) ? 1 : 0], col); if (base < 2.5) solid(q, H); }
      shopSigns(E.filter(e => F.get(e)), base + fh - 0.42, base + fh + 0.4, st === 3 ? 0.85 : 0.5);
      const trim = st === 1 ? col.map(v => v * 1.08) : st === 3 ? lin('#d8d0c0') : lin('#b9ae9c');
      if (st === 1 || st === 7) for (let k = 1; k <= lv; k++) band(M, E, base + k * fh - 0.32, base + k * fh, 0.55, trim, seed); else if (st === 3 && lv < 7) for (let k = 1; k < lv; k++) band(M, E, base + k * fh - 0.2, base + k * fh - 0.1, 0.42, trim, seed); else if (st === 4 || st === 5) band(M, E, H - 0.35, H, 0.4, trim, seed);
      if (st !== 2 || H < 20) for (const q of rings) { wall(q, H, H + 0.85, () => [9, seed, 3, 0], col.map(v => v * 0.95)); const I = miter(q, -0.2); q.forEach((e, i) => { const a = I[i], c = I[(i + 1) % q.length], w = [[0, 9, e.L, 99], [0, 9, e.L, 99], [e.L, 9, e.L, 99], [e.L, 9, e.L, 99]]; M.quad([a[0], H, a[1]], [c[0], H, c[1]], [c[0], H + 0.85, c[1]], [a[0], H + 0.85, a[1]], [-e.nx, 0, -e.nz], w, [9, seed, 3, 0], col); M.quad([e.ax, H + 0.85, e.az], [a[0], H + 0.85, a[1]], [c[0], H + 0.85, c[1]], [e.bx, H + 0.85, e.bz], [0, 1, 0], w, [9, seed, 3, 0], trim); }); }
      if (base > 2) flat(M, b.p, b.o, base, false, col, seed);
      if (st === 3 || st === 4 || st === 1) for (const e of E) { if (e.L < 3) continue; const bw = st === 3 ? 2.9 + seed * 0.7 : st === 4 ? 3.3 : 3.4, n = Math.max(1, Math.floor(e.L / bw + 0.25)), cw = e.L / n; for (let k = F.get(e) ? 1 : 0; k < lv; k++) for (let i = 0; i < n; i++) if (r() < (st === 3 ? 0.2 : 0.1)) { const t = (i + 0.5) * cw / e.L; ac.push([e.ax + (e.bx - e.ax) * t + e.nx * 0.24, base + k * fh + 0.62, e.az + (e.bz - e.az) * t + e.nz * 0.24, Math.atan2(e.nx, e.nz)]); } }
      if (st === 1 && H > 25 && seed > 0.45 || st === 4 && seed > 0.8) { const e = E.reduce((a, q) => q.L > a.L ? q : a); const i = (r() * AD_COUNT) | 0, w = Math.min(14, e.L * 0.8); sheet(ads, e, (e.L - w) / 2, (e.L + w) / 2, H + 1.2, H + 1.2 + w / 2, 0.0, i % 2, (i / 2) | 0, 2, AD_COUNT / 2); huts.push([(e.ax + e.bx) / 2 - e.nx * 0.35, H + 1.2 + w / 4, (e.az + e.bz) / 2 - e.nz * 0.35, w, w / 2 + 0.6, 0.35, Math.atan2(e.nx, e.nz)]); }
    }
    flat(M, b.p, b.o, H, true, lin(['#8d8678', '#7a756b', '#9c8f7a', '#857c70'][(seed * 91 | 0) % 4]), seed);
    // rooftop clutter
    const w = x1 - ext, d = z1 - z0, inside = (x, z, m) => inPoly(x, z, b.p) && inPoly(x + m, z, b.p) && inPoly(x - m, z, b.p) && inPoly(x, z + m, b.p) && inPoly(x, z - m, b.p) && !(b.o || []).some(h => inPoly(x, z, h)); if (base > 40) continue;
    for (let k = 0, n = clamp(w * d / 160, 1, 9); k < n; k++) { const x = ext + r() * w, z = z0 + r() * d; if (inside(x, z, 1.4)) tanks.push([x, H, z, 0.8 + r() * 0.35]); }
    for (let k = 0, n = clamp(w * d / 700, 1, 4); k < n; k++) { const x = ext + r() * w, z = z0 + r() * d; if (inside(x, z, 3)) huts.push([x, H + 1.3, z, 3 + r() * 2.5, 2.6, 2.6 + r() * 2, seed * 3]); }
  }
  for (const M of chunks.values()) if (M.p.length) scene.add(lod(M.mesh(mat), 2300, 420));
  // low-cost skyline outside the playable map, so the city does not just stop
  { const F = new Mesher(), B = world.bounds; for (let x = B.x0 - 640; x < B.x1 + 640; x += 58) for (let z = B.z0 - 640; z < B.z1 + 640; z += 58) { if (x > B.x0 - 30 && x < B.x1 + 30 && z > B.z0 - 30 && z < B.z1 + 30) continue; if (x < B.x0 && z > 1450 && z < 2700) continue; /* the President's estate: no towers there */ if (r() < 0.22) continue; const tall = r() < 0.07, st = tall ? 1 + (r() * 2 | 0) : r() < 0.75 ? 3 : 4, w = 12 + r() * 20, d = 12 + r() * 20, h = tall ? 28 + r() * 45 : 7 + r() * 11, cx = x + r() * 18, cz = z + r() * 18, seed = r(), p = [cx - w / 2, cz - d / 2, cx + w / 2, cz - d / 2, cx + w / 2, cz + d / 2, cx - w / 2, cz + d / 2], pal = PAINT[st], col = lin(pal[(seed * 997 | 0) % pal.length]); if (world.holy.within(cx, cz, 26)) continue; for (const e of edgesOf(p)) F.quad([e.ax, 0, e.az], [e.ax, h, e.az], [e.bx, h, e.bz], [e.bx, 0, e.bz], [e.nx, 0, e.nz], [[0, 0, e.L, h], [0, h, e.L, h], [e.L, h, e.L, h], [e.L, 0, e.L, h]], [st, seed, 3.3, 0], col); flat(F, p, null, h, true, lin('#857c70'), seed); } const m = F.mesh(mat); m.castShadow = false; scene.add(m); }
  // instanced extras
  const inst = (g, m, list, f, far = 520) => { const T = new Map(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3(); for (const v of list) { const w = f(v), k = Math.floor(w[0][0] / C) + ',' + Math.floor(w[0][2] / C); if (!T.has(k)) T.set(k, []); T.get(k).push(w); } for (const L of T.values()) { const o = new THREE.InstancedMesh(g, m, L.length); L.forEach(([a, sc, rot], i) => { M.compose(p.set(...a), q.setFromAxisAngle(Y, rot), s.set(...sc)); o.setMatrixAt(i, M); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); o.matrixAutoUpdate = false; scene.add(lod(o, far, 160)); } };
  world.columns = world.columns.filter(c => !ends.some(e => Math.hypot(e[0] - c[0], e[1] - c[1]) < 2.75)); for (const H of [10.2, 11.6]) { const L = ends.filter(e => e[3] === H); if (L.length) scene.add(instanced(pavilion(H), kitMaterial(), L, e => [e[0], 0, e[1], e[2]], { cull: false })); } for (const e of ends) for (const q of [-2.25, 2.25]) world.addPost(e[0] + Math.cos(e[2]) * q, e[1] - Math.sin(e[2]) * q, 0.55, 4.3);
  const colM = new THREE.LatheGeometry([[0.44, 0], [0.44, 0.32], [0.37, 0.36], [0.37, 0.46], [0.315, 0.52], [0.30, 1.7], [0.265, 3.68], [0.27, 3.72], [0.34, 3.78], [0.36, 3.88], [0.45, 3.96], [0.46, 4.2]].map(p => new THREE.Vector2(...p)), 16);
  const plaster = city(new THREE.MeshStandardMaterial({ color: '#e6dfd0', map: T.plaster.map, normalMap: T.plaster.nor, roughness: 0.85 }), { fColor: 'diffuseColor.rgb*=mix(vec3(.62,.52,.43),vec3(1.),smoothstep(.1,1.1,vCW.y+texture2D(uNoise,vCW.xz*.3+vCW.y*.1).r*.5)); diffuseColor.rgb*=.85+.25*texture2D(uNoise,vec2(vCW.x+vCW.z,vCW.y*.2)*.4).g;' });
  inst(colM, plaster, world.columns, c => [[c[0], 0.1, c[1]], [1, 1, 1], 0], 1200); for (const c of world.columns) world.addPost(c[0], c[1], 0.36, 4.3);
  { const p = [], n = [], u = [], q = rng(5), a = new THREE.Vector3(), d = new THREE.Vector3(), Q = new THREE.Quaternion(); for (let i = 0; i < 16; i++) { const c = [(q() - 0.5) * 0.8, 0.35 + q() * 0.75, (q() - 0.5) * 0.6], s = 0.42; Q.setFromEuler(new THREE.Euler(q() * 6, q() * 6, q() * 6)); a.set(s, 0, 0).applyQuaternion(Q); d.set(0, s, 0).applyQuaternion(Q); for (const [i1, j1] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { p.push(c[0] + a.x * i1 + d.x * j1, c[1] + a.y * i1 + d.y * j1, c[2] + a.z * i1 + d.z * j1); const l = Math.hypot(c[0], c[1], c[2]) || 1; n.push(c[0] / l, 0.4 + c[1] / l * 0.6, c[2] / l); u.push(i1 / 2 + 0.5, j1 / 2 + 0.5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); scene.add(instanced(g, city(new THREE.MeshStandardMaterial({ map: T.leafDark.map || T.leafDark, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8 }), { fNormal: 'normal=normalize(vNormal);' }), plants, v => v, { cull: false })); const pot = new THREE.CylinderGeometry(0.22, 0.16, 0.36, 8).translate(0, 0.18, 0); scene.add(instanced(pot, city(new THREE.MeshStandardMaterial({ color: '#8f4a2e', roughness: 0.9 })), plants, v => [v[0], v[1] - 0.05, v[2], 0, 1], { cull: false })); }
  const acG = new THREE.BoxGeometry(0.85, 0.6, 0.42), acM = city(new THREE.MeshStandardMaterial({ color: '#c9c7bd', roughness: 0.6 }), { vPars: 'varying vec3 vO,vON;', vPos: 'vO=position; vON=normal;', fPars: 'varying vec3 vO,vON;', fColor: 'if(vON.z>.5){ float ra=length(vO.xy-vec2(-.12,0.)); float gr=step(ra,.24)*(.35+.65*step(.5,fract(ra*26.))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05),step(ra,.24)*(1.-gr*.4)); } diffuseColor.rgb*=.7+.5*texture2D(uNoise,vCW.xy*.3+vCW.z*.1).r;' }); inst(acG, acM, ac, a => [[a[0], a[1], a[2]], [1, 1, 1], a[3]]);
  const tg = new THREE.LatheGeometry([[0.6, 0], [0.62, 0.4], [0.6, 0.8], [0.58, 1.15], [0.2, 1.4], [0, 1.45]].map(p => new THREE.Vector2(...p)), 9); inst(tg, city(new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.55 })), tanks, t => [[t[0], t[1] + 0.1, t[2]], [t[3], t[3], t[3]], 0], 800);
  inst(new THREE.BoxGeometry(1, 1, 1), city(new THREE.MeshStandardMaterial({ color: '#a89f8f', map: T.plaster.map, roughness: 0.9 }), { fColor: 'diffuseColor.rgb*=.7+.5*texture2D(uNoise,vec2(vCW.x+vCW.z,vCW.y)*.12).g;' }), huts, h => [[h[0], h[1], h[2]], [h[3], h[4], h[5]], h[6]], 1100);
  const board = (S, map, em) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2)); const m = new THREE.Mesh(g, city(new THREE.MeshStandardMaterial({ map, roughness: 0.45 }), { fEmis: `totalEmissiveRadiance+=diffuseColor.rgb*mix(${em[0]},${em[1]},uNight);` })); m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); };
  board(signs, makeSigns(), ['.10', '.8']); board(ads, makeAds(), ['.05', '1.5']);
  return mat;
}
