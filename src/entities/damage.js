// Crash damage you can see. Every vehicle remembers how badly six places are hit (front and rear
// corners, both sides). The body shader folds the metal there, scrapes the paint, kills the lamps and
// cracks the glass; dentAt() gives the same movement to number plates and wheels.
import { clamp } from '../core/util.js';
export const FP = 0, FN = 1, RP = 2, RN = 3, SP = 4, SN = 5; // front/rear at +x and -x, side at +x and -x
const amp = hl => Math.min(0.46, hl * 0.21);

// lx, lz: where it was hit, in the vehicle's own frame; dv: speed change in m/s
export function dent(v, lx, lz, dv) {
  dv *= Math.sqrt(v.T.damageTaken ?? 1);
  if (dv < 1.2) return 0; const m = v.dm ||= new Float32Array(6), u = clamp(lx / (v.T.W / 2), -1, 1), w = clamp(lz / (v.T.L / 2), -1, 1), k = 0.06 + 0.8 * Math.pow(clamp((dv - 1) / 11), 0.8), add = (i, a) => { m[i] = Math.min(1, m[i] + a * (1 - m[i] * 0.35)); };
  if (Math.abs(w) > 0.74) { const f = w > 0 ? FP : RP, t = clamp(0.5 + u * 0.75); add(f, k * (0.25 + 0.85 * t)); add(f + 1, k * (0.25 + 0.85 * (1 - t))); }
  if (Math.abs(u) > 0.6) add(u > 0 ? SP : SN, k * (Math.abs(w) > 0.74 ? 0.35 : 1)); return k;
}
// Bullet damage: up to a dozen holes, where they went in, and tyres that have gone down
export const HOLES = 14;
export function hole(v, x, y, z, nx, ny, nz) { const L = v.holes ||= []; L.push([x, y, z, nx, ny, nz]); if (L.length > HOLES) L.shift(); }
export const smash = (v, nx, z) => { v.shot = (v.shot || 0) | (Math.abs(nx) > 0.6 ? nx > 0 ? 4 : 8 : z > 0 ? 1 : 2); };
export function puncture(v, i) {
  if (v.flats?.[i] || v.tyres || !v.T.wheels[i]) return false; const F = v.flats ||= v.T.wheels.map(() => 0); F[i] = 1; v.flatP = v.flatR = v.flatS = v.flatX = 0; v.flatN = 0;
  F.forEach((on, k) => { if (!on) return; const [x, r, z] = v.T.wheels[k], d = r * 0.14; v.flatN++; v.flatS += d / 4; if (v.T.bike) return; v.flatP += Math.sign(z) * d / (2 * (v.T.wb || 2.4)); v.flatR -= Math.sign(x) * d / (2 * v.T.W); v.flatX += Math.sign(x); }); return true;
}
export const patch = v => { v.holes = v.flats = null; v.shot = v.flatN = 0; };
export const heal = (v, f) => { if (v.dm) for (let i = 0; i < 6; i++) v.dm[i] = v.dm[i] * f < 0.01 ? 0 : v.dm[i] * f; };
export const wreck = v => { v.dm ||= new Float32Array(6); for (let i = 0; i < 6; i++) v.dm[i] = Math.max(v.dm[i], 0.7 + Math.random() * 0.3); };
// how far a point near the front or back has been pushed in, metres along z
export function dentAt(m, T, x, z) { if (!m) return 0; const t = clamp(0.5 + x / T.W), f = z > 0 ? 0 : 2, d = m[f] * t + m[f + 1] * (1 - t); return -Math.sign(z) * d * amp(T.L / 2) * 0.86 * clamp((Math.abs(z) / (T.L / 2) - 0.42) / 0.4); }
// years of Delhi parking: light scrapes on some cars from the start
export function scuffs(r) { const m = new Float32Array(6), n = 1 + (r() * 3 | 0); for (let i = 0; i < n; i++) m[r() * 6 | 0] = 0.06 + r() * 0.16; return m; }

