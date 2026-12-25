// CP arcades. Reuse the six fitted rooms across the blocks. Only the signs
// and the chalkboards need a different texture for each address.
import * as THREE from 'three';
import { Kit, kitMaterial, EM } from '../core/kit.js';
import { city } from './shared.js';
import { rng } from '../core/util.js';
import { makeLook } from '../entities/peds.js';
import { POSE } from '../entities/human.js';
import { point, HALF, DEPTH, DOOR, COUNTER, FLOOR, hasTables, hasShelves } from './shopPlan.js';

const brass = '#c99753', walnut = '#59321e', oak = '#a15a30', cream = '#ffe6ba', iron = '#251c17';
const paint = ['#923f2e', '#23525c', '#dea341', '#43533d', '#c3a489', '#66283a', '#233455'];
const trim = { bakery: '#842536', shakes: '#177479', sweets: '#a33c1a', books: '#354540', cafe: '#234839', cloth: '#793929' };
const lit = { em: EM.led }, metal = { metal: .48, rough: .32 };
const sphere = new THREE.SphereGeometry(1, 14, 10), cherry = new THREE.IcosahedronGeometry(1, 0);

function room(s) {
  const k = new Kit(), glass = new Kit(), r = rng(782), accent = trim[s.kind];
  const box = (x, y, z, w, h, d, color, opts) => k.box(w, h, d, { at: [x, y, z], color, ...opts });
  const round = (x, y, z, radius, h, color, bottom = radius, opts) => k.cyl(radius, bottom, h, { at: [x, y, z], color, ...opts }, 16);
  const globe = (x, y, z, scale, color, opts) => k.add(sphere, { at: [x, y, z], scale, color, ...opts });
  const pane = (x, y, z, w, h) => glass.add(new THREE.PlaneGeometry(w, h), { at: [x, y, z] });
  const W = HALF * 2, D = DEPTH, top = 4.26;
  // Encaustic floor, timber skirting, inset ceiling and coffer beams.
  box(0, FLOOR - .045, -D / 2, W, .09, D, '#deceb3', { kind: 1, rough: .34 });
  box(0, top - .02, -D / 2, W, .08, D, '#edd6b3');
  box(0, 2.15, -D, W, 4.3, .12, accent);
  for (let i = 0; i < 5; i++) box(0, 4.08, -.15 - i * 1.78, W, .22, .18, walnut);
  for (const side of [-1, 1]) {
    box(side * HALF, 2.15, -D / 2, .13, 4.3, D, '#e0bf91');
    for (const [y, h, w, c] of [[.74,1.12,.18,walnut],[1.33,.075,.24,brass],[3.84,.22,.32,accent],[4.03,.16,.44,walnut]])
      box(side * (HALF - .04), y, -D / 2, w, h, D, c);
    box(side * 2.03, 4.08, -D / 2, .18, .26, D, walnut);
    for (let i = 0; i < 12; i++) box(side * 3.44, .76, -.3 - i * .6, .05, 1, .055, oak);
    for (const z of [-1.48, -3.42, -5.86]) {
      const x = side * (z === -5.86 ? 1.7 : 2.47);
      round(x, 3.71, z, .019, .92, iron);
      round(x, 3.34, z, .07, .22, brass, .21, metal);
      if (s.kind === 'cafe') globe(x, 3.14, z, .235, '#ffda91', lit);
      else {
        round(x, 3.2, z, .14, .25, accent, .32);
        round(x, 3.07, z, .325, .035, brass, .325, metal);
        globe(x, 3.04, z, [.28,.07,.28], '#ffdc9a', lit);
      }
    }
  }
  // Framed art-deco sunbursts above the booths and pastry cases.
  if (!hasShelves(s)) for (const side of [-1,1]) {
    for (const z of [-2, -3.58, -5.16]) {
      const x = side * 3.42, y = s.kind === 'bakery' ? 2.86 : 2.54;
      box(x, y, z, .12, 1.39, 1.17, walnut);
      box(x - side * .065, y, z, .016, 1.28, 1.06, brass, metal);
      box(x - side * .08, y, z, .02, 1.22, 1, accent);
      const rot = [0, 0, Math.PI/2];
      for (let i = -3; i <= 3; i++) {
        const a = i * .34;
        box(x - side * .098, y + Math.cos(a)*.31, z + Math.sin(a)*.31, .012, .35, .023, cream, { rot:[a,0,0] });
      }
      k.cyl(.25,.25,.025,{ at:[x - side * .12,y,z], color:brass,rot }, 28);
      for (let j = 0; j < 4; j++) box(x-side*.14,y-.14-j*.108,z,.018,.052,.78-j*.1,cream);
    }
  }
  // Deep window boxes with brass glazing bars, transom and a recessed doorway.
  box(0, 3.63, .02, W, 1.32, .22, walnut);
  box(0, 4.16, .13, W, .1, .42, brass, metal);
  box(0, 3.05, .1, W, .12, .38, brass, metal);
  box(0, 2.98, .07, 2.44, .035, .21, cream, lit);
  box(0, .164, .03, DOOR * 2, .058, .45, brass);
  box(0, .197, -.54, 2.08, .014, .86, accent);
  for (const side of [-1,1]) {
    const x = side * 2.39;
    box(x, .37, -.26, 2.37, .7, .8, accent);
    box(x, .74, -.26, 2.38, .06, .85, oak);
    box(x, 2.57, .02, 2.35, .07, .12, brass, metal);
    pane(x, 1.88, .01, 2.31, 2.26);
    for (const a of [DOOR + .05, HALF - .09]) {
      box(a * side, 1.56, .03, .17, 3.12, .24, walnut);
      box(a * side, 1.56, .16, .035, 3.1, .02, brass, metal);
    }
    for (let i = -2; i <= 2; i++) box(x + i * .38, 2.77, .04, .035, .41, .08, brass);
    box(x, 2.97, -.19, 2.12, .045, .17, cream, lit);
    // Striped canvas above the windows.
    for (let i = -5; i <= 5; i++) {
      const col = i % 2 ? accent : cream;
      box(x + i * .212, 2.96, .37, .212, .046, .64, col, { rot: [.35, 0, 0] });
      box(x + i * .212, 2.78, .665, .212, .16, .03, col);
    }
  }
  // Counter and till. The staff member stands in the gap behind it.
  const z0 = -COUNTER - .48;
  box(0, .62, z0, W, .9, .93, walnut);
  for (let i = -33; i <= 33; i++) box(i * .105, .64, z0 + .47, .077, .72, .045, i % 3 ? accent : walnut);
  for (const y of [.29, 1.04]) box(0, y, z0 + .48, W, .045, .06, brass, metal);
  box(0, 1.105, z0, W, .1, 1, '#f4dcb7', { rough: .24 });
  box(.97, 1.195, z0, .42, .09, .28, iron);
  box(.97, 1.34, z0, .34, .24, .07, iron, { rot: [-.2,0,0] });
  box(.97, 1.35, z0 + .047, .24, .068, .01, '#679a80', lit);
  box(0, 2.76, -7.27, 3.76, 2.19, .12, brass, metal);
  for (const side of [-1,1]) {
    const x = side * 2.71;
    box(x, 2.2, -7.24, 1.45, 3.24, .22, walnut);
    for (let j = 0; j < 4; j++) {
      box(x, 1.05 + .63 * j, -7.05, 1.44, .055, .57, oak);
      box(x, 1.62 + .63 * j, -6.81, 1.37, .022, .04, cream, lit);
      for (let i = -2; i <= 2; i++) {
        const a = x + i * .25, y = 1.08 + j * .63, col = paint[(j * 2 + i + 3) % paint.length];
        if (hasShelves(s)) box(a, y + .18, -6.97, .22, .36, .25, col);
        else {
          round(a, y + .17, -6.95, .098, .34, col);
          round(a, y + .18, -6.95, .102, .12, cream);
          round(a, y + .36, -6.95, .104, .04, brass);
        }
      }
    }
  }
  // Products use local units, with y at the surface they rest on.
  function cake(x, y, z, i) {
    if (i % 3 === 1) {
      // Striped chocolate éclairs and a row of golden puff pastries.
      box(x, y+.018, z, .35, .024, .34, cream);
      for (const a of [-.094,.086]) {
        if (i%2) {
          globe(x+a, y+.079,z,[.075,.052,.139], '#bd7535');
          globe(x+a, y+.115,z,[.067,.028,.133], '#452219');
          for (let j=-1; j<=1; j++) box(x+a, y+.142,z+j*.042,.073,.01,.008,cream);
        } else {
          box(x+a, y+.08,z,.15,.10,.26,'#bc6823');
          box(x+a, y+.132,z,.15,.025,.26,'#edac53');
        }
      }
      return;
    }
    const icing = ['#552719','#ffe4a4','#e7ab98','#f1dec2'][i % 4];
    round(x, y + .016, z, .181, .025, cream);
    round(x, y + .105, z, .15, .156, '#b97737');
    for (const h of [.105, .19]) round(x, y + h, z, .153, .028, icing);
    for (let j = 0; j < 6; j++) k.add(cherry, { at:[x + Math.cos(j*1.047)*.108, y + .224, z + Math.sin(j*1.047)*.108], scale:.03, color:j%2 ? '#b52427' : cream });
  }
  function mithai(x, y, z, i) {
    box(x,y+.023,z,.38,.043,.38,brass,metal);
    for (let a=-1; a<=1; a++) for (let b=-1; b<=1; b++) {
      const u=x+.112*a, v=z+.112*b;
      if (i%2) {
        round(u,y+.10,v,.052,.115,'#eb982e');
        round(u,y+.16,v,.022,.009,'#769040');
      } else {
        box(u,y+.09,v,.093,.094,.093,cream);
        box(u,y+.14,v,.086,.008,.086,'#cecfbe',metal);
      }
    }
  }
  function cup(x, y, z, i) {
    if (s.kind === 'cafe') {
      round(x,y+.016,z,.148,.023,cream);
      round(x,y+.103,z,.09,.15,cream,.064);
      round(x,y+.179,z,.08,.004,'#4d2d18');
      k.add(new THREE.TorusGeometry(.051,.012,6,12), { at:[x+.085,y+.106,z], color:cream });
      return;
    }
    const c = ['#d68442','#993c23','#e9877c','#dbad54'][i % 4];
    round(x, y + .14, z, .084, .28, c, .062);
    round(x, y + .16, z, .077, .09, cream);
    round(x, y + .28, z, .09, .025, cream);
    round(x, y + .36, z, .008, .18, '#cf2522', .008, { rot: [0,0,.16] });
  }
  function stack(x, y, z, i) {
    for (let j = 0; j < 4; j++) {
      const color = paint[(i + j) % paint.length];
      box(x, y + j * .077 + .038, z, .37, .072, .32, color);
      if (s.kind === 'books') box(x, y + j * .077 + .038, z + .012, .35, .054, .31, cream);
    }
  }
  const goods = hasShelves(s) ? stack : s.kind === 'bakery' ? cake : s.kind === 'sweets' ? mithai : cup;
  for (const side of [-1,1]) {
    for (let j = -2; j <= 2; j++) {
      const x = side * 2.39 + j * .414;
      goods(x, .77, -.24, j + 2);
      goods(x, 1.31, -.24, j + 3);
    }
    box(side * 2.39, 1.29, -.24, 2.18, .04, .45, brass, metal);
    for (const i of [-1,1]) box(side * 2.39 + i * 1.04, 1, -.25, .045, .56, .045, brass);
    if (hasShelves(s)) {
      // Timber wall units with books of varying heights or folded fabrics.
      const x = side * 3.25;
      for (let j = 0; j < 6; j++) {
        const y = .41 + j * .485;
        box(x, y, -2.93, .58, .06, 4.24, oak);
        if (j === 5) break;
        if (s.kind === 'books') {
          for (let i = 0; i < 37; i++) {
            const h = .25 + r() * .18, z = -4.925 + i * .109;
            box(x, y + .03 + h / 2, z, .435, h, .097, paint[r() * paint.length | 0]);
            box(x - side * .22, y + h * .8, z, .01, .022, .08, brass);
          }
        } else for (let i = 0; i < 9; i++) stack(x, y + .03, -4.82 + .47 * i, i + j);
      }
      for (const z of [-5.05, -2.92, -.81]) box(x, 1.62, z, .6, 2.8, .075, walnut);
      if (s.kind === 'cloth') {
        // Suspended shirts facing the street.
        for (const i of [-1,0,1]) {
          const a = side * 2.39 + i * .68, col = s.items[i+1].color;
          box(a, 2.11, -.25, .41, .62, .09, col);
          box(a, 2.3, -.19, .018, .23, .03, cream);
          for (const n of [-1,1]) box(a + .25*n, 2.28, -.25, .18, .24, .09, col, { rot:[0,0,.38*n] });
          round(a, 2.58, -.25, .009, .33, brass);
        }
      }
      stack(side * 2, 1.16, z0, 2);
    } else if (hasTables(s)) {
      const x = side * 2.64, z = -2.95;
      round(x, .55, z, .08, .68, brass, .13, metal);
      round(x, .22, z, .32, .06, iron);
      round(x, .93, z, .58, .08, walnut);
      round(x, .972, z, .56, .014, cream);
      cup(x + .22, .98, z, 1);
      round(x - .2, .99, z, .18, .025, '#faf1d6');
      for (const n of [-1,1]) {
        const a = z + n * .8;
        box(x, .4, a, 1.32, .42, .52, walnut);
        box(x, .69, a, 1.34, .16, .55, accent);
        box(x, 1, a + n * .22, 1.34, .8, .14, accent);
        box(x, 1.4, a + n * .22, 1.35, .04, .15, brass, metal);
      }
      for (let i = 0; i < 4; i++) goods(side * (1.68 + i * .44), 1.16, z0, i);
    } else {
      // The bakery's long pastry cases run right up to the counter.
      const x = side * 2.91;
      box(x, .45, -3.6, 1.32, .56, 3.18, accent);
      for (let j = 0; j < 3; j++) {
        const y = .755 + j * .39;
        box(x, y, -3.6, 1.32, .05, 3.18, walnut);
        box(x - side * .65, y, -3.6, .025, .035, 3.16, brass, metal);
        for (let i = 0; i < 7; i++) cake(x - side * .22, y + .03, -4.91 + i * .43, i + j);
      }
      for (const a of [-1,1]) for (const b of [-1,1]) box(x + a * .64, 1.31, -3.6 + b * 1.55, .04, 1.23, .04, brass, metal);
      box(x, 1.92, -3.6, 1.32, .055, 3.18, brass, metal);
      box(x, 1.88, -3.6, 1.24, .022, 3.08, cream, lit);
      glass.box(1.28, 1.15, 3.1, { at: [x, 1.32, -3.6] });
    }
  }
  return [k.geo(), glass.geo()];
}

