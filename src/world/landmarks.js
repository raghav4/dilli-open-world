// Hand-built places: Central Park and its flag, Jantar Mantar, Hanuman Mandir, and others.
import * as THREE from 'three';
import { city } from './shared.js';
import { Kit, kitMaterial, EM } from '../core/kit.js';
import { hanuman, bangla } from './temples.js';
import { observatory } from './observatory.js';
import { baoli } from './baoli.js';
import { plaza } from './plaza.js';
import { capital } from './capital.js';
import { raisina } from './raisina.js';
import { buildShrines } from './shrines.js';

export function buildLandmarks(world, T, scene) {
  const kit = kitMaterial({ side: THREE.DoubleSide }), L = {}; const put = (k, x, z, ry = 0, y = 0.15) => { const m = new THREE.Mesh(k.geo(), kit); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); return m; };
  plaza(world, scene, kit);
  observatory(world, scene, kit);
  hanuman(world, scene); bangla(world, scene);
  baoli(world, scene);
  capital(world, scene); raisina(world, scene); buildShrines(world, scene);
}
