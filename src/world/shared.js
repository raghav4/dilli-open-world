// Uniforms and shader code shared by every material in the city: haze that matches
// the sky, and baked street-light glow at night.
import * as THREE from 'three';

export const MAP_SIZE = 4096, MAP_Z = 555; // metres covered by the ground data map, and how far south its middle lies
export const mapUV = w => `(${w}-vec2(0.,${MAP_Z}.))/${MAP_SIZE}.+.5`;
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uMap: { value: null }, uNoise: { value: null },
  uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) }, uSunCol: { value: new THREE.Color(1, 0.9, 0.7) },
  uZenith: { value: new THREE.Color(0.2, 0.4, 0.8) }, uHorizon: { value: new THREE.Color(0.8, 0.8, 0.75) },
  uGlow: { value: 1 }, uFog: { value: 0.0016 }, uLampCol: { value: new THREE.Color(1.0, 0.62, 0.3) }, uEye: { value: new THREE.Vector3() }, uPit: { value: new THREE.Vector4(1e5, 1e5, 0, 1) },
};
export const SKY = /* glsl */`
uniform vec3 uSunDir,uSunCol,uZenith,uHorizon; uniform float uGlow;
vec3 skyBase(vec3 d){
  float h=max(d.y,0.); vec3 c=mix(uHorizon,uZenith,1.-exp(-h*3.6));
  float s=max(dot(d,uSunDir),0.);
  c+=uSunCol*uGlow*(pow(s,5.)*.10+pow(s,40.)*.22)*(1.-.5*h);
  return c;
}`;
const FOG = /* glsl */`
{ vec3 fv=vCW-uEye; float fd=length(fv); vec3 fdr=fv/max(fd,.001);
  float hf=exp(-max(vCW.y,0.)*.006); float f=1.-exp(-pow(fd*uFog,1.25)*hf);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,skyBase(normalize(vec3(fdr.x,max(fdr.y*.6,.015),fdr.z))),clamp(f,0.,1.)); }`;
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) | 0; return h; };

// o: { uniforms, vPars, vNormal, vPos, fPars, fColor, fRough, fNormal, fEmis, fLight, fEnd, lamp }
export function city(mat, o = {}) {
  const id = 'city' + hash(['vPars', 'vNormal', 'vPos', 'fPars', 'fColor', 'fRough', 'fNormal', 'fEmis', 'fLight', 'fEnd'].map(k => o[k] || '').join('|') + (o.lamp ?? 1));
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vCW; uniform float uTime,uNight;\n${o.vPars || ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vNormal || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vPos || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 cw_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ncw_=instanceMatrix*cw_;\n#endif\nvCW=(modelMatrix*cw_).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vCW; uniform float uTime,uNight,uFog; uniform sampler2D uMap,uNoise; uniform vec3 uLampCol,uEye;\n${SKY}\n${o.fPars || ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${o.fColor || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.fRough || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.fNormal || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.fEmis || ''}\n${o.lamp === false ? '' : `{ float lm=texture2D(uMap,${mapUV('vCW.xz')}).a; vec3 ln=inverseTransformDirection(normal,viewMatrix); totalEmissiveRadiance+=diffuseColor.rgb*uNight*(uLampCol*lm*lm*1.7*exp(-max(vCW.y-5.,0.)*.30)*(.62+.38*ln.y)+vec3(.082,.066,.056)*(.75+.25*ln.y)); }`}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${o.fLight || ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${o.fEnd || ''}`)
      .replace('#include <fog_fragment>', FOG);
  };
  mat.customProgramCacheKey = () => id;
  return mat;
}
// Depth material carrying the same vertex movement, so shadows match animated shapes.
export function cityDepth(o) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, o.uniforms || {}); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime,uNight;\n${o.vPars || ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vPos || ''}`); };
  m.customProgramCacheKey = () => 'depth' + hash((o.vPars || '') + (o.vPos || ''));
  return m;
}
