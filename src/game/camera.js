// Third-person camera: orbits the player on foot, chases vehicles, stays out of walls.
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp, wrap } from '../core/util.js';
const _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3();
export class CameraRig {
  constructor(cam, world) { this.cam = cam; this.world = world; this.yaw = 0; this.pitch = 0.16; this.d = 4; this.mode = 1; this.idle = 9; this.x = this.y = this.z = 0; this.shake = 0; this.fov = 60; this.first = true; }
  cycle() { this.mode = (this.mode + 1) % 3; return ['Close camera', 'Normal camera', 'Far camera'][this.mode]; }
  kick(k) { this.shake = Math.min(1, this.shake + k); }
  // t: { x,y,z,h, veh, speed }
  update(dt, t, inp, sens = 0.0024) {
    if (this.scoped) sens /= this.scoped * 0.9; // the hand moves less the closer you look
    const v = t.veh || (t.st === 'lift' ? t.lift : null) || t.train; this.yaw = wrap(this.yaw - inp.mx * sens); this.pitch = clamp(this.pitch + inp.my * sens, -0.55, 1.25); this.idle = inp.mx || inp.my ? 0 : this.idle + dt; const M = [0.74, 1, 1.55][this.mode]; let dist, hy, fx = t.x, fz = t.z, fy = t.y;
    if (v) { const L = v.T.L, sp = v.fwd; dist = (3.4 + L * 0.72) * M * (1 + clamp(Math.abs(sp) / 60) * 0.18); hy = v.T.H * 0.72 + 0.55; if (this.idle > 0.7 && Math.abs(sp) > 1.2) { const back = sp < -1.2 && inp.back; const want = back ? v.h + Math.PI : Math.atan2(v.vx * 0.5 + Math.sin(v.h) * Math.abs(sp), v.vz * 0.5 + Math.cos(v.h) * Math.abs(sp)); this.yaw = dampAngle(this.yaw, want, lerp(1.4, 4.2, clamp(Math.abs(sp) / 16)), dt); this.pitch = damp(this.pitch, 0.17, 1.6, dt); } this.fov = damp(this.fov, 60 + clamp(Math.abs(sp) / 40) * 16, 3, dt); }
    else { dist = 3.5 * M; hy = this.hy = damp(this.hy ?? 1.56, t.low ? 1.02 : 1.56, 7, dt); this.fov = damp(this.fov, 60 + (t.speed > 4 ? 4 : 0), 4, dt); }
    // A shorter orbit keeps the counter visible at the entrance. Centre the
    // orbit near walls so its shoulder offset cannot cross a display case.
    if (this.inShop) dist = Math.min(dist, 2.9);
    const k = this.first ? 1e3 : v ? 22 : 16; this.fx = damp(this.fx ?? fx, fx, k, dt); this.fz = damp(this.fz ?? fz, fz, k, dt); this.fy = damp(this.fy ?? fy, fy, this.first ? 1e3 : 9, dt); this.first = false;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), cp = Math.cos(this.pitch), side = v ? 0 : this.inShop ? -.23 : -0.42 * Math.min(1, M), tx = this.fx + c * side, tz = this.fz - s * side, ty = this.fy + hy; const dx = -s * cp, dz = -c * cp, dy = Math.sin(this.pitch), hl = Math.hypot(dx, dz) || 1e-4; let d = dist; const w = this.world.ray(tx, tz, dx / hl, dz / hl, dist * hl + 0.35, ty, dy / hl) / hl - 0.35; if (w < d) d = Math.max(0.55, w); this.d = d < this.d ? damp(this.d, d, 30, dt) : damp(this.d, d, 4, dt);
    if (this.inShop) {
      this.d = Math.min(this.d, Math.max(.05, w));
      if (dy > 0) this.d = Math.min(this.d, (3.7 - ty) / dy);
    }
    this.shake = Math.max(0, this.shake - dt * 2.4); const q = this.shake * this.shake * 0.22, n = performance.now() * 0.03; const gy = this.world.groundY(tx + dx * this.d, tz + dz * this.d, this.fy + 0.6) + 0.28; const cam = this.cam; cam.position.set(tx + dx * this.d + Math.sin(n * 1.7) * q, Math.max(gy, ty + dy * this.d) + Math.sin(n * 2.3) * q, tz + dz * this.d + Math.cos(n * 1.9) * q); cam.lookAt(tx + Math.sin(this.yaw) * 6, ty + (this.pitch < 0 ? -Math.tan(this.pitch) * 6 : 0) - Math.max(0, dy) * 2.2 + 0.15, tz + Math.cos(this.yaw) * 6);
    // close camera on a train: through the windscreen
    if (t.train && this.mode === 0) { const T = t.train, a = Math.sin(T.h), b = Math.cos(T.h), y = T.y + 2.95; cam.position.set(T.x + a * 9.95, y + Math.sin(n * 0.9) * Math.min(0.012, T.speed * 0.0006), T.z + b * 9.95); cam.lookAt(cam.position.x + Math.sin(this.yaw) * 6, y - Math.sin(this.pitch - 0.1) * 6, cam.position.z + Math.cos(this.yaw) * 6); }
    // aiming: over the right shoulder, looking straight down the line of sight (Weapons.eye and dir use the same numbers)
    this.aim = damp(this.aim || 0, !v && t.sight ? 1 : 0, 13, dt); if (this.aim > 0.01) { const A = this.aim, up = 0.12 - this.pitch, a = Math.cos(up), X = Math.sin(this.yaw) * a, Y = Math.sin(up), Z = Math.cos(this.yaw) * a, ox = t.x - c * 0.62, oz = t.z + s * 0.62, oy = this.fy + (t.low ? 1.18 : 1.60), h = Math.hypot(X, Z) || 1e-4, D = clamp(this.world.ray(ox, oz, -X / h, -Z / h, 2.1 * h, oy, -Y / h) / h - 0.3, 0.2, 1.8); _d.set(0, 0, -1).applyQuaternion(cam.quaternion); _e.set(ox - X * D + Math.sin(n * 1.7) * q, Math.max(this.fy + 0.3, oy - Y * D) + Math.sin(n * 2.3) * q, oz - Z * D); cam.position.lerp(_e, A); _d.lerp(_f.set(X, Y, Z), A).normalize(); cam.lookAt(_e.copy(cam.position).add(_d)); }
    // through a telescope: the eye itself, and nothing of yourself in the picture
    this.scoped = t.scope && !v && this.aim > 0.8 ? damp(this.scoped || t.scope * 0.7, t.scope, 14, dt) : 0; if (this.scoped) { const up = 0.12 - this.pitch, a = Math.cos(up); cam.position.set(t.x, this.fy + (t.low ? 1.18 : 1.60) + Math.sin(n * 2.3) * q * 0.2, t.z); cam.lookAt(_e.set(cam.position.x + Math.sin(this.yaw) * a, cam.position.y + Math.sin(up), cam.position.z + Math.cos(this.yaw) * a)); }
    const fov = this.scoped ? Math.atan(0.5774 / this.scoped) * 114.592 : this.fov - 14 * this.aim; if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}