// Warm ambient bounce and pools of light under the pendant lamps. No extra
// scene lights or per-shop shadow maps, even at night.
const finish = () => city(new THREE.MeshStandardMaterial(), {
  lamp: false,
  vPars: 'attribute vec3 aCol; attribute vec4 aMat; varying vec3 vColor0,vRoom; varying vec4 vFinish;',
  vPos: 'vColor0=aCol; vFinish=aMat; vRoom=position;',
  fPars: 'varying vec3 vColor0,vRoom; varying vec4 vFinish;',
  fColor: `
    vec3 p=vRoom;
    float grain=texture2D(uNoise,vec2(p.x+p.z,p.y*6.)*.31).g;
    diffuseColor.rgb=vColor0*(.84+.30*grain);
    if(vFinish.x>.5){
      vec2 t=p.xz/.48; vec2 d=abs(fract(t)-.5);
      float tile=mod(floor(t.x)+floor(t.y),2.);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.27,.21,.18),tile);
      diffuseColor.rgb*=1.-.4*smoothstep(.48,.50,max(d.x,d.y));
      if(abs(p.x)>3.0 || p.z< -5.)diffuseColor.rgb*=.48;
    }`,
  fRough: 'roughnessFactor=vFinish.y;',
  fNormal: 'metalnessFactor=vFinish.z;',
  fEmis: `{
    vec2 q=vec2(abs(vRoom.x)-2.3,mod(-vRoom.z-.54,2.)-1.);
    float warm=.21+.37/(1.+dot(q,q))+.24*smoothstep(4.,6.,-vRoom.z);
    vec3 bounce=diffuseColor.rgb*vec3(1.,.74,.48)*warm;
    totalEmissiveRadiance+=mix(bounce,vColor0*2.15,step(4.5,vFinish.w))*mix(1.,.55,uNight);
  }`,
});

