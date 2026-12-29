// A shoe on the skew public deck in the south, then up to Small Hours.
// Coordinates are in city metres. Both shoes sit 18 mm proud of the slab.
export const X = 62.55, HALF = 2.05, SHOE = .018;
export const LOW = 141 + SHOE, MID = 144.5 + SHOE, HIGH = 148 + SHOE;
export const SOUTH = -110.12, NORTH = -129.12, STEPS = 20, GO = .33;
export const flights = [
  { from: -111.6, floor: LOW },
  { from: -121.1, floor: MID },
] as const;
export const end = (from: number) => from - STEPS * GO;
export const decks = [
  { south: SOUTH, north: flights[0].from, y: LOW, west: X - HALF, east: X + HALF },
  { south: end(flights[0].from), north: flights[1].from, y: MID, west: 60.05, east: 65.26 },
  { south: end(flights[1].from), north: NORTH, y: HIGH, west: X - HALF, east: X + HALF },
] as const;
export const foot = { x: X, y: LOW, z: SOUTH }, head = { x: X, y: HIGH, z: NORTH };
export const bench = { x: 64.69, y: MID, z: -119.97 };
export const tender = { x: 64.55, y: MID, z: -119.04 };
export const work = { x: 63.52, y: MID, z: bench.z };

// A streamed bench owns its shaft. If a replacement loads first, a late
// retirement must leave the replacement's handle alone.
export class Shaft {
  turns = .35;
  fan = 0;
  running = false;
  fitted = 0;
  show(dt: number): void {
    if (!this.running) this.turns = (this.turns + .14 * dt) % 1;
    if (this.fitted) this.fan = (this.fan + dt * (this.fitted > 1 ? 1.17 : .82)) % 1;
  }
}

const mounted = new WeakMap<object, Shaft>();
export const shaftOf = (hero: object) => mounted.get(hero);
export function install(hero: object, shaft: Shaft): () => void {
  mounted.set(hero, shaft);
  return () => { if (shaftOf(hero) === shaft) mounted.delete(hero); };
}
