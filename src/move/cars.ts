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
export const cableLine = (id: string, corners: Vec[], stops: RideStop[]): RideSpec => ({
  id, kind: 'rail', loop: false, corners, radius: 30, stops, car: cableCar(), speed: N.cableSpeed,
  sway: { deg: N.cableSway, every: N.cableSpeed * N.cableSwayTime, over: CABLE_CAR.roof + 3 },
});

/** a hook point on a car: where its ring is and where he comes down, both in the car's own frame */
export interface CarHook { id: string; car: number; at: Vec; land: Vec }
/** Hook points that ride. The rope reads its ring every tick, so it is enough to keep the ring where the car is. */
export class CarHooks {
  private readonly all: { h: CarHook; ride: Ride; a: Anchor }[] = [];
  add(ride: Ride, hooks: readonly CarHook[]): void { for (const h of hooks) this.all.push({ h, ride, a: { id: h.id, ...h.at, land: { ...h.land } } }); this.moved(); }
  /** they are his to use beside whatever else he can hook */
  give(hero: Mover): void { const more = hero.moreHooks; hero.moreHooks = (eye) => [...more(eye), ...this.near(eye, hero.hookReach)]; }
  near(p: Vec, r: number): Anchor[] { return this.all.filter(({ a }) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) < r).map((o) => o.a); }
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
    // (well in from the edge he went over)
    const room = 1.3, x = clamp(at.x, -Math.max(0, hx - room), Math.max(0, hx - room)), z = clamp(at.z, -Math.max(0, hz - room), Math.max(0, hz - room));
    const p = fromCar(pose, { x, y: at.y + 0.04, z });
    if (fits(this.hero.place.phys, p.x, p.y, p.z)) return { at: p, facing: pose.yaw + turn };
    const stop = ride.spec.stops[ride.to ?? ride.at ?? 0], w = stop.street ?? stop.at;
    return { at: { x: w.x, y: w.y + 0.04, z: w.z }, facing: pose.yaw };
  }
}
