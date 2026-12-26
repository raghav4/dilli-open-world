// Everything drawn over the 3D view: health, money, stars, minimap, city map, messages, menus.
import { clamp } from '../core/util.js';
import { SHOPS, category } from './catalog.js';
import { fuelOf } from '../world/pumps.js';
import { VIEW } from '../world/cctv.js';
const shopColor = s => s.items[0].hp ? '#ff8983' : '#71ceff';
const el = (cls, html = '', p) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; (p || document.getElementById('ui')).appendChild(e); return e; };
export const rupees = n => '₹' + Math.round(n).toLocaleString('en-IN');
export class Hud {
  constructor(world) {
    this.w = world; this.root = el('hud hidden'); const R = this.root; this.top = el('top', '<div class="clock"></div><div class="cash"></div><div class="stars"></div><div class="hunt"><b></b><u><i></i></u></div>', R); this.clock = this.top.children[0]; this.cash = this.top.children[1]; this.stars = this.top.children[2]; this.hunt = this.top.children[3]; this.mapBox = el('mini', '<canvas width="440" height="440"></canvas><div class="bar"><i></i></div>', R); this.cv = this.mapBox.querySelector('canvas'); this.g = this.cv.getContext('2d'); this.bar = this.mapBox.querySelector('i');
    this.where = el('where', '', R); this.speed = el('speed', '<b></b><span>km/h</span><em></em><u><i></i></u>', R); this.goal = el('goal', '', R); this.sub = el('sub', '', R); this.hint = el('hint', '', R); this.note = el('note', '', R); this.timer = el('timer', '', R); this.big = el('big', '', document.getElementById('ui')); this.fade = el('fade', '', document.getElementById('ui'));
    this.full = el('citymap hidden', '<canvas></canvas><div class="legend"><b>New Delhi</b><span><i style="background:#ffc53d"></i>Mission</span><span><i style="background:#3dd6a3"></i>Your waypoint</span><span><i style="background:#fff"></i>You</span><span><i style="background:#f37021;border-radius:2px"></i>Petrol pump</span><span><i style="background:#35c46f;border-radius:2px"></i>CNG</span><span><i style="background:none"><svg viewBox="0 0 20 12" width="14" height="9" style="display:block;margin-top:2px"><path fill="#fff" d="M0 1h12v10H0zM12 5l7-5v12l-7-5z"/></svg></i>CCTV camera</span><span><i style="background:#ff8983"></i>Food &amp; drinks</span><span><i style="background:#71ceff"></i>Books &amp; clothing</span><p>Click to set a waypoint. Scroll to zoom. Press M to close.</p></div>', document.getElementById('ui')); this.fc = this.full.querySelector('canvas'); this.fg = this.fc.getContext('2d'); this.zoom = 0.9; this.names = [['Inner Circle', 0, -112], ['Central Park', 0, 30], ['Statesman House', 279, 268], ['Jeevan Bharati (LIC)', -116, 355], ['Regal', -268, 254], ['Palika Bazaar', -70, 214], ['Jantar Mantar', ...world.places.jantar], ['Hanuman Mandir', ...world.places.hanuman], ['Agrasen ki Baoli', ...world.places.baoli], ['Bangla Sahib', world.places.bangla[0] + 60, world.places.bangla[1]], ['Imperial Hotel', ...world.places.imperial], ['Minto Bridge', ...world.places.minto], ['Police station', ...world.places.police], ['India Gate', 957, 2203], ['Kartavya Path', 60, 2160], ['National War Memorial', 1175, 2215], ['New Delhi Station', 60, -1060], ['Parliament House', -894, 1737], ['Old Parliament', -1139, 1729], ...world.labels.filter(l => l[3] > 1700 && !/Regal|Parliament$|New Delhi Railway|Langar|Residential|residential/.test(l[0])).sort((a, b) => b[3] - a[3]).map(l => [l[0].replace(/ \(.*\)$/, ''), l[1], l[2]])];
    const directory = el('directory', '<div><strong>Shop directory</strong><small>CHOOSE A DESTINATION</small></div><div class="places"></div>', this.full);
    this.places = SHOPS.filter(s => world.shops.some(q => q.id === s.id)).map(s => {
      const b = document.createElement('button');
      b.innerHTML = `<i style="background:${shopColor(s)}"></i>${s.name}<span>${category(s)}</span>`;
      b.onclick = () => this.onShop(s);
      b.onmouseenter = () => { this.highlight = s; };
      b.onmouseleave = () => { this.highlight = null; };
      directory.lastChild.append(b);
      return { s, b };
    });
    this.fc.addEventListener('click', e => {
      const r = this.fc.getBoundingClientRect(), k = this.k;
      const x = (e.clientX - r.left - r.width / 2) / k + this.cx, z = (e.clientY - r.top - r.height / 2) / k + this.cz;
      const near = this.nearestShop(x, z, 10 / k);
      if (near) this.onShop(near);
      else this.onWaypoint?.(x,z);
    }); this.fc.addEventListener('wheel', e => { this.zoom = clamp(this.zoom * (e.deltaY < 0 ? 1.15 : 0.87), 0.5, 5); }, { passive: true }); this.paint(); this.q = []; this.noteT = this.hintT = 0;
  }
  nearestShop(x, z, range) {
    let near;
    for (const s of this.w.shops) {
      const d = Math.hypot(x - s.x, z - s.z);
      if (d < range) { near = s; range = d; }
    }
    return near;
  }
  paint() { const c = this.img = document.createElement('canvas'); const W = this.w, B = W.bounds; c.width = B.x1 - B.x0; c.height = B.z1 - B.z0; const g = c.getContext('2d'); g.fillStyle = '#23282b'; g.fillRect(0, 0, c.width, c.height); g.translate(-B.x0, -B.z0); const poly = p => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }; g.fillStyle = '#2f4a35'; for (const p of W.parks) { g.fillStyle = p.k === 'w' ? '#2c5a78' : '#2f4a35'; poly(p.p); g.fill(); } g.lineJoin = g.lineCap = 'round'; for (const pass of [0, 1]) for (const r of W.roads) { const big = /secondary|tertiary/.test(r.h); g.strokeStyle = pass ? (big ? '#aeb4b6' : '#7e8688') : '#15181a'; g.lineWidth = r.w * (big ? 1 : 0.8) + (pass ? 0 : 3); g.beginPath(); for (let i = 0; i < r.p.length; i += 2) g.lineTo(r.p[i], r.p[i + 1]); g.stroke(); } for (const b of W.buildings) { g.fillStyle = b.s === 0 ? '#d8d2c2' : b.s === 11 ? '#c98a5a' : '#4b5357'; poly(b.p); g.fill(); } }
  // the main keys, for the first half minute of play
  guide(keys) { this.gd ||= el('guide', '', this.root); this.gd.innerHTML = keys.map(([k, t]) => `<div><kbd>${k}</kbd><span>${t}</span></div>`).join(''); this.gd.classList.add('on'); this.guideT = 26; }
  show(v) { this.root.classList.toggle('hidden', !v); }
  message(t, s = 3) { this.note.textContent = t; this.note.classList.add('on'); this.noteT = s; }
  say(who, text, s) { this.sub.innerHTML = ''; if (!text) { this.sub.classList.remove('on'); return; } if (who) { const b = document.createElement('b'); b.textContent = who + ': '; this.sub.append(b); } this.sub.append(text); this.sub.classList.add('on'); this.subT = s; }
  banner(t, sub, cls = '') { this.big.className = 'big on ' + cls; this.big.innerHTML = ''; const a = document.createElement('div'); a.textContent = t; this.big.append(a); if (sub) { const b = document.createElement('p'); b.textContent = sub; this.big.append(b); } this.bigT = 3.6; }
  tip(t) { if (t !== this._tip) { this._tip = t; this.hint.innerHTML = t ? t.replace(/\[(.+?)\]/g, '<kbd>$1</kbd>') : ''; this.hint.classList.toggle('on', !!t); } }
  // the name and strength of whoever you are up against; no name takes it away
  boss(name, k = 1, open) { this.bs?.classList.toggle('open', !!open); if (!name) { this.bs?.classList.remove('on'); return; } this.bs ||= el('boss', '<b></b><u><i></i><s></s></u>', this.root); this.bs.classList.add('on'); if (this._bn !== name) this.bs.firstChild.textContent = this._bn = name; const w = Math.round(clamp(k) * 100) + '%', u = this.bs.lastChild; if (this._bk !== w) { this._bk = w; u.children[1].style.width = w; u.firstChild.style.width = w; } }
  task(t) { if (t !== this._task) { this._task = t; this.goal.textContent = t || ''; this.goal.classList.toggle('on', !!t); } }
  marks(g, G, s, rot) { // shared by both maps; s = pixels per metre
    const dot = (x, z, c, r, sh) => { g.save(); g.translate(x, z); g.rotate(-rot); g.scale(1 / s, 1 / s); g.fillStyle = c; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 3; g.beginPath(); if (sh === 'sq') g.rect(-r, -r, r * 2, r * 2); else if (sh === 'di') { g.moveTo(0, -r * 1.35); g.lineTo(r * 1.35, 0); g.lineTo(0, r * 1.35); g.lineTo(-r * 1.35, 0); g.closePath(); } else g.arc(0, 0, r, 0, 7); g.stroke(); g.fill(); g.restore(); };
    if (G.path?.length > 1) { g.strokeStyle = G.pathColor || '#ffc53d'; g.lineWidth = Math.max(5, 6 / s); g.globalAlpha = 0.9; g.beginPath(); for (const p of G.path) g.lineTo(p[0], p[1]); g.stroke(); g.globalAlpha = 1; } if (!G.metro.on || G.mapOpen) {
      for (const shop of this.w.shops) {
        if (!G.mapOpen && Math.hypot(shop.x - G.p.x, shop.z - G.p.z) > 220 / s) continue;
        dot(shop.x, shop.z, shopColor(shop), G.mapOpen ? 4.8 : 6, 'di');
      }
    }
    for (const m of G.marks) dot(m.x, m.z, m.c, m.r || 9, m.s); return dot;
  }
  // Connaught Place block letters
  letters(g, s, rot) { for (const [l, x, z] of this.w.blocks) { g.save(); g.translate(x, z); g.rotate(-rot); g.scale(1 / s, 1 / s); g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fillStyle = '#123064'; g.strokeStyle = '#f3efe2'; g.lineWidth = 2; g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '800 14px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, 0, 1); g.restore(); } g.textBaseline = 'alphabetic'; }
  // street cameras and the ground each of them can see; what they can make out shrinks when you are hidden or in a strange car
  cams(g, G, s, rot, R = 1e9) { const H = G.hunt, r = H ? Math.min(VIEW, H.view || VIEW) : VIEW; for (const c of G.cctv.list) { if (!c.on || Math.hypot(c.x - G.p.x, c.z - G.p.z) > R + VIEW) continue; const hot = c.hot > 0; g.fillStyle = hot ? 'rgba(255,70,70,.42)' : H ? 'rgba(255,90,90,.20)' : 'rgba(255,255,255,.05)'; g.strokeStyle = hot ? '#ff5a5a' : H ? 'rgba(255,120,120,.55)' : 'rgba(255,255,255,.13)'; g.lineWidth = 1.5 / s; g.beginPath(); g.arc(c.x, c.z, r, 0, 7); g.fill(); g.stroke(); }
    for (const c of G.cctv.list) { if (!c.on || Math.hypot(c.x - G.p.x, c.z - G.p.z) > R) continue; g.save(); g.translate(c.x, c.z); g.rotate(-rot); const k = (G.mapOpen ? 0.62 : 1) / s; g.scale(k, k); g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 3; g.fillStyle = c.hot > 0 ? '#ff3b3b' : '#fff'; g.beginPath(); g.rect(-9, -5, 12, 10); g.moveTo(3, -1); g.lineTo(10, -6); g.lineTo(10, 6); g.lineTo(3, 1); g.closePath(); g.stroke(); g.fill(); g.restore(); } }
  // the police search: the ground they are combing, and which way each of them is looking
  chase(g, G, s) { const H = G.hunt; if (!H) return; if (!H.seen && H.last) { g.fillStyle = 'rgba(229,72,77,.20)'; g.strokeStyle = 'rgba(255,120,120,.85)'; g.lineWidth = 2 / s; g.beginPath(); g.arc(H.last.x, H.last.z, H.r, 0, 7); g.fill(); g.stroke(); }
    for (const c of H.cops) { const a = Math.atan2(Math.cos(c.h), Math.sin(c.h)), R = c.car ? 34 : 22; g.fillStyle = 'rgba(94,160,255,.30)'; g.beginPath(); g.moveTo(c.x, c.z); g.arc(c.x, c.z, R, a - 0.5, a + 0.5); g.closePath(); g.fill(); g.fillStyle = '#5ea0ff'; g.strokeStyle = '#0a1a33'; g.lineWidth = 2 / s; g.beginPath(); g.arc(c.x, c.z, (c.car ? 7 : 5) / s, 0, 7); g.fill(); g.stroke(); } }
  mini(G) { const g = this.g, C = 220, veh = G.p.veh, s = (veh ? 1.35 - clamp(veh.speed / 30) * 0.45 : 1.75), rot = G.yaw + Math.PI; g.save(); g.clearRect(0, 0, 440, 440); g.beginPath(); g.arc(C, C, 214, 0, 7); g.clip(); g.fillStyle = '#23282b'; g.fillRect(0, 0, 440, 440); g.translate(C, C); g.rotate(rot); g.scale(s, s); g.translate(-G.p.x, -G.p.z); g.drawImage(this.img, this.w.bounds.x0, this.w.bounds.z0); const R = 200 / s, edge = G.marks; G.marks = edge.map(m => { const dx = m.x - G.p.x, dz = m.z - G.p.z, d = Math.hypot(dx, dz); return m.pin && d > R ? { ...m, x: G.p.x + dx / d * R, z: G.p.z + dz / d * R } : m; }).filter(m => m.pin || Math.hypot(m.x - G.p.x, m.z - G.p.z) < R); this.letters(g, s, rot); this.cams(g, G, s, rot, R); this.chase(g, G, s); this.marks(g, G, s, rot); G.marks = edge; g.restore();
    g.save(); g.translate(C, C); g.rotate(rot - G.p.h + Math.PI); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore(); const nx = C + Math.sin(rot) * 196, ny = C - Math.cos(rot) * 196; g.fillStyle = 'rgba(10,12,13,.85)'; g.beginPath(); g.arc(nx, ny, 17, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', nx, ny + 1); }
  map(G) { const c = this.fc, w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio); if (c.width !== (w * dpr | 0) || c.height !== (h * dpr | 0)) { c.width = w * dpr; c.height = h * dpr; } const g = this.fg, k = this.k = Math.min(w, h) / 1500 * this.zoom * 1.3; const B = this.w.bounds, hold = (v, a, b, r) => b - a < r * 2 ? (a + b) / 2 : clamp(v, a + r, b - r); this.cx = hold(G.p.x, B.x0, B.x1, w / 2 / k); this.cz = hold(G.p.z, B.z0, B.z1, h / 2 / k); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#181c1e'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.scale(k, k); g.translate(-this.cx, -this.cz); g.drawImage(this.img, this.w.bounds.x0, this.w.bounds.z0); this.cams(g, G, k, 0); const dot = this.marks(g, G, k, 0); g.save(); g.translate(G.p.x, G.p.z); g.rotate(Math.PI - G.p.h); g.scale(1 / k, 1 / k); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -12); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); this.letters(g, k, 0); g.textAlign = 'center'; const used = []; for (const [n, x, z] of this.names) { const X = (x - this.cx) * k, Y = (z - this.cz) * k; g.font = '600 12.5px "Avenir Next",sans-serif'; const W2 = g.measureText(n).width / 2 + 5; if (used.some(u => Math.abs(u[0] - X) < u[2] + W2 && Math.abs(u[1] - Y) < 17)) continue; used.push([X, Y, W2]); g.save(); g.translate(x, z); g.scale(1 / k, 1 / k); g.font = '600 12.5px "Avenir Next",sans-serif'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(12,14,15,.9)'; g.strokeText(n, 0, -10); g.fillStyle = '#f4efe3'; g.fillText(n, 0, -10); g.restore(); }
    const shop = this.highlight || G.way?.shop;
    if (shop) {
      dot(shop.x, shop.z, shopColor(shop), 7, 'di');
      g.save(); g.translate(shop.x, shop.z); g.scale(1/k, 1/k);
      g.font = 'bold 17px Arial,sans-serif'; g.strokeStyle = '#111'; g.lineWidth = 5; g.fillStyle = '#fff';
      g.strokeText(shop.name, 0, -17); g.fillText(shop.name, 0, -17); g.restore();
    }
  }
  update(dt, G) {
    const h = G.hour, hh = Math.floor(h), mm = Math.floor((h % 1) * 60); const put = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.textContent = v; } }; put(this.clock, 't', `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`); this.money = this.money === undefined ? G.p.money : this.money + (G.p.money - this.money) * Math.min(1, dt * 6); put(this.cash, 't', rupees(this.money)); const st = G.stars + (G.hidden ? 'h' : ''); if (this._st !== st) { this._st = st; this.stars.innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i < G.stars ? 'on' : ''}">★</i>`).join(''); this.stars.classList.toggle('blink', !!G.hidden); this.stars.classList.toggle('none', !G.stars); }
    const H = G.hunt; this.hunt.classList.toggle('on', !!H); if (H) { put(this.hunt.children[0], 't', H.seen ? H.eye ? 'A camera can see you' : 'They can see you' : H.text); this.hunt.classList.toggle('hot', H.seen); this.hunt.children[1].firstChild.style.width = Math.round((1 - H.u) * 100) + '%'; }
    this.bar.style.width = G.p.hp + '%'; this.bar.style.background = G.p.hp < 30 ? '#e5484d' : '#5bbf7a'; put(this.where, 't', G.shopping.inside?.name || G.street || ''); const v = G.p.veh; this.speed.classList.toggle('on', !!v); if (v) { put(this.speed.children[0], 't', String(Math.round(Math.abs(v.speed) * 3.6))); put(this.speed.children[2], 't', `${v.T.name} · ${Math.round(v.hp)}%${v.fuel === undefined ? '' : ` · ${{ ev: 'Battery', cng: 'CNG', petrol: 'Petrol' }[fuelOf(v)]} ${Math.round(v.fuel * 100)}%`}`); const f = this.speed.children[3], k = v.fuel === undefined || v.T.ev ? -1 : Math.round(v.fuel * 100); if (this._fu !== k) { this._fu = k; f.style.display = k < 0 ? 'none' : ''; f.firstChild.style.width = k + '%'; f.classList.toggle('low', k < 12); } }
    if (this.guideT > 0 && (this.guideT -= dt * (G.mapOpen ? 0 : 1)) <= 0) this.gd.classList.remove('on');
    if (this.noteT > 0 && (this.noteT -= dt) <= 0) this.note.classList.remove('on'); if (this.subT > 0 && (this.subT -= dt) <= 0) this.sub.classList.remove('on'); if (this.bigT > 0 && (this.bigT -= dt) <= 0) this.big.classList.remove('on'); put(this.timer, 't', G.timer || ''); this.timer.classList.toggle('on', !!G.timer); if (G.mapOpen) this.map(G); else this.mini(G);
  }
}