export const DENT_PARS = 'attribute vec4 iDa,iDb; varying float vDm,vGd; varying vec3 vNo;';
// iDb.z is half the width, plus ten for the windscreen, twenty for the back window, forty and eighty for the sides at +x
// and -x when those have been shot or smashed
export const DENT_POS = /* glsl */`{ vec3 p0=transformed; float smashed=floor(iDb.z*.1), hw=max(iDb.z-smashed*10.,.05), hl=max(iDb.w,.05), u=p0.x/hw, v=p0.z/hl, s=smoothstep(-.75,.75,u), A=min(.46,hl*.21);
  float fr=mix(iDa.y,iDa.x,s), re=mix(iDa.w,iDa.z,s), hot=max(max(iDa.x,iDa.y),max(max(iDa.z,iDa.w),max(iDb.x,iDb.y))); vNo=normal; vDm=0.; vGd=0.;
  if(hot>.001){ float lo=1.-.82*smoothstep(.85,1.32,p0.y), f=fr*smoothstep(.42,1.,v), r=re*smoothstep(.42,1.,-v);
    float n1=1.-abs(fract(p0.x*.83+p0.y*.55+hl*.4)*2.-1.), n2=abs(fract(p0.y*1.7+p0.x*.6+p0.z*.5)*2.-1.)*2.-1., n3=abs(fract(p0.x*2.1-p0.y*.9+p0.z*.7)*2.-1.)*2.-1.;
    transformed.z+=(r-f)*A*lo*(.70+.30*n1);
    float hood=smoothstep(.55,.78,p0.y)*lo; transformed.y+=(f*exp(-pow((v-.70)/.17,2.))+.6*r*exp(-pow((v+.80)/.15,2.)))*A*.60*hood*(.8+.2*n1);
    transformed+=vec3(n2,n3,n2*n3)*(f+r)*lo*A*.12;
    float sd=(u>0.?iDb.x:iDb.y)*smoothstep(.45,.92,abs(u))*(1.-.55*smoothstep(.55,1.,abs(v)))*smoothstep(1.30,.92,p0.y);
    transformed.x-=sign(u)*sd*A*.36*(.60+.40*sin(p0.z*3.3+hl)*sin(p0.y*6.+.6))+sd*n2*A*.05;
    vDm=clamp(max((f+r)*lo,sd),0.,1.); vGd=clamp(max(mix(re,fr,smoothstep(-.25,.25,v)),(u>0.?iDb.x:iDb.y)*step(.6,abs(normal.x))),0.,1.); }
  if(smashed>.5){ float w=abs(normal.x)>.6?(u>0.?4.:8.):(v>0.?1.:2.); if(mod(floor(smashed/w),2.)>.5) vGd=max(vGd,.92); } }`;
// paint: creased metal catches light in facets, scrapes go down to primer and steel
export const DENT_COLOR = /* glsl */`if(vDm>.012){ float n=texture2D(uNoise,vLp.zy*vec2(.33,5.5)+vLp.x*vec2(.37,.21)).r*.5+texture2D(uNoise,vLp.zy*vec2(1.3,17.)+vLp.x*.7).g*.5, th=.79-vDm*.215;
  if(vKm.x>.5){ kScr=smoothstep(th,th+.05,n); float bare=smoothstep(th+.07,th+.12,n); diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.42+vec3(.05),vec3(.30,.30,.31),bare),kScr*.88); }
  float e=floor(vKm.w+.5); if(e==1.||e==2.){ kOut=smoothstep(.30,.42,vDm); diffuseColor.rgb*=1.-.80*kOut; } diffuseColor.rgb*=1.-.38*vDm*smoothstep(.35,.75,texture2D(uNoise,vLp.zy*.8+.37).g); }`;
export const DENT_NORMAL = /* glsl */`{ vec3 fnx=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); if(vDm>.012){ if(dot(fnx,normal)<0.) fnx=-fnx; vec2 b=texture2D(uNoise,vLp.zy*1.7+vLp.x).rg-.5; normal=normalize(mix(normal,fnx,min(.85,vDm*1.5))+(viewMatrix*vec4(b.x,b.y,b.x-b.y,0.)).xyz*min(1.,vDm*1.6)); } }`;
// glass: a star of cracks around the blow, with rings, finer as it gets worse
export const GLASS_COLOR = /* glsl */`float kCr=0.; if(vGd>.16){ bool sd=abs(vNo.x)>.7; vec2 q=sd?vLp.zy:vLp.xy, c=sd?vec2(.12,1.18):vec2(vLp.z>0.?-.28:.22,1.16); q-=c; float r=length(q), w=texture2D(uNoise,q*.45+.2).r-.5, NR=9.+floor(vGd*9.), a=atan(q.y,q.x)*NR/6.2832+w*1.5;
  float d=abs(fract(a)-.5)*6.2832/NR*r, x=fwidth(r)*.9, l1=1.-smoothstep(.0016,.0045+x,d), g=r*(4.5+vGd*5.)+w*2.4, d2=abs(fract(g)-.5)/(4.5+vGd*5.), l2=(1.-smoothstep(.0014,.004+x,d2))*step(.42,texture2D(uNoise,q*1.1).g); float reach=mix(.18,1.15,smoothstep(.16,.8,vGd));
  kCr=max(l1,l2)*smoothstep(reach,reach*.45,r)+(1.-smoothstep(.0,.055,r))*.7; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.68,.68),clamp(kCr,0.,1.)); }`;
