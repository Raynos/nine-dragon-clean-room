// The 6:10 (row K28): nine cars with flat roofs that can be fought on from end to end, at 21 m/s and tilted. The train itself is a
// ride (core/rides.ts); this is its shape, its roofs as ground for whoever fights there, and what the ride leaves to others:
// taking the foes, their blows and their shots along.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { BoxCol, Quat } from '../core/physics';
import { fromCar, toCar, type CarShape, type Pose, type Ride, type RideSpec } from '../core/rides';
import { angDiff, clamp } from '../core/rng';
import type { Nav, Way } from '../foes/nav';
import { M } from '../metrics';
import type { CarHook } from '../move/cars';
import type { Course } from './line';

/** half its width and length, its roof over its floor, the gap between two cars, and its rails under its floor (m) */
export const CAR = { hx: 1.75, hz: 9.2, roof: 2.9, gap: 0.5, rails: 1.15 } as const;
export const CARS = 9;
export const PITCH = 2 * CAR.hz + CAR.gap;
/** the last one: a white 9 on its roof */
export const NINE = CARS - 1;

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
/** A low rail along both sides of every roof, over the gaps too, and across the two ends of the train: so high, half as thick as that (m). It stops a step, a run and a dodge; a leap goes over it */
export const RAIL = { high: 0.72, half: 0.05 } as const;
const rails = (): BoxCol[] => [1, -1].map((s) => box(s * (CAR.hx - RAIL.half), CAR.roof + RAIL.high / 2, 0, RAIL.half, RAIL.high / 2, CAR.hz + CAR.gap / 2));
/** across the end of the first car and of the last one; 0 for all between */ export const endOf = (i: number): 1 | -1 | 0 => (i === 0 ? 1 : i === NINE ? -1 : 0);
const across = (i: number): BoxCol[] => (endOf(i) ? [box(0, CAR.roof + RAIL.high / 2, endOf(i) * (CAR.hz - RAIL.half), CAR.hx, RAIL.high / 2, RAIL.half)] : []);
/** One solid car: nobody is inside. The plate before it goes over the gap to the car ahead, so that nothing can fall between them */
export function coach(/** what is solid of the last one, instead of a block: somebody goes into it (car-nine.ts) */ nine?: readonly BoxCol[], /** with that rail (TrainView draws it when it is told the same) */ railed = false): CarShape {
  const { hx, hz, roof, gap } = CAR, plate = box(0, roof - 0.06, hz + gap / 2, hx - 0.25, 0.04, gap / 2 + 0.12);
  const block = box(0, roof / 2, 0, hx, roof / 2, hz); return { boxes: [...(nine ? [] : [block]), ...(railed ? rails() : [])], doors: [], hx, hz, roof, own: Array.from({ length: CARS }, (_, i) => [...(nine ? i === NINE ? nine : [block] : []), ...(i ? [plate] : []), ...(railed ? across(i) : [])]) };
}
export function trainSpec(course: Course, speed: () => number): RideSpec {
  const at = (s: number): Vec => ({ ...course.points[Math.round(s)] });
  return { id: 'six-ten', kind: 'rail', corners: course.points, loop: false, stops: [{ id: 'start', at: at(course.start) }, { id: 'end', at: at(course.end) }], car: coach(), cars: CARS, pitch: PITCH, speed, bank: course.bank };
}
/** Lamp irons at the four corners of every roof: the hook takes them, from beside the train and from behind it */
export const IRONS: readonly CarHook[] = Array.from({ length: CARS }, (_, car) => [1, -1].flatMap((side) => [1, -1].map((end) => ({ id: `iron-${car}-${side}-${end}`, car, at: { x: side * (CAR.hx + 0.1), y: CAR.roof + 0.3, z: end * (CAR.hz - 0.8) }, land: { x: side * (CAR.hx - 0.75), y: CAR.roof, z: end * (CAR.hz - 1.1) } })))).flat();

/** so far along the line somebody in car `i` is, `z` ahead of its middle */
export const alongAt = (ride: Ride, i: number, z: number): number => ride.s + ((CARS - 1) / 2 - i) * PITCH + z;
/** the car somebody is on, over or beside, and where, in its own frame */
export function carAt(ride: Ride, p: Vec, before = false): { i: number; l: Vec; pose: Pose } {
  let best = 0, least = Infinity;
  ride.cars.forEach((c, i) => { const q = before ? c.prev : c.pose, d = Math.hypot(p.x - q.x, p.z - q.z) + 3 * Math.abs(p.y - q.y); if (d < least) { least = d; best = i; } });
  const pose = before ? ride.cars[best].prev : ride.cars[best].pose;
  return { i: best, l: toCar(pose, p), pose };
}

