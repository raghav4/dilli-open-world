// High Security Registration Plates (HSRP). Sizes follow Rule 50 of the Central Motor Vehicles
// Rules; Delhi class letters and plate colours are listed in docs/FINDINGS.md. Every vehicle has its
// own number. One draw call covers all plates: the shader lays out ten characters from a glyph sheet.
import * as THREE from 'three';
import { city } from '../world/shared.js';

const CH = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', COLS = 8, ROWS = 5, CW = 128, CHH = 204;
// shape: 0 car 500x120 · 1 bus and truck 340x200 · 2 auto and two-wheeler rear 200x100 · 3 two-wheeler front 285x45
export const SHAPES = [[0.500, 0.120], [0.340, 0.200], [0.200, 0.100], [0.285, 0.045]];
const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ', two = n => String(n).padStart(2, '0');
// colours: 0 private white · 1 commercial yellow · 2 electric green · 3 electric commercial, green with yellow letters
export function newPlate(type, r) {
  const L = () => LET[r() * LET.length | 0], N = () => String(1 + (r() * 9998 | 0)).padStart(4, '0'), one = a => a[r() * a.length | 0];
  const cab = ['dzire', 'wagonr', 'ertiga'].includes(type) && r() < 0.24, kind = type === 'erick' ? 3 : type === 'ola' ? 2 : cab || ['auto', 'bus', 'truck', 'taxi', 'crane', 'carrier'].includes(type) ? 1 : ['punch', 'creta'].includes(type) && r() < 0.16 ? 2 : 0;
  const cls = { auto: 'R', bus: 'P', truck: one(['L', 'G']), crane: 'L', carrier: 'G', taxi: 'T', bike: 'S', activa: 'S', ola: 'S', erick: 'ER' }[type] || (cab ? one(['T', 'Y', 'R']) : 'C'), p = r(); let text;
  if (type === 'police') text = 'DL1C' + L() + L() + N(); else if (p < 0.58 || type === 'erick' || kind === 1 && !cab && type !== 'truck') text = 'DL' + (kind === 1 ? 1 : 1 + (r() * (type === 'erick' ? 9 : 13) | 0)) + cls + L() + (type === 'erick' ? '' : L()) + N(); else if (p < 0.78) text = 'UP' + one([16, 16, 14, 14, 80, 32, 13, 15]) + L() + L() + N(); else if (p < 0.94) text = 'HR' + one([26, 26, 51, 29, 13, 10, 72]) + L() + L() + N(); else text = one(['RJ14', 'PB65', 'CH01', 'UK07', 'MH12', 'KA05']) + L() + L() + N();
  if (text.length > 10) text = text.slice(0, 4) + text.slice(5); // two-digit Delhi office: one letter fewer, still ten characters
  return plateFor(text, kind, cab);
}
export function plateFor(text, kind = 0, cab = false) {
  const id = [...text].map(c => CH.indexOf(c)); return { text, kind, cab, code: [id[0] + id[1] * 64 + id[2] * 4096, id[3] + id[4] * 64 + id[5] * 4096, id[6] + id[7] * 64 + id[8] * 4096, id[9]] };
}
export const spaced = t => { const m = t.match(/^([A-Z]{2})(\d+)([A-Z]+)(\d{4})$/); return m ? `${m[1]} ${m[2]} ${m[3]} ${m[4]}` : t; };

