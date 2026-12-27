// Keyboard and mouse. Uses pointer lock when the browser allows it, click-drag when it does not.
export class Input {
  constructor(el) {
    this.el = el; this.keys = new Set(); this.hit = new Set(); this.mx = this.my = this.wheel = this.roll = 0; this.on = false; this.drag = false; this.locked = false; this.noLock = false; this.moved = 0;
    const G = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (G.has(e.code)) e.preventDefault(); if (!e.repeat) { this.keys.add(e.code); this.hit.add(e.code); } });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.drag = false; });
    el.addEventListener('mousedown', e => { if (!this.on) return; if (!this.locked) { this.drag = true; this.moved = 0; this.lock(); if (this.noLock) return; } this.hit.add('Mouse' + e.button); this.keys.add('Mouse' + e.button); }); addEventListener('mouseup', e => { if (this.drag && this.noLock && this.on && this.moved < 6) this.hit.add('Mouse' + e.button); this.drag = false; this.keys.delete('Mouse' + e.button); });
    addEventListener('mousemove', e => { if (this.on && (this.locked || this.drag)) { this.mx += clampMove(e.movementX); this.my += clampMove(e.movementY); this.moved += Math.abs(e.movementX) + Math.abs(e.movementY); } }); el.addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); this.roll += e.deltaY * (e.deltaMode ? 33 : 1); /* a trackpad sends many small ones */ }, { passive: true }); el.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (this.locked && !was) this.onLock?.(); if (was && !this.locked && this.on) this.onUnlock?.(); });
  }
  lock() { if (this.noLock) return; try { const p = this.el.requestPointerLock(); p?.catch?.(() => { this.noLock = true; }); } catch { this.noLock = true; } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  down(...c) { return c.some(k => this.keys.has(k)); }
  press(...c) { return c.some(k => this.hit.has(k)); }
  axis(n, p) { return (this.down(...p) ? 1 : 0) - (this.down(...n) ? 1 : 0); }
  end() { this.hit.clear(); this.mx = this.my = this.wheel = this.roll = 0; }
}
const clampMove = v => (Math.abs(v) > 250 ? 0 : v); // some browsers report wild jumps on lock
