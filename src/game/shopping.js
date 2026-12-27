import { ITEMS, category } from './catalog.js';
import { rupees } from './hud.js';
import { rgb } from '../entities/human.js';
import { HALF, DEPTH, COUNTER, local } from '../world/shopPlan.js';
import { SLOTS } from '../entities/weapons.js';

// Only stable catalogue keys and counts go into the saved game.
export class Bag {
  constructor(p, saved) {
    this.p = p;
    this.original = p.top;
    this.stock = new Map();
    for (const [id, n] of Object.entries(saved?.items || {})) {
      if (ITEMS.has(id) && Number.isSafeInteger(n) && n > 0) this.stock.set(id, ITEMS.get(id).hp ? n : 1);
    }
    if (this.stock.has(saved?.worn) && ITEMS.get(saved.worn).color) this.wear(ITEMS.get(saved.worn));
  }
  save() { return { items: Object.fromEntries(this.stock), worn: this.worn }; }
  wear(item) {
    this.worn = item?.id;
    this.p.top = item ? [...rgb(item.color), .94] : this.original;
  }
  buy(item) {
    if (!item.hp && this.stock.has(item.id)) return 'Already in your bag';
    if (this.p.money < item.price) return 'You need ' + rupees(item.price - this.p.money) + ' more';
    this.p.money -= item.price;
    this.stock.set(item.id, (this.stock.get(item.id) || 0) + 1);
  }
  eat(item) {
    const n = this.stock.get(item.id);
    if (!item.hp || !n) return;
    if (n === 1) this.stock.delete(item.id);
    else this.stock.set(item.id, n - 1);
    const gain = Math.min(100 - this.p.hp, item.hp);
    this.p.hp += gain;
    return gain;
  }
}

export function locateShop(shops, p) {
  if (p.veh || p.y > 3 || p.y < -.2) return null;
  for (const shop of shops) {
    if (Math.abs(shop.x - p.x) > 9 || Math.abs(shop.z - p.z) > 9) continue;
    const [a, b] = local(shop, p);
    if (Math.abs(a) > HALF || b < -DEPTH || b > 5.5) continue;
    return { shop, inside: b < 0, counter: b <= -COUNTER + 2.4 && b >= -COUNTER && Math.abs(a) < 3 };
  }
  return null;
}

