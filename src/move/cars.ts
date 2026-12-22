// Things that move and carry him (row P8): a cable car, the hook points and lips on what moves, and the way back on to it
// after a deadly fall. The cars themselves are core/rides.ts.
import type { Mover } from '../actors/mover';
import type { Fight } from '../combat/fight';
import type { Anchor, Vec } from '../core/hook';
import { fromCar, toCar, type CarShape, type Ride, type RideSpec, type RideStop } from '../core/rides';
import { clamp } from '../core/rng';
import type { BoxCol } from '../core/physics';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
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

/** Seconds he has been on the small platform at the car's end, or has hung from an edge of it or of the roof: after two of them the page says how he gets up */
export class Below {
  secs = 0;
  constructor(private readonly hero: Mover, private readonly ride: Ride) {}
  tick(dt: number): void {
    const h = this.hero, l = toCar(this.ride.cars[0].pose, h.pos), { hx } = this.ride.spec.car;
    const low = l.y < CABLE_CAR.roof - 1 && Math.abs(l.x) < hx + 1 && Math.abs(l.z) < -PLATFORM.z1 + 1;
    this.secs = h.st !== 'dead' && low && (h.st === 'hang' || (h.grounded && l.z < PLATFORM.z0)) ? this.secs + dt : 0;
  }
  /** what the page shows then */
  get prompt(): { press: 'jump'; text: string } | null { return this.secs > 2 ? { press: 'jump', text: 'Up' } : null; }
}

/** He fell off something that moves: he comes back on to it; and if there is no room for him there now, at its next stop. */
export class WayBack {
  private left: { ride: Ride; car: number; at: Vec; turn: number } | null = null;
  /** whose men leave him room when he is back: set by whoever has a fight on it */
  fight: Fight | null = null;
  /** seconds they still hold off */
  private calm = 0;
  constructor(private readonly hero: Mover, private readonly rides: readonly Ride[]) {}
  private men(): Foe[] { return this.fight?.foes.filter((f) => f.alive && !f.gone && !f.yielded && !f.line?.held) ?? []; }
  /** Nobody strikes for a moment, and who stands close takes a step back: he sees where he is before the first blow comes */
  private room(): void {
    const h = this.hero.pos, first = this.calm === N.roomTime; this.calm = Math.max(0, this.calm - M.tick);
    for (const f of this.men()) {
      if (!f.awake || !f.grounded || (f.st !== 'fight' && f.st !== 'attack')) continue;
      const dx = f.pos.x - h.x, dz = f.pos.z - h.z, d = Math.hypot(dx, dz) || 1; if (Math.abs(f.pos.y - h.y) > 1.5) continue;
      if (first || f.act) f.hold(this.calm);
      if (d < N.room && N.roomTime - this.calm < N.roomStep) { f.vel.x = (dx / d) * 2.6; f.vel.z = (dz / d) * 2.6; }
    }
  }
  /** once a tick, after the rides */
  tick(): void {
    const h = this.hero;
    if (h.st === 'dead') return;
    if (this.calm > 0) this.room();
    if (!h.grounded) return;
    const ride = this.rides.find((r) => r.aboard !== null);
    // (at the very edge his middle is out over the drop, and no car carries him: he still leaves from it. Only other ground is another place)
    if (!ride) { if (this.hero.place.phys.cast(h.pos.x, h.pos.y + 0.3, h.pos.z, 0, -1, 0, 0.9)) this.left = null; return; }
    const car = ride.aboard!, { pose } = ride.cars[car];
    this.left = { ride, car, at: toCar(pose, h.pos), turn: h.facing - pose.yaw };
  }
  /** the car he left, unless the crowd is on another one: the fight is there. (One man more is no crowd: the guard at the brake may not fetch him over the gap) */
  private where(left: { ride: Ride; car: number; at: Vec }): { ride: Ride; car: number } {
    const men = this.men(), on = (ride: Ride, car: number): number => { const { hx, hz } = ride.spec.car; return men.filter((f) => { const q = toCar(ride.cars[car].pose, f.pos); return Math.abs(q.x) < hx + 0.5 && Math.abs(q.z) < hz + 0.5 && Math.abs(q.y - left.at.y) < 1.5; }).length; };
    let best = left, most = on(left.ride, left.car) + 1;
    for (const ride of this.rides) ride.cars.forEach((_, car) => { const n = on(ride, car); if (n > most) { most = n; best = { ride, car, at: left.at }; } });
    return best;
  }
  /** what src/move/back.ts asks; null: he did not leave from a ride */
  find(): { at: Vec; facing: number } | null {
    if (!this.left) return null;
    const { at, turn } = this.left, { ride, car } = this.where(this.left), { pose } = ride.cars[car], { hx, hz } = ride.spec.car;
    // Clear of the edges and of the men, then near where he left: the middle line if it is narrow, and well in from both ends. If the men
    // leave no such place, the one farthest from them
    const mx = Math.max(0, hx - N.room), mz = Math.max(0, hz - N.room), { phys } = this.hero.place, men = this.men().map((f) => toCar(pose, f.pos)).filter((q) => Math.abs(q.y - at.y) < 1.5);
    const spots: { x: number; z: number; far: number; off: number }[] = [], wide = mx > 0 ? [-mx, 0, mx] : [0];
    for (const x of wide) for (let k = -8; k <= 8; k++) { const z = (k / 8) * mz; spots.push({ x, z, far: Math.min(N.room, ...men.map((q) => Math.hypot(q.x - x, q.z - z))), off: Math.hypot(at.x - x, at.z - z) }); }
    spots.sort((p, q) => q.far - p.far || p.off - q.off);
    for (const s of spots) {
      // (the floor itself is asked: at the edge his foot had sunk below it, and that height would put him into the roof)
      const from = fromCar(pose, { x: s.x, y: at.y + 0.6, z: s.z }), floor = phys.cast(from.x, from.y, from.z, 0, -1, 0, 1.1);
      if (!floor || floor.t < 1e-3 || floor.ny < 0.7) continue;
      const p = { x: from.x, y: from.y - floor.t + 0.04, z: from.z };
      if (fits(phys, p.x, p.y, p.z)) { this.calm = N.roomTime; return { at: p, facing: pose.yaw + turn }; }
    }
    const stop = ride.spec.stops[ride.to ?? ride.at ?? 0], w = stop.street ?? stop.at;
    return { at: { x: w.x, y: w.y + 0.04, z: w.z }, facing: pose.yaw };
  }
}
