// A finish belongs to the far hand, not to the button at the starting
// point. Pass every turn in order. Let go of a load at any time and the
// shift keeps it for you at the last safe handoff.
import type { Vec } from '../../../core/hook';
import type { Ticket } from '../work';
import { DOOR } from '../../../districts/four-towers/plan';
import { MINUTE } from './minute';
import { WHEELS } from './jobs';
import { stops, type Stop } from './stops';

export interface Point { at: Vec; name: string; mirror?: boolean }
export interface Leg {
  from: Stop;
  to: Stop;
  route: readonly Point[];
  load: 'soup' | 'empty' | 'cart';
}
const line = (name: string, at: Vec, mirror = false): Point => ({ name, at, mirror });
export function leg(t: Ticket): Leg | undefined {
  if (!t.manual) return;
  const from = t.at as Stop;
  if (t.id === MINUTE) {
    const tray = (to: Stop, name: string, ...via: Point[]): Leg =>
      ({ from, to, load: t.step === 'down' ? 'empty' : 'soup', route: [...via, line(name, stops[to])] });
    switch (t.step) {
      case 'door': return tray('gate', 'First flag',
        line('Past the hoist', { x: 140.16, z: DOOR.z, y: 330.05 }),
        line('Green door', { x: DOOR.x, z: DOOR.z, y: 330.05 }));
      case 'basin': return tray('water', 'Basin flag');
      case 'up': return tray('hall', 'Brass slide');
      case 'down': return tray('gate', 'Green door');
    }
  }
  if (t.id !== WHEELS) return;
  const odd = t.occurrence % 2 !== 0;
  const cart = (to: Stop, name: string, ...via: Point[]): Leg => ({
    from, to, load: 'cart', route: [...via, line(name, stops[to])],
  });
  const front = (near: boolean) => cart(near ? 'near' : 'cut', 'Striped hatch',
    line('Kitchen door', { ...stops[near ? 'near' : 'cut'], x: stops.pantry.x }));
  const cross = (close: boolean, watch: boolean) => {
    const bridge = close ? 'south' : 'north';
    return cart(bridge, 'Bridge brake', line('Back lane', stops[close ? 'side' : 'back']),
      line(watch ? 'Guard mirror' : 'Public crossing', { ...stops[bridge], x: 115.45 }, watch));
  };
  const finish = (close: boolean) => {
    const at = close ? 'south' : 'north', to = odd ? 'fold' : 'pass';
    return cart(to, odd ? 'Blue apron' : 'White cuff', line('West rail', { ...stops[at], x: 108.9 }),
      line('Linen door', { ...stops[to], x: 108.9 }));
  };
  switch (t.step) {
    case 'cover': return cart('drape', 'Public hatch');
    case 'short': return front(odd);
    case 'guard': return cross(odd, true);
    case 'shine': return finish(odd);
    case 'long': return front(!odd);
    case 'cloth': return cross(!odd, false);
    case 'quiet': return finish(!odd);
  }
}

export const mirror = (time: number, n: number) => Math.sin(time * Math.PI / 3 + n * 1.87);
export const flash = (time: number, n: number) => mirror(time, n) > .22;
export const gap = (p: Vec, q: Vec) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
export const SET = .45;

// Letters and distance keep the route readable against both the white
// road and the dark kitchens, including with the camera facing backwards.
export function towards(p: Vec, yaw: number, to: Vec): string {
  const x = to.x - p.x, z = to.z - p.z;
  const a = Math.atan2(x * Math.cos(yaw) - z * Math.sin(yaw), -x * Math.sin(yaw) - z * Math.cos(yaw));
  return ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round(a * 4 / Math.PI) + 8) % 8] + ' ' + Math.ceil(Math.hypot(x, z)) + ' m';
}

/** An impulse at a turn tips the soup towards the outside rim. Both
 * the physical tray and the settling action read the same damped motion. */
export class Load {
  roll = 0;
  pitch = 0;
  passed = 0;
  alarm = 0;
  seen = false;
  rest = 0;
  private lastX = 0;
  private lastZ = 0;
  private readonly segments;
  constructor(readonly trip: Leg, readonly occurrence: number, readonly padded: boolean) {
    this.segments = trip.route.map(({ at }, i) => {
      const a = trip.route[i - 1]?.at ?? stops[trip.from], x = at.x - a.x, z = at.z - a.z;
      return { a, x, z, length2: x * x + z * z || 1 };
    });
  }

  get point(): Point { return this.trip.route[this.passed]!; }
  get quiet(): boolean { return Math.hypot(this.roll, this.pitch) < .065 && this.alarm <= 0; }
  // Leave room to turn round a doorway or go back for a missed flag.
  // A carrying action must end before reaching either guard camp.
  onRoute(p: Vec): boolean {
    for (const { a, x, z, length2 } of this.segments) {
      const dx = p.x - a.x, dz = p.z - a.z;
      const u = Math.max(0, Math.min(1, (x * dx + z * dz) / length2));
      if ((dx - u * x) ** 2 + (dz - u * z) ** 2 < 4 ** 2) return true;
    }
    return false;
  }
  reaches(p: Vec): boolean {
    return this.passed === this.trip.route.length - 1 && gap(p, this.point.at) < 1.47;
  }
  move(dt: number, p: Vec, vel: Vec, facing: number, now: number): void {
    const dx = vel.x - this.lastX, dz = vel.z - this.lastZ;
    this.lastX = vel.x; this.lastZ = vel.z;
    const drag = Math.exp(-dt * (this.padded ? 7.5 : 4.2));
    const limit = (v: number) => Math.max(-.24, Math.min(.24, v));
    const c = Math.cos(facing), s = Math.sin(facing);
    this.roll = limit(this.roll * drag + (c * dx - s * dz) * .054);
    this.pitch = limit(this.pitch * drag - (s * dx + c * dz) * .053);
    const speed = Math.hypot(vel.x, vel.z);
    this.alarm = Math.max(0, this.alarm - dt);
    if (this.seen && this.alarm === 0) this.seen = false;
    const point = this.point;
    if (point.mirror && gap(p, point.at) < 1.6 && flash(now, this.occurrence)) {
      // Stay still or wait for the shutter. No reset, damage or fee.
      if (speed > .4) { this.seen = true; this.alarm = this.padded ? .65 : 1.65; }
      return;
    }
    if (speed > 3.6) this.alarm = this.padded ? .35 : .83;
    if (this.passed < this.trip.route.length - 1 && gap(p, point.at) < 1.34 && !this.seen) this.passed++;
  }
}
