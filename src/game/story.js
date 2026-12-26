// What holds the missions together: how far the story has got, phone calls, talking scenes with their own camera,
// Sunny's diary and his brother's notebook, and the place to start again from when something goes wrong.
import { clamp, wrap } from '../core/util.js';

const div = (cls, html = '', p) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; (p || document.getElementById('ui')).appendChild(e); return e; };
const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const CLOCK = h => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.floor((h - H) * 60); return `${H % 12 || 12}:${String(m).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };

// Sunny's list. The number is the chapter that ticks it off.
const TODO = [[1, 'Find Bhaiya’s taxi at the stand'], [2, 'One chai round for Ramu kaka'], [3, 'Slip, photocopy, stamp, signature'], [4, 'Sharma ji’s packet. Do not open it'], [5, 'Beat Chhotu, the tow truck driver'], [6, 'One black Creta for Pinky'], [7, 'Get the taxi out of the yard'], [8, 'Pick up Bhaiya’s regulars'], [9, 'Five tow trucks before the sun is up'], [10, 'Stop the big red one'], [99, 'Sell the taxi'], [99, '9:40 train home']];
// What his brother wrote. Each line: when and where, then the rest
// who helped, the chapter in which you learn the name, and the one in which it is crossed out
const NAMES = [['Pappu Crane', 8, 10], ['Operator', 8, 99], ['One more, smudged', 8, 99], ['The man in the back seat', 7, 99]];
const PAGES = [['5:10 am. New Delhi station.', 'Family of four. Slept all the way. ₹140'], ['11:20 am. Janpath.', 'Lily ji. No fare. She paid with a song.'], ['3:45 pm. Regal.', 'Exam in 20 min. He will pass. ₹0'], ['6:30 pm. Outer Circle.', 'Two men, good shoes. “The footage will be gone by morning.” ₹90'], ['', 'Gone: the 4th. The 11th. The 19th.'], ['2:05 am. Shivaji Bridge.', 'Pinky. Crying. No fare.'], ['8:15 pm. Home, by phone.', 'Told Sunny: bas, ek aur chakkar.']];
const LAST = '9:40 pm. Barakhamba. One passenger. No fare.';

export class Story {
  constructor(G) {
    this.G = G; this.ch = 0; this.step = 0; this.snap = null; this.facts = []; this.log = []; this.queue = []; this.side = null; this.sideT = 0; this.mute = false; this.view = null; this.hint = ''; this.book = 0; this.list = false; this.tap = new Set(); this.see = 0;
    this.ph = div('phone', '<div class="bar3"><span></span><span>5G ▮▮▯</span></div><div class="scr"></div>'); this.scr = this.ph.lastChild; this.di = div('diary'); this.bars = div('bars', '<i></i><i></i><p><kbd>Space</kbd></p>'); this.cd = div('card'); this.ey = div('eyebar', '<b></b><u><i></i></u>'); this.tk = div('ticket2'); this.end_ = div('credits');
  }
  save() { const s = this.snap; return { ch: this.ch, step: this.step, snap: s, facts: this.facts, log: this.log.slice(-12), calls: this.queue.filter(q => q.id).map(q => q.id) }; }
  load(d) { if (!d) return; this.ch = d.ch | 0; this.step = d.step | 0; this.snap = d.snap || null; this.facts = d.facts || []; this.log = d.log || []; for (const id of d.calls || []) this.later(id, 6); }
  get dt() { return this.G.missions.dt; }

  // ---- keys. While a scene plays, nothing else hears them
  keys(inp) {
    this.tap.clear(); for (const k of inp.hit) this.tap.add(k); if (this.mute) { inp.hit.clear(); inp.mx = inp.my = 0; return; } const M = this.G.missions; if (inp.press('KeyN')) { const n = this.ch >= 7 ? 3 : 2; this.book = (this.book + 1) % n; this.G.audio.burst({ t: 0.12, f: 2400, to: 900, Q: 0.5, g: 0.25 }); this.pages(); }
    if (inp.press('KeyQ') && !this.busy && !M.again) { this.list = !this.list; this.G.audio.tick(); this.phone(this.list ? 'list' : 'off'); }
  }
  hit(...k) { return k.some(q => this.tap.has(q)); }

  // ---- phone
  phone(mode, who = '') {
    this.pm = mode; this.ph.classList.toggle('on', mode !== 'off'); this.ph.classList.toggle('ringing', mode === 'ring'); if (mode === 'off') return; this.G.hud.gd?.classList.remove('on'); this.ph.querySelector('span').textContent = CLOCK(this.G.hour); const ini = /^Unknown/.test(who) ? '?' : esc(who.replace(/^Inspector /, '')[0] || '?');
    if (mode === 'ring') this.scr.innerHTML = `<div class="who"><u>${ini}</u><b>${esc(who)}</b><small>calling</small></div><p class="act"><kbd>Q</kbd> Answer</p>`; else if (mode === 'talk') this.scr.innerHTML = `<div class="who"><u>${ini}</u><b>${esc(who)}</b><small class="len">0:00</small></div><p class="act"><kbd>Q</kbd> Next</p>`;
    else { const L = this.log.slice(-5).reverse(); this.scr.innerHTML = `<div class="rec"><b>Recent calls</b>${L.length ? L.map(q => `<div><strong>${esc(q.who)}</strong><em>${CLOCK(q.h)}</em><span>${esc(q.t)}</span></div>`).join('') : '<div><span>No calls yet</span></div>'}</div><p class="act"><kbd>Q</kbd> Close</p>`; }
  }
  // Rings until it is answered; after a while Sunny picks up anyway. Lines are [who, text]
  *call(who, lines, o = {}) {
    const G = this.G, A = G.audio; this.busy = true; this.list = false; this.phone('ring', who); let n = 0; for (let t = 0; t < (o.ring ?? 12); t += this.dt) { if ((n -= this.dt) < 0) { n = 1.9; [[659, 0], [784, .13], [988, .26], [784, .42], [988, .55]].forEach(([f, w]) => A.tone(f, 0.11, 0.045, 'square', f, w)); A.burst({ t: 0.5, f: 150, to: 140, type: 'lowpass', g: 0.35 }); } yield; if (this.hit('KeyQ')) break; }
    A.tick(); this.phone('talk', who); G.player.call = true; let len = 0; const L = this.scr.querySelector('.len'); for (const [a, text, s] of lines) { const T = s || 1.5 + text.length * 0.052; G.hud.say(a, text, T + 0.4); for (let t = 0; t < T; t += this.dt) { len += this.dt; L.textContent = `${Math.floor(len / 60)}:${String(Math.floor(len % 60)).padStart(2, '0')}`; yield; if (t > 0.25 && this.hit('KeyQ')) break; } }
    this.hang(); A.tone(420, 0.12, 0.05, 'sine'); this.note(who, o.gist || lines.filter(l => l[0] === who).at(-1)?.[1] || '');
  }
  hang() { if (!this.busy) return; this.busy = false; this.G.player.call = false; this.phone('off'); this.G.hud.say('', ''); }
  note(who, t) { this.log.push({ who, t, h: this.G.hour }); if (this.log.length > 12) this.log.shift(); }
  // a call between missions: it comes by itself, a few seconds from now. The calls are written in act1.js
  later(id, wait = 5) { const c = this.calls?.[id]; if (c && !this.queue.some(q => q.id === id)) this.queue.push({ ...c, id, t: wait }); }

  // ---- people who are always in the same place. o.on says whether they are there yet
  cast(C) { this.C = C; for (const k in C) C[k].id = k; }
  look(id) { return this.C[id].look; }
  actor(id) {
    const c = this.C[id], L = this.G.peds.list; if (c.p && L.includes(c.p)) return c.p; for (let i = L.length - 1; i >= 0; i--) if (!L[i].keep && Math.hypot(L[i].x - c.x, L[i].z - c.z) < 1.3) L.splice(i, 1);
    return c.p = this.G.peds.add(c.x, c.z, c.h, c.look, { st: c.st, stay: true, keep: true, story: true, gap: c.gap, fixed: c.fixed, booth: c.booth, tall: c.tall });
  }
  home(id) { const c = this.C[id], p = c.p; if (!p) return; p.ctl = (p, dt) => { const d = Math.hypot(c.x - p.x, c.z - p.z); if (p.st === 'fall' || p.st === 'down') return; if (d < 0.4 || p.block > 3) { Object.assign(p, { x: c.x, z: c.z, st: c.st, stay: true, ctl: null, block: 0 }); return; } this.G.peds.move(p, Math.atan2(c.x - p.x, c.z - p.z), 1.6, dt); }; }
  people() {
    const P = this.G.player, L = this.G.peds.list; for (const k in this.C) { const c = this.C[k], D = Math.hypot(c.x - P.x, c.z - P.z), on = !c.on || c.on(); if (c.p && !L.includes(c.p)) c.p = null; if (!c.p) { if (on && D < 100 && !this.mute) this.actor(k); } else if (!on || D > 150) { L.splice(L.indexOf(c.p), 1); c.p = null; } else if (!c.p.ctl && !['idle', 'talk', 'phone', 'sit', 'fall', 'down', 'rise'].includes(c.p.st)) this.home(k); else if (!this.mute && !c.p.ctl && c.p.st === 'talk' && c.st !== 'talk') c.p.st = c.st; else if (!this.mute && !c.p.ctl && Math.hypot(c.p.x - c.x, c.p.z - c.z) < 0.5) c.p.h += wrap((D < 3.2 && !c.fixed && !P.veh ? Math.atan2(P.x - c.p.x, P.z - c.p.z) : c.h) - c.p.h) * 0.12; }
  }
  // the return ticket in Sunny's hand
  stub(on) { this.tk.className = 'ticket2' + (on ? ' on' : ''); this.tk.innerHTML = ['a', 'b'].map(k => `<div class="${k}"><b>RETURN</b><strong>New Delhi</strong><span>Dep. 9:40 pm</span><span>Coach S4 · Seat 31</span></div>`).join('') + '<p><kbd>E</kbd> Tear up the ticket</p>'; this.bars.classList.toggle('quiet', !!on); return this.tk; }
  *roll() { const e = this.end_; e.innerHTML = '<h2 lang="hi">एक और चक्कर</h2><p>Sunny was home by morning. The taxi was sold on Thursday. Nobody asked about the notebook.</p><strong>Smart boy.</strong><small><kbd>E</kbd> One more round</small>'; e.classList.add('on'); this.mute = true; for (let t = 0; t < 40; t += this.dt) { yield; if (t > 1.5 && this.hit('KeyE', 'Space', 'Enter')) break; } this.mute = false; e.classList.remove('on'); }

  // ---- scenes. cast: name -> somebody with x, y, z, h. A line is [who, text, { wide, from, at, fov, act }]
  *scene(cast, lines, o = {}) {
    const G = this.G, P = G.player; if (P.veh && !o.veh) { P.leave(true); yield; } P.low = false; P.speed = 0; this.book = 0; this.di.classList.remove('on'); const all = { Sunny: P, ...cast }, other = Object.values(cast)[0];
    if (other && !o.stay && !P.veh) { const d = Math.hypot(P.x - other.x, P.z - other.z); const gap = other.gap || 1.5; if (other.gap || d > 2 || d < 1.15) { const q = { x: other.x + Math.sin(other.h) * gap, z: other.z + Math.cos(other.h) * gap }; G.world.collide(q, 0.36, 0.2); P.x = q.x; P.z = q.z; P.y = G.world.groundY(q.x, q.z); } P.h = Math.atan2(other.x - P.x, other.z - P.z); if (!other.fixed) other.h = P.h + Math.PI; }
    this.mute = true; this.lift = o.lift || 1; this.was = G.police.off; G.police.off = true; this.bars.classList.add('on'); G.hud.root.classList.add('inscene'); this.lat = null; const say = Object.values(cast).filter(p => p.pose);
    for (const [who, text, q = {}] of lines) { const A = all[who]; for (const p of say) if (!q.still && ['idle', 'talk', 'phone'].includes(p.st) && !p.ctl) p.st = p === A ? 'talk' : 'idle'; P.talk = A === P && !q.still; this.view = this.frame(A, A === P || !A ? other : P, q); this.aside(this.view); q.act?.(); const T = q.s || 1.5 + (text || '').length * 0.055; G.hud.say(q.think ? '' : who, text, T + 0.5); for (let t = 0; t < T; t += this.dt) { yield; if (this.view) this.lens(this.view.p[0], this.view.p[2], 0.9); if (t > 0.25 && this.hit('Space', 'KeyE', 'Enter', 'Mouse0')) break; } }
    for (const p of say) if (p.st === 'talk' && !o.keepTalk) p.st = 'idle'; if (!o.hold) this.cut();
  }
  cut() { const G = this.G; if (!this.mute) return; this.mute = false; this.view = null; G.player.talk = false; G.police.off = this.was || false; this.bars.classList.remove('on'); G.hud.root.classList.remove('inscene'); G.hud.say('', ''); G.rig.first = true; G.rig.yaw = G.player.h; G.rig.pitch = 0.12; }
  // over the listener's shoulder, always from the same side of the two of them
  frame(A, B, q) {
    const W = this.G.world, y = p => p.y ?? 0.15, H = p => y(p) + (p.tall || 1.57) * (p.scale || 1), bk = B?.booth ? -0.3 : 0.85, sd = B?.booth ? 0.2 : 0.52; if (q.from) return { p: q.from, l: q.at, f: q.fov || 45, t: 0, k: q.push ?? 0.04 }; A ||= this.G.player; const free = (x, z, X, Z, h) => { const d = Math.hypot(X - x, Z - z) || 1; return W.ray(x, z, (X - x) / d, (Z - z) / d, d + 0.3, h) > d + 0.2 && W.buildSD(X, Z) > 0.3; };
    if (!B) { const s = Math.sin(A.h), c = Math.cos(A.h); for (const [f, l] of [[2.3, 0.9], [2.3, -0.9], [1.6, 1.6], [1.2, -1.6], [-2.2, 1.2]]) { const X = A.x + s * f + c * l, Z = A.z + c * f - s * l; if (free(A.x, A.z, X, Z, 1.6) || f < 0) return { p: [X, y(A) + 1.62, Z], l: [A.x - c * 0.2, H(A) - 0.08, A.z + s * 0.2], f: q.fov || 38, t: 0, k: 0.05 }; } }
    const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; if (!this.lat) { this.lat = [uz, -ux]; const ok = s => { let n = 0; for (const [Q, u] of [[B, 1], [A, -1]]) if (free(A.x + dx / 2, A.z + dz / 2, Q.x + ux * u * 0.9 + uz * s * 0.6, Q.z + uz * u * 0.9 - ux * s * 0.6, 1.6)) n++; return n; }; if (ok(-1) > ok(1)) this.lat = [-uz, ux]; } const [lx, lz] = this.lat;
    if (q.wide) { const X = A.x + dx / 2 + lx * 3.9, Z = A.z + dz / 2 + lz * 3.9, m = A.x + dx / 2, n = A.z + dz / 2, D = Math.min(3.9, W.ray(m, n, lx, lz, 4.2, 1.7) - 0.3); return { p: D < 2 ? [m - lx * 3.4, y(A) + 1.8, n - lz * 3.4] : [m + lx * D, y(A) + 1.75, n + lz * D], l: [m, y(A) + 1.2, n], f: q.fov || 48, t: 0, k: 0.05 }; }
    return { p: [B.x + ux * bk + lx * sd, Math.max(y(A), y(B)) + (B.tall ? 1.5 : 1.68), B.z + uz * bk + lz * sd], l: [A.x + lx * 0.14, H(A) - 0.07, A.z + lz * 0.14], f: q.fov || 37, t: 0, k: 0.05 };
  }
  // the scene's camera, in place of the one behind the player
  // nobody strolls between the camera and the people it is looking at
  // Traffic that would drive through the camera
  lens(x, z, r) { const F = this.G.fleet, me = this.G.player.veh; for (const q of [...F.live]) if (!q.keep && q !== me && Math.hypot(q.x - x, q.z - z) < q.T.L / 2 + r) F.remove(q); }
  aside(v) { const [ax, , az] = v.p; this.lens(ax, az, 1.8); const ex = v.l[0] - ax, ez = v.l[2] - az, L = ex * ex + ez * ez; if (L > 200) return; const S = this.G.peds.list; for (let i = S.length - 1; i >= 0; i--) { const p = S[i]; if (p.keep || p.story) continue; const k = clamp(((p.x - ax) * ex + (p.z - az) * ez) / L, 0, 1.15), d = Math.hypot(ax + ex * k - p.x, az + ez * k - p.z); const dx = p.x - ax, dz = p.z - az; if (d < (p.st === 'walk' ? 2.3 : 1.1) || Math.hypot(dx, dz) < 3.4 && dx * ex + dz * ez > 0) S.splice(i, 1); } }
  shoot(dt, cam) { const v = this.view; if (!v) return false; v.t += dt; const k = v.k * (1 - Math.exp(-v.t * 0.35)); cam.position.set(v.p[0] + (v.l[0] - v.p[0]) * k, v.p[1] + (v.l[1] - v.p[1]) * k, v.p[2] + (v.l[2] - v.p[2]) * k); cam.lookAt(...v.l); if (Math.abs(cam.fov - v.f) > 0.05) { cam.fov = v.f; cam.updateProjectionMatrix(); } return true; }
  *black(on, s = 0.8) { this.G.hud.fade.classList.toggle('on', on); for (let t = 0; t < s; t += this.dt) yield; }
  // the name of a mission, in both scripts
  card(hi, name, sub = '', s = 4.2) { this.cd.innerHTML = `<b lang="hi">${esc(hi)}</b><span>${esc(name)}</span><p>${esc(sub)}</p>`; this.cd.classList.add('on'); this.cardT = s; }
  // the bar that fills while somebody can see you
  eye(k, t) { if (k === null) { this.ey.classList.remove('on'); return; } this.ey.classList.add('on'); this.ey.classList.toggle('hot', k > 0.35); this.ey.firstChild.textContent = t; this.ey.lastChild.firstChild.style.width = Math.round(clamp(k) * 100) + '%'; }

  // ---- the diary, and his brother's notebook once you have it
  fact(who, t) { if (!this.facts.some(f => f[1] === t)) this.facts.push([who, t]); }
  pages(n = this.book, upto = 99) {
    this.book = n; this.di.classList.toggle('on', n > 0); if (n) this.di.classList.toggle('ustad', n === 2); const open = n === 2 && this.mute; if (n) this.di.classList.toggle('spread', open); if (!n) return; const line = ([a, b]) => `<p><b>${esc(a)}</b> ${esc(b)}</p>`; if (n === 1) { const late = this.ch >= 7, did = (c, t, k = '') => `<li class="${this.ch >= c || !k && this.strike >= 0 && c === this.ch + 1 ? 'did' : ''}${k}">${esc(t)}</li>`, jobs = TODO.slice(0, -2); this.di.innerHTML = `<h3>To do in Dilli</h3><ul>${jobs.slice(late ? 7 : 0, Math.min(jobs.length, this.ch + 1)).concat(TODO.slice(-2).map(q => [late ? 0 : 99, q[1]])).map(q => did(...q)).join('')}</ul>${late ? `<h3>The list</h3><ul>${NAMES.filter(q => this.ch >= q[1] || this.reveal).map(([t, , c], i) => did(c, t, this.strike === i ? ' now' : '')).join('')}</ul>` : ''}${this.facts.length ? `<h3>About Bhaiya</h3>${this.facts.slice(-7).map(([w, t]) => `<p><b>${esc(w)}:</b> ${esc(t)}</p>`).join('')}` : ''}<footer><kbd>N</kbd> ${this.ch >= 7 ? 'Bhaiya’s notebook' : 'Close'}</footer>`; for (let p; this.di.scrollHeight > this.di.clientHeight + 1 && (p = this.di.querySelector('p'));) p.remove(); /* only what fits, newest kept */ }
    else if (open) this.di.innerHTML = `<section><h3 lang="hi">चक्कर</h3>${PAGES.slice(0, Math.min(4, upto)).map(line).join('')}</section><section>${PAGES.slice(4, upto).map(line).join('')}${upto > PAGES.length ? `<p class="last">${LAST}</p>` : ''}</section>`; // lying open, in a scene
    else this.di.innerHTML = `<h3 lang="hi">चक्कर</h3>${PAGES.slice(0, upto).map(line).join('')}${upto > PAGES.length ? `<p class="last">${LAST}</p>` : ''}${this.mute ? '' : '<footer><kbd>N</kbd> Close</footer>'}`;
  }

  // ---- every tick, also underground
  update(dt) {
    const M = this.G.missions; if ((this.see -= dt) < 0) { this.see = 0.1; if (!this.G.metro.on) this.people(); } if (this.cardT > 0 && (this.cardT -= dt) <= 0) this.cd.classList.remove('on'); if (this.pm && this.pm !== 'off') this.ph.querySelector('span').textContent = CLOCK(this.G.hour);
    if (M.run) { if (this.side) { this.side = null; this.hang(); } return; } if (this.side) { if (this.side.next().done) { this.side = null; this.queue.shift().end?.(); this.G.save(); } return; } const q = this.queue[0]; if (q && !M.again && this.G.player.hp > 0 && !this.G.police.stars && (q.t -= dt) <= 0) this.side = this.call(q.who, q.lines, q);
  }
  facing(p, q) { return Math.abs(wrap(Math.atan2(q.x - p.x, q.z - p.z) - p.h)); }
}