const MARGIN = M.bodyRadius + M.bodySkin + 0.1;
/** who is so far over or under the roofs (m) is not on them */
const OVER = 6, UNDER = 0.65;
/** The roofs of all nine as one long floor. Straight from anywhere to anywhere on it is a way: a train never bends enough between two cars to leave it */
export class Roofs implements Nav {
  constructor(readonly ride: Ride) {}
  /** a place on it, in a car's own frame */
  point(car: number, x: number, z: number): Vec { return fromCar(this.ride.cars[car].pose, { x, y: CAR.roof, z }); }
  nearest(p: Vec, r = Infinity): Vec | null {
    const { i, l } = carAt(this.ride, p), front = i === 0 ? CAR.hz - MARGIN : CAR.hz + CAR.gap / 2, back = i === CARS - 1 ? CAR.hz - MARGIN : CAR.hz + CAR.gap / 2;
    const q = this.point(i, clamp(l.x, MARGIN - CAR.hx, CAR.hx - MARGIN), clamp(l.z, -back, front));
    return Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) <= r ? q : null;
  }
  path(from: Vec, to: Vec): Way[] | null {
    const end = this.nearest(to, 1.6); if (!end) return null;
    const a = carAt(this.ride, from).i, b = carAt(this.ride, to).i, way: Way[] = [];
    for (let i = a; i !== b; i += Math.sign(b - a)) way.push(this.point(i, 0, Math.sign(a - b) * CAR.hz));
    return [...way, end];
  }
  lineClear(from: Vec, to: Vec): boolean { return this.on(from) && this.on(to) && Math.abs(carAt(this.ride, from).i - carAt(this.ride, to).i) < 2; }
  /** over it, by so much at most */
  on(p: Vec, before = false, rim = 0): boolean {
    const { l } = carAt(this.ride, p, before);
    return Math.abs(l.x) <= CAR.hx + rim && Math.abs(l.z) <= CAR.hz + CAR.gap / 2 + rim && l.y > CAR.roof - UNDER && l.y < CAR.roof + OVER;
  }
}

/** Everybody and everything of a fight that the ride does not take along by itself: once a tick, right after the rides have moved. */
export class RoofFight {
  constructor(readonly fight: Fight, readonly roofs: Roofs, /** the room of one of its cars */ readonly room?: Nav & { on(p: Vec, before?: boolean, rim?: number): boolean }) {}
  /** is he on it? Then the whole fight is moved together, at the end of its tick (FightSetup.aboard) */
  get aboard(): boolean { return this.roofs.ride.aboard !== null; }
  moved(): void {
    const { fight, roofs, room } = this, { ride } = roofs;
    if (ride.cars[0].prev === ride.cars[0].pose) return;
    const go = (i: number) => (p: Vec): Vec => fromCar(ride.cars[i].pose, toCar(ride.cars[i].prev, p)), turn = (i: number): number => angDiff(ride.cars[i].prev.yaw, ride.cars[i].pose.yaw);
    if (ride.aboard !== null) {
      if (!fight.hero.grounded) Object.assign(fight.heroGround, go(ride.aboard)(fight.heroGround));
      if (fight.fighter.act) fight.fighter.act.yaw += turn(ride.aboard);
    }
    for (const f of fight.foes) if (!f.gone && (f.nav === roofs ? roofs.on(f.pos, true, 0.3) : room && f.nav === room && room.on(f.pos, true, 0.3))) { const { i } = carAt(ride, f.pos, true); f.carry(go(i), turn(i)); }
    for (const s of fight.shots.live) {
      if (!roofs.on(s.p, true, 0.4) && !room?.on(s.p, true)) continue;
      const move = go(carAt(ride, s.p, true).i), tip = move({ x: s.p.x + s.d.x, y: s.p.y + s.d.y, z: s.p.z + s.d.z });
      s.p = move(s.p); s.d = { x: tip.x - s.p.x, y: tip.y - s.p.y, z: tip.z - s.p.z };
    }
  }
}

/** The frame everything on the train is drawn in: it goes with one car and stays level. Going over to another car does not move it. */
export class Frame {
  private car = 0;
  private off = { x: 0, y: 0, z: 0, yaw: 0 };
  constructor(private readonly ride: Ride) {}
  /** he is on this one now */
  goes(car: number): void {
    if (car === this.car) return;
    const f = this.at(this.ride.cars[this.car].pose), c = this.ride.cars[car].pose, k = Math.cos(c.yaw), s = Math.sin(c.yaw), x = f.x - c.x, z = f.z - c.z;
    this.off = { x: x * k - z * s, y: f.y - c.y, z: x * s + z * k, yaw: angDiff(c.yaw, f.yaw) }; this.car = car;
  }
  at(c: { x: number; y: number; z: number; yaw: number }): Pose {
    const { off } = this, k = Math.cos(c.yaw), s = Math.sin(c.yaw), yaw = c.yaw + off.yaw;
    return { x: c.x + off.x * k + off.z * s, y: c.y + off.y, z: c.z - off.x * s + off.z * k, yaw, rot: upright(yaw) };
  }
  get now(): Pose { return this.at(this.ride.cars[this.car].pose); }
  get before(): Pose { return this.at(this.ride.cars[this.car].prev); }
  /** so far between the last tick and this one */
  between(k: number): Pose { const { prev: a, pose: b } = this.ride.cars[this.car]; return this.at({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + angDiff(a.yaw, b.yaw) * k }); }
}
const upright = (yaw: number): Quat => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
