// The three cars nobody dies in: the Lamborghini, the Porsche and the Defender. A hard knock fires the airbags, a crash
// never takes the last of your health, and a wrecked one burns long enough for everybody to climb out.
import * as THREE from 'three';
import { city } from '../world/shared.js';
import { clamp } from '../core/util.js';

export const BURN = 20, OUT = 5, KEEP = 30; // seconds a wreck burns before it blows, how many are left when you are helped out, health a crash leaves you
const KNOCK = 6.5, SAG = [0.9, 3.4], GONE = 9, CAP = 48; // speed of the knock that fires them, m/s; when they go soft; when they are tucked away again
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Where each bag comes out, in the car's own metres: the point it is fixed to, its half sizes, and how far it leans.
// front: it swells back from the wheel or the dashboard. side: it hangs from the rail above the window.
const pair = (x, y, z, r, lean) => [-1, 1].map(s => ({ side: true, at: [s * x, y, z], r, lean: s * lean }));
export const SAFE = {
  temerario: [{ at: [-0.365, 0.70, 0.245], r: [0.285, 0.28, 0.155], tilt: 0.28 }, { box: true, at: [0.366, 0.78, 0.46], r: [0.30, 0.25, 0.25], tilt: 0.12 }, ...pair(0.70, 1.01, -0.14, [0.055, 0.17, 0.27], 0.10)],
  porsche911: [{ at: [-0.354, 0.775, 0.285], r: [0.285, 0.28, 0.155], tilt: 0.30 }, { box: true, at: [0.354, 0.82, 0.46], r: [0.30, 0.24, 0.25], tilt: 0.12 }, ...pair(0.56, 1.18, -0.17, [0.045, 0.16, 0.36], 0.36)],
  defender: [{ at: [-0.394, 1.32, 0.645], r: [0.31, 0.30, 0.17], tilt: 0.34 }, { box: true, at: [0.394, 1.36, 0.80], r: [0.32, 0.26, 0.27], tilt: 0.10 }, ...pair(0.70, 1.85, -0.24, [0.05, 0.21, 0.70], 0.20)],
};
// for the first second the driver is thrown forward into the bag
export const thrown = v => !!v.bag && v.bag.t < 0.85;

// a cushion with a gathered seam and two stitched tucks, swelling along z: round for the wheel, squarer for the dashboard
function cushion(sq = 1) {
  const N = 40, K = 18, p = [], ix = []; for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, b = j / K * Math.PI, e = (v, n) => Math.sign(v) * Math.abs(v) ** n, seam = Math.exp(-(((b - Math.PI / 2) / 0.24) ** 2)), k = 1 - 0.05 * seam * (0.5 + 0.5 * Math.cos(a * 22)), x = e(Math.sin(b), 0.72) * e(Math.cos(a), sq) * k, y = e(Math.sin(b), 0.72) * e(Math.sin(a), sq) * k, tuck = Math.exp(-(((Math.abs(x) - 0.42) / 0.07) ** 2)) * (1 - y * y * 0.6); p.push(x, y, e(Math.cos(b), 0.9) * (1 - 0.13 * tuck)); }
  for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } return finish(p, ix);
}
// a curtain of upright tubes, thin in x, long in z
function curtain() {
  const N = 60, K = 12, p = [], ix = []; for (const s of [1, -1]) for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, w = j / K * 2 - 1, tube = 0.42 + 0.58 * Math.sqrt(Math.abs(Math.sin((u + 1) * Math.PI * 2.5))); p.push(s * tube * Math.sqrt(Math.max(0, 1 - w ** 4)) * Math.sqrt(Math.max(0, 1 - u ** 8)), w, u); }
  for (const s of [0, 1]) for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const o = s * (K + 1) * (N + 1), a = o + j * (N + 1) + i, b = a + N + 1; s ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); } return finish(p, ix);
}
const finish = (p, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };

