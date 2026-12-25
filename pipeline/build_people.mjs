// Turns the Microsoft Rocketbox people (assets-src/rocketbox, MIT licence) into small game files:
//   public/people/people.json + people.bin  meshes at three levels of detail, 22-bone skeletons, animations
//   assets-src/people-tmp/*.json            triangle map used by build_people_textures.py
import fs from 'node:fs'; import path from 'node:path'; import * as THREE from 'three';
import { readFBX } from './fbx.mjs'; import { MeshoptSimplifier as S } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
await S.ready;
const ROOT = 'assets-src/rocketbox', OUT = 'public/people', TMP = 'assets-src/people-tmp'; for (const d of [OUT, TMP]) fs.mkdirSync(d, { recursive: true });
const AV = ['Male_Adult_02', 'Male_Adult_03', 'Male_Adult_08', 'Male_Adult_10', 'Male_Adult_12', 'Male_Adult_14', 'Male_Adult_15', 'Female_Adult_03', 'Female_Adult_05', 'Female_Adult_06', 'Female_Adult_07', 'Female_Adult_16'];
// kept bones, parents first. Everything else (fingers, face) is folded into the nearest kept bone
const B = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'L_Toe0', 'R_Thigh', 'R_Calf', 'R_Foot', 'R_Toe0'], PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
const key = n => n.replace(/^Bip01_?/, ''), bonesOf = g => { const m = {}; g.traverse(o => { if (o.isBone) m[key(o.name)] ??= o; }); return m; };
const chunks = []; let off = 0; const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4, o = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return [o, a.length]; };
const wq = o => o.getWorldQuaternion(new THREE.Quaternion()), wp = o => o.getWorldPosition(new THREE.Vector3());
const legs = b => ['L', 'R'].reduce((s, k) => s + wp(b[k + '_Thigh']).distanceTo(wp(b[k + '_Calf'])) + wp(b[k + '_Calf']).distanceTo(wp(b[k + '_Foot'])), 0) / 200;

// ---- animations: each bone's turn in the world, plus where the hips are
const clips = {}, curl = {};
for (const [name, sub, file, loop] of [['walk', 'xy', 'walk_neutral', 1], ['run', 'xy', 'run_neutral', 1], ['idle', 'static', 'idle_neutral_01', 0], ['phone', 'static', 'cell_phone_textmessage', 0], ['talk', 'static', 'gestic_talk_neutral_01', 0], ['sit', 'static', 'sit_chair_breathe_01', 0]]) for (const sex of ['m', 'f']) {
  const g = readFBX(`${ROOT}/Animations/all_animations_max_motextr_${sub}/${sex}_${file}.max.fbx`), a = g.animations[0], mx = new THREE.AnimationMixer(g), act = mx.clipAction(a), bo = bonesOf(g); act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; act.play();
  const fps = loop ? 30 : 12, n = Math.max(2, Math.round(Math.min(a.duration, 14) * fps)) + (loop ? 1 : 0), Q = [], P = [], F = [], span = Math.min(a.duration, 14);
  for (let i = 0; i < n; i++) { mx.setTime(Math.min(span * i / (n - 1), a.duration - 1e-4)); g.updateMatrixWorld(true); Q.push(B.map(b => wq(bo[b]))); P.push(wp(bo.Pelvis)); F.push([wp(bo.L_Foot), wp(bo.R_Foot), wp(bo.L_Toe0), wp(bo.R_Toe0)]); if (i === 0 && name === 'idle') { curl[sex] = {}; for (const k in bo) if (/Finger/.test(k)) curl[sex][k] = bo[k].quaternion.clone(); } }
  const leg = legs(bo); let stride = 0, shift = 0;
  if (loop) { stride = (P[n - 1].z - P[0].z) / 100 / leg; const slopeZ = (P[n - 1].z - P[0].z) / (n - 1), slopeX = (P[n - 1].x - P[0].x) / (n - 1), z0 = P[0].z, x0 = P[0].x; P.forEach((p, i) => { p.z -= z0 + slopeZ * i; p.x -= x0 + slopeX * i; }); // start each cycle where the left foot is furthest forward
    let best = -1e9; F.forEach((f, i) => { const d = (f[0].z - f[1].z); if (i < n - 1 && d > best) { best = d; shift = i; } }); const mz = P.slice(0, -1).reduce((s, p) => s + p.z, 0) / (n - 1), mX = P.slice(0, -1).reduce((s, p) => s + p.x, 0) / (n - 1); P.forEach(p => { p.z -= mz; p.x -= mX; }); }
  else { const c = name === 'sit' ? P[0].clone() : new THREE.Vector3((F[0][0].x + F[0][1].x) / 2, 0, (F[0][0].z + F[0][1].z) / 2 + 4); P.forEach(p => { p.x -= c.x; p.z -= c.z; }); }
  const m = loop ? n - 1 : n, q = new Int16Array(m * B.length * 4), p = new Float32Array(m * 3), prev = B.map(() => null);
  for (let i = 0; i < m; i++) { const s = loop ? (i + shift) % m : i; Q[s].forEach((w, b) => { const l = PAR[b] < 0 ? w.clone() : Q[s][PAR[b]].clone().invert().multiply(w); if (prev[b] && prev[b].dot(l) < 0) l.set(-l.x, -l.y, -l.z, -l.w); prev[b] = l; q.set([l.x, l.y, l.z, l.w].map(v => Math.round(v * 32767)), (i * B.length + b) * 4); }); p.set([P[s].x / 100 / leg, P[s].y / 100 / leg, P[s].z / 100 / leg], i * 3); }
  (clips[name] ||= {})[sex] = { n: m, dur: span, loop: !!loop, stride: +stride.toFixed(4), q: put(q), p: put(p) }; console.log(name, sex, 'frames', m, 'secs', span.toFixed(2), 'stride', stride.toFixed(2), 'leg', leg.toFixed(3), 'hip', (P[0].y / 100).toFixed(2));
}

