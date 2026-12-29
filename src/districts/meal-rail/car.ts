// One shared path for the carrying wheel and the loaded wire. At the switch the near
// wire goes out over the street, then returns to the two stops against the stairs.
import type { Vec } from '../../core/hook';
import type { Physics } from '../../core/physics';
import { Ride, type RideSpec } from '../../core/rides';
import { HIGH, LOW, STAIR } from './site';

export const ID = 'meal-rail sling';
export const LIP = .77, HALF = .9, DEPTH = .85, SUSPEND = 2.48;
export const CRUISE = 2.64;
export const spool = (k: number): Vec => ({
  x: 70.7 + k * 18.8,
  y: HIGH + (LOW - HIGH) * k - .33 * 4 * k * (1 - k),
  z: STAIR.far + DEPTH + .042 + .94 * Math.sin(Math.PI * k) ** 2,
});
export const guide = Array.from({ length: 21 }, (_, i) => spool(i / 20));
export const landings = [guide[0], guide[guide.length - 1]];
export const socket = { x: -.283, y: .512, z: .137 };
export const lever = .397;
export const grip = (angle: number): Vec => ({
  x: socket.x, y: socket.y + lever * Math.cos(angle), z: socket.z + lever * Math.sin(angle),
});

export function rigging(speed: () => number): RideSpec {
  return {
    id: ID, kind: 'lift', yaw: 0, corners: guide, radius: .35, speed, handStart: true,
    stops: landings.map((at, i) => ({
      id: i === 0 ? 'hatch' : 'sling', at,
      gates: [{ x: at.x, y: at.y + .855, z: STAIR.far, hx: LIP, hy: .855, hz: .045 }],
    })),
    car: {
      boxes: [
        { x: 0, y: -.083, z: 0, hx: HALF, hy: .083, hz: DEPTH },
        { x: 0, y: .86, z: DEPTH - .04, hx: HALF, hy: .86, hz: .04 },
        ...[-1, 1].map((side) => ({ x: side * (HALF - .04), y: .86, z: 0, hx: .04, hy: .86, hz: DEPTH })),
      ],
      doors: [{ x: 0, y: .86, z: .04 - DEPTH, hx: HALF, hy: .86, hz: .04 }],
      hx: HALF, hz: DEPTH,
    },
  };
}

export class Sling extends Ride {
  private readonly motor: { speed: number };
  lean = 0;
  seated = 0;
  pump = 0;
  handle = 0;
  private phase = 0;

  constructor(phys: Physics) {
    const motor = { speed: CRUISE };
    super(phys, rigging(() => motor.speed));
    this.motor = motor;
    this.setShut(true, undefined, false);
  }

  /** Until the lever is engaged people are free to look over the side and walk back out.
   * Don't engage while straddling either gate. A body there would prevent departure. */
  canSit(p: Vec): boolean {
    if (this.at === null || this.to !== null || this.aboard === null || !this.gateOpen[this.at]) return false;
    const here = this.cars[0].pose;
    return Math.abs(p.x - here.x) < .58 && Math.abs(p.z - here.z) < .405 && Math.abs(p.y - here.y) < .12;
  }

  get switchSide(): number {
    const k = this.s / this.track.length;
    return k < .28 || k > .72 ? 0 : this.to === 1 ? 1 : -1;
  }

  /** Hold to pump, release to coast. A skid at the switch costs time, never a lethal drop.
   * Pulling back applies the drag shoe. Even a held brake creeps safely to the landing. */
  work(dt: number, x: number, y: number): void {
    const ease = Math.min(1, 8 * dt), side = this.switchSide;
    this.lean += (x - this.lean) * ease;
    this.pump += (y - this.pump) * ease;
    this.phase += (1.4 + Math.max(0, this.pump) * 5.6) * dt;
    this.handle = this.pump > 0 ? this.pump * (.086 + .48 * Math.sin(this.phase)) : .51 * this.pump;
    const boost = side ? .82 * this.lean * side : 0;
    this.motor.speed = Math.max(.76, CRUISE + this.pump * 2.03 + boost);
  }

  release(): void {
    this.lean = this.pump = this.handle = this.phase = this.seated = 0;
    this.motor.speed = CRUISE;
  }
}
