// Hand grenades: thrown, bouncing off walls and cars, and going off three seconds after they leave the hand.
// The auto men throw them too: theirs are meant for the police, so passers-by are only knocked over, you get off lightly
// and nobody blames you for it. One that lands near a place of worship or a memorial does nothing, and closed grounds cannot be thrown into at all.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { dent } from '../entities/damage.js';
const R = Math.random;

export class Grenades {
  constructor(G, scene) {
    this.G = G; this.list = []; this.show = 0; this.count = 0; const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, 0.3), transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 40).rotateX(-Math.PI / 2), m); this.dot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 5), m, 24); this.ring.renderOrder = this.dot.renderOrder = 4; this.ring.visible = this.dot.visible = false; this.dot.frustumCulled = false; scene.add(this.ring, this.dot); this.M = new THREE.Matrix4();
  }
  add(q, w) { this.count++; this.list.push({ ...q, w, t: w.fuse, h: R() * 6, a: 0, spin: 9 }); }
  // one step of the flight. Returns true when it touches the ground
  step(q, dt) {
    const W = this.G.world, F = this.G.fleet, n = Math.max(1, Math.ceil(Math.hypot(q.vx, q.vz) * dt / 0.07)), e = dt / n; let on = false; for (let i = 0; i < n; i++) {
      q.vy -= 9.8 * e; q.x += q.vx * e; q.y += q.vy * e; q.z += q.vz * e; const o = {}; if (W.collide(q, 0.06, q.y, o) && o.nx !== undefined) this.off(q, o.nx, o.nz, 0.35);
      const p = { x: q.x, z: q.z, y: q.y }, v = F.block(p, 0.06); if (v && q.y < (v.y || 0) + (v.T || F.typeOf(v)).H) { const dx = p.x - q.x, dz = p.z - q.z, L = Math.hypot(dx, dz); if (L > 1e-5) { q.x = p.x; q.z = p.z; this.off(q, dx / L, dz / L, 0.25); } }
      const g = W.groundY(q.x, q.z, q.y) + 0.045; if (q.y < g) { on = true; q.y = g; if (q.vy < -1.3) { q.hit = Math.min(1, -q.vy / 7); q.vy *= -0.34; q.vx *= 0.62; q.vz *= 0.62; } else { q.vy = 0; const f = Math.exp(-e * 2.6); q.vx *= f; q.vz *= f; } }
    } return on;
  }
  off(q, nx, nz, k) { const d = q.vx * nx + q.vz * nz; if (d >= 0) return; q.vx -= nx * d * (1 + k); q.vz -= nz * d * (1 + k); q.vx *= 0.7; q.vz *= 0.7; q.hit = Math.min(1, -d / 9); }
  // where a throw would come down, while the right button is held
  preview(q) { let n = 0; q = { ...q }; for (let i = 0; i < 130; i++) { const on = this.step(q, 1 / 45); if (i % 4 === 3 && n < 24) this.dot.setMatrixAt(n++, this.M.makeTranslation(q.x, q.y, q.z)); if (on) break; } this.dot.count = n; this.dot.instanceMatrix.needsUpdate = true; this.ring.position.set(q.x, this.G.world.groundY(q.x, q.z, q.y) + 0.03, q.z); this.show = 0.06; }
  update(dt) {
    const G = this.G; this.show -= dt; this.ring.visible = this.dot.visible = this.show > 0; for (const q of this.list) { q.hit = 0; this.step(q, dt); q.a += q.spin * dt * Math.min(1, Math.hypot(q.vx, q.vy, q.vz) / 5); if (q.hit > 0.12) { const D = Math.hypot(q.x - G.player.x, q.z - G.player.z), k = q.hit / (1 + D * 0.08); G.audio.tone(1500 + R() * 300, 0.05, 0.10 * k, 'triangle', 900); G.audio.burst({ t: 0.05, f: 1400, to: 400, g: 0.4 * k }); } q.t -= dt; }
    const now = this.list.filter(q => q.t <= 0); this.list = this.list.filter(q => q.t > 0); for (const q of now) this.blast(q);
  }
  draw(crowd) { for (const q of this.list) crowd.prop('grenade', q.x, q.y, q.z, q.h, Math.PI / 2 + q.a); }
  blast({ x, y, z, w, pal }) {
    const G = this.G, { world: W, fleet: F, peds, player: P, fx, audio } = G, D = Math.hypot(x - P.x, z - P.z); if (W.holy.within(x, z, 30)) { fx.dust(x, z, 3); if (D < 60) G.hud.message('It did not go off. Not here', 2.4); return; }
    fx.boom(x, z); fx.dust(x, z, 9, [0.40, 0.36, 0.30], y + 0.2); audio.crash(22, D); audio.burst({ t: 1.5, f: 210, to: 34, type: 'lowpass', g: 1.8 / (1 + D * 0.035) }); audio.burst({ t: 0.10, f: 2600, to: 400, Q: 0.5, g: 1.2 / (1 + D * 0.05) }); G.rig.kick(clamp(1.3 - D / 32)); let hurt = 0, cops = 0; const away = (q, d) => [(q.x - x) / d, (q.z - z) / d], open = q => W.sees(x, z, q.x, q.z);
    F.grid.near(x, z, 7, r => { if (F.parked.has(r) && Math.hypot(r.x - x, r.z - z) < 7 && !r.locked) (this._wake ||= []).push(r); }); for (const r of this._wake || []) if (F.parked.has(r)) F.wake(r); this._wake = null;
    for (const v of F.live) { if (v.wreck || v.gang) continue; const dx = v.x - x, dz = v.z - z, d0 = Math.hypot(dx, dz) || 0.1; if (d0 > w.range + 4) continue; const s = Math.sin(v.h), c = Math.cos(v.h), lx = -(dx * c - dz * s), lz = -(dx * s + dz * c), d = Math.hypot(lx - clamp(lx, -v.T.W / 2, v.T.W / 2), lz - clamp(lz, -v.T.L / 2, v.T.L / 2)); if (d > w.range || !open(v)) continue; const k = 1 - d / w.range, ours = pal && v.type !== 'police' ? 0.12 : 1; v.sleep = 0; v.damage(w.car * k * ours); dent(v, clamp(lx, -v.T.W / 2, v.T.W / 2), clamp(lz, -v.T.L / 2, v.T.L / 2), 12 * k * ours); v.vx += dx / d0 * 5 * k * ours; v.vz += dz / d0 * 5 * k * ours; v.vp += k; if (k * ours > 0.35) { v.shot = 15; fx.glass(v.x, v.z, 14); audio.glass(1 / (1 + D * 0.06)); } if (v.ai?.k === 'civ') v.ai.panic = 8; else if (!v.driver && v.T.doors) { v.alarm = 9; v.keep = true; } if (v === P.veh) P.hurt(45 * k * (pal ? 0.2 : 1), 'boom'); }
    for (const q of [...peds.list]) { if (q.story || q.foe) continue; const d = Math.hypot(q.x - x, q.z - z) || 0.1; if (d > w.range || !open(q) || W.holy.peace(q.x, q.z)) continue; const k = 1 - d / (w.range + 1), [ax, az] = away(q, d), spare = pal && q.kind !== 'cop', harm = spare ? Math.min(12, Math.max(0, q.hp - 5)) : w.dmg * k; if (pal && q.pal) q.mine -= harm; peds.hit(q, harm, ax * 6.5 * k, az * 6.5 * k, 1.5 + 3 * k, null); hurt++; if (q.kind === 'cop') cops++; }
    for (const g of [W.posts, W.walls]) g.near(x, z, 4.5, e => { const b = e.o; if (!b?.K || b.st !== 'ok') return; const d = Math.hypot(b.x - x, b.z - z) || 0.1; if (d < 4.5) W.breaks.hit(b, { x, z, vx: 0, vz: 0, T: { m: 1500 } }, 13 * (1 - d / 6), (b.x - x) / d, (b.z - z) / d); });
    if (!P.aboard && D < w.range && open(P)) { const k = 1 - D / (w.range + 1), d = D || 0.1; P.hurt(105 * k * (pal ? 0.15 : 1), 'boom'); if (P.hp > 0 && P.st === 'foot') P.tumble((P.x - x) / d * 6 * k, (P.z - z) / d * 6 * k, 1.5 + 2.5 * k); }
    G.weapons.panic(x, z); if (!pal) G.police.crime(hurt ? 16 + hurt * 8 + cops * 14 : 10, x, z, true, hurt ? 3 : 2);
  }
}
