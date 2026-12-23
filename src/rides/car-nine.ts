// Car nine of the city's 6:10 from inside: the van of lost property, where the thieves are and the brown bag lies. The other eight are solid; this one is hollow, with a floor, racks to
// run between, a hatch in its roof over a ladder, and one end door that opens. It goes with the train, and so does whoever fights in it. No picture is made here (car-nine-look.ts).
//
//   six.nine.mark('talk')     a named place, in the city's metres, where it is now     six.nine.told('talk')   the same in the car's own (SixTen.inside)
//   fight.spawn(kind, level, six.nine.mark('first').at, { nav: six.nine })
//   six.nine.hatch(true)      open: he drops through it, and climbs out by the ladder as on any wall with holds
//   six.nine.door(true)       the end door, between this car and the next. Nobody walks through but whom a story moves
import type { Mark } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import type { BoxCol } from '../core/physics';
import { fromCar, type Pose, type Ride } from '../core/rides';
import { clamp } from '../core/rng';
import type { Nav, Way } from '../foes/nav';
import { M } from '../metrics';
import type { HoldFace } from '../move/catches';
import { CAR, carAt, NINE } from './train';

/** the room in it: half its width; its ceiling; its two ends (+z is towards the next car); and half of what lies free between the racks (m) */
export const ROOM = { hx: 1.62, high: 2.55, back: -8.9, front: 8.2, free: 1.18 } as const;
export const HATCH = { x0: 0.56, x1: 1.52, z0: 6.5, z1: 7.6 } as const;
/** half as wide, and as high, as the end door; behind it lies a small dark lobby, from the wall to there */
export const DOOR = { half: 0.48, high: 2.12, wall: 0.12, lobby: 9.1, side: 0.78 } as const;
/** along the car, on his left as he looks to the front, and on his right with room before the ladder: where each begins (they are all as long). And the guard's cupboard, behind the ladder */
export const RACKS = { long: 2.9, deep: 0.44, high: 1.95, left: [-7.9, -4.6, -1.3, 2, 5.3], right: [-7.9, -4.6, -1.3, 2] } as const;
export const CUPBOARD = { x0: 0.62, z0: 7.68 } as const;
/** the brown bag's place on the middle board of the left racks: the middle of its foot */
export const BAG = { x: -1.4, y: 0.89, z: 6.2 } as const;
/** the rungs: he climbs with his face to the front, and comes out over the edge of the hatch */
export const LADDER = { x: 1.04, z: HATCH.z1, half: 0.42 } as const;

const between = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): BoxCol => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
const { hx: IX, high, back, front } = ROOM, { hx, hz, roof } = CAR;
/** the two that come and go */
export const LID: BoxCol = between(HATCH.x0, HATCH.x1, high, roof, HATCH.z0, HATCH.z1), LEAF: BoxCol = between(-DOOR.half, DOOR.half, 0, DOOR.high, front, front + DOOR.wall);
/** what is solid of it, in its own frame */
export function hollow(): readonly BoxCol[] {
  const all = [between(-hx, hx, -0.2, 0, -hz, hz), between(-hx, hx, 0, high, -hz, back), between(-hx, hx, 0, high, DOOR.lobby, hz)];
  for (const s of [-1, 1]) all.push(s < 0 ? between(-hx, -IX, 0, high, -hz, hz) : between(IX, hx, 0, high, -hz, hz), s < 0 ? between(-IX, -DOOR.half, 0, high, front, front + DOOR.wall) : between(DOOR.half, IX, 0, high, front, front + DOOR.wall), s < 0 ? between(-IX, -DOOR.side, 0, high, front + DOOR.wall, DOOR.lobby) : between(DOOR.side, IX, 0, high, front + DOOR.wall, DOOR.lobby));
  all.push(between(-DOOR.half, DOOR.half, DOOR.high, high, front, front + DOOR.wall), between(CUPBOARD.x0, IX, 0, high, CUPBOARD.z0, front));
  // the roof, round the hatch
  all.push(between(-hx, hx, high, roof, -hz, HATCH.z0), between(-hx, hx, high, roof, HATCH.z1, hz), between(-hx, HATCH.x0, high, roof, HATCH.z0, HATCH.z1), between(HATCH.x1, hx, high, roof, HATCH.z0, HATCH.z1));
  for (const z of RACKS.left) all.push(between(-IX, RACKS.deep - IX, 0, RACKS.high, z, z + RACKS.long)); for (const z of RACKS.right) all.push(between(IX - RACKS.deep, IX, 0, RACKS.high, z, z + RACKS.long));
  return [...all, LID, LEAF];
}

const local = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y, z }, facing });
/** In the car's own frame: x to the left of whoever looks to the front, z to the front (the end door, the ladder), facing 0 to the front */
export const MARKS = {
  /** on the roof, before the hatch; and under it, where he lands */ over: local(LADDER.x, roof, 5.6, 0), under: local(LADDER.x, 0, 7, Math.PI),
  /** at the far end from the door; and three thieves and the runner */ start: local(0.1, 0, -7.6, 0), first: local(0, 0, -2.4, Math.PI), second: local(0.2, 0, 0.6, Math.PI), third: local(-0.3, 0, 2, Math.PI), runner: local(0.3, 0, 3.2, Math.PI),
  /** the King, in the door; and whom nobody is to see any more, in the dark behind it */ king: local(0, 0, front - 0.02, Math.PI), gone: local(0, 0, 8.72, 0),
  /** for the talk: Tao; before the rack with the bag, looking at it; and the King beside it */ talk: local(0, 0, 4.4, 0), bag: local(-0.62, 0, BAG.z, -Math.PI / 2), by: local(0.4, 0, BAG.z + 0.5, Math.PI * 0.9),
  /** the ladder: its foot, his feet as he comes over the edge, and where he stands then */ foot: local(LADDER.x, 0, 7.2, 0), head: local(LADDER.x, 1.35, 7.2, 0), top: local(LADDER.x, roof, 8.2, 0),
} as const satisfies Readonly<Record<string, Mark>>;
export type NineMark = keyof typeof MARKS;