export class Airbags {
  constructor(scene) {
    const cloth = hang => city(new THREE.MeshStandardMaterial({ color: '#e4e3dc', roughness: 0.88, side: THREE.DoubleSide }), {
      vPars: 'attribute float iLimp; varying vec3 vBg; varying float vLm;',
      vPos: `vBg=position; vLm=iLimp; { float w=sin(position.x*3.1+position.y*4.3+position.z*2.2+1.)*sin(position.y*2.7-position.x*3.9-position.z*3.3); transformed-=objectNormal*iLimp*(.03+.055*w); ${hang} }`,
      fPars: 'varying vec3 vBg; varying float vLm;',
      fColor: '{ float a=texture2D(uNoise,vBg.xy*.17+vBg.z*.11).r, b=texture2D(uNoise,vBg.yz*.42+vBg.x*.23).g; diffuseColor.rgb*=mix(.93+.07*a,.62+.5*a*b+.22*b,clamp(vLm,0.,1.)); }', // cloth: taut, then creased
      fNormal: '{ vec3 q=vec3(texture2D(uNoise,vBg.xy*.21+vBg.z*.13).r,texture2D(uNoise,vBg.yz*.23+vBg.x*.17+.3).g,texture2D(uNoise,vBg.xz*.19+vBg.y*.21+.7).r)-.5; normal=normalize(normal+q*(.10+1.5*clamp(vLm,0.,1.))); }',
      fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*.045*(1.-uNight*.7);',
    });
    // gone soft: a cushion hangs down from the wheel or the dashboard, a curtain gathers in along the window
    const soft = cloth('transformed.y+=iLimp*(position.z*.42-.10*position.x*position.x);'), drape = cloth('transformed.y+=iLimp*(1.-position.y)*.10*sin(position.z*5.+1.);');
    this.set = [cushion(), curtain(), cushion(0.62)].map((g, i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iLimp', a); const o = new THREE.InstancedMesh(g, i === 1 ? drape : soft, CAP); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.receiveShadow = true; o.count = 0; scene.add(o); return { o, a, n: 0 }; });
    this.L = new THREE.Matrix4(); this.E = new THREE.Euler(); this.Q = new THREE.Quaternion(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  begin() { for (const s of this.set) s.n = 0; }
  // M: the car's matrix
  put(v, M) {
    const t = v.bag.t, pop = t < 0.05 ? t / 0.05 : 1 + 0.10 * Math.exp(-(t - 0.05) * 14) * Math.cos((t - 0.05) * 42), limp = smooth(...SAG, t), away = v.hp > 0 ? 1 - smooth(GONE - 0.7, GONE, t) : 1, k = Math.max(0.02, pop * away);
    for (const b of SAFE[v.type]) {
      const s = this.set[b.side ? 1 : b.box ? 2 : 0]; if (s.n >= CAP) continue; const [x, y, z] = b.at, [a, h, d] = b.r;
      if (b.side) { this.S.set(a * k * (1 - 0.62 * limp), h * k, d * (0.7 + 0.3 * k)); this.E.set(0, 0, b.lean); this.P.set(x + Math.sin(b.lean) * this.S.y, y - Math.cos(b.lean) * this.S.y, z); }
      else { this.S.set(a * k * (1 - 0.10 * limp), h * k * (1 - 0.08 * limp), d * k * (1 - 0.66 * limp)); this.E.set(-b.tilt * (1 - 0.8 * limp), 0, 0); this.P.set(x, y + Math.sin(b.tilt) * this.S.z * 0.9 - 0.11 * limp, z - Math.cos(b.tilt) * this.S.z * 0.9); }
      this.L.compose(this.P, this.Q.setFromEuler(this.E), this.S).premultiply(M); s.a.array[s.n] = limp; s.o.setMatrixAt(s.n++, this.L);
    }
  }
  end() { for (const s of this.set) { s.o.count = s.n; s.o.visible = s.n > 0; if (s.n) s.a.needsUpdate = s.o.instanceMatrix.needsUpdate = true; } }
}
// one more moment for every bag that is out; after a small crash they are tucked away and ready again
export const age = (v, dt) => { if (v.bag && ((v.bag.t += dt) > GONE && v.hp > 0 || v.wreck)) v.bag = null; };
export const fires = (v, dv) => !!SAFE[v.type] && dv > KNOCK && !v.bag && !v.wreck && !!v.driver;
