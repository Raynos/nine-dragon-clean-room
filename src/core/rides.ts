// Rides: lifts and the monorail, as ground that moves. A ride is data (a track, stops, a car in boxes); this
// runs it at real speed and settles, every tick, what it does to the hero. The order is: the hero moves (against
// the cars where they stand), the rides move and take the hero along, the world steps. So one step brings car
// and hero to the queries together, and between ticks nothing disagrees. What a ride does:
//
//   aboard (standing on a car, or in the air inside one): they move with it, turn and all;
//   in its way: they are pushed clear of it;
//   and if the world leaves them nowhere to go, the ride waits. So nothing it does can crush them, push them
//   into a wall or drop them through a floor: a move that would is never made.
//
// A lift station opens once the hero has stood at its street door, on foot. The story may shut any stop.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Mover } from '../actors/mover';
import { BODY_C, M } from '../metrics';
import type { Vec } from './hook';
import { angDiff } from './rng';
import { G_PLATFORM, G_WORLD, groups, turn, type BoxCol, type Physics, type Quat } from './physics';
import { along, Track } from './track';
import { endless } from './ends';

export interface RideStop {
  id: string;
  /** the middle of the car's floor when it stands here */
  at: Vec;
  /** landing gates: solid (tall panels) whenever the car is not standing here with its doors open */
  gates?: BoxCol[];
  /** which of the car's doors open here (all, when left out) */
  doors?: number[];
  /** the street door: stand here on foot, once, and the station is open for good. None: open from the start. */
  street?: Vec & { r: number };
}
/** boxes about the middle of the floor's top; +z is the way the car travels, +x its left */
export interface CarShape {
  boxes: BoxCol[]; doors: BoxCol[]; hx: number; hz: number;
  /** A roof to stand on. It is there only for a hero who is over it: whoever rides inside has the car as it is without one */
  lid?: BoxCol;
  /** the height of a roof that is one of `boxes`, always there: who jumps on it is still aboard (m over the floor) */
  roof?: number;
  /** what only one car of the train has (its ends, a cab), car by car */
  own?: readonly (readonly BoxCol[])[];
  /** how long its doors take to slide open or shut (s). None: at once */
  slide?: number;
}
export interface RideSpec {
  id: string;
  kind: 'lift' | 'rail';
  /** the floor's way: a lift's climbs (and may lean), a rail's bends */
  corners: Vec[];
  /** a line that closes on itself is run one way round; any other is run out and back. Default: rails do. */
  loop?: boolean;
  /** of a rail's bends */
  radius?: number;
  stops: RideStop[];
  car: CarShape;
  /** cars in the train, and metres from middle to middle */
  cars?: number;
  pitch?: number;
  /** the side there is most to see on, as it runs from its first stop (1 left, -1 right): a rider's camera looks out over it */
  view?: 1 | -1;
  /** drawn as this, not as its boxes (render/train.ts) */
  skin?: 'train';
  /** a lift's turn about y */
  yaw?: number;
  /** The operator has to engage the lever. An empty car still answers its landing gates. */
  handStart?: boolean;
  /** m/s, when it is slower than its kind: a cable car. Asked every tick when it is a way of finding out: a train that brakes for its bends, by no more than its kind can */
  speed?: number | (() => number);
  /** a rail's car that hangs: it rolls `deg` to each side, once in so many metres of its way, about a point `over` metres above its floor; not at its stops */
  sway?: { deg: number; every: number; over: number };
  /** how far a rail's car leans about its rails (rad), so many metres along: its left side up, or down when it is under 0 */
  bank?: (s: number) => number;
}
/** a rider's camera: this far round from straight ahead (rad), this much higher than on foot (m: over the car's waist, down on the streets); and this far before their stop it turns to the door (m) */
const OUTWARD = 0.8, LIFT = 1.5, ARRIVES = 22;
/** who stands this near to a train at its stop waits for it (m) */
const PLATFORM = 30;
/** what a save keeps of a ride */
export interface RideState { reached: string[]; shut: string[]; at: string | null; sealed?: string[] }

export interface Pose extends Vec { yaw: number; rot: Quat }
export interface Car { body: RAPIER.RigidBody; pose: Pose; prev: Pose }

const DT = M.tick;
/** longest step (m) a ride takes at once: less than a hero is thick, so nothing jumps past them */
const STRIDE = 0.15;
/** after it had to wait for someone, a ride tries again this much later */
const HOLD = 0.4;
/** a hero in the air stays with the car they jumped in up to this far over its floor, or over its roof */
const CABIN = 6;
/** the place of the lid among the doors of a car's boxes */
const LID = 99;
/** with two or more stops to pick from, a lift gives its rider this long (s) to say which; then it goes on by itself */
const CHOOSE = 8;
/** how near a landing's gate a hero calls the lift from */
const CALL = 2.5;
/** a hanging car swings less and less over the last metres to a stop (m) */
const STILL = 12;
/** closing doors move a rider in their way this fast (m/s) */
const EASE = 1.2;
/** where a rail car's bogies are, as a part of the way from its middle to its ends */
const BOGIE = 0.7;
/** m past the car's own floor: from there on somebody is clear of its shaft and of the gate before it; and s that the gate takes to open for him */
const CLEAR = 0.6, LETS = 0.4, /** m between his head and the car that holds over him */ OVER = 0.15;
/** rides further off than this from the hero only move */
const NEAR = 40;

