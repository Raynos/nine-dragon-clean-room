// Things that move and carry him (row P8): a cable car, the hook points and lips on what moves, and the way back on to it
// after a deadly fall. The cars themselves are core/rides.ts.
import type { Mover } from '../actors/mover';
import type { Anchor, Vec } from '../core/hook';
import { fromCar, toCar, type CarShape, type Ride, type RideSpec, type RideStop } from '../core/rides';
import { clamp } from '../core/rng';
import type { BoxCol } from '../core/physics';
import { fits } from './feel-walls';
import { N } from './numbers';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
/** half its width and length, and the height of its roof over its floor (m) */
export const CABLE_CAR = { hx: 2.6, hz: 7.5, roof: 2.9 } as const;
/** A big cable car: a cabin with an open doorway each side, and a flat roof to fight on. The hanger stands at the side, clear of the roof. */
export function cableCar(): CarShape {
  const { hx, hz, roof } = CABLE_CAR, t = 0.1, door = 1.3, side = (hz - door) / 2;
  const boxes = [box(0, -0.15, 0, hx, 0.15, hz), box(0, roof - 0.15, 0, hx, 0.15, hz)];
  for (const s of [1, -1]) {
    boxes.push(box(0, roof / 2 - 0.15, s * (hz - t), hx, roof / 2 - 0.15, t));
    for (const e of [1, -1]) boxes.push(box(s * (hx - t), roof / 2 - 0.15, e * (door + side), t, roof / 2 - 0.15, side));
  }
  return { boxes, doors: [], hx, hz, roof };
}
/** the hatch in the roof of the opening's car: its middle, and half its side (m) */
export const HATCH = { x: 0, z: -4.6, half: 0.7 } as const;
/** the small platform behind it, as high as its floor: half its width, and from where to where */
export const PLATFORM = { hx: 1.3, z0: -7.5, z1: -8.7 } as const;
/** The car the game opens in: the same one, with its side doors shut, a hatch to climb out of and a platform at its end. The hatch
 *  shuts as he stands over it; Ride.lidKept keeps it so */
export function openingCar(): CarShape {
  const { hx, hz, roof } = CABLE_CAR, t = 0.1, y = roof - 0.15, { x, z, half } = HATCH, base = cableCar(), P = PLATFORM;
  const boxes = base.boxes.filter((b) => !(b.y === y && b.hx === hx));
  const slab = (x0: number, x1: number, z0: number, z1: number) => boxes.push(box((x0 + x1) / 2, y, (z0 + z1) / 2, (x1 - x0) / 2, 0.15, (z1 - z0) / 2));
  slab(-hx, hx, z + half, hz); slab(-hx, hx, -hz, z - half); slab(-hx, x - half, z - half, z + half); slab(x + half, hx, z - half, z + half);
  for (const s of [1, -1]) boxes.push(box(s * (hx - t), y / 2, 0, t, y / 2, 0.65));
  boxes.push(box(0, -0.15, (P.z0 + P.z1) / 2, P.hx, 0.15, (P.z0 - P.z1) / 2));
  return { boxes, doors: [], hx, hz, roof, lid: box(x, y, z, half, 0.15, half) };
}
export const cableLine = (id: string, corners: Vec[], stops: RideStop[]): RideSpec => ({
  id, kind: 'rail', loop: false, corners, radius: 30, stops, car: cableCar(), speed: N.cableSpeed,
  sway: { deg: N.cableSway, every: N.cableSpeed * N.cableSwayTime, over: CABLE_CAR.roof + 3 },
});

/** a hook point on a car: where its ring is and where he comes down, both in the car's own frame */
export interface CarHook { id: string; car: number; at: Vec; land: Vec; /** as Anchor.reach */ reach?: number; /** it is there to take now. Left out: always */ on?: () => boolean }
/** Hook points that ride. The rope reads its ring every tick, so it is enough to keep the ring where the car is. */
export class CarHooks {
  private readonly all: { h: CarHook; ride: Ride; a: Anchor }[] = [];
  add(ride: Ride, hooks: readonly CarHook[]): void { for (const h of hooks) this.all.push({ h, ride, a: { id: h.id, ...h.at, land: { ...h.land }, ...(h.reach ? { reach: h.reach } : {}) } }); this.moved(); }
  /** they are his to use beside whatever else he can hook */
  give(hero: Mover): void { const more = hero.moreHooks; hero.moreHooks = (eye) => [...more(eye), ...this.near(eye, hero.hookReach)]; }
  near(p: Vec, r: number): Anchor[] { return this.all.filter(({ a, h }) => (!h.on || h.on()) && Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) < Math.max(r, h.reach ?? 0)).map((o) => o.a); }
  /** the one of this name, as it is now */
  get(id: string): Anchor | null { return this.all.find((o) => o.h.id === id)?.a ?? null; }
  /** once a tick, after the rides */
  moved(): void { for (const { h, ride, a } of this.all) { const { pose } = ride.cars[h.car]; Object.assign(a, fromCar(pose, h.at)); Object.assign(a.land, fromCar(pose, h.land)); } }
}

/** He fell off something that moves: he comes back on to it; and if there is no room for him there now, at its next stop. */
export class WayBack {
  private left: { ride: Ride; car: number; at: Vec; turn: number } | null = null;
  constructor(private readonly hero: Mover, private readonly rides: readonly Ride[]) {}
  /** once a tick, after the rides */
  tick(): void {
    const h = this.hero;
    if (!h.grounded || h.st === 'dead') return;
    const ride = this.rides.find((r) => r.aboard !== null);
    if (!ride) { this.left = null; return; }
    const car = ride.aboard!, { pose } = ride.cars[car];
    this.left = { ride, car, at: toCar(pose, h.pos), turn: h.facing - pose.yaw };
  }
  /** what src/move/back.ts asks; null: he did not leave from a ride */
  find(): { at: Vec; facing: number } | null {
    if (!this.left) return null;
    const { ride, car, at, turn } = this.left, { pose } = ride.cars[car], { hx, hz } = ride.spec.car;
    // (well in from the edge he went over; if something stands there, the nearest place that is free on the same floor)
    const room = 1.3, mx = Math.max(0, hx - room), mz = Math.max(0, hz - room), x = clamp(at.x, -mx, mx), z = clamp(at.z, -mz, mz), { phys } = this.hero.place;
    const spots = [{ x, z }]; for (let i = -2; i <= 2; i++) for (let k = -6; k <= 6; k++) spots.push({ x: (i / 2) * mx, z: (k / 6) * mz });
    spots.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z));
    for (const s of spots) {
      // (the floor itself is asked: at the edge his foot had sunk below it, and that height would put him into the roof)
      const from = fromCar(pose, { x: s.x, y: at.y + 0.6, z: s.z }), floor = phys.cast(from.x, from.y, from.z, 0, -1, 0, 1.1);
      if (!floor || floor.t < 1e-3 || floor.ny < 0.7) continue;
      const p = { x: from.x, y: from.y - floor.t + 0.04, z: from.z };
      if (fits(phys, p.x, p.y, p.z)) return { at: p, facing: pose.yaw + turn };
    }
    const stop = ride.spec.stops[ride.to ?? ride.at ?? 0], w = stop.street ?? stop.at;
    return { at: { x: w.x, y: w.y + 0.04, z: w.z }, facing: pose.yaw };
  }
}
