// The city's train as a machine, on a bare rig: no street, no station, no line of the city's.
import { describe, expect, it } from 'vitest';
import { fromCar, Rides, toCar, type Ride, type RideSpec } from '../src/core/rides';
import { benches, CARS, HALF, PITCH, seats, straps } from '../src/course/car-plan';
import { CARRIAGE } from '../src/course/cars';
import { M } from '../src/metrics';
import { Bot, box, rig } from './bot';

const Y = 56, EDGE = 20 - HALF.x - 0.1;
/** there and back along a line with two bends as sharp as the city's, one of them climbing */
const spec = (bend = 10): RideSpec => ({
  id: 'rail', kind: 'rail', car: CARRIAGE, cars: CARS.length, pitch: PITCH, radius: bend, loop: false, view: 1,
  corners: [{ x: -60, y: Y, z: 20 }, { x: 60, y: Y, z: 20 }, { x: 60, y: Y + 3, z: -60 }, { x: -60, y: Y + 3, z: -60 }],
  stops: [{ id: 'near', at: { x: 0, y: Y, z: 20 }, doors: [1] }, { id: 'far', at: { x: 0, y: Y + 3, z: -60 }, doors: [0] }],
});
class Rider extends Bot {
  readonly rides: Rides;
  constructor(place: Bot['place'], at = { x: 0, y: Y + 0.02, z: 20 }) { super(place, at); this.rides = new Rides(place.phys, [spec()]); }
  override tick(): void { this.hero.tick(this.pad, this.look); this.look.yaw += this.rides?.tick(this.hero) ?? 0; this.place.phys.step(); this.pad.now += M.tick; this.n++; }
  get ride(): Ride { return this.rides.rides[0]; }
  local(car: number): { x: number; y: number; z: number } { return toCar(this.ride.cars[car].pose, this.hero.pos); }
}
const on = async (): Promise<Rider> => new Rider(await rig([box(0, Y - 1, EDGE - 3, 15, 1, 3)]));
/** the car they are in, and how far from its middle line */
const inside = (b: Rider): { car: number; x: number; y: number; z: number } => CARS.map((_, car) => ({ car, ...b.local(car) })).reduce((p, q) => (Math.abs(q.z) < Math.abs(p.z) ? q : p));

describe('the car', () => {
  it('has room in its plan for who sits, who hangs on a strap and who walks between them', () => {
    for (const { cab } of CARS) {
      expect(seats(cab).length).toBeGreaterThanOrEqual(cab ? 14 : 20);
      for (const s of seats(cab)) expect(benches(cab)[s.bench].side * s.at.x).toBeGreaterThan(1);
      for (const s of straps(cab)) expect(Math.abs(s.x) + 0.1).toBeLessThan(1);
    }
  });
  it('lets nobody out but by its open doors: at a run, with jumps, all over the train and through every bend', async () => {
    const b = await on(), seen = new Set<number>();
    let bends = 0, least = Infinity, way = 1, hang = 0, longest = 0;
    for (let k = 0; k < 160 / M.tick; k++) {
      const r = b.ride, at = inside(b), yaw = r.cars[at.car].pose.yaw;
      seen.add(at.car);
      // to one end and back, weaving into every seat and wall there is
      if (at.car === 0 && at.z > 2.9) way = -1; else if (at.car === 2 && at.z < -2.9) way = 1;
      const side = Math.abs(at.z) > 3.6 ? -at.x * 2 : Math.sin(k / 23) * (r.at === null ? 1.1 : 0.2), l = Math.hypot(side, way), x = side / l, z = way / l;
      b.look.yaw = yaw + Math.PI;
      b.pad.move.x = -x; b.pad.move.y = z;
      if (r.at === null && k % 47 === 0) b.pad.tap('jump');
      if (k % 211 === 0) b.pad.tap('dodge');
      b.tick();
      const [p, q] = [r.cars[0].pose.yaw, r.cars[1].pose.yaw], turn = Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q)));
      bends = Math.max(bends, turn);
      const now = inside(b);
      if (now.y > 0.1 && b.hero.grounded) longest = Math.max(longest, (hang += M.tick)); else hang = 0;
      // (they are put there before there is a car)
      if (k > 30) least = Math.min(least, now.y);
      expect(r.aboard, `${(k * M.tick).toFixed(1)} s at ${JSON.stringify(now)}`).not.toBeNull();
      expect(Math.abs(now.x)).toBeLessThan(1.45);
    }
    expect(longest, 'stuck off the floor in a corner (s)').toBeLessThan(0.6); expect(bends).toBeGreaterThan(0.8); expect(least).toBeGreaterThan(-0.15);
    expect([...seen].sort()).toEqual([0, 1, 2]);
  }, 60_000);
  it('keeps them out of the cab and off the seats', async () => {
    const b = await on(), r = b.ride;
    while (r.at !== null) b.tick();
    b.hero.teleport(fromCar(r.cars[0].pose, { x: 0, y: 0.05, z: 2 }));
    for (let k = 0; k < 240; k++) { b.look.yaw = r.cars[0].pose.yaw + Math.PI; b.pad.move.y = 1; if (k % 60 === 0) b.pad.tap('jump'); b.tick(); expect(b.local(0).z).toBeLessThan(3.4); }
    for (let k = 0; k < 120; k++) { b.look.yaw = r.cars[0].pose.yaw + Math.PI / 2; b.pad.move.y = 1; b.tick(); }
    expect(Math.abs(b.local(0).x)).toBeLessThan(0.97);
  });
});

describe('its doors', () => {
  it('slide, on the platform\'s side only, and the train goes when they are shut and not before', async () => {
    const b = await on(), r = b.ride, stood: number[] = [];
    let opening = 0, from = 0;
    for (let k = 0, at: number | null = 0; k < 90 / M.tick && stood.length < 2; k++) {
      b.tick();
      const [left, right] = r.doorAt[1];
      if (r.at === 0) expect(left).toBe(0); if (r.at === 1) expect(right).toBe(0);
      if (r.at === null) expect(r.doorAt.flat().every((x) => x === 0)).toBe(true);
      if (r.at === 1 && left > 0 && left < 1 && r.to === null) opening += M.tick;
      if (r.at !== at) { if (r.at === null) stood.push((k - from) * M.tick); from = k; at = r.at; }
    }
    expect(opening).toBeGreaterThan(0.7); expect(opening).toBeLessThan(0.85);
    expect(stood[1]).toBeGreaterThan(M.railDwell + 0.7); expect(stood[1]).toBeLessThan(M.railDwell + 1.2);
  });
  it.each([['inside', HALF.x - 0.05], ['on the edge', HALF.x + 0.35]])('never shut on anybody, and are not kept open for ever by who stands %s', async (_, out) => {
    const b = await on(), r = b.ride;
    while (r.doorAt[1][1] < 1) b.tick();
    b.hero.teleport({ x: 0, y: Y + 0.02, z: 20 - out });
    let shut = 0;
    for (let k = 0; k < 14 / M.tick && r.at !== null; k++) { b.tick(); if (r.to !== null) shut += M.tick; }
    expect(r.at).toBeNull(); expect(shut).toBeLessThan(2.5);
    if (out < HALF.x) expect(r.aboard).toBe(1); else { expect(r.aboard).toBeNull(); expect(b.hero.grounded).toBe(true); }
  });
});