const OFF = M.bodyRadius + M.bodySkin + 0.06;
/** how far to the left somebody can stand there */
const left = (z: number): number => (z > CUPBOARD.z0 - OFF ? CUPBOARD.x0 : z > RACKS.right.at(-1)! + RACKS.long + OFF ? IX : ROOM.free) - OFF;

export class CarNine implements Nav {
  /** the rungs, for his hands (Catches.grips) */ readonly rungs: HoldFace;
  private lid = true; private leaf = true;
  constructor(readonly ride: Ride) {
    this.rungs = { id: 'car nine', x: 0, z: 0, nx: 0, nz: -1, half: LADDER.half, y0: 0, y1: 0, on: this.car.body.handle }; this.moved();
  }
  private get car() { return this.ride.cars[NINE]!; }
  get pose(): Pose { return this.car.pose; }
  get open(): boolean { return !this.lid; }
  get ajar(): boolean { return !this.leaf; }
  hatch(open: boolean): void { this.lid = !open; this.ride.stands(NINE, LID, !open); }
  door(open: boolean): void { this.leaf = !open; this.ride.stands(NINE, LEAF, !open); }
  /** a named place where it is now, in the city's metres */
  mark(name: NineMark): Mark { const { at, facing } = MARKS[name], { pose } = this, p = fromCar(pose, at); return { at: { ...p, y: p.y + 0.03 }, facing: facing + pose.yaw }; }
  /** the same, from the middle of the car's floor, with the city's own axes: for whatever is told in SixTen.inside */
  told(name: NineMark): Mark { const m = this.mark(name), { pose } = this; return { at: { x: m.at.x - pose.x, y: m.at.y - pose.y, z: m.at.z - pose.z }, facing: m.facing }; }
  point(x: number, z: number, y = 0): Vec { return fromCar(this.pose, { x, y, z }); }
  /** in the car, under its roof */
  on(p: Vec, before = false, rim = 0): boolean { const { i, l } = carAt(this.ride, p, before); return i === NINE && Math.abs(l.x) <= hx + rim && Math.abs(l.z) <= hz && l.y > -0.6 && l.y < high; }

  nearest(p: Vec, r = Infinity): Vec | null {
    const l = this.of(p), z = clamp(l.z, back + OFF, front - OFF), q = this.point(clamp(l.x, OFF - ROOM.free, left(z)), z); return Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) <= r ? q : null;
  }
  path(_from: Vec, to: Vec): Way[] | null { const end = this.nearest(to, 1.6); return end && [end]; }
  lineClear(from: Vec, to: Vec): boolean {
    if (!this.on(from) || !this.on(to)) return false; const a = this.of(from), b = this.of(to);
    for (let i = 0; i <= 4; i++) { const k = i / 4, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; if (x > left(z) + OFF || x < -ROOM.free) return false; } return true;
  }
  private of(p: Vec): Vec { const { pose } = this, x = p.x - pose.x, z = p.z - pose.z, c = Math.cos(pose.yaw), s = Math.sin(pose.yaw); return { x: x * c - z * s, y: p.y - pose.y, z: x * s + z * c }; }
  private above = false; /** s that he has stood under the hatch since he fell through it */ private fresh = Infinity;
  /** Once a tick. Whoever walks into the open hatch from the roof goes down through it: his hands would take its far edge, and he was over it. From below they do.
   *  And whoever still walks on as he lands is not on the ladder at once: first he steps away from it, or stands there for a moment */
  lets(hero: { readonly grounded: boolean; readonly pos: Vec; readonly vel: Vec; dropsIn?(secs: number): void }): void {
    const l = this.of(hero.pos); if (hero.grounded) { if (this.above && l.y < 1) this.fresh = 0; this.above = l.y > high; } this.fresh = l.z < HATCH.z0 ? Infinity : this.fresh + M.tick; if (this.open && this.above && l.y > 1 && l.x > HATCH.x0 && l.x < HATCH.x1 && l.z > HATCH.z0 - 0.4 && l.z < HATCH.z1) {
      this.fresh = 0; hero.dropsIn?.(0.25); /* (at a run he would be over it, and up the far edge as over a step) */ if (l.z > HATCH.z0 && hero.vel.y <= 0.1) { hero.vel.x *= 0.7; hero.vel.z *= 0.7; }
    }
  }
  /** once a tick, after the ride: the rungs are where the car is */
  moved(): void { const { pose, rungs } = this, p = this.point(LADDER.x, LADDER.z); Object.assign(rungs, { x: p.x, z: p.z, nx: -Math.sin(pose.yaw), nz: -Math.cos(pose.yaw), y0: pose.y + 0.3, y1: pose.y + (this.fresh < 2 ? 0 : roof + 0.2) }); }
}
