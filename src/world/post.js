// The camera pipeline: HDR scene -> contact shadows -> glow -> sun shafts -> motion blur -> film look.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from './shared.js';

const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const pass = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }));
const DEPTH = `uniform sampler2D tDepth; uniform mat4 uPI; vec3 vp(vec2 uv){ float d=texture2D(tDepth,uv).r; vec4 p=uPI*vec4(vec3(uv,d)*2.-1.,1.); return p.xyz/p.w; }`;
export class Post {
  constructor(renderer, q) {
    this.r = renderer; this.q = q; const H = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.ao2 = this.ao.clone(); this.rays = new THREE.WebGLRenderTarget(4, 4, H); this.mips = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, H));
    this.pi = { value: new THREE.Matrix4() }; const D = { tDepth: { value: this.main.depthTexture }, uPI: this.pi }; this.px = { value: new THREE.Vector2() };
    this.aoQ = pass({ ...D, uPx: this.px, uP: { value: 1 } }, `varying vec2 vUv; uniform vec2 uPx; uniform float uP; ${DEPTH}
      void main(){ vec3 p=vp(vUv); if(-p.z>170.){ gl_FragColor=vec4(1.); return; }
        vec3 dx1=vp(vUv+vec2(uPx.x,0.))-p, dx2=p-vp(vUv-vec2(uPx.x,0.)), dy1=vp(vUv+vec2(0.,uPx.y))-p, dy2=p-vp(vUv-vec2(0.,uPx.y));
        vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2));
        vec2 f=gl_FragCoord.xy; float a=fract(52.9829189*fract(dot(f,vec2(.06711056,.00583715))))*6.2832, o=0.; float R=1.5, sr=clamp(R*uP/-p.z,.004,.16);
        for(int i=0;i<12;i++){ float t=(float(i)+.5)/12.; float an=a+float(i)*2.39996; vec2 uv=vUv+vec2(cos(an),sin(an))*t*sr*vec2(uPx.x/uPx.y,1.); vec3 v=vp(uv)-p; float vv=dot(v,v), vn=dot(v,n)-.02*-p.z*.06-.015; float g=max(0.,1.-vv/(R*R)); o+=g*g*max(0.,vn/sqrt(vv+.0001)); }
        o=1.-clamp(o/12.*2.7,0.,1.); gl_FragColor=vec4(vec3(mix(o,1.,smoothstep(90.,170.,-p.z))),1.); }`);
    this.blurQ = pass({ ...D, tAO: { value: null }, uPx: this.px }, `varying vec2 vUv; uniform sampler2D tAO; uniform vec2 uPx; ${DEPTH} void main(){ float z=vp(vUv).z,s=0.,w=0.; for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){ vec2 u=vUv+(vec2(x,y)+.5)*uPx; float k=exp(-abs(vp(u).z-z)*5./(1.-z*.08)); s+=texture2D(tAO,u).r*k; w+=k; } gl_FragColor=vec4(vec3(s/max(w,.001)),1.); }`);
    this.downQ = pass({ t: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 uPx; uniform float uFirst; vec3 s(float x,float y){ vec3 c=texture2D(t,vUv+vec2(x,y)*uPx).rgb; if(uFirst>.5){ if(!(c.r+c.g+c.b<1e5)) c=vec3(0.); c=min(c,vec3(40.)); c/=1.+max(c.r,max(c.g,c.b))*.08; } return c; }
      void main(){ vec3 c=s(0.,0.)*.125+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125+(s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.))*.0625; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.2,l); } gl_FragColor=vec4(c,1.); }`);
    this.upQ = pass({ t: { value: null }, uPx: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) c+=texture2D(t,vUv+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(c/16.,1.); }`); this.upQ.material.blending = THREE.AdditiveBlending; this.upQ.material.transparent = true;
    this.rayQ = pass({ ...D, t: { value: this.main.texture }, uSun: { value: new THREE.Vector3() } }, `varying vec2 vUv; uniform sampler2D t; uniform sampler2D tDepth; uniform vec3 uSun; void main(){ vec2 d=(uSun.xy-vUv)/28.; vec2 u=vUv+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 c=vec3(0.); float w=1.; for(int i=0;i<28;i++){ if(texture2D(tDepth,clamp(u,0.,1.)).r>.99999) c+=min(texture2D(t,u).rgb,vec3(3.))*w; u+=d; w*=.955; } gl_FragColor=vec4(c/28.*uSun.z,1.); }`);
    this.finQ = pass({ ...D, t: { value: this.main.texture }, tAO: { value: this.ao2.texture }, tB: { value: this.mips[0].texture }, tR: { value: this.rays.texture }, uExp: { value: 1 }, uTime: U.uTime, uNight: U.uNight, uPrev: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() }, uBlur: { value: 0 }, uHurt: { value: 0 }, uAspect: { value: 1.6 }, uGrey: { value: 0 }, uTx: { value: new THREE.Vector2() }, uSharp: { value: 0.75 } }, `varying vec2 vUv; uniform vec2 uTx; uniform float uSharp; uniform sampler2D t,tAO,tB,tR; uniform float uExp,uTime,uNight,uBlur,uHurt,uAspect,uGrey; uniform mat4 uPrev,uInv; ${DEPTH}
      vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; vec3 a=c*(c+.0245786)-.000090537, b=c*(.983729*c+.4329510)+.238081; c=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
      vec3 S(float x,float y){ vec3 c=texture2D(t,vec2(x,y)).rgb; if(!(c.r+c.g+c.b<1e5)) c=vec3(0.); c=clamp(c,0.,60.); return c/(1.+max(c.r,max(c.g,c.b))); }
      vec3 crisp(vec2 uv){ vec2 sp=uv/uTx, p1=floor(sp-.5)+.5, f=sp-p1; vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w12=w1+w2, a=(p1-1.)*uTx, b=(p1+w2/w12)*uTx, e=(p1+2.)*uTx;
        vec3 c=S(b.x,a.y)*w12.x*w0.y+S(a.x,b.y)*w0.x*w12.y+S(b.x,b.y)*w12.x*w12.y+S(e.x,b.y)*w3.x*w12.y+S(b.x,e.y)*w12.x*w3.y; c/=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;
        vec3 n=S(uv.x,uv.y-uTx.y), s=S(uv.x,uv.y+uTx.y), l=S(uv.x-uTx.x,uv.y), r=S(uv.x+uTx.x,uv.y), mn=min(c,min(min(n,s),min(l,r))), mx=max(c,max(max(n,s),max(l,r))); vec3 am=sqrt(clamp(min(mn,1.-mx)/max(mx,.001),0.,1.)); vec3 w=-am*mix(.125,.2,uSharp);
        c=clamp((c+(n+s+l+r)*w)/(1.+4.*w),mn*.9,mx*1.04); c=clamp(c,0.,.985); return c/(1.-max(c.r,max(c.g,c.b))); }
      void main(){ vec2 uv=vUv; float d=texture2D(tDepth,uv).r; vec3 c=crisp(uv)*texture2D(tAO,uv).r;
        if(uBlur>.001){ vec4 w=uInv*vec4(vec3(uv,d)*2.-1.,1.); w/=w.w; vec4 q=uPrev*w; vec2 v=(uv-(q.xy/q.w*.5+.5))*uBlur; float near=smoothstep(5.,14.,-vp(uv).z); v*=near; float l=length(v); v*=min(1.,.035/max(l,1e-5)); vec3 s=c; float n=1.; for(int i=1;i<7;i++){ vec2 u=uv-v*(float(i)/6.); s+=texture2D(t,u).rgb*texture2D(tAO,u).r; n+=1.; } c=s/n; }
        c+=texture2D(tB,uv).rgb*.085+texture2D(tR,uv).rgb;
        vec2 e=(uv-.5)*vec2(uAspect,1.); c*=1.-dot(e,e)*.30; c*=uExp;
        c=aces(c*1.35); float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(l),c,1.15-.15*uNight); c+=mix(vec3(-.006,.001,.010),vec3(.012,.004,-.012),smoothstep(.0,.8,l))*(1.-uNight*.4); c=mix(c,c*c*(3.-2.*c),.20);
        c=mix(c,vec3(l)*vec3(1.05,.95,.9),uGrey); c=mix(c,vec3(.45,.02,.01)*l*2.+vec3(.10,0.,0.),uHurt*smoothstep(.15,.95,length(e)));
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
        float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*(.018+.016*uNight); gl_FragColor=vec4(c,1.); }`);
    this.sv = new THREE.Vector3(); this.vp = new THREE.Matrix4();
  }
  // msaa: samples for smooth edges, ao: contact shadows, rays: sun shafts
  set(q) { Object.assign(this.q, q); if (this.main.samples !== this.q.msaa) { this.main.samples = this.q.msaa; this.main.dispose(); } }
  size(w, h, pr) { const W = Math.round(w * pr), H = Math.round(h * pr); this.main.setSize(W, H); const hw = W >> 1, hh = H >> 1; this.ao.setSize(hw, hh); this.ao2.setSize(hw, hh); this.rays.setSize(W >> 2, H >> 2); this.px.value.set(1 / hw, 1 / hh); let a = hw, b = hh; for (const m of this.mips) { m.setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; } this.finQ.material.uniforms.uAspect.value = W / H; this.finQ.material.uniforms.uTx.value.set(1 / W, 1 / H); }
  render(scene, cam, o) {
    const r = this.r, go = (q, t) => { r.setRenderTarget(t); q.render(r); };
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); this.info = { calls: r.info.render.calls, tris: r.info.render.triangles };
    this.pi.value.copy(cam.projectionMatrixInverse); const auto = r.autoClear; r.autoClear = false;
    if (this.q.ao) { this.aoQ.material.uniforms.uP.value = cam.projectionMatrix.elements[5] * 0.5; go(this.aoQ, this.ao); this.blurQ.material.uniforms.tAO.value = this.ao.texture; go(this.blurQ, this.ao2); } else { r.setRenderTarget(this.ao2); r.setClearColor(0xffffff, 1); r.clear(); r.setClearColor(0, 1); }
    let src = this.main; this.mips.forEach((m, i) => { const u = this.downQ.material.uniforms; u.t.value = src.texture; u.uPx.value.set(1 / src.width, 1 / src.height); u.uFirst.value = i ? 0 : 1; go(this.downQ, m); src = m; });
    for (let i = this.mips.length - 1; i > 0; i--) { const u = this.upQ.material.uniforms; u.t.value = this.mips[i].texture; u.uPx.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); go(this.upQ, this.mips[i - 1]); }
    const s = this.sv.copy(U.uSunDir.value).multiplyScalar(1000).add(cam.position).project(cam), f = this.finQ.material.uniforms; const front = s.z < 1 && Math.abs(s.x) < 1.7 && Math.abs(s.y) < 1.7 && U.uNight.value < 0.8; const k = front ? 0.30 * (1 - U.uNight.value) * Math.max(0, 1.7 - Math.max(Math.abs(s.x), Math.abs(s.y))) * Math.min(1, U.uGlow.value) : 0;
    if (k > 0.005 && this.q.rays !== false) { this.rayQ.material.uniforms.uSun.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5, k); go(this.rayQ, this.rays); } else { r.setRenderTarget(this.rays); r.setClearColor(0, 1); r.clear(); }
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.uInv.value.copy(this.vp).invert(); f.uExp.value = o.exposure; f.uBlur.value = o.blur || 0; f.uHurt.value = o.hurt || 0; f.uGrey.value = o.grey || 0; go(this.finQ, null); f.uPrev.value.copy(this.vp); r.autoClear = auto;
  }
}