function sheet() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textBaseline = 'alphabetic'; g.textAlign = 'center'; const at = i => [(i % COLS) * CW, (i / COLS | 0) * CHH];
  // red: letter shape · green: fine print stamped into the foil · blue: hologram
  g.globalCompositeOperation = 'lighter'; [...CH].forEach((s, i) => { const [x, y] = at(i); g.save(); g.beginPath(); g.rect(x, y, CW, CHH); g.clip(); g.fillStyle = '#f00'; g.font = '700 206px "DIN Alternate","Bahnschrift","Roboto Condensed","Arial Narrow",Arial,sans-serif'; const m = g.measureText(s), h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, ky = 150 / h, kx = s === 'I' || s === '1' ? Math.min(ky, 60 / w) : 100 / w; g.translate(x + CW / 2, y + 27 + 150 - m.actualBoundingBoxDescent * ky); g.scale(kx, ky); g.fillText(s, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 0); g.restore(); });
  g.fillStyle = '#0f0'; g.font = '700 15px Arial'; for (let i = 0; i < 36; i++) { const [x, y] = at(i); g.save(); g.beginPath(); g.rect(x, y, CW, CHH); g.clip(); g.translate(x + CW / 2, y + CHH / 2); g.rotate(-Math.PI / 4); for (let a = -8; a <= 8; a++) g.fillText('INDIA  INDIA  INDIA  INDIA  INDIA', (a % 2) * 24, a * 19); g.restore(); }
  { const [x, y] = at(36); g.save(); g.translate(x + 64, y + 102); g.strokeStyle = g.fillStyle = '#00f'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.beginPath(); g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(Math.cos(a) * 48, Math.sin(a) * 48); g.stroke(); } g.restore(); }
  { const [x, y] = at(37); g.fillStyle = '#f00'; g.font = '700 70px Arial'; g.fillText('IND', x + 64, y + 127, 118); }
  { const [x, y] = at(38); g.fillStyle = '#f00'; g.font = '700 24px "Courier New",monospace'; g.fillText('AA10473926', x + 64, y + 110, 124); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; return t;
}
const GLSL = /* glsl */`
varying vec2 vPu; varying vec4 vPc; varying vec4 vPk; uniform sampler2D uGly;
vec3 gly(float i,vec2 q,vec2 gx,vec2 gy){ vec2 c=vec2(mod(i,8.),floor(i/8.)), s=vec2(128.,204.)/1024.; return textureGrad(uGly,(c+clamp(q,.004,.996))*s,gx*s,gy*s).rgb; }
float chr(float n){ float p=n<3.?vPc.x:n<6.?vPc.y:n<9.?vPc.z:vPc.w; return floor(mod(p/pow(64.,mod(n,3.)),64.)); }
// letters on the plate at p (mm from the top left corner)
vec2 letters(vec2 p,vec2 gx,vec2 gy){
  float k=vPk.y, x0, pt, h, y0, y1, n; if(k<.5){ x0=58.; pt=42.8; h=74.; y0=60.; y1=60.; n=10.; } else if(k<1.5){ x0=78.; pt=49.; h=68.; y0=56.; y1=144.; n=5.; } else if(k<2.5){ x0=46.; pt=28.6; h=36.; y0=28.; y1=71.; n=5.; } else { x0=37.; pt=24.; h=31.; y0=22.5; y1=22.5; n=10.; }
  float r=n>5.5?0.:step((y0+y1)*.5,p.y), c=(p.x-x0)/pt, yc=mix(y0,y1,r), ch=h/.735; vec2 q=vec2(fract(c),(p.y-yc)/ch+.5); if(c<0.||c>=n||q.y<0.||q.y>1.) return vec2(0.); vec2 m=vec2(1./pt,1./ch); return gly(chr(floor(c)+r*5.),q,gx*m,gy*m).rg; }`;

