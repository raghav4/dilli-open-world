// Keyboard and mouse. The browser is asked to hold the mouse (pointer lock). While it does not, moving the mouse turns the
// view all the same, and holding it at the left or right edge keeps turning. noLock: the player wants the mouse free.
export class Input {
  constructor(el) {
    this.el = el; this.keys = new Set(); this.hit = new Set(); this.mx = this.my = this.wheel = this.roll = 0; this.on = false; this.locked = false; this.noLock = false; this.look = false; this.edge = 0; this.tries = 0;
    const G = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (G.has(e.code)) e.preventDefault(); if (!e.repeat) { this.keys.add(e.code); this.hit.add(e.code); if (e.code !== 'Escape') this.again(); } });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.edge = 0; }); document.addEventListener('mouseleave', () => { this.edge = 0; });
    el.addEventListener('mousedown', e => { if (!this.on) return; if (!this.locked) this.lock(); this.hit.add('Mouse' + e.button); this.keys.add('Mouse' + e.button); }); addEventListener('mouseup', e => this.keys.delete('Mouse' + e.button));
    addEventListener('mousemove', e => { if (!this.on || !this.locked && !this.look) return; this.mx += clampMove(e.movementX); this.my += clampMove(e.movementY); const k = e.clientX / innerWidth; this.edge = this.locked ? 0 : k < 0.03 ? -1 : k > 0.97 ? 1 : 0; }); el.addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); this.roll += e.deltaY * (e.deltaMode ? 33 : 1); /* a trackpad sends many small ones */ }, { passive: true }); el.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (this.locked) { this.edge = this.tries = 0; if (!this.look) this.unlock(); /* it came too late: a menu is open */ else if (!was) this.onLock?.(); } if (was && !this.locked && this.on) this.onUnlock?.(); }); document.addEventListener('pointerlockerror', () => this.refused());
  }
  lock() { this.look = true; if (this.noLock || this.locked) return; this.asked = performance.now(); try { const p = this.el.requestPointerLock(); p?.catch?.(() => this.refused()); } catch { this.tries = 9; } }
  // for about a second after Esc the browser says no. That is not for ever: ask again shortly, and at the next key or click
  refused() { if (this.wait || this.tries > 2) return; this.tries++; this.wait = setTimeout(() => { this.wait = 0; if (this.on && this.look && !this.locked) this.lock(); }, 700); }
  again() { if (this.on && this.look && !this.locked && !this.noLock && this.tries < 9 && performance.now() - (this.asked || 0) > 1500) this.lock(); }
  // every frame: the mouse is loose and rests at the edge of the window
  glide(dt) { if (this.edge && this.on && this.look && !this.locked && document.hasFocus()) this.mx += this.edge * 650 * dt; }
  unlock() { this.look = false; this.edge = 0; if (document.pointerLockElement) document.exitPointerLock(); }
  down(...c) { return c.some(k => this.keys.has(k)); }
  press(...c) { return c.some(k => this.hit.has(k)); }
  axis(n, p) { return (this.down(...p) ? 1 : 0) - (this.down(...n) ? 1 : 0); }
  end() { this.hit.clear(); this.mx = this.my = this.wheel = this.roll = 0; }
}
const clampMove = v => (Math.abs(v) > 250 ? 0 : v); // some browsers report wild jumps on lock