// ---- people
const people = [];
for (const name of AV) {
  const sex = name[0] === 'M' ? 'm' : 'f', g = readFBX(`${ROOT}/Avatars/Adults/${name}/Export/${name}.fbx`); g.updateMatrixWorld(true); const bo = bonesOf(g), rest = {}; for (const k in bo) rest[k] = bo[k].matrixWorld.clone();
  let mesh; g.traverse(o => { if (o.isSkinnedMesh && (!mesh || o.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = o; });
  // relax the fingers the way the standing animation holds them, then fold them into the hand
  for (const k in curl[sex]) if (bo[k]) bo[k].quaternion.copy(curl[sex][k]); g.updateMatrixWorld(true); mesh.skeleton.update();
  const A = mesh.geometry.attributes, N = A.position.count, keep = mesh.skeleton.bones.map(b => { let q = b; while (q && B.indexOf(key(q.name)) < 0) q = q.parent?.isBone ? q.parent : null; return q ? B.indexOf(key(q.name)) : 0; }), grp = new Uint8Array(N), mats = [].concat(mesh.material).map(m => m.name); for (const q of mesh.geometry.groups) grp.fill(/opacity/.test(mats[q.materialIndex]) ? 2 : /head/.test(mats[q.materialIndex]) ? 1 : 0, q.start, q.start + q.count);
  const v = new THREE.Vector3(), nv = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), map = new Map(), V = [], idx = []; let uvBad = 0;
  for (let i = 0; i < N; i++) {
    M.elements.fill(0); let sw = 0; const w = new Float32Array(B.length); for (let k = 0; k < 4; k++) { const j = A.skinIndex.getComponent(i, k), t = A.skinWeight.getComponent(i, k); if (t <= 0) continue; sw += t; M2.fromArray(mesh.skeleton.boneMatrices, j * 16); for (let e = 0; e < 16; e++) M.elements[e] += M2.elements[e] * t; w[keep[j]] += t; } for (let e = 0; e < 16; e++) M.elements[e] /= sw;
    M.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix).premultiply(mesh.matrixWorld); v.fromBufferAttribute(A.position, i).applyMatrix4(M); nv.fromBufferAttribute(A.normal, i).transformDirection(M);
    const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), s = top.reduce((a, b) => a + w[b], 0), W = top.map(b => Math.round(w[b] / s * 255)); W[0] += 255 - W.reduce((a, b) => a + b, 0); let u = A.uv.getX(i), t = A.uv.getY(i); if (u < -.001 || u > 1.001 || t < -.001 || t > 1.001) uvBad++; u -= Math.floor(Math.min(u, .99999)); t -= Math.floor(Math.min(t, .99999));
    const row = [v.x / 100, v.y / 100, v.z / 100, nv.x, nv.y, nv.z, u, t, grp[i], top, W], h = row.slice(0, 9).map(q => q.toFixed(4)).join(); let j = map.get(h); if (j === undefined) { map.set(h, j = V.length); V.push(row); } idx.push(j);
  }
  const n = V.length, pos = new Float32Array(n * 3), at = new Float32Array(n * 5), I0 = new Uint32Array(idx); V.forEach((r, i) => { pos.set(r.slice(0, 3), i * 3); at.set([r[3], r[4], r[5], r[6] + r[8] * 3, r[7]], i * 5); });
  const lod = (tris, err, src = I0) => S.simplifyWithAttributes(src, pos, 3, at, 5, [.25, .25, .25, .6, .6], null, tris * 3, err, [])[0], body = I0.filter((_, i) => V[I0[i - i % 3]][8] < 2), L1 = lod(2400, .02), L2 = lod(800, .08, new Uint32Array(body));
  const qp = new Int16Array(n * 4), qn = new Int8Array(n * 4), qu = new Uint16Array(n * 2), qi = new Uint8Array(n * 4), qw = new Uint8Array(n * 4); let hi = 0;
  V.forEach((r, i) => { hi = Math.max(hi, r[1]); qp.set(r.slice(0, 3).map(q => Math.round(q * 16000)), i * 4); qp[i * 4 + 3] = r[8]; qn.set(r.slice(3, 6).map(q => Math.round(q * 127)), i * 4); const U = r[8] === 0 ? r[6] * .4 : r[8] === 1 ? .4 + r[6] * .4 : .8 + r[6] * .2; qu.set([Math.round(U * 65535), Math.round(r[7] * 65535)], i * 2); qi.set(r[9], i * 4); qw.set(r[10], i * 4); });
  const bone = B.map(b => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); rest[b].decompose(p, q, new THREE.Vector3()); return [p.x / 100, p.y / 100, p.z / 100, q.x, q.y, q.z, q.w].map(t => +t.toFixed(6)); }); const lg = ['L', 'R'].reduce((s, k) => { const P = q => new THREE.Vector3().setFromMatrixPosition(rest[k + q]); return s + P('_Thigh').distanceTo(P('_Calf')) + P('_Calf').distanceTo(P('_Foot')); }, 0) / 200;
  const id = (sex + name.slice(-2)), idx16 = a => put(new Uint16Array(a)); people.push({ id, sex, n, hi: +hi.toFixed(3), leg: +lg.toFixed(4), bone, pos: put(qp), nor: put(qn), uv: put(qu), bi: put(qi), bw: put(qw), lod: [idx16(I0), idx16(L1), idx16(L2)] });
  // triangle map for the texture step: kind 0 other, 1 top, 2 bottom, 3 hand, 4 forearm, 5 foot
  const kind = b => b === 9 || b === 13 ? 3 : b === 8 || b === 12 ? 4 : b === 16 || b === 17 || b === 20 || b === 21 ? 5 : b === 0 || b === 14 || b === 15 || b === 18 || b === 19 ? 2 : b === 5 || b === 4 ? 0 : 1, tri = []; for (let i = 0; i < idx.length; i += 3) { const a = [0, 1, 2].map(k => V[idx[i + k]]); if (a[0][8] !== 0) continue; const c = a.map(r => kind(r[9][0])).sort(), hy = (a[0][1] + a[1][1] + a[2][1]) / 3; tri.push([...a.flatMap(r => [+r[6].toFixed(4), +r[7].toFixed(4)]), c[1], +hy.toFixed(3)]); } fs.writeFileSync(`${TMP}/${id}.json`, JSON.stringify({ name, tri }));
  console.log(name, 'verts', n, 'tris', I0.length / 3, L1.length / 3, L2.length / 3, 'height', hi.toFixed(2), 'uv outside', uvBad, 'mats', mats.join());
}
fs.writeFileSync(`${OUT}/people.bin`, Buffer.concat(chunks)); fs.writeFileSync(`${OUT}/people.json`, JSON.stringify({ source: 'Microsoft Rocketbox Avatar Library, (c) Microsoft Corporation, MIT licence', bones: B, parent: PAR, clips, people })); console.log('bin', (off / 1e6).toFixed(2), 'MB');
