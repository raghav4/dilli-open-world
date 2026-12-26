// Run with node pipeline/check_suvs.mjs. No WebGL context required.
import assert from 'node:assert/strict';
import { Fleet, Vehicle, pickType } from '../src/entities/vehicles.js';
import { TYPES, wheel } from '../src/entities/vehicleModels.js';
import { fitLamps } from '../src/entities/lamps.js';
import { cutDoors } from '../src/entities/doors.js';
import { drawRiders } from '../src/entities/player.js';
import { makeLook } from '../src/entities/peds.js';

const vehicle = type => new Vehicle(type, 0, 0, 0, [1, 1, 1]);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

// Compare identical contact points and masses with and without the damage modifiers.
function collision({ type = 'thar', stock = false, calm = false, reverse = false, headOn = false, speed = 12 } = {}) {
  const fleet = Object.assign(Object.create(Fleet.prototype), { world: { holy: { peace: () => calm } }, events: [] });
  const a = vehicle(type), b = vehicle(headOn ? 'thar' : 'swift');
  if (stock) a.T = { ...a.T, damageTaken: 1, damageThreshold: 0, impact: 1 };
  const dir = reverse ? -1 : 1;
  b.z = dir * ((a.T.L + b.T.L) / 2 - 0.04);
  a.vz = dir * speed;
  if (headOn) { b.h = Math.PI; b.vz = -a.vz; }
  assert.ok(fleet.pair(a, b));
  return { taken: 100 - a.hp, dealt: 100 - b.hp, dent: Math.max(...(a.dm || [0])),
    motion: [a.vz, b.vz, ...fleet.events.map(e => e.dv)] };
}
const stock = collision({ stock: true }), tuned = collision();
assert.ok(stock.taken > 0 && stock.dealt > 0);
close(tuned.taken / stock.taken, 0.48);
close(tuned.dealt / stock.dealt, 1.3);
close(collision({ reverse: true }).dealt, stock.dealt);
assert.ok(tuned.dent < stock.dent);
assert.deepEqual(tuned.motion, stock.motion);
const calm = collision({ calm: true });
assert.equal(calm.taken + calm.dealt + calm.dent, 0);

// Check actual speed-matched impacts as well as the modifiers in isolation.
const toyota = collision({ type: 'legender' });
const base = collision({ type: 'legender', stock: true });
assert.ok(toyota.taken > 0 && toyota.taken < tuned.taken && toyota.dent < tuned.dent);
assert.ok(toyota.dealt > tuned.dealt);
assert.ok(toyota.taken / base.taken < tuned.taken / stock.taken);
assert.ok(toyota.dealt / base.dealt > tuned.dealt / stock.dealt);
assert.deepEqual(toyota.motion, base.motion);
close(collision({ type: 'legender', reverse: true }).dealt, base.dealt);
const safe = collision({ type: 'legender', calm: true });
assert.equal(safe.taken + safe.dealt + safe.dent, 0);
const headOn = collision({ type: 'legender', headOn: true });
assert.ok(headOn.taken > 0 && headOn.taken < headOn.dealt, 'Legender should survive a head-on impact better than the Thar');

const defender = collision({ type: 'defender' });
assert.ok(defender.taken > 0 && defender.taken < toyota.taken && defender.dent < toyota.dent);
assert.ok(defender.dealt > toyota.dealt);
const tap = collision({ type: 'defender', speed: 8 });
assert.equal(tap.taken + tap.dent, 0);
assert.deepEqual(tap.motion, collision({ type: 'defender', speed: 8, stock: true }).motion);
const heavy = collision({ type: 'defender', headOn: true });
assert.ok(heavy.taken > 0 && heavy.taken < heavy.dealt && heavy.taken < headOn.taken);
const quiet = collision({ type: 'defender', calm: true });
assert.equal(quiet.taken + quiet.dealt + quiet.dent, 0);

// A single dedicated Statesman bay, even if the generated map places a car there.
class TestFleet extends Fleet {
  build() {}
  walls() {}
}
const flat = () => 0;
const fleet = new TestFleet({ parked: [[300.35, 231.17, 0]], metro: [], holy: { peace: flat, within: flat },
  gov: { within: flat }, collide: flat, groundY: flat, grassSD: flat, roadSD: flat });
const parked = [...fleet.parked], bays = parked.filter(v => v.type === 'defender');
assert.equal(bays.length, 1);
const [bay] = bays;
assert.ok(Math.hypot(bay.x - 300.35, bay.z - 231.17) < 1);
assert.ok(parked.every(v => v === bay || Math.hypot(v.x - bay.x, v.z - bay.z) > 5.4));
assert.equal(fleet.nearest(bay.x - 1.68 * Math.cos(bay.h), bay.z + 1.68 * Math.sin(bay.h)).rec, bay);
function sprint(v) {
  v.driver = { isPlayer: true };
  v.thr = 1;
  let ticks = 0;
  while (v.speed * 3.6 < 100 && ticks < 3600) { fleet.step(v, 1 / 120); ticks++; }
  assert.ok(v.speed * 3.6 >= 100);
  return ticks / 120;
}
const time = sprint(fleet.wake(bay));
assert.ok(time < sprint(vehicle('thar')) && time < sprint(vehicle('legender')));
const mix = Array.from({ length: 1000 }, (_, i) => pickType(() => (i + 0.5) / 1000));
for (const type of ['thar', 'legender', 'defender']) {
  const t = TYPES[type];
  assert.equal(mix.includes(type), type !== 'defender');
  assert.equal(t.wheels.length, 4);
  close(t.wheels[0][2] - t.wheels[2][2], t.wb);
  const near = t.make(true), far = t.make(false);
  const lamps = fitLamps(near, far, t);
  assert.equal(lamps.tail.length, 2);
  assert.equal(lamps.rev.length, 2);
  if (type === 'defender') {
    const door = cutDoors(near.geo(), t.doors());
    for (const a of Object.values(door.attributes)) assert.ok(a.array.every(Number.isFinite));
    const { position, aDr } = door.attributes;
    let moving = 0;
    for (let i = 0; i < aDr.count; i++) if (aDr.getZ(i)) {
      assert.ok(position.getX(i) < 0 && position.getY(i) > 0.46);
      moving++;
    }
    assert.ok(moving > 0);
  }
  for (const hi of [true, false]) {
    const rim = wheel(hi, t.wt);
    assert.ok(rim.p.length && rim.p.every(Number.isFinite) && rim.n.every(Number.isFinite));
    const body = hi ? near : far;
    assert.ok(body.n.every(Number.isFinite));
    assert.ok(body.p.every((v, i) => Number.isFinite(v) && (i % 3 !== 1 || v >= 0)));
  }
  // Check the actual seat transform passed to the skeleton for both kinds of driver.
  for (const isPlayer of [true, false]) {
    const v = vehicle(type);
    v.driver = { ...makeLook('man'), isPlayer };
    const riders = [];
    drawRiders({ live: [v], grid: { near() {} } }, { draw: h => riders.push(h) }, { position: v });
    assert.equal(riders.length, 1);
    const { y, hold } = riders[0];
    assert.ok(hold?.hand && hold?.foot, `${type} has no limb targets`);
    assert.ok(y + hold.foot[1] > 0.54, `${type} ankle below footwell`);
    assert.ok(y + hold.hand[1] > 1 && y + hold.hand[1] < t.H);
  }
}
console.log(`SUV checks passed. Defender 0–100 km/h in ${time.toFixed(2)} s.`);
