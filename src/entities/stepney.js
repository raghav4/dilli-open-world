// The spare wheel on the back of every e-rickshaw, wearing a round printed advert. The adverts,
// names and phone numbers are invented; the style follows photos of real stepney covers.
import * as THREE from 'three';
import { city } from '../world/shared.js';
export const SPARE = [0, 1.035, -1.418]; const C = 512, HI = '"Kohinoor Devanagari","Noto Sans Devanagari","Nirmala UI","Mangal",Arial,sans-serif', EN = '"Avenir Next Condensed","Arial Narrow",Impact,Arial,sans-serif';
const ADS = [
  { bg: ['#d9f2c4', '#8fcf6c'], ring: '#17642f', rows: [['न्यू लाइफ हॉस्पिटल', 62, '#c2185b', 0.36], ['24 घंटे इमरजेंसी · ICU · एक्स-रे', 30, '#0b3d91', 0.49], ['पहाड़गंज', 40, '#fff', 0.66, '#17642f'], ['फ़ोन 00000-10001', 28, '#1b1b1b', 0.80]], pic: 'cross' },
  { bg: ['#ffffff', '#eaf2ff'], ring: '#c4161c', rows: [['JOIN CLASSES FOR', 28, '#c4161c', 0.19], ['IELTS', 118, '#16307c', 0.36], ['ENGLISH · FRENCH · GERMAN', 31, '#fff', 0.53, '#1789c9'], ['Bolo Academy', 62, '#c4161c', 0.68], ['00000-10002', 30, '#1b1b1b', 0.82]] },
  { bg: ['#ffe45c', '#f5b81b'], ring: '#b3121a', rows: [['शर्मा जी', 78, '#b3121a', 0.27], ['मैरिज ब्यूरो', 80, '#b3121a', 0.44], ['रिश्ते ही रिश्ते', 44, '#fff', 0.62, '#b3121a'], ['मिलें या फ़ोन करें 00000-10003', 26, '#301', 0.78]] },
  { bg: ['#ffffff', '#f4f4f4'], ring: '#d2121b', rows: [['SHAKTI', 108, '#d2121b', 0.33], ['ई-राइड', 92, '#fff', 0.53, '#1c8a3c'], ['ई-रिक्शा बैटरी', 46, '#1b1b1b', 0.71], ['18 महीने की गारंटी', 30, '#d2121b', 0.82]] },
  { bg: ['#5b2a9d', '#33115f'], ring: '#ffd21f', rows: [['सिर्फ़', 44, '#fff', 0.20], ['₹49', 170, '#ffd21f', 0.40], ['में दाँतों का चेकअप', 46, '#fff', 0.60], ['Smile Dental', 48, '#33115f', 0.76, '#ffd21f']] },
  { bg: ['#17a2c9', '#0b6fa8'], ring: '#ffffff', rows: [['फ्लैट ही फ्लैट', 76, '#fff', 0.30], ['2 BHK', 96, '#ffe34d', 0.48], ['25 लाख से · लोन सुविधा', 40, '#fff', 0.64], ['द्वारका मोड़ 00000-10006', 30, '#0b3d6b', 0.79, '#fff']] },
  { bg: ['#fff7d6', '#ffe38a'], ring: '#0d2d6c', rows: [['UDAAN', 104, '#0d2d6c', 0.30], ['COACHING', 62, '#d2121b', 0.44], ['SSC · BANK · RAILWAY', 40, '#fff', 0.59, '#0d2d6c'], ['मुखर्जी नगर', 46, '#0d2d6c', 0.73], ['00000-10007', 28, '#1b1b1b', 0.84]] },
  { bg: ['#ffd400', '#f7bd00'], ring: '#1b1b1b', rows: [['chalo!', 128, '#1b1b1b', 0.30], ['बाइक टैक्सी से जाओ', 44, '#1b1b1b', 0.48], ['पैसे बचाओ', 56, '#1b1b1b', 0.60], ['50% छूट', 66, '#fff', 0.77, '#5a2ca0']] },
  { bg: ['#29a9e0', '#0f7fc0'], ring: '#d9f3ff', rows: [['GUPTA', 78, '#d2121b', 0.29, '#fff'], ['PIPES', 100, '#fff', 0.48], ['लीक नहीं, ठीक!', 54, '#fff', 0.65], ['00000-10009', 30, '#fff', 0.79]] },
  { bg: ['#ff8a1f', '#d84b0b'], ring: '#5a0f0f', rows: [['पंडित जी', 82, '#fff3b0', 0.28], ['ज्योतिष केंद्र', 66, '#fff', 0.44], ['हर समस्या का', 48, '#5a0f0f', 0.59], ['समाधान 1 दिन में', 48, '#5a0f0f', 0.70], ['00000-10010', 30, '#fff', 0.82]] },
  { bg: ['#141a24', '#2b3b57'], ring: '#27d07c', rows: [['MOBILE', 92, '#fff', 0.28], ['REPAIR', 92, '#27d07c', 0.44], ['30 मिनट में', 58, '#fff', 0.60], ['करोल बाग', 46, '#141a24', 0.75, '#27d07c']] },
  { bg: ['#e5142a', '#a3091a'], ring: '#fff', rows: [['महा सेल', 118, '#ffe34d', 0.31], ['70% OFF', 88, '#fff', 0.51], ['सूट · साड़ी · कुर्ती', 44, '#fff', 0.66], ['लाजपत नगर', 40, '#a3091a', 0.79, '#fff']] },
  { bg: ['#ffffff', '#dfeee2'], ring: '#0c7a3d', rows: [['DILLI', 70, '#0c7a3d', 0.24], ['DRIVING SCHOOL', 58, '#0c7a3d', 0.37], ['7 दिन में', 84, '#d2121b', 0.54], ['गाड़ी सीखें', 66, '#1b1b1b', 0.69], ['00000-10013', 30, '#1b1b1b', 0.82]] },
  { bg: ['#fff3da', '#f0c987'], ring: '#7b3f10', rows: [['सोना आटा', 104, '#a3091a', 0.34], ['शुद्ध चक्की', 66, '#7b3f10', 0.51], ['घर जैसा स्वाद', 50, '#fff', 0.68, '#7b3f10'], ['अब 10 किलो में भी', 32, '#1b1b1b', 0.81]] },
  { bg: ['#1b1b1b', '#3a0d0d'], ring: '#ff4a1c', rows: [['FIT DESI', 88, '#ff4a1c', 0.30], ['GYM', 122, '#fff', 0.48], ['पहला महीना फ्री', 50, '#1b1b1b', 0.67, '#ffd21f'], ['लक्ष्मी नगर', 40, '#fff', 0.80]] },
  { bg: ['#fef08a', '#8bd45a'], ring: '#d2121b', rows: [['ई-रिक्शा', 98, '#d2121b', 0.31], ['किस्तों पर', 82, '#0d2d6c', 0.48], ['कम डाउन पेमेंट', 46, '#fff', 0.63, '#d2121b'], ['हॉर्न OK प्लीज़', 44, '#1b1b1b', 0.77]] },
];
function sheet() {
  const c = document.createElement('canvas'); c.width = c.height = C * 4; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  ADS.forEach((a, i) => { g.save(); g.translate((i % 4) * C, (i / 4 | 0) * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); const G = g.createLinearGradient(0, 0, 0, C); G.addColorStop(0, a.bg[0]); G.addColorStop(1, a.bg[1]); g.fillStyle = '#0d0d0e'; g.fillRect(0, 0, C, C); g.fillStyle = G; g.beginPath(); g.arc(C / 2, C / 2, 244, 0, 7); g.fill(); g.save(); g.clip(); g.globalAlpha = 0.10; g.fillStyle = '#fff'; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(C / 2, C / 2); g.arc(C / 2, C / 2, 260, k * Math.PI / 6, (k + 0.5) * Math.PI / 6); g.fill(); } g.restore(); g.strokeStyle = a.ring; g.lineWidth = 13; g.beginPath(); g.arc(C / 2, C / 2, 236, 0, 7); g.stroke();
    for (const [t, s, col, y, bg] of a.rows) { const w = 2 * Math.sqrt(Math.max(1, 222 * 222 - ((y - 0.5) * C) ** 2)) * 0.94; let q = s; const f = () => `${/[a-zA-Z]{3}/.test(t) ? 900 : 800} ${q}px ${/[ऀ-ॿ]/.test(t) ? HI : EN}`; g.font = f(); while (g.measureText(t).width > w - (bg ? 26 : 0) && q > 14) { q -= 2; g.font = f(); } const m = g.measureText(t).width; if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(C / 2 - m / 2 - 16, y * C - q * 0.68, m + 32, q * 1.36, 10); g.fill(); } g.fillStyle = col; g.fillText(t, C / 2, y * C + q * 0.04); }
    if (a.pic === 'cross') { g.fillStyle = '#d2121b'; g.fillRect(C / 2 - 11, 52, 22, 66); g.fillRect(C / 2 - 33, 74, 66, 22); } g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 12; return t;
}
export class Stepneys {
  constructor(scene, cap = 90) {
    const g = new THREE.CircleGeometry(0.218, 36); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)) / 0.218; p.setZ(i, 0.016 * (1 - r * r)); } g.computeVertexNormals(); } g.rotateY(Math.PI); this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAd', this.a);
    this.o = new THREE.InstancedMesh(g, city(new THREE.MeshStandardMaterial({ roughness: 0.42 }), { uniforms: { uAds: { value: sheet() } }, vPars: 'attribute vec2 iAd; varying vec2 vAd; varying float vAg;', vPos: 'vAd=(vec2(mod(iAd.x,4.),3.-floor(iAd.x/4.))+clamp(uv,.004,.996))/4.; vAg=iAd.y;', fPars: 'varying vec2 vAd; varying float vAg; uniform sampler2D uAds;', fColor: 'diffuseColor.rgb=texture2D(uAds,vAd).rgb*.86; { float n=texture2D(uNoise,vAd*2.3+vAg).r; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.30,.24),clamp(vAg,0.,1.)*.55*smoothstep(.42,.85,n)); }' }), cap); this.o.frustumCulled = false; this.o.receiveShadow = true; this.o.count = 0; this.o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.o); this.cap = cap;
  }
  begin() { this.n = 0; }
  put(M, id, dirt) { if (this.n >= this.cap) return; this.o.setMatrixAt(this.n, M); this.a.setXY(this.n++, id % ADS.length, dirt); }
  end() { this.o.count = this.n; this.o.visible = this.n > 0; this.o.instanceMatrix.needsUpdate = this.a.needsUpdate = true; }
}
