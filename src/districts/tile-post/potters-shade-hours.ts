import type { Vec } from '../../core/hook';
import type { Visit } from '../../zone/visit';

// This stall faces the dry passage. Its roof points a different way.
export const potter = { x: -2.98, y: 64.20, z: -142.90 };
export const TURN = -13.54, yaw = TURN * Math.PI / 180;
const co = Math.cos(yaw), si = Math.sin(yaw);
export const here = (x: number, y: number, z: number): Vec => ({
  x: potter.x + x * co + z * si, y: potter.y + y, z: potter.z + z * co - x * si,
});
export const plate = { x: 0, z: 2.02, half: .67, deep: .432 };
export const pivot = here(0, 1.562, 1.027);
export const afterHours = (hour: number) => hour < 7 || hour >= 19;

// The tile-post shops are over 30 m away. Their "beside" offers would
// never run here. Keep only the visit's clock, with no city tick or
// position subscription. The loaded picture alone owns the levers.
const hours = new WeakMap<object, () => number>();
export const hourAt = (hero: object) => hours.get(hero)?.();
export function attend(hero: object, visit: Pick<Visit, 'hour'>) {
  const read = () => visit.hour;
  hours.set(hero, read);
  return () => { if (hours.get(hero) === read) hours.delete(hero); };
}

function onPlate(p: Vec, slack: number): boolean {
  const x = p.x - potter.x, z = p.z - potter.z;
  return Math.abs(p.y - potter.y) < .09 &&
    Math.abs(x * co - z * si - plate.x) <= plate.half + slack &&
    Math.abs(x * si + z * co - plate.z) <= plate.deep + slack;
}

export class Balance {
  angle = -.27;
  drop = 0;
  shut = 0;
  private speed = 0;
  private hold = 0;
  private pressed = false;
  private ready = false;

  reset(closed = false): void {
    this.drop = this.hold = this.speed = 0;
    this.shut = +closed;
    this.angle = closed ? 0 : -.27;
    this.pressed = this.ready = false;
  }

  // A quick crossing gives a full stroke. A foot hovering at the
  // border can't keep sounding it. Shut the slot behind the night bolt.
  step(dt: number, p: Vec, standing: boolean, hour: number): boolean {
    const closed = afterHours(hour);
    const on = !closed && standing && onPlate(p, this.pressed ? .06 : 0);
    const strike = this.ready && on && !this.pressed && this.hold === 0;
    if (!this.ready) {
      this.shut = +closed;
      if (closed) this.angle = 0;
    }
    this.ready = true;
    this.pressed = on;
    this.hold = closed ? 0 : on ? .63 : Math.max(0, this.hold - dt);
    this.shut += Math.sign(+closed - this.shut) * Math.min(Math.abs(+closed - this.shut), dt * 2);
    const plate = +on * .008;
    if (this.drop !== plate)
      this.drop = Math.abs(plate - this.drop) < .000001 ? plate : plate + (this.drop - plate) * Math.exp(-26 * dt);
    const rest = closed ? 0 : this.hold ? .30 : -.27;
    if (Math.abs(this.angle - rest) < .00001 && Math.abs(this.speed) < .0001) {
      this.angle = rest;
      this.speed = 0;
      return strike;
    }
    // Split a delayed frame to keep the damped return on the same arc.
    for (let left = Math.min(dt, .25); left > 0; left -= 1 / 60) {
      const t = Math.min(left, 1 / 60);
      this.speed += (230 * (rest - this.angle) - 16 * this.speed) * t;
      this.angle += this.speed * t;
    }
    return strike;
  }
}
