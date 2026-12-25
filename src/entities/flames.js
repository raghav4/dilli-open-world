// Fire from the exhausts of the two sports cars once they pass 120 km/h. Each flame is a small volume marched in the
// shader, so it holds up from straight behind (the driving camera) as well as from the side.
import * as THREE from 'three';
import { U } from '../world/shared.js';
import { clamp, damp } from '../core/util.js';

export const FLAME_KMH = 120;
// pipe mouths, measured from the models: x, y, z and half width, half height
const JETS = { temerario: [[0, 0.725, -2.25, 0.19, 0.066]], porsche911: [[0.484, 0.273, -2.185, 0.083, 0.043], [-0.484, 0.273, -2.185, 0.083, 0.043]] }, CAP = 24;

// how hard the exhaust burns, 0 to 1. Lit above the limit, out a little below it, never beside a place of worship.
export function burn(v, dt, world) {
  if (!JETS[v.type]) return; const kmh = v.speed * 3.6, lit = v.flameOn = !!v.driver && v.hp > 0 && kmh > FLAME_KMH - (v.flameOn ? 4 : 0) && !world.holy.peace(v.x, v.z), was = v.flame || 0; if (!lit && !was) return;
  const want = lit ? 0.42 + 0.58 * clamp((kmh - FLAME_KMH) / 120) : 0; v.pop = Math.max(0, (v.pop || 0) - dt * 5); if (lit && (v.thrWas > 0.3 && v.thr <= 0.3 || Math.random() < dt * 1.1)) { v.pop = 1; v.bang = true; } v.thrWas = v.thr; if (lit && was < 0.02) { v.pop = 1; v.whoomp = true; } v.flame = damp(was, want, lit ? 9 : 14, dt); if (!lit && v.flame < 0.015) v.flame = 0;
}

export class Flames {
  constructor(scene) {
    const g = new THREE.BoxGeometry(2, 2, 1).translate(0, 0, -0.5); this.a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); // power, seed, mouth half width and half height in local units
    this.o = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uNoise: U.uNoise, uNight: U.uNight },
      vertexShader: 'attribute vec4 iA; varying vec3 vP,vC; varying vec4 vA; void main(){ mat4 m=modelMatrix*instanceMatrix; vP=position; vC=(inverse(m)*vec4(cameraPosition,1.)).xyz; vA=iA; gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.); }',
      fragmentShader: `varying vec3 vP,vC; varying vec4 vA; uniform float uTime,uNight; uniform sampler2D uNoise;
        void main(){ vec3 d=normalize(vP-vC), i=1./d, a=(vec3(-1.,-1.,-1.)-vP)*i, b=(vec3(1.,1.,0.)-vP)*i, t2=max(a,b); float far=min(t2.x,min(t2.y,t2.z)); if(far<=0.) discard; const int N=22; float s=far/float(N), j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 sum=vec3(0.); float t=uTime;
          for(int k=0;k<N;k++){ vec3 p=vP+d*s*(float(k)+j); float z=-p.z; vec2 w=vec2(z*.34-t*2.9+vA.y,vA.y*3.1), q; float n=texture2D(uNoise,w+vec2(0.,p.x*.23)).r*.55+texture2D(uNoise,w*2.1+vec2(.37,p.y*.31)).g*.45, m=texture2D(uNoise,vec2(z*.7-t*4.7,p.x*.4+p.y*.3+vA.y)).r;
            float e=smoothstep(0.,.55,z); vec2 r=mix(vA.zw,vec2(max(vA.z*.92,.50),max(vA.w*1.2,.44)),e)*(1.-.62*smoothstep(.35,1.,z)); q=(p.xy+vec2(m-.5,n-.62)*.34*z)/r; float c=length(q)+(n-.5)*1.5*smoothstep(.02,.4,z), body=smoothstep(1.,.25,c)*(1.-smoothstep(.34,.98,z+(m-.5)*.75)), core=smoothstep(.62,0.,c)*(1.-smoothstep(.10,.52,z+(n-.5)*.3));
            vec3 col=mix(vec3(.10,.30,1.5),mix(vec3(2.1,.62,.07),vec3(1.5,.17,.015),smoothstep(.25,.9,z)),smoothstep(.015,.20,z+(n-.5)*.10)); sum+=(col*body+vec3(2.6,1.9,1.0)*core)*s; }
          gl_FragColor=vec4(sum*vA.x*mix(7.5,2.7,uNight),1.); }` }), CAP);
    this.o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.o.frustumCulled = false; this.o.renderOrder = 7; this.o.count = 0; scene.add(this.o); this.N = new THREE.Matrix4(); this.L = new THREE.Matrix4(); this.V = new THREE.Vector3();
  }
  begin() { this.n = 0; }
  // M: the car's matrix; halo: the lamp glow, borrowed for the light the fire throws
  put(v, M, halo, night, d) {
    const f = v.flame, t = U.uTime.value; for (const [i, [x, y, z, a, b]] of JETS[v.type].entries()) { if (this.n >= CAP) return; const H = Math.max(a * 1.55, b * 1.7, 0.135), flick = 0.84 + 0.16 * Math.sin(t * 47 + i * 2 + v.id) * Math.sin(t * 31 + v.id * 3), len = (0.38 + 0.92 * f) * (0.86 + 0.14 * flick) * (1 + 0.55 * (v.pop || 0)) * (JETS[v.type].length > 1 ? 0.86 : 1);
      this.L.makeScale(H, H, len).setPosition(x, y, z); this.N.multiplyMatrices(M, this.L); this.o.setMatrixAt(this.n, this.N); this.a.setXYZW(this.n++, Math.min(1, f * 2.2) * flick * (1 + 0.5 * (v.pop || 0)), (v.id * 0.37 + i * 0.53) % 1, a / H, b / H);
      const e = f * flick * (0.10 + night * 0.13); this.V.set(x, y, z - len * 0.35).applyMatrix4(M); halo.put(this.V.x, this.V.y, this.V.z, 0.55 + len * 0.5, e, e * 0.36, e * 0.06); if (d < 90) { this.V.set(x, 0, z - len * 0.6).applyMatrix4(M); const g = f * flick * (0.03 + night * 0.065); halo.put(this.V.x, v.y + 0.035, this.V.z, 2.3 + len, g, g * 0.38, g * 0.07, 10); } }
  }
  end() { this.o.count = this.n; this.o.visible = this.n > 0; this.a.needsUpdate = this.o.instanceMatrix.needsUpdate = true; }
}
