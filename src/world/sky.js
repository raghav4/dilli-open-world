// Time of day: sun path, sky colours, haze, stars, and the reflections that go with them.
import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { U, SKY } from './shared.js';
import { clamp, lerp, smooth } from '../core/util.js';

// sun height in degrees -> look. Colours are linear light.
const KEYS = [
  { e: -12, z: [.020, .026, .050], h: [.200, .140, .100], s: [.46, .56, .86], i: 1.05, g: .0, f: .0014, x: 2.25 },
  { e: -4, z: [.045, .060, .14], h: [.27, .150, .115], s: [.9, .42, .3], i: .30, g: .7, f: .0016, x: 1.55 },
  { e: 2, z: [.11, .17, .33], h: [.72, .40, .235], s: [1, .43, .16], i: 2.0, g: 1.5, f: .0018, x: 1.05 },
  { e: 11, z: [.17, .30, .56], h: [.86, .68, .48], s: [1, .68, .38], i: 5.0, g: 1.35, f: .0016, x: .92 },
  { e: 28, z: [.17, .345, .70], h: [.74, .75, .73], s: [1, .87, .70], i: 6.2, g: .8, f: .00125, x: .82 },
  { e: 60, z: [.15, .33, .72], h: [.68, .74, .78], s: [1, .94, .84], i: 6.6, g: .5, f: .0011, x: .78 },
];
const NOTHING = new THREE.Frustum(); for (const p of NOTHING.planes) p.set(new THREE.Vector3(0, 1, 0), -1e9); // a view that holds nothing
export class Sky {
  constructor(scene, renderer, shadowSize, shadowFar) {
    this.scene = scene; this.exposure = 1;
    this.sun = new SunLight(0xffffff, 4); this.sun.castShadow = true; this.sun.shadow.mapSize.set(shadowSize, shadowSize); this.sun.shadow.camera.near = 1; this.sun.shadow.camera.far = shadowFar; this.sun.shadow.bias = -0.0002; this.sun.shadow.normalBias = 0.05; this.sun.shadow.radius = 2; scene.add(this.sun);
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { ...U, uDisc: { value: 1 }, uCloud: { value: 0.5 } }, vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`, fragmentShader: `
      varying vec3 vD; uniform float uDisc,uTime,uNight,uCloud; uniform sampler2D uNoise; ${SKY}
      void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float s=max(dot(d,uSunDir),0.);
        if(d.y>0.){ vec2 p=d.xz/(d.y+.10); vec2 w=vec2(uTime*.0012,uTime*.0004); float n=texture2D(uNoise,p*.045+w).r*.6+texture2D(uNoise,p*.13+w*1.7).g*.28+texture2D(uNoise,p*.42+w*2.3).b*.12;
          float k=smoothstep(.56-uCloud*.12,.86,n)*smoothstep(.02,.28,d.y)*.75; vec3 lit=mix(uHorizon*1.12,uSunCol*(1.1+pow(s,8.)*2.)*max(uGlow,.12),.42)+uHorizon*.1; c=mix(c,lit,k*(1.-uNight*.75));
          vec2 g=floor(d.xz/(d.y+.4)*620.); float r=fract(sin(dot(g,vec2(12.98,78.2)))*43758.5); c+=vec3(.8,.85,1.)*step(.99945,r)*smoothstep(.15,.6,d.y)*uNight*.35*(1.-k); }
        float disc=smoothstep(.99985,.99993,s); c+=uSunCol*disc*uDisc*mix(22.,3.,uNight)*smoothstep(-.02,.03,d.y); gl_FragColor=vec4(c,1.); }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    // a tiny scene used only to capture reflections and ambient light
    this.pm = new THREE.PMREMGenerator(renderer); this.env = new THREE.Scene(); const em = mat.clone(); Object.assign(em.uniforms, U, { uDisc: { value: 0 }, uCloud: mat.uniforms.uCloud }); em.vertexShader = `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`; em.depthTest = false; const ed = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), em); this.env.add(ed);
    this.gm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); const gd = new THREE.Mesh(new THREE.CylinderGeometry(19, 16, 5, 32, 1, true), this.gm); gd.position.y = -2.7; this.env.add(gd); const gf = new THREE.Mesh(new THREE.CircleGeometry(19, 32).rotateX(-Math.PI / 2), this.gm); gf.position.y = -3; this.env.add(gf);
    this.lastEnv = -99; this.rt = null; this.haze = 1;
  }
  // shadows: pixels across, metres covered, and how many layers the city is drawn into (2 = a sharp one near you and a wide one beyond it)
  shadows(size, far, layers) { const s = this.sun.shadow; s.camera.far = far; s.getFrustum = i => i < layers ? s._frustums[i] : NOTHING; if (s.mapSize.x !== size) { s.mapSize.set(size, size); s.map?.dispose(); s.map = null; } }
  set(hour, force) {
    const day = (hour - 6.2) / 11.8, el = day >= 0 && day <= 1 ? Math.sin(day * Math.PI) * 50 : -Math.min(30, Math.min(((6.2 - hour) + 24) % 24, ((hour - 18) + 24) % 24) * 13), az = clamp(day, -0.05, 1.05) * Math.PI;
    let i = 0; while (i < KEYS.length - 2 && el > KEYS[i + 1].e) i++; const a = KEYS[i], b = KEYS[i + 1], t = clamp((el - a.e) / (b.e - a.e)), mix = k => a[k].map((v, n) => lerp(v, b[k][n], t));
    U.uZenith.value.setRGB(...mix('z')); U.uHorizon.value.setRGB(...mix('h')); U.uSunCol.value.setRGB(...mix('s')); U.uGlow.value = lerp(a.g, b.g, t); U.uFog.value = lerp(a.f, b.f, t) * this.haze;
    this.night = U.uNight.value = 1 - smooth(-5, 5, el); this.exposure = lerp(a.x, b.x, t); this.el = el;
    const moon = el < -5, e = (moon ? 48 : Math.max(el, 2.5)) * Math.PI / 180, z = moon ? 1.1 : az; const d = U.uSunDir.value.set(Math.cos(z) * Math.cos(e), Math.sin(e), Math.sin(z) * Math.cos(e)).normalize();
    this.sun.position.copy(d); this.sun.color.copy(U.uSunCol.value); const dip = moon ? smooth(-5, -9, el) : smooth(-5, 1, el); this.sun.intensity = lerp(a.i, b.i, t) * dip;
    if (force || Math.abs(hour - this.lastEnv) > (el < 12 ? 0.12 : 0.35)) { this.lastEnv = hour; const h = U.uHorizon.value; this.gm.color.setRGB(h.r * .34 + this.sun.intensity * .028, h.g * .32 + this.sun.intensity * .024, h.b * .29 + this.sun.intensity * .018); this.gm.color.r += .075 * this.night; this.gm.color.g += .050 * this.night; this.gm.color.b += .030 * this.night; const old = this.rt; this.rt = this.pm.fromScene(this.env, 0, 0.1, 100); this.scene.environment = this.rt.texture; this.scene.environmentIntensity = lerp(1.55, 1, this.night); old?.dispose(); }
  }
}