// A single sheet contains the street fascias and all the handwritten price boards.
function lettering(shops, scene) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const cols = 4, rows = Math.ceil(shops.length / cols);
  c.width = cols * 768; c.height = rows * 544;
  const pos = [], uv = [];
  shops.forEach((s, i) => {
    const X = i % cols * 768, Y = Math.floor(i / cols) * 544;
    const plate = (w, h, y, z, u, v, tw, th, back = false, shift = 0) => {
      for (const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
        const p = point(s, shift + (a - .5) * w * (back ? -1 : 1), z);
        pos.push(p.x, y + (b - .5) * h, p.z);
        uv.push((X + u + 2 + a * (tw - 4)) / c.width, 1 - (Y + v + 2 + (1-b) * (th-4)) / c.height);
      }
    };
    g.save(); g.translate(X,Y);
    g.fillStyle = s.color; g.fillRect(0,0,768,160);
    g.lineWidth = 3; g.strokeStyle = '#e4ba7d'; g.strokeRect(10,10,748,140);
    g.textAlign = 'center'; g.fillStyle = '#ffe9bc';
    g.font = s.kind === 'shakes' || s.id === 'wengers' ? 'italic bold 92px Georgia,serif' : 'bold 82px Georgia,serif';
    g.fillText(s.name,384,98,696);
    g.font = 'bold 23px Arial,sans-serif'; g.fillText(s.sign,384,134,694);
    for (const x of [28,740]) { g.beginPath(); g.arc(x,80,6,0,Math.PI*2); g.fill(); }
    plate(7.18, .99, 3.61, .162, 0,0,768,160);
    // Two short bays finish in stone arches. Keep lettering out of their piers.
    const short = s.id === 'button' || s.id === 'loom';
    const shift = short ? (s.id === 'button' ? -2.4 : 2.4) : 0;
    plate(short ? 5.25 : 6.2, .9, 4.78, 3.9, 0,0,768,160, false, shift);

    g.fillStyle = '#162c29'; g.fillRect(0,160,640,384);
    g.strokeStyle = '#c99656'; g.strokeRect(12,172,616,360);
    g.fillStyle = '#ffcc75'; g.font = 'italic bold 55px Georgia,serif';
    g.fillText(hasShelves(s) ? 'New arrivals' : 'On the menu',320,245);
    g.fillRect(56,267,528,2);
    g.fillStyle = '#fff1cc'; g.font = '35px Georgia,serif';
    s.items.forEach((item,j) => {
      const y = 332 + j * 76;
      g.textAlign = 'left'; g.fillText(item.name,48,y,420);
      g.textAlign = 'right'; g.fillText('₹' + item.price,590,y);
    });
    plate(3.66,2.08,2.76,-7.195,0,160,640,384);
    g.fillStyle = '#146348'; g.fillRect(640,160,128,64);
    g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = 'bold 32px Arial,sans-serif';
    g.fillText('EXIT',704,204);
    plate(.78,.36,3.28,-.107,640,160,128,64,true);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, city(new THREE.MeshStandardMaterial({ map: t, roughness: .76 }), {
    lamp: false, fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.65,.44,uNight);',
  })));
}

