// Run with node pipeline/check_sports_cars.mjs. Model and driving checks
// without a renderer, audio device or a populated city.
import assert from 'node:assert/strict';
import { Fleet } from '../src/entities/vehicles.js';
import { TYPES, wheel } from '../src/entities/vehicleModels.js';
import { fitLamps } from '../src/entities/lamps.js';
import { cutDoors } from '../src/entities/doors.js';

class TestFleet extends Fleet {
  build() {}
  walls() {}
}
const flat = () => 0;
const lot = parked => new TestFleet({ parked, metro: [], holy: { peace: flat, within: flat },
  gov: { within: flat }, collide: flat, groundY: flat, grassSD: flat, roadSD: flat });
const types = ['temerario', 'porsche911'];
const fleet = lot([]);

// A regenerated street map may omit these parking points or contain both.
const bays = types.map(t => [...fleet.parked].find(v => v.type === t));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
assert.ok(distance(...bays) > 5 && distance(...bays) < 8);
const duplicate = lot(bays.map(v => [v.x, v.z, v.h]));
for (const bay of bays) {
  assert.equal([...duplicate.parked].filter(v => distance(v, bay) < 5).length, 1);
  const x = bay.x - Math.cos(bay.h) * 1.6, z = bay.z + Math.sin(bay.h) * 1.6;
  assert.equal(fleet.nearest(x, z).rec, bay);
  const T = TYPES[bay.type], near = T.make(true), far = T.make(false);
  const lamps = fitLamps(near, far, T);
  assert.equal(lamps.rev.length, 2);
  assert.equal(lamps.tail.length, 2);
  assert.ok(T.wheels[0][4] < T.wheels[2][4]);
  for (const geo of [far.geo(), wheel(false, T.wt).geo(), wheel(true, T.wt).geo(), cutDoors(near.geo(), T.doors())]) {
    for (const a of Object.values(geo.attributes)) assert.ok(a.array.every(Number.isFinite), bay.type);
    const { position, aDr } = geo.attributes;
    if (!aDr) continue;
    let swinging = 0;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      if (aDr.getZ(i)) {
        swinging++;
        assert.ok(x < 0 && y > 0.20, 'Only the driver door should move');
      } else if (Math.abs(z) < 0.24 && y > 0.75 && y < 0.85) {
        assert.ok(x > -0.55, 'Fixed bodywork crosses the open door');
      }
    }
    assert.ok(swinging > 0);
  }
}

const car = fleet.wake(bays[0]);
car.driver = { isPlayer: true };
car.thr = car.hand = 1;
const dt = 1 / 120;
for (let i = 0; i < 180; i++) fleet.step(car, dt);
assert.ok(car.freeRev && car.speed === 0);
car.hand = 0;
let elapsed = 0;
for (const [speed, target] of [[100, 2.8], [200, 7.3]]) {
  while (elapsed < target + 1 && car.speed * 3.6 < speed) {
    fleet.step(car, dt);
    elapsed += dt;
  }
  assert.ok(!car.freeRev && Math.abs(elapsed - target) < 0.08);
}
car.thr = -1;
fleet.step(car, dt);
assert.ok(car.brake && !car.rev);
console.log('Statesman parking, lights, doors, wheels and Spyder performance passed.');