const rotate = (q: Quat, x: number, y: number, z: number): Vec => {
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return { x: x + q.w * tx + q.y * tz - q.z * ty, y: y + q.w * ty + q.z * tx - q.x * tz, z: z + q.w * tz + q.x * ty - q.y * tx };
};
const inverse = (q: Quat): Quat => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
const times = (a: Quat, b: Quat): Quat => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
});
/** a world point in a car's own frame, and back */
/** where it is drawn, so far between its last tick and this one */
export const drawn = ({ prev: a, pose: b }: Car, k: number): Vec & { yaw: number } => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + angDiff(a.yaw, b.yaw) * k });
export const toCar = (c: Pose, p: Vec): Vec => rotate(inverse(c.rot), p.x - c.x, p.y - c.y, p.z - c.z);
export const fromCar = (c: Pose, l: Vec): Vec => { const r = rotate(c.rot, l.x, l.y, l.z); return { x: c.x + r.x, y: c.y + r.y, z: c.z + r.z }; };
const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export class Ride {
  readonly track: Track;
  readonly cars: Car[] = [];
  /** along the track (m), and how fast (m/s) */
  s: number;
  v = 0;
  /** the stop it stands at, or null on the way */
  at: number | null;
  /** the stop it goes to, or null */
  to: number | null = null;
  readonly reached = new Set<string>();
  readonly shut = new Set<string>();
  private readonly sealed = new Set<string>();
  /** car doors and landing gates, as they are now */
  readonly doorOpen: boolean[][];
  /** ... how far each car door has slid, 0 shut to 1 open. One may walk through from half way on */
  readonly doorAt: number[][];
  readonly gateOpen: boolean[];
  /** its lids stay solid, wherever the hero is (a hatch that is shut behind him) */
  lidKept = false;
  /** the lids that are solid now */
  readonly lidOn: boolean[];
  /** the car the hero rides, or null */
  aboard: number | null = null;
  /** The stop of a lift in whose shaft the hero stands while its car is away, until he is well out of it: the gate there has to let him out. (Who may fly glides in from above; the car that is sent for him
   *  holds over his head, and he was locked in for good) */
  inShaft: number | null = null;
  /** ... and how far the gate of each stop stands open for that, 0 to 1 */
  readonly letsOut: number[];
  /** ... on its roof */
  get onTop(): boolean { return this.aboard !== null && this.lidOn[this.aboard]; }
  /** The stop the hero is to go to. A train of a line run out and back that has them aboard, or at its platform, goes on that
   *  way from there, whichever way it came; and the camera turns to the door of it in time */
  off: number | null = null;
  /** A station rescue can stop one closed leaf without changing any other door. */
  private jammed: { car: number; door: number } | null = null;
  private sight = 1;
  /** it waits: someone is in its way */
  held = 0;
  private readonly stopS: number[];
  /** car by car: what they share, the doors, the lid, and then their own */
  private readonly boxes: { b: BoxCol; shape: RAPIER.Cuboid; door: number; r: number }[][];
  private readonly lidAt: number;
  private readonly gateBodies: RAPIER.RigidBody[];
  private readonly accel: number;
  private dir: 1 | -1 = 1;
  private wait = 0;
  /** it goes only because a rider stood in it: if they step off before it does, it stays */
  private unasked = false;
  /** The hero rode in and has not been out of the car since. A lift goes on with them to a stop further along, after some time to get off, but it does not take them back: for that they step out and in again.
   *  (The Hanging Village's basket took whoever was held up at its foot 60 m up again after 6 s, five times over, 25 December 2026) */
  private stayed = false;
  /** Is somebody at the hero's throat? Then no lift sets off only because they stand in it. Whoever runs the fight says so (Rides) */
  pressed: () => boolean = () => false;
  /** how the car under the hero moved in the last tick (m/s) */
  private readonly drift: Vec = { x: 0, y: 0, z: 0 };

  constructor(private phys: Physics, readonly spec: RideSpec, start = 0) {
    const rail = spec.kind === 'rail';
    this.track = new Track(spec.corners, spec.loop ?? rail, spec.radius);
    this.accel = rail ? M.railAccel : M.liftAccel;
    this.stopS = spec.stops.map((st) => {
      const n = this.track.nearest(st.at);
      if (n.off > 0.05) throw new Error(`ride ${spec.id}: stop ${st.id} is ${n.off.toFixed(2)} m off its track`);
      return n.s;
    });
    this.lidAt = spec.car.boxes.length + spec.car.doors.length;
    this.boxes = Array.from({ length: spec.cars ?? 1 }, (_, i) => [
      ...spec.car.boxes.map((b) => ({ b, door: -1 })), ...spec.car.doors.map((b, door) => ({ b, door })), ...(spec.car.lid ? [{ b: spec.car.lid, door: LID }] : []), ...(spec.car.own?.[i] ?? []).map((b) => ({ b, door: -1 })),
    ].map((x) => ({ ...x, shape: new RAPIER.Cuboid(x.b.hx, x.b.hy, x.b.hz), r: Math.hypot(x.b.hx, x.b.hy, x.b.hz) })));
    this.s = this.stopS[start];
    this.at = start;
    for (let i = 0; i < (spec.cars ?? 1); i++) {
      const pose = this.poseOf(i, this.s);
      this.cars.push({ body: phys.platform(this.boxes[i].map((x) => x.b)), pose, prev: pose });
    }
    this.doorOpen = this.cars.map(() => spec.car.doors.map(() => false));
    this.doorAt = this.cars.map(() => spec.car.doors.map(() => 0));
    this.lidOn = this.cars.map(() => false);
    this.letsOut = spec.stops.map(() => 0);
    if (spec.car.lid) for (const c of this.cars) c.body.collider(this.lidAt).setEnabled(false);
    this.gateBodies = spec.stops.map((st) => phys.addStatic(st.gates ?? []));
    this.gateOpen = spec.stops.map(() => false);
    for (const st of spec.stops) if (!st.street) this.reached.add(st.id);
    this.put();
  }

  private get vmax(): number { const { speed, kind } = this.spec; return typeof speed === 'function' ? speed() : speed ?? (kind === 'rail' ? M.railSpeed : M.liftSpeed); }

  /** A district can leave while its world stays. Its landing gates belong to the ride too. */
  retire(fleet: Rides): void {
    const i = fleet.rides.indexOf(this);
    if (i < 0) return;
    fleet.rides.splice(i, 1);
    for (const { body } of this.cars) {
      this.phys.platforms.delete(body);
      this.phys.removeBody(body);
    }
    for (const gate of this.gateBodies) this.phys.removeBody(gate);
  }

  // ---------------------------------------------------------------- what the story and the save say
  isOpen(i: number): boolean { const id = this.spec.stops[i].id; return this.reached.has(id) && !this.shut.has(id); }
  /** A car on its way still ends its run. A sealed platform can't let a rider out. */
  setShut(shut: boolean, id?: string, allowExit = true): void {
    for (const st of this.spec.stops) {
      if (id !== undefined && st.id !== id) continue;
      if (shut) this.shut.add(st.id); else this.shut.delete(st.id);
      if (shut && !allowExit) this.sealed.add(st.id); else this.sealed.delete(st.id);
    }
  }
  save(): RideState {
    const state: RideState = { reached: [...this.reached], shut: [...this.shut], at: this.spec.stops[this.at ?? this.to ?? 0].id };
    if (this.sealed.size) state.sealed = [...this.sealed];
    return state;
  }
  load(s: RideState): void {
    this.jammed = null;
    this.reached.clear(); this.shut.clear(); this.sealed.clear();
    for (const st of this.spec.stops) {
      if (!st.street || s.reached.includes(st.id)) this.reached.add(st.id);
      if (s.shut.includes(st.id)) this.setShut(true, st.id, !s.sealed?.includes(st.id));
    }
    const i = this.spec.stops.findIndex((st) => st.id === s.at);
    if (i < 0) return;
    this.at = i; this.to = null; this.v = 0; this.s = this.stopS[i]; this.aboard = null; this.wait = this.held = 0; this.stayed = this.unasked = false;
    this.cars.forEach((c, k) => { c.pose = c.prev = this.poseOf(k, this.s); });
    this.put();
  }
  /** set down so many metres along its line, on its way to stop `to`: nobody is on it, and nobody may see it happen */
  place(s: number, to: number): void {
    this.s = s; this.at = null; this.to = to; this.v = 0; this.held = this.wait = 0; this.aboard = null;
    this.cars.forEach((c, k) => { c.pose = c.prev = this.poseOf(k, s); });
    this.put();
  }
  /** go to a stop (a button in the car, a call from the landing). False when it is not open. */
  send(id: string): boolean {
    const i = this.spec.stops.findIndex((st) => st.id === id);
    if (i < 0 || !this.isOpen(i) || this.jammed || i === this.at || (this.at === null && this.to !== null)) return false;
    this.to = i;
    this.unasked = false;
    return true;
  }
  /** At a stop with no departure pending. Never close a door on an existing passenger. */
  jamDoor(car: number, door: number): boolean {
    if (this.spec.kind !== 'rail' || this.at === null || this.to !== null || this.jammed ||
        this.doorOpen[car]?.[door] !== false) return false;
    const doors = this.spec.stops[this.at].doors;
    if (doors && !doors.includes(door)) return false;
    this.jammed = { car, door };
    return true;
  }
  releaseDoor(): void { this.jammed = null; }
  isJammed(car: number, door: number): boolean { return this.jammed?.car === car && this.jammed.door === door; }
  private readonly out = new Set<BoxCol>();
  /** One solid piece of a car's `own` (a hatch, a door that a story opens) is there, or is not */
  stands(car: number, piece: BoxCol, there: boolean): void { const i = this.boxes[car]!.findIndex((x) => x.b === piece); if (i < 0) return; if (there) this.out.delete(piece); else this.out.add(piece); this.cars[car]!.body.collider(i).setEnabled(there); }
  /** standing at a stop, a train goes on no sooner, or no later, than this many seconds from now */
  dwell(o: { least?: number; most?: number }): void {
    if (o.least !== undefined) this.wait = Math.min(this.wait, M.railDwell - o.least);
    if (o.most !== undefined) this.wait = Math.max(this.wait, M.railDwell - o.most);
  }
  /** where the camera of a rider who leaves it alone looks (a yaw), and how far over their head it stands (m); null: as they have it */
  get outlook(): { yaw: number; lift: number } | null {
    // (up on the roof they look where they go)
    if (this.aboard === null || this.spec.kind !== 'rail' || !this.spec.view || this.onTop) return null;
    const last = this.off !== null && (this.at === this.off || (this.to === this.off && Math.abs(this.stopS[this.off] - this.s) < ARRIVES)), { yaw } = this.cars[this.aboard].pose;
    if (this.to !== null && this.v >= 2) this.sight = this.stopS[this.to] > this.s ? 1 : -1;
    else if (!last) return this.at === null ? null : { yaw: this.over(yaw), lift: LIFT };
    // (the door of the stop: and not square on: across the car there is no room for the lens)
    if (last) return { yaw: yaw + (this.sight > 0 ? Math.PI : 0) + (this.spec.stops[this.off!].doors?.[0] === 1 ? -1 : 1) * this.sight * 0.9, lift: 0.7 };
    return { yaw: this.over(yaw), lift: LIFT };
  }
  private over(yaw: number): number { return yaw + (this.sight > 0 ? Math.PI : 0) + (this.spec.view ?? 0) * this.sight * OUTWARD; }
  /** Seconds until a train pulls up at stop `i`. Door clearance is checked separately. */
  eta(i: number): number {
    if (!this.isOpen(i)) return Infinity;
    if (this.at === i) return 0;
    if (!this.track.loop) {
      // Match drive(): accelerate, cruise if the segment is long enough, brake.
      // Charging for another start from rest on every tick left eight seconds
      // showing on the platform just as the train came to a stop.
      const run = (from: number, to: number, initial = 0): number => {
        const d = Math.abs(to-from), a = this.accel;
        if (d < 1e-4) return 0;
        const v = Math.min(initial, Math.sqrt(2*a*d));
        const peak = Math.min(this.vmax, Math.sqrt(a*d+v*v/2));
        const cruise = Math.max(0, d-(peak*peak-v*v/2)/a);
        return (2*peak-v)/a + cruise/peak;
      };
      const slide = this.spec.car.slide ?? 0;
      let k = this.at ?? this.to ?? 0, dir = this.dir;
      let t = this.at === null ? run(this.s, this.stopS[k], this.v) + Math.max(0,this.held)
        : Math.max(0, M.railDwell - this.wait) + slide;
      if (this.at !== null && this.to !== null) {
        let closing = 0;
        for (const car of this.doorAt) for (const open of car) closing = Math.max(closing,open);
        t = closing*slide;
      }
      for (let n = 0; n <= 2 * this.stopS.length && k !== i; n++) {
        let to = k + dir;
        let m = 0; while (this.stopS[to] !== undefined && !this.isOpen(to) && ++m <= 1000) to += dir;
        if (m > 1000) { endless('the next open stop of a line', 1000); return Infinity; }
        if (this.stopS[to] === undefined) { dir = -dir as 1 | -1; continue; }
        t += run(this.stopS[k], this.stopS[to]) + (k === this.at ? 0 : M.railDwell + slide);
        k = to;
      }
      return k === i ? t : Infinity;
    }
    const L = this.track.length, ahead = (a: number, b: number): number => (((b - a) % L) + L) % L, d = ahead(this.s, this.stopS[i]);
    const between = this.stopS.filter((s, k) => k !== i && k !== this.at && this.isOpen(k) && ahead(this.s, s) < d).length;
    return d / this.vmax + (this.vmax - this.v / 2) / this.accel / 2 + between * (M.railDwell + this.vmax / this.accel) + (this.at === null ? 0 : Math.max(0, M.railDwell - this.wait));
  }
  /** An empty train that the hero cannot see comes to stop `i` from `before` metres down the line: nobody should wait a
   *  whole round for it. To the first stop of a line that is run out and back it comes from further up. False, and nothing done, when it is near them now or would be then (m). */
  bring(i: number, before: number, h: Vec, unseen = 100): boolean {
    if (this.aboard !== null || this.jammed || !this.isOpen(i) || (this.to === i && this.at === null)) return false;
    const L = this.track.length, way = !this.track.loop && i === 0 ? -1 : 1, s = this.track.loop ? (((this.stopS[i] - before) % L) + L) % L : this.stopS[i] - way * before, half = (((this.spec.cars ?? 1) - 1) / 2) * (this.spec.pitch ?? 0) + this.spec.car.hz;
    if (!this.track.loop && (s < half || s > L - half)) return false;
    const to = this.cars.map((_, k) => this.poseOf(k, s));
    if ([...this.cars.map((c) => c.pose), ...to].some((p) => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) < unseen)) return false;
    this.s = s; this.at = null; this.to = i; this.v = this.vmax; this.held = 0; this.dir = way;
    this.cars.forEach((c, k) => { c.pose = c.prev = to[k]; });
    this.put();
    return true;
  }
  /** the stops (by index) its rider can send a lift to now: none unless they stand in it at a landing */
  get choices(): number[] {
    if (this.spec.kind !== 'lift' || this.aboard === null || this.at === null) return [];
    return this.spec.stops.map((_, i) => i).filter((i) => i !== this.at && this.isOpen(i));
  }

  // ---------------------------------------------------------------- one tick
  /** returns how far the hero was turned (radians) */
  tick(h: Mover): number {
    for (const c of this.cars) c.prev = c.pose;
    const near = this.cars.some((c) => Math.hypot(c.pose.x - h.pos.x, c.pose.y - h.pos.y, c.pose.z - h.pos.z) < NEAR);
    this.lids(h, near);
    this.board(h, near);
    this.shaft(h);
    this.meet(h);
    this.think(h);
    let turned = 0;
    if (this.at === null) turned = this.drive(h, near);
    this.moveDoors(h);
    return turned;
  }

  private shaft(h: Mover): void {
    const { kind, stops, car } = this.spec; /* (nor a wheel's boards, which come round one after the other: they waited for him, and the wheel stood) */ if (kind !== 'lift' || this.track.loop) return;
    const within = (i: number, more: number): boolean => { const { at } = stops[i]!; if (this.aboard !== null || this.at === i || Math.abs(h.pos.y - at.y) > 1.5 || Math.hypot(h.pos.x - at.x, h.pos.z - at.z) > car.hx + car.hz + more) return false; const l = toCar(this.poseOf(0, this.stopS[i]!), h.pos); return Math.abs(l.x) < car.hx + more && Math.abs(l.z) < car.hz + more; };
    if (this.inShaft !== null) { if (!within(this.inShaft, CLEAR)) this.inShaft = null; } else if (h.grounded) { const i = stops.findIndex((_, k) => within(k, 0)); if (i >= 0) this.inShaft = i; }
    for (let i = 0; i < stops.length; i++) this.letsOut[i] = Math.max(0, Math.min(1, this.letsOut[i]! + (this.inShaft === i ? DT : -DT) / LETS));
  }
  /** out of the shaft he stands in: a place before the gate, on the floor of that stop. Null: he stands in none, or the car has no door there */
  get wayOut(): Vec | null {
    const i = this.inShaft, { car, stops } = this.spec, d = i === null ? undefined : car.doors[stops[i]!.doors?.[0] ?? 0]; if (i === null || !d) return null;
    return this.before(i, d);
  }
  /** a roof is solid under who is over it, and stays so until they are well down beside it */
  private lids(h: Mover, near: boolean): void {
    const { lid } = this.spec.car;
    if (!lid) return;
    const top = lid.y + lid.hy;
    this.cars.forEach((c, i) => {
      const y = near ? toCar(c.pose, h.pos).y : -1, on = this.lidKept || y > (this.lidOn[i] ? top - 0.4 : top - 0.01);
      if (on !== this.lidOn[i]) { this.lidOn[i] = on; c.body.collider(this.lidAt).setEnabled(on); }
    });
  }
  private think(h: Mover): void {
    if (this.at === null || this.jammed) return;
    const on = this.aboard !== null;
    if (this.unasked && (!on || this.pressed())) { this.to = null; this.unasked = false; this.wait = 0; }
    if (this.off !== null && this.off !== this.at && !this.track.loop && this.spec.kind === 'rail' && (on || this.waits(h.pos))) { this.dir = this.off > this.at ? 1 : -1; this.sight = this.dir; }
    if (this.to === null) {
      this.wait += DT;
      if (this.spec.kind === 'rail') { if (this.wait >= M.railDwell) this.to = this.next(); }
      else if (on) { if (this.spec.handStart || this.pressed()) this.wait = 0; else if (this.wait >= (this.choices.length > 1 ? CHOOSE : this.stayed ? M.liftStay : M.liftWait)) { this.to = this.stayed ? this.onward() : this.next(); this.unasked = this.to !== null; } }
      else {
        this.wait = 0; if (this.stayed && !this.holds(h.pos)) this.stayed = false;
        if (h.grounded) this.to = this.callFrom(h.pos);
      }
    }
    // it goes with its doors shut, as a machine does; only a car whose doors take no time keeps to the clock, and one that someone stands in shuts later
    if (this.to !== null && ((this.spec.kind === 'rail' && !this.spec.car.slide) || this.allShut())) { this.at = null; this.v = 0; }
  }
  /** is the hero on the platform it stands at? */
  private waits(p: Vec): boolean { const { at } = this.spec.stops[this.at!]; return Math.abs(p.y - at.y) < 2 && Math.hypot(p.x - at.x, p.z - at.z) < PLATFORM; }
  /** does it take its rider away from where they are to go? */
  get astray(): boolean { return this.aboard !== null && this.at === null && this.to !== null && this.off !== null && !this.track.loop && (this.stopS[this.to] > this.s) !== (this.stopS[this.off] > this.s); }
  /** the next open stop the way it came, or null: whoever has just been brought is not taken back */
  private onward(): number | null { if (this.track.loop) return this.next(); for (let k = this.at! + this.dir; k >= 0 && k < this.spec.stops.length; k += this.dir) if (this.isOpen(k)) return k; return null; }
  /** is that place in one of its cars, whatever the hero does there: in a leap, or thrown on their back? */
  private holds(p: Vec): boolean { const { hx, hz, lid, roof = 0 } = this.spec.car; return this.cars.some((c) => { const l = toCar(c.pose, p); return Math.abs(l.x) < hx && Math.abs(l.z) < hz && l.y > -0.5 && l.y < CABIN + (lid?.y ?? roof); }); }
  /** Where one gets off a lift that has brought the hero and goes no further with them: a place before its door. Null: it goes on, they are not in it, or it has no door */
  get stepOut(): Vec | null {
    const { kind, car, stops } = this.spec; if (kind !== 'lift' || this.at === null || !this.stayed || this.to !== null || this.onward() !== null) return null;
    const d = car.doors[stops[this.at]!.doors?.[0] ?? 0]; return d ? this.before(this.at, d) : null;
  }
  /** a place before that door of the car, as it stands at that stop: on the floor there */
  private before(i: number, d: BoxCol): Vec { const { hx, hz } = this.spec.car, l = Math.hypot(d.x, d.z) || 1; return fromCar(this.poseOf(0, this.stopS[i]!), { x: d.x / l * (hx + 2), y: 0, z: d.z / l * (hz + 2) }); }
  /** the next open stop this way, then the other */
  private next(): number | null {
    const n = this.spec.stops.length, i = this.at!;
    if (this.track.loop) { for (let k = 1; k <= n; k++) if (this.isOpen((i + k) % n)) return (i + k) % n; return null; }
    for (let tries = 0; tries < 2; tries++) {
      for (let k = i + this.dir; k >= 0 && k < n; k += this.dir) if (this.isOpen(k)) return k;
      this.dir = -this.dir as 1 | -1;
    }
    return null;
  }
  /** the open landing a hero waits at */
  private callFrom(p: Vec): number | null {
    for (let i = 0; i < this.spec.stops.length; i++) {
      const st = this.spec.stops[i];
      if (i === this.at || !this.isOpen(i) || Math.abs(p.y - st.at.y) > 1) continue;
      for (const g of st.gates ?? [{ ...st.at }]) if (Math.hypot(p.x - g.x, p.z - g.z) < CALL) return i;
    }
    return null;
  }
  /** a hero at a street door, on their own feet */
  private meet(h: Mover): void {
    if (!h.grounded || this.aboard !== null) return;
    for (const { id, street: d } of this.spec.stops) if (d && !this.reached.has(id) && Math.hypot(h.pos.x - d.x, h.pos.z - d.z) < d.r && Math.abs(h.pos.y - d.y) < 1) this.reached.add(id);
  }

  private drive(h: Mover, near: boolean): number {
    if (this.held > 0) { this.held -= DT; return 0; }
    const goal = this.stopS[this.to!], L = this.track.length;
    let d = goal - this.s, way: 1 | -1 = d < 0 ? -1 : 1;
    if (this.track.loop) { d = ((d % L) + L) % L; if (d < 1e-6) d = this.v === 0 ? L : 0; way = 1; } else d = Math.abs(d);
    const most = this.vmax;
    this.v = Math.min(this.v > most ? Math.max(most, this.v - this.accel * DT) : Math.min(this.v + this.accel * DT, most), Math.sqrt(2 * this.accel * d));
    const go = Math.min(this.v * DT, d), n = Math.max(1, Math.ceil(go / STRIDE)), from = { ...h.pos };
    let turned = 0;
    for (let k = 0; k < n; k++) {
      const t = this.shift((way * go) / n, h, near);
      if (t === null) { this.v = 0; this.held = HOLD; break; }
      turned += t;
    }
    if (this.aboard !== null) { this.drift.x = (h.pos.x - from.x) / DT; this.drift.y = (h.pos.y - from.y) / DT; this.drift.z = (h.pos.z - from.z) / DT; }
    this.put();
    if (this.held <= 0 && d - go < 1e-4) {
      this.s = goal; this.at = this.to; this.to = null; this.v = 0; this.wait = 0;
      this.stayed = this.aboard !== null || (near && this.holds(h.pos)); if (this.stayed) this.dir = way;
    }
    return turned;
  }

  // ---------------------------------------------------------------- the hero and the cars
  private static body: RAPIER.Capsule | null = null;

  private poseOf(i: number, s: number): Pose {
    const { kind, pitch = 0, yaw = 0, cars = 1 } = this.spec;
    if (kind === 'lift') { const p = this.track.at(s); return { x: p.x, y: p.y, z: p.z, yaw, rot: turn('y', yaw) }; }
    // a car stands on two bogies and not on its middle, so on a bend its ends keep to the line and do not swing out
    const m = s + ((cars - 1) / 2 - i) * pitch, k = this.spec.car.hz * BOGIE, p = this.track.at(m + k), q = this.track.at(m - k);
    const x = p.x - q.x, y = p.y - q.y, z = p.z - q.z, l = Math.hypot(x, y, z);
    const at = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 }, yaw_ = Math.atan2(x, z), lean = this.spec.bank?.(m) ?? 0, level = along({ dx: x / l, dy: y / l, dz: z / l }), rot = lean ? times(level, { x: 0, y: 0, z: Math.sin(lean / 2), w: Math.cos(lean / 2) }) : level, w = this.spec.sway;
    if (!w) return { ...at, yaw: yaw_, rot };
    let far = Infinity;
    for (const stop of this.stopS) far = Math.min(far, Math.abs(stop - s));
    const a = (w.deg * Math.PI / 180) * Math.sin((2 * Math.PI * s) / w.every) * Math.min(1, far / STILL), rolled = times(rot, { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });
    const top = rotate(rot, 0, w.over, 0), hung = rotate(rolled, 0, w.over, 0);
    return { x: at.x + top.x - hung.x, y: at.y + top.y - hung.y, z: at.z + top.z - hung.z, yaw: yaw_, rot: rolled };
  }
  private put(): void { for (const c of this.cars) this.phys.movePlatform(c.body, c.pose.x, c.pose.y, c.pose.z, c.pose.rot); }

  /** who carries the hero now; one who leaves keeps the speed they had */
  private board(h: Mover, near: boolean): void {
    const was = this.aboard;
    const free = h.st === 'move' || h.st === 'dodge' || h.st === 'stun', byHand = h.holdsOn;
    let now: number | null = null;
    if (near && byHand !== null) { const i = this.cars.findIndex((c) => c.body.handle === byHand); now = i < 0 ? null : i; } else if (near && free) {
      // (a foot on a sill or between two plates can have nothing straight under it)
      const on = h.grounded ? this.under(h.pos) : undefined;
      if (on !== undefined) now = on;
      else if (was !== null) {
        // (in the air from one car to the next, the next has them)
        const { hx, hz, lid, own, roof = 0 } = this.spec.car, ends = (own ? this.spec.pitch! / 2 : hz) + M.bodyRadius, over = (i: number): boolean => { const l = toCar(this.cars[i].pose, h.pos); return Math.abs(l.x) < hx + M.bodyRadius && Math.abs(l.z) < ends && l.y > -0.5 && l.y < CABIN + (this.lidOn[i] ? lid!.y : roof); };
        if (over(was)) now = was; else if (own) { const i = this.cars.findIndex((_, k) => over(k)); if (i >= 0) now = i; }
      }
    }
    this.aboard = now;
    if (was === null) { if (now !== null && this.spec.kind === 'lift') this.wait = 0; return; } // (a train keeps time)
    if (now === null && h.st !== 'zip' && h.st !== 'vault') {
      h.vel.x += this.drift.x; h.vel.z += this.drift.z;
      if (!h.grounded) h.vel.y += this.drift.y;
    }
    if (now === null || this.at !== null) this.drift.x = this.drift.y = this.drift.z = 0;
  }
  /** the car whose floor is right under these feet: the middle of them first, then their rim. Null: something else is; undefined: nothing */
  private under(p: Vec): number | null | undefined {
    for (const [ox, oz] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const hit = this.phys.cast(p.x + ox, p.y + 0.3, p.z + oz, 0, -1, 0, 0.3 + M.groundSnap, G_WORLD | G_PLATFORM);
      if (!hit) continue;
      const body = hit.collider.parent()?.handle, i = this.cars.findIndex((c) => c.body.handle === body);
      return i < 0 ? null : i;
    }
    return undefined;
  }

  /** Move the cars `ds` on, and the hero as that asks. Null, with nothing moved, when they have nowhere to go. */
  private shift(ds: number, h: Mover, near: boolean): number | null {
    const next = this.cars.map((_, i) => this.poseOf(i, this.s + ds));
    /* (over his head in the shaft it stops a hand higher than it must: resting on him it jammed him between itself and the floor, and he came out by luck) */
    if (this.inShaft !== null && this.aboard === null && next[0]!.y < this.cars[0]!.pose.y && next[0]!.y > h.pos.y + 1) { const sole = Math.min(...this.boxes[0]!.map(({ b }) => b.y - b.hy)); if (next[0]!.y + sole < h.pos.y + 2 * BODY_C + OVER) return null; }
    let turned = 0;
    if (near) {
      let to: Vec = { ...h.pos }, under = -2e-3;
      if (this.aboard !== null) {
        const now = this.cars[this.aboard].pose, then = next[this.aboard];
        const want = fromCar(then, toCar(now, h.pos));
        to = this.slide(h.pos, want);
        // something over their head holds them back: not even the floor may close in on them now
        if (Math.hypot(want.x - to.x, want.y - to.y, want.z - to.z) > 1e-5) under = M.bodySkin * 0.8;
        turned = wrap(then.yaw - now.yaw);
      }
      const clear = this.pushClear(to, next, under);
      if (!clear) return null;
      if (turned || clear.x !== h.pos.x || clear.y !== h.pos.y || clear.z !== h.pos.z) h.carry(clear, turned);
    }
    this.s += ds;
    if (this.track.loop) this.s = ((this.s % this.track.length) + this.track.length) % this.track.length;
    this.cars.forEach((c, i) => { c.pose = next[i]; });
    return turned;
  }

  /** from feet to feet as far as the still world lets a body, sliding along what it meets */
  private slide(from: Vec, to: Vec): Vec {
    // with their skin on, all but: the controller keeps that much off a wall, and fights for it when given less
    const fat = (Ride.body ??= new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius + M.bodySkin - 0.005)), g = groups(0xffff, G_WORLD), p = { ...from };
    let dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    for (let i = 0; i < 4; i++) {
      const l = Math.hypot(dx, dy, dz);
      if (l < 1e-6) break;
      const hit = this.phys.world.castShape({ x: p.x, y: p.y + BODY_C, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, { x: dx / l, y: dy / l, z: dz / l }, fat, 0, l, false, undefined, g);
      if (!hit) { p.x += dx; p.y += dy; p.z += dz; break; }
      const t = Math.max(0, hit.time_of_impact - 1e-3) / l, n = hit.normal1;
      p.x += dx * t; p.y += dy * t; p.z += dz * t;
      dx *= 1 - t; dy *= 1 - t; dz *= 1 - t;
      // (and a hair away from it: a way that rounding tips into the floor they stand on would go nowhere at all)
      const into = Math.min(0, dx * n.x + dy * n.y + dz * n.z) - 1e-6;
      dx -= n.x * into; dy -= n.y * into; dz -= n.z * into;
    }
    return p;
  }

  private static whole: RAPIER.Capsule | null = null;
  /** feet moved out of every car as it will stand, through open space only; null when there is no such spot.
   *  `under`: how near (m) a floor may come (less than nothing: it may be touched) */
  private pushClear(at: Vec, cars: readonly Pose[], under: number): Vec | null {
    const whole = (Ride.whole ??= new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius)), up = { x: 0, y: 0, z: 0, w: 1 };
    let p = at;
    for (let i = 0; i < 8; i++) {
      let deep = 0, gap = 0, nx = 0, ny = 0, nz = 0;
      const c = { x: p.x, y: p.y + BODY_C, z: p.z };
      cars.forEach((pose, k) => {
        if (Math.hypot(pose.x - p.x, pose.z - p.z) > Math.hypot(this.spec.car.hx, this.spec.car.hz) + 1) return;
        const l = toCar(pose, c);
        for (const { b, shape, door, r } of this.boxes[k]) {
          if (Math.hypot(l.x - b.x, l.y - b.y, l.z - b.z) > r + 1) continue;
          if (door === LID ? !this.lidOn[k] : door >= 0 && this.doorOpen[k]?.[door]) continue; if (this.out.has(b)) continue;
          const hit = whole.contactShape(c, up, shape, fromCar(pose, b), b.rot ? times(pose.rot, b.rot) : pose.rot, M.bodySkin);
          // anything but a floor keeps half a skin off, or the controller wrestles with it
          const least = hit && hit.normal2.y > 0.7 ? under : M.bodySkin / 2;
          if (hit && hit.distance - least < deep) { deep = hit.distance - least; gap = hit.distance; nx = hit.normal2.x; ny = hit.normal2.y; nz = hit.normal2.z; }
        }
      });
      if (deep === 0) return p;
      const out = M.bodySkin - gap;
      p = this.slide(p, { x: p.x + nx * out, y: p.y + ny * out, z: p.z + nz * out });
    }
    return null;
  }

  // ---------------------------------------------------------------- doors
  private allShut(): boolean { return this.gateOpen.every((o) => !o) && this.doorAt.every((car) => car.every((k) => k === 0)); }
  private touches(h: Mover, b: BoxCol, pose?: Pose): boolean {
    const at = pose ? fromCar(pose, b) : b, rot = pose ? (b.rot ? times(pose.rot, b.rot) : pose.rot) : (b.rot ?? { x: 0, y: 0, z: 0, w: 1 });
    const whole = (Ride.whole ??= new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius));
    return !!whole.contactShape({ x: h.pos.x, y: h.pos.y + BODY_C, z: h.pos.z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Cuboid(b.hx, b.hy, b.hz), at, rot, M.bodySkin + 0.02);
  }
  /** doors stand open at a stop while nobody is sent on; none ever shuts on a body */
  private moveDoors(h: Mover): void {
    const here = this.to === null ? this.at : null;
    const welcome = here !== null && (this.isOpen(here) || (this.aboard !== null && !this.sealed.has(this.spec.stops[here].id)));
    // at a stop the car's door and the landing's gate wait together, or one would shut a body out and the other in
    if (!welcome && this.at !== null && this.gateOpen[this.at] && (this.spec.stops[this.at].gates ?? []).some((g) => this.touches(h, g))) return;
    if (!welcome && this.at !== null && !this.spec.car.slide && this.cars.some((car, c) => this.spec.car.doors.some((b, d) => this.doorOpen[c][d] && this.touches(h, b, car.pose)))) return;
    this.spec.stops.forEach((st, i) => {
      const want = welcome && i === here;
      if (want === this.gateOpen[i] || (!want && (st.gates ?? []).some((g) => this.touches(h, g)))) return;
      this.gateOpen[i] = want;
      const body = this.gateBodies[i];
      for (let k = 0; k < body.numColliders(); k++) body.collider(k).setEnabled(!want);
    });
    const open = here === null ? undefined : this.spec.stops[here].doors, first = this.spec.car.boxes.length;
    this.cars.forEach((car, c) => this.spec.car.doors.forEach((b, d) => {
      const want = welcome && (!open || open.includes(d)), step = this.spec.car.slide ? DT / this.spec.car.slide : 1, was = this.doorAt[c][d];
      if (this.isJammed(c, d)) {
        if (want) this.doorAt[c][d] = Math.min(0.35, was + step);
        return;
      }
      if (was === (want ? 1 : 0)) return;
      if (!want && this.doorOpen[c][d] && this.touches(h, b, car.pose)) {
        // Whoever rides in a train's doorway is eased inside, or that door would stand open on the wrong side at the next stop; who stands before it, outside
        if (this.spec.kind === 'rail' && (this.aboard === c || (this.spec.car.slide && this.aboard === null))) {
          const l = toCar(car.pose, h.pos), by = (this.aboard === null ? -1 : 1) * EASE * DT, dx = b.hx < b.hz ? -Math.sign(b.x) * by : 0, dz = b.hx < b.hz ? 0 : -Math.sign(b.z) * by;
          h.carry(this.slide(h.pos, fromCar(car.pose, { x: l.x + dx, y: l.y, z: l.z + dz })), 0);
        }
        // (and it slides back from them)
        this.doorAt[c][d] = Math.min(1, was + step);
        return;
      }
      const now = (this.doorAt[c][d] = want ? Math.min(1, was + step) : Math.max(0, was - step)), through = now >= 0.5;
      if (through === this.doorOpen[c][d]) return;
      this.doorOpen[c][d] = through;
      car.body.collider(first + d).setEnabled(!through);
    }));
  }
}

/** every ride of a place */
export class Rides {
  readonly rides: Ride[];
  /** the last station that opened, for the page to say */
  news: string | null = null;

  constructor(phys: Physics, specs: readonly RideSpec[]) {
    this.rides = specs.map((s) => new Ride(phys, s));
    if (this.rides.length) phys.step(); // (not refreshQueries: see there)
  }
  get(id: string): Ride { return this.rides.find((r) => r.spec.id === id)!; }
  /** is somebody at the hero's throat? (Ride.pressed) */
  pressed: () => boolean = () => false;
  /** no time passes this tick: nothing is drawn on the move */
  still(): void { for (const r of this.rides) for (const c of r.cars) c.prev = c.pose; }
  get carrying(): Ride | null { return this.rides.find((r) => r.aboard !== null) ?? null; }

  /** One tick: after the hero's own, before the world's step. Returns how far they were turned, so the camera can turn along. */
  tick(h: Mover): number {
    let turned = 0;
    for (const r of this.rides) {
      const known = r.reached.size; r.pressed = this.pressed;
      turned += r.tick(h);
      if (r.reached.size > known) this.news = [...r.reached].pop()!;
    }
    return turned;
  }
}