export class Shopping {
  constructor(G, saved) {
    this.G = G;
    this.bag = new Bag(G.p, saved);
    this.panel = document.createElement('div');
    this.panel.className = 'shopping hidden';
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-modal', 'true');
    document.getElementById('ui').append(this.panel);
    this.panel.onclick = e => {
      const b = e.target.closest('button');
      if (e.target === this.panel || b?.hasAttribute('data-close')) this.close();
      else if (b?.dataset.row !== undefined) this.choose(+b.dataset.row);
      else if (b?.dataset.action) this.act(b.dataset.action);
    };
  }
  update(dt, enabled) {
    const { p, input, world, audio, hud } = this.G;
    if (this.snack) {
      this.time += dt;
      if (this.time >= 1.55 || p.st !== 'foot' || !p.ground || p.pt < 1) {
        p.hold = null; this.snack = null;
      } else {
        const lift = Math.sin(this.time / 1.55 * Math.PI) ** .7;
        p.hold = { only: 1, hand: [.32 - lift * .23, .97 + lift * .54, .27 - .115 * lift],
          elbow: [.55,-1,.25], yaw: -.4, pitch: -.22 };
      }
    }
    const place = enabled && locateShop(world.shops, p);
    this.tip = '';
    const inside = place?.inside ? place.shop : null;
    if (inside && inside !== this.inside) {
      audio.tone(1175, .4, .045); audio.tone(1568, .47, .035, 'sine', 1568, .09);
      hud.gd?.classList.remove('on');
    }
    this.inside = inside;
    this.G.rig.inShop = !!inside;
    if (!enabled || p.st !== 'foot' || !p.ground || p.hp <= 0) return;
    if (input.press('KeyB')) { this.open(null); return; }
    if (!place) return;
    if (!inside) this.tip = place.shop.name + ' · Walk in';
    else if (!place.counter) this.tip = 'Walk up to the counter';
    else {
      this.tip = '[E] ' + (inside.items[0].hp ? 'Order' : 'Shop') + ' · ' + inside.name + '    [B] Bag';
      if (input.press('KeyE')) this.open(inside);
    }
  }
  open(shop) {
    const { input, hud } = this.G;
    this.active = true; this.shop = shop; this.index = 0;
    this.rows = shop ? shop.items : Array.from(this.bag.stock.keys(), id => ITEMS.get(id));
    this.panel.replaceChildren();
    this.panel.classList.remove('hidden');
    hud.tip(''); hud.root.classList.add('browsing');
    input.on = false; input.drag = false; input.keys.clear(); input.unlock();
    this.render();
  }
  close(lock = true) {
    if (!this.active) return;
    const { input, hud } = this.G;
    this.active = false;
    this.panel.classList.add('hidden');
    hud.root.classList.remove('browsing');
    input.on = true; input.keys.clear(); input.end();
    if (lock) input.lock();
  }
  choose(i) {
    if (!this.rows[i]) return;
    this.index = i; this.render();
    this.panel.querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
  }
  key(code) {
    const n = this.rows.length;
    if (['KeyB','KeyE','Escape'].includes(code)) this.close();
    else if (n && ['ArrowDown','KeyS','ArrowUp','KeyW'].includes(code))
      this.choose((this.index + (code === 'KeyW' || code === 'ArrowUp' ? n-1 : 1)) % n);
    else if (/^Digit[1-9]$/.test(code)) this.choose(+code.slice(-1) - 1);
    else if (code === 'Enter' || code === 'Space') this.act('use');
    else if (code === 'KeyT') this.act('pack');
  }
  act(action) {
    if (!this.active) return;
    const { p, audio, hud } = this.G, item = this.rows[this.index], bag = this.bag;
    if (!item || action === 'pack' && (!item.hp || !this.shop)) return;
    if (item.arms) { // out of the trunk: weapons are kept apart from the bag
      const no = this.G.dealer.sell(item);
      if (no) { audio.bad(); this.panel.querySelector('.receipt').textContent = no; return; }
      audio.coin(); this.G.save(); this.render(item.rounds && item.id !== item.arms ? 'Rounds counted out' : `Yours. Close this and press ${SLOTS.indexOf(item.arms) + 1} to take it out`);
      return;
    }
    const owned = bag.stock.has(item.id);
    if (this.shop && (item.hp || !owned)) {
      const problem = bag.buy(item);
      if (problem) { audio.bad(); this.panel.querySelector('.receipt').textContent = problem; return; }
      audio.coin();
    }
    if (action === 'pack') {
      hud.message(item.name + ' packed · Press B to eat later');
    } else if (item.hp) {
      const gain = Math.round(bag.eat(item));
      this.snack = item; this.time = 0;
      p.hold = { only: 1, hand: [.32,.97,.27], elbow: [.55,-1,.25], yaw: -.4, pitch: -.22 };
      hud.message(item.name + (gain ? '  ·  +' + gain + ' HP' : '  ·  Full health'), 2.4);
    } else if (item.color) {
      bag.wear(bag.worn === item.id ? null : item);
      hud.message(bag.worn ? 'Wearing ' + item.name : 'Back in your original shirt', 2.4);
    } else {
      this.G.save();
      this.render('In your bag · Press B to read again');
      return;
    }
    this.G.save(); this.close();
  }
  render(note = '') {
    const { p } = this.G, { shop, bag, rows, index } = this;
    const has = i => i.arms ? !i.rounds && this.G.weapons.own.has(i.arms) : bag.stock.has(i.id);
    const item = rows[index], owned = item && has(item);
    const buy = shop && (item?.hp || !owned);
    const hint = buy && p.money < item?.price ? 'You need ' + rupees(item.price - p.money) + ' more' :
      item?.hp && Math.round(100 - p.hp) < 1 ? 'Health is already full. ' + (shop ? 'Take it away for later' : 'Keep it for later') : '';
    const title = shop?.name || 'Your bag';
    const detail = i => i.arms ? i.note + (i.rounds ? ' · you have ' + this.G.weapons.ammo[i.arms] : '') : i.hp ? '+' + i.hp + ' HP' : i.color ? 'Shirt' : 'Short story';
    const label = item?.hp ? (item.drink ? 'Drink' : 'Eat') : item?.color ?
      (item.id === bag.worn ? 'Take off' : 'Wear') : item?.arms ? 'Owned' : 'Read';
    this.panel.setAttribute('aria-label', title);
    const scroll = this.panel.querySelector('.goods')?.scrollTop || 0;
    this.panel.innerHTML = `<section class="ticket">
      <header style="--shop:${shop?.color || '#234239'}"><button data-close aria-label="Close">×</button>
      <small>${shop ? (shop.kind === 'arms' ? (this.G.seller === 'Tillu' ? 'CENTRAL PARK' : 'MIDDLE CIRCLE') : 'CONNAUGHT PLACE') + '  /  ' + category(shop).toUpperCase() : 'DILLI  /  INVENTORY'}</small>
      <h2>${title}</h2></header>
      <div class="balance"><span>Health  <b>${Math.ceil(p.hp)} / 100</b></span><b>${rupees(p.money)}</b></div>
      <div class="goods">${rows.map((i,j) => {
        const count = bag.stock.get(i.id);
        const tag = i.id === bag.worn ? 'Wearing' : !i.hp && (count || has(i)) ? 'Owned' : shop ? rupees(i.price) : '× ' + count;
        return `<button data-row="${j}" class="${j === index ? 'selected' : ''}" aria-pressed="${j === index}">
          <span>${j+1}</span><span>${i.name}<small>${i.color ? '<i style="background:' + i.color + '"></i>' : ''}${detail(i)}</small></span><b>${tag}</b></button>`;
      }).join('') || '<p>Your bag is empty. Find food, books and clothing on the map with M.</p>'}</div>
      ${item?.text && owned ? '<blockquote>' + item.text + '</blockquote>' : ''}
      <div class="receipt" role="status">${note || hint}</div>
      ${item ? `<footer><button data-action="use"><kbd>Enter</kbd>${buy ? item.arms ? 'Buy' : 'Buy & ' + label.toLowerCase() : label}</button>
        ${shop && item.hp ? '<button data-action="pack"><kbd>T</kbd>Take away</button>' : ''}</footer>` : ''}
      <div class="ticket-help">↑ ↓ Choose  ·  Esc Close</div></section>`;
    this.panel.querySelector('.goods').scrollTop = scroll;
  }
}