export function buildShops(world, scene) {
  const rooms = new Map(), material = finish(), glass = new THREE.MeshStandardMaterial({
    color: '#b5dada', transparent: true, opacity: .115, side: THREE.DoubleSide,
    roughness: .12, metalness: .34, depthWrite: false,
  });
  const distant = new THREE.PlaneGeometry(2 * HALF, 4.3);
  const dark = new THREE.MeshBasicMaterial({ color: '#382c23' });
  const shops = world.shops.map((s, i) => {
    if (!rooms.has(s.kind)) rooms.set(s.kind, room(s));
    const [solid, windows] = rooms.get(s.kind), group = new THREE.Group();
    const mesh = new THREE.Mesh(solid, material);
    mesh.receiveShadow = true;
    group.add(mesh, new THREE.Mesh(windows, glass));

    const shutter = new THREE.Mesh(distant, dark);
    shutter.position.set(0, 2.15, -.04);
    const root = new THREE.Group();
    root.position.set(s.x, 0, s.z); root.rotation.y = s.h;
    root.add(group, shutter); scene.add(root);
    const clerk = { ...makeLook(i%2 ? 'man' : 'woman'), ...point(s, .33, -6.49), y: FLOOR, h: s.h };
    return { s, group, clerk, shutter };
  });
  lettering(world.shops, scene);
  return (crowd, eye) => {
    for (const { s, group, clerk, shutter } of shops) {
      const d = Math.hypot(eye.x - s.x, eye.z - s.z);
      group.visible = d < 95; shutter.visible = !group.visible;
      if (d > 29) continue;
      POSE.idle(clerk.pose, performance.now()*.001 + s.x, .2);
      crowd.draw(clerk);
    }
  };
}