export class Plates {
  constructor(scene, cap = 560) {
    const g = new THREE.BoxGeometry(1, 1, 1), a = (n, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }; this.c = a('iPc', 4); this.k = a('iPk', 4); this.cap = cap; this.n = 0;
    // iPk: colour, shape, headlamps on, dirt
    const mat = city(new THREE.MeshStandardMaterial({ roughness: 0.42 }), { uniforms: { uGly: { value: sheet() } }, vPars: 'attribute vec4 iPc,iPk; varying vec2 vPu; varying vec4 vPc,vPk;', vPos: 'vPu=normal.z>.5?uv:vec2(-1.); vPc=iPc; vPk=iPk;', fPars: GLSL,
      fColor: /* glsl */`float pGl=0.; { vec2 sz=vPk.y<.5?vec2(500.,120.):vPk.y<1.5?vec2(340.,200.):vPk.y<2.5?vec2(200.,100.):vec2(285.,45.); vec3 bg=vPk.x<.5?vec3(.86,.86,.84):vPk.x<1.5?vec3(.93,.62,.03):vec3(.05,.36,.13), ink=vPk.x<1.5?vec3(.018):vPk.x<2.5?vec3(.86):vec3(.93,.70,.06);
        if(vPu.x<0.) diffuseColor.rgb=vec3(.05); else { vec2 p=vec2(vPu.x,1.-vPu.y)*sz, gx=dFdx(p), gy=dFdy(p); float u=clamp(sz.y/110.,.45,1.3), aa=max(length(gx)+length(gy),.6)*.6;
          vec2 b=abs(p-sz*.5)-sz*.5+vec2(9.*u); float rr=length(max(b,0.))+min(max(b.x,b.y),0.)-9.*u; // distance to the rounded edge
          vec2 L=letters(p,gx,gy), L2=letters(p-vec2(1.1,1.4)*u,gx,gy); float d=-rr, rim=smoothstep(2.2*u-aa,2.2*u+aa,d)*(1.-smoothstep(5.2*u-aa,5.2*u+aa,d));
          vec3 col=bg*(1.+.32*(L.x-L2.x)); col=mix(col,ink*(1.+L.y*5.),L.x); col=mix(col,ink,rim);
          vec2 hs=vec2(vPk.y<.5?25.:vPk.y<1.5?40.:vPk.y<2.5?24.:18.,vPk.y<.5?31.:vPk.y<1.5?46.:vPk.y<2.5?25.:14.); float hz=vPk.y<.5?24.:vPk.y<1.5?34.:vPk.y<2.5?17.:13.;
          vec2 q=(p-hs)/hz; if(max(abs(q.x),abs(q.y))<.5){ vec2 e=vec2(1.,128./204.); float w=gly(36.,q*e*1.06+.5,gx*e/hz,gy*e/hz).b; float hue=dot(normalize(vCW-uEye),vec3(5.,9.,5.)); vec3 foil=.5+.32*cos(hue+vec3(0.,1.6,3.6)+q.x*2.); col=mix(mix(col,vec3(.62,.74,.80),.75),foil*vec3(.45,.75,1.),w); }
          float is=hz*1.35; q=(p-hs-vec2(0.,hz*1.02+2.*u))/is; if(max(abs(q.x),abs(q.y))<.5){ vec2 e=vec2(1.,128./204.); col=mix(col,vPk.x<1.5?vec3(.03,.10,.48):ink,gly(37.,q*e+.5,gx*e/is,gy*e/is).r); }
          if(vPk.y<2.5){ q=(p-vec2(hs.x+4.*u,sz.y-13.*u))/is; if(max(abs(q.x),abs(q.y))<.5){ vec2 e=vec2(1.,128./204.); col=mix(col,vec3(.12),.7*gly(38.,q*e+.5,gx*e/is,gy*e/is).r); } }
          for(int i=0;i<2;i++){ float s=length(p-vec2(i==0?sz.x*.30:sz.x*.70,vPk.y<.5?8.5:10.)); if(vPk.y<2.5) col=mix(col,vec3(.55),1.-smoothstep(2.6*u-aa,2.6*u+aa,s)); }
          float dn=texture2D(uNoise,p*.0021+vPk.w).r; col=mix(col,vec3(.30,.255,.19),clamp(vPk.w*.55*smoothstep(.45,.85,dn),0.,.5)); if(rr>0.) discard; diffuseColor.rgb=col; pGl=1.; } }`,
      fRough: 'roughnessFactor=.38;', fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*pGl*vPk.z*.34;' });
    const o = this.o = new THREE.InstancedMesh(g, mat, cap); o.frustumCulled = false; o.receiveShadow = true; o.count = 0; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(o);
  }
  begin() { this.n = 0; }
  put(M, pl, shape, on, dirt) { if (this.n >= this.cap) return; const i = this.n++; this.o.setMatrixAt(i, M); this.c.setXYZW(i, ...pl.code); this.k.setXYZW(i, pl.kind, shape, on, dirt); }
  end() { this.o.count = this.n; this.o.visible = this.n > 0; this.o.instanceMatrix.needsUpdate = this.c.needsUpdate = this.k.needsUpdate = true; }
}
