import { SHOPS } from '../game/catalog.js';

// Shop-local +z faces the street. The same dimensions drive cutouts, furniture,
// camera collision, the till prompt and the walkable part of each room.
export const HALF = 3.6, DEPTH = 7.4, DOOR = 1.18, COUNTER = 5.2, FLOOR = .19;
export const point = (s, a, b) => ({ x: s.x + s.nz * a + s.nx * b, z: s.z - s.nx * a + s.nz * b });
export function local(s, p) {
  const x = p.x - s.x, z = p.z - s.z;
  return [x * s.nz - z * s.nx, x * s.nx + z * s.nz];
}
export const hasTables = s => ['cafe', 'shakes', 'sweets'].includes(s.kind);
export const hasShelves = s => ['books', 'cloth'].includes(s.kind);

// A door belongs to a particular surveyed edge, never a building array index.
// If the map changes, leave the wall intact until the anchor has been checked.
export function openShopfronts(world, edges, height) {
  const rest = [];
  for (const e of edges) {
    const { ax, az, nx, nz, L } = e;
    const shop = SHOPS.find(s => Math.abs((s.x - ax) * nx + (s.z - az) * nz) < .03 &&
      Math.hypot(s.x - (ax + e.bx) / 2, s.z - (az + e.bz) / 2) < L / 2 - HALF);
    if (!shop || world.shops.some(s => s.id === shop.id) || world.holy.within(shop.x, shop.z, 25)) {
      rest.push(e);
      continue;
    }
    const u = (shop.z - az) * nx - (shop.x - ax) * nz;
    const s = { ...shop, x: ax - nz * u, z: az + nx * u, nx, nz, h: Math.atan2(nx, nz) };
    world.shops.push(s);
    const a = point(s, HALF, 0), b = point(s, -HALF, 0);
    rest.push({ ...e, bx: a.x, bz: a.z, L: u - HALF }, { ...e, ax: b.x, az: b.z, L: L - u - HALF });
    const wall = (a, b, c, d, ped = false, lo = -99) => {
      const p = point(s, a, b), q = point(s, c, d);
      world.addWall(p.x, p.z, q.x, q.z, height, ped, height, lo);
    };
    // Keep traffic and street pedestrians outside, but let the player and
    // camera pass through the open centre of the shopfront.
    wall(-DOOR, 0, DOOR, 0, true);
    wall(-DOOR, 0, DOOR, 0, false, 2.98);
    wall(-HALF, -DEPTH, HALF, -DEPTH);
    wall(-HALF, -COUNTER, HALF, -COUNTER);
    for (const i of [-1, 1]) {
      wall(i * DOOR, 0, i * HALF, 0);
      wall(i * HALF, 0, i * HALF, -DEPTH);
      // Windows, wall displays and seating take up part of the aisle.
      const box = (x, z, w, d) => {
        const p = point(s, i * x, z);
        world.addBoxWalls(p.x, p.z, w / 2, d / 2, s.h, 3.8);
      };
      box(2.39, -.32, 2.22, .64);
      if (hasTables(s)) box(2.64, -2.95, 1.54, 2.18);
      if (hasShelves(s)) box(3.27, -2.96, .65, 4.36);
      if (s.kind === 'bakery') box(2.91, -3.6, 1.36, 3.2);
    }
    world.addFloor(s.x - 9, s.z - 9, s.x + 9, s.z + 9, (x, z) => {
      const [a, b] = local(s, { x, z });
      return Math.abs(a) <= HALF && b <= .1 && b >= -DEPTH ? FLOOR : null;
    });
  }
  return rest;
}

// Skip the generic signs across the outer colonnade above the handmade ones.
export function crossesShop(shops, e, u0, u1) {
  return shops.some(s => {
    if (e.nx * s.nx + e.nz * s.nz < .96) return false;
    const dx = s.x - e.ax, dz = s.z - e.az, u = dz * e.nx - dx * e.nz;
    return Math.abs(dx * e.nx + dz * e.nz + 3.6) < .6 && u > u0 - HALF && u < u1 + HALF;
  });
}
