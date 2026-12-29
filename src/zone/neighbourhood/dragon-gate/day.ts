// The Square streams in and out. Only the city has a save and a clock. Animation and use
// read the same pose from this visit, including the clearance the player can see on the wall.
import type { Vec } from '../../../core/hook';
import { opens } from '../../rematches/roster';
import { streetLife } from '../../street-life';
import type { Zone } from '../../open';
import { CART, HEAD, PARADE, TORN, stops } from './orders';

export const LINTEL = 3.5, CROWN = 1.53;
export function turnOf(t: number, slow: boolean) {
  const down = .5 - .5 * Math.cos(t * 2 * Math.PI / (slow ? 9.6 : 3.6));
  const lift = 2.39 - down * .77;
  return { lift, jaw: .14 + down * .64, clear: lift + CROWN < LINTEL };
}

// Seconds, x, z. Round the pots at the west end, then between the incense bowl and the red
// pillars. Only the final run faces through the doors. The earlier carry is sideways.
const RACK = 10, FRONT = 13.5, IN = 16.5;
type Path = readonly (readonly [number, number, number])[];
const route: Path = [
  [0, -9.7, 144.8], [1, -11.25, 143.45], [7.25, -11.25, 129.65],
  [RACK, -5.6, 129.55], [12, -1.34, 130.58], [13, 1, 130.58],
  [FRONT, 1, 131.62], [14.15, 1, 131.7], [15.65, 1, 134.7], [IN, 1, 136.45],
];
const outside: Path = [[0, 1, 136.45], [2.9, 1, 130.6], [5.3, -4, 130.6], [6, -4, 131.75]];
const inside: Path = [[0, 1, 136.45], [2.25, -3, 138.2]];
const toFruit: Path = [[0, -12.55, 106.4], [5, -11.5, 101.7], [8.5, -8.5, 99.87], [11, -6, 99.58]];
const toGate: Path = [[0, -6, 99.58], [3.5, -8.93, 98], [15.5, -9.05, 86]];
export function along(path: Path, t: number) {
  let a = path[0]!;
  for (let i = 1; i < path.length; i++) {
    const b = path[i]!;
    if (t <= b[0]) {
      const f = Math.max(0, (t - a[0]) / (b[0] - a[0]));
      return { x: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, yaw: Math.atan2(b[1] - a[1], b[2] - a[2]) };
    }
    a = b;
  }
  return { x: a[1], z: a[2], yaw: Math.PI };
}

const reaches = (p: Vec, at: Vec, r: number) => Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) < r;
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

export class Carry {
  x = stops.bundle.x;
  z = stops.bundle.z;
  yaw = Math.PI;
  jaw = .15;
  lift = 1.26;
  clear = false;
  rest = true;
  ready = false;
  atDoor = false;
  slow = false;
  outside = false;
  inside = false;
  private t = 0;
  private beat = 0;
  private after = 0;
  private seen = false;