// What each thing on the menus looks like in the hand. Sizes are in metres.
const SNACK = {
  cup: (k, c) => k.cyl(.043, .033, .125, { color: c }, 20).cyl(.046, .046, .01, { color: cream, at: [0, .066, 0] }, 20),
  kulhad: (k, c) => k.cyl(.038, .025, .075, { color: '#b0643c', at: [0, -.01, 0] }, 18).cyl(.041, .039, .012, { color: '#bd7148', at: [0, .03, 0] }, 18).cyl(.034, .034, .003, { color: c, at: [0, .036, 0] }, 18),
  puff: (k, c) => k.box(.1, .016, .066, { color: '#a8662b' }).box(.094, .014, .06, { color: c, at: [0, .014, 0] }).box(.082, .008, .05, { color: '#e0a458', at: [0, .024, 0] }),
  samosa: (k, c) => k.cyl(.005, .046, .072, { color: c, at: [0, .02, 0] }, 3).cyl(.047, .041, .01, { color: '#a9682c', at: [0, -.018, 0] }, 3),
  eclair: (k, c) => k.add(sphere, { at: [0, 0, 0], scale: [.062, .02, .024], color: '#c98d48' }).add(sphere, { at: [0, .009, 0], scale: [.056, .015, .021], color: c }),
  slice: (k, c, d) => k.box(.082, .015, .054, { color: d }).box(.082, .008, .054, { color: cream, at: [0, .012, 0] }).box(.082, .015, .054, { color: d, at: [0, .023, 0] }).box(.084, .009, .056, { color: c, at: [0, .035, 0] }).add(cherry, { at: [.02, .046, 0], scale: .009, color: '#b3202c' }),
  toast: (k, c) => k.cyl(.052, .052, .012, { color: '#c98f4e' }, 3).cyl(.053, .053, .011, { color: c, at: [0, .011, 0] }, 3).cyl(.052, .052, .012, { color: '#d39a58', at: [0, .022, 0] }, 3),
  bun: (k, c) => k.add(sphere, { at: [0, 0, 0], scale: [.044, .02, .044], color: '#d9a35c' }).cyl(.042, .042, .008, { color: cream, at: [0, .01, 0] }, 18).add(sphere, { at: [0, .016, 0], scale: [.045, .026, .045], color: c }),
  ball: (k, c) => k.add(sphere, { at: [0, .012, 0], scale: [.027, .024, .027], color: c, rough: .3 }),
  katli: (k, c) => k.box(.04, .009, .04, { at: [0, .01, 0], rot: [0, Math.PI / 4, 0], color: c, rough: .35 }),
  biscuit: (k, c) => k.cyl(.03, .03, .008, { color: c, at: [0, .008, 0] }, 18).cyl(.03, .03, .008, { color: '#c08b4b', at: [.005, .017, .003] }, 18),
  tart: (k, c) => k.cyl(.042, .034, .022, { color: '#c48743' }, 18).cyl(.037, .037, .004, { color: c, at: [0, .012, 0] }, 18).add(cherry, { at: [-.012, .018, .008], scale: .011, color: '#b3202c' }).add(cherry, { at: [.013, .018, -.006], scale: .011, color: '#5d8a34' }),
  kulfi: (k, c) => k.cyl(.012, .021, .085, { color: c, at: [0, .075, 0] }, 14).box(.009, .07, .004, { color: '#d8b98a', at: [0, 0, 0] }),
  bowl: (k, c, d) => k.cyl(.058, .038, .036, { color: '#ece5d5' }, 20).cyl(.053, .053, .006, { color: c, at: [0, .017, 0] }, 20).add(sphere, { at: [.006, .022, 0], scale: [.034, .02, .03], color: d }),
  roll: (k, c) => k.cyl(.02, .02, .1, { color: c, at: [0, .05, 0] }, 14).cyl(.022, .02, .06, { color: '#d9dcdd', metal: .5, rough: .35, at: [0, 0, 0] }, 14),
};
const LOOKS = {
  'Paneer patty': ['puff', '#cf8e42'], 'Paneer puff': ['puff', '#cf8e42'], 'Chocolate éclair': ['eclair', '#3a1c11'], 'Pineapple pastry': ['slice', '#f4d469', '#f0dca6'],
  'Truffle cake': ['slice', '#2c140d', '#4a2618'], 'Walnut brownie': ['slice', '#3b1d12', '#4a2618'], 'Fruit tart': ['tart', '#f2d983'], 'Jeera biscuits': ['biscuit', '#cf9d5b'], 'Cinnamon roll': ['bun', '#b7743a'],
  'Bun maska': ['bun', '#b9722f'], 'Chilli cheese toast': ['toast', '#e6b13c'], 'Paneer club sandwich': ['toast', '#79a04a'], 'Bombay toast': ['toast', '#7f9b45'], 'Bread pakora': ['toast', '#c8802f'],
  'Jumbo samosa': ['samosa', '#c98338'], 'Dal makhani & naan': ['bowl', '#6d3a20', '#e8cf9f'], 'Raj kachori': ['bowl', '#f1ead9', '#cf8f42'], 'Chole bhature': ['bowl', '#7b4722', '#dfa65a'],
  'Gulab jamun': ['ball', '#6b2c14'], 'Balushahi': ['ball', '#c98c43'], 'Kaju katli': ['katli', '#dcd9cf'], 'Malai kulfi': ['kulfi', '#f3e4bd'], 'Pista kulfi': ['kulfi', '#b9c98a'], 'Rose falooda': ['bowl', '#efa3b4', '#f6dbe0'],
  'Aloo paratha': ['roll', '#c9924c'], 'Masala tea': ['kulhad', '#b07a4a'], 'Cutting chai': ['kulhad', '#b07a4a'], 'Adrak chai': ['kulhad', '#b07a4a'], 'Filter coffee': ['kulhad', '#7a4a2c'], 'Sweet lassi': ['kulhad', '#f6efdf'],
};
function snackKit(item) {
  const [shape, ...colors] = LOOKS[item.name] || (item.drink ? ['cup', '#ad4229'] : ['bun', '#b9722f']);
  return SNACK[shape](new Kit(), ...colors);
}
// Simple hand props follow the same wrist targets as the character's arm.
export function makeSnack(scene) {
  const material = kitMaterial();
  const made = new Map(), prop = new THREE.Mesh(new THREE.BufferGeometry(), material);
  const model = item => made.get(item.id) || made.set(item.id, snackKit(item).geo()).get(item.id);
  scene.add(prop); prop.visible = false;
  return (p, snack) => {
    prop.visible = !!snack;
    if (!snack) return;
    const [x,y,z] = p.hold.hand, a = -x + .045, b = z + .062, sn = Math.sin(p.h), cs = Math.cos(p.h);
    prop.geometry = model(snack);
    prop.position.set(p.x + cs*a + sn*b, p.y + y + .04 + (p.bob || 0), p.z - sn*a + cs*b);
    prop.rotation.set(snack.drink ? -.34 : 0, p.h, 0, 'YXZ');
  };
}