  tick(dt: number, p: Vec, step?: string, choice?: string): void {
    const reach = step === 'pole' ? RACK : step === 'keep' ? IN : step ? FRONT : 0;
    this.slow = step === 'slow';
    this.outside = choice === 'eaves';
    this.inside = choice === 'hall';
    // When coming back after the district unloaded, pick up from the last completed leg.
    if (!this.seen) {
      this.t = choice ? IN : reach === IN ? FRONT : reach === FRONT ? RACK : 0;
      this.after = choice ? 7 : 0;
      this.seen = true;
    }
    const near = Math.abs(p.y - 250) < 2 && (Math.hypot(p.x - this.x, p.z - this.z) < 7 ||
      (reach === RACK && p.x > -15 && p.x < -3 && p.z >= 126 && p.z < 148) ||
      reaches(p, reach === RACK ? stops.pole : stops.turn, 5));
    this.rest = !step || (!near && !choice) || (reach === RACK && this.t >= RACK);
    if (!this.rest) this.t = Math.min(reach, this.t + dt);
    this.ready = this.t >= reach;
    this.atDoor = reach === FRONT && this.ready && !this.rest;
    this.beat = this.atDoor ? this.beat + dt : 0;
    const pose = turnOf(this.beat, this.slow);
    this.clear = this.atDoor && pose.clear;
    this.jaw = this.atDoor ? pose.jaw : .17;
    let up = this.atDoor ? pose.lift : this.rest ? 1.26 : this.t > FRONT ? 1.68 : 2.21;
    let q = along(route, this.t);
    this.yaw = mix(Math.PI / 2, 0, (this.t - FRONT) / .65);
    if (this.ready && choice) {
      this.after += dt;
      q = along(this.inside ? inside : outside, this.after);
      this.yaw = mix(0, Math.PI, this.after / 1.25);
      this.rest = this.after >= (this.inside ? 2.25 : 6);
      up = this.rest ? this.inside ? 1.54 : 1.25 : 1.68;
    }
    this.x = q.x; this.z = q.z;
    this.lift = this.atDoor || this.t > FRONT ? up : mix(this.lift, up, dt * 6);
  }
}

export class Day {
  readonly life;
  readonly carry = new Carry();
  thief: Vec | null = null;
  crowded = false;
  bounced = 0;
  time = 0;
  readonly cartAt = { x: -12.55, y: 250.03, z: 106.4, yaw: Math.PI, rolled: 0 };
  private distance = 0;
  constructor(private readonly o: Zone) { this.life = streetLife(o.visit); }
  get hour(): number { return this.o.visit.hour; }
  get afterRing(): boolean { return opens(id => this.o.visit.quests.done(id)); }
  get now(): number { return this.o.visit.city.clock.now; }
  get canCarry(): boolean { return this.life.read(PARADE)?.result === 'won'; }
  get cart() { return this.life.read(CART); }
  private once(id: string, step: string): void {
    if (this.life.read(id)?.result) return;
    if (this.life.start(id, { occurrence: 1, step }) && this.life.finish(id, 1, { result: 'won' })) this.o.soon();
  }
  afterDance(): void { this.once(PARADE, 'dance'); }
  thiefAt(p: Vec | null): void {
    this.thief = p;
    if (p) this.once(TORN, 'torn');
  }
  netHit(): void {
    if (this.bounced <= 0 && this.o.calm) this.o.mmo.note({ type: 'say', text: '“Feet first, please! Follow the striped canvas to the iron stair.”' });
    this.bounced = 3;
  }
  update(dt: number): void {
    this.bounced = Math.max(0, this.bounced - dt);
    this.time += dt;
    const ticket = this.life.read(HEAD);
    this.carry.tick(dt, this.o.game.hero.pos, ticket?.step, ticket?.choice);
    const p = this.o.game.hero.pos, cart = this.cart, q = this.cartAt;
    // Wheels follow the usable lane even if the courier uses a shortcut along the roofs.
    const serving = cart?.step === 'serve';
    const laid = !!cart?.result && this.now - cart.updated > 24;
    const active = !!cart && !laid && Math.abs(p.y - 250) < 1.5;
    const target = laid ? 0 : cart?.result ? 26.5 : !active ? this.distance : serving
      ? Math.max(11, 26.5 - Math.hypot(p.x + 9.05, p.z - 86))
      : Math.max(0, 11 - Math.hypot(p.x + 6, p.z - 99.58));
    const move = Math.min(5.8 * dt, Math.abs(target - this.distance)) * Math.sign(target - this.distance);
    this.distance += move;
    const at = this.distance <= 11 ? along(toFruit, this.distance) : along(toGate, this.distance - 11);
    q.x = at.x; q.z = at.z; q.yaw = at.yaw; q.rolled += move / .348;
  }
}

const visits = new WeakMap<object, Day>();
export const gateAt = (scene: object) => visits.get(scene);
export function setGate(scene: object, day?: Day): void {
  if (day) visits.set(scene, day); else visits.delete(scene);
}
