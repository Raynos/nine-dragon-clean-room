// Water comes in on the boots. The next few prints under cover give it
// back, more on porous boards and earth. A landing throws a wider crown.
import type { Footfall } from '../../audio/body-sounds';
import type { Vec } from '../../core/hook';

/** Return the stationary floor at this height, undefined over an edge or on a ride. */
export type Support = (x: number, y: number, z: number) => number | undefined;
export interface Impression {
  pos: Vec; age: number; life: number; side: number; sin: number; cos: number;
  water: number; splash: number; spread: number; seed: number; speed: number;
}
export const MEMORY = 40;
export const front = (age: number): number => .061 + age * (.91 - .31 * age);
export const airborne = (age: number, launch: number): number => Math.max(0, age * (launch - 4.905 * age));
export function waveStrength(m: Impression, age: number): number {
  if (age < 0 || age >= .64) return 0;
  return m.splash * Math.max(0, Math.min(1, (m.spread - front(age)) / .12)) * (1 - age / .66);
}

export class DryingSteps {
  readonly marks: Impression[] = [];
  private readonly soles = { L: 0, R: 0 };
  private last?: Vec;
  private serial = 0;

  constructor(private readonly floor: Support) {}

  take(e: Footfall): Impression | undefined {
    const { pos, wet, surface, side } = e;
    if (this.last && Math.hypot(pos.x - this.last.x, pos.z - this.last.z, pos.y - this.last.y) > 5) {
      this.soles.L = this.soles.R = 0;
    }
    this.last = pos;
    const water = wet ? 1 : this.soles[side];
    if (water < .07) return;
    const smooth = surface === 'metal' || surface === 'tile';
    this.soles[side] = wet ? .84 : water * (smooth ? .67 : surface === 'dirt' ? .23 : .52);
    if (e.landing) this.soles[side === 'L' ? 'R' : 'L'] = this.soles[side];

    // The foot solver reports the ball, a little ahead of the sole centre.
    const foot = side === 'L' ? -1 : 1, angle = e.facing + foot * .065;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const x = pos.x - sin * .058, z = pos.z - cos * .058, y = pos.y;
    const level = (dx: number, dz: number): boolean => Math.abs((this.floor(x + dx, y, z + dz) ?? Infinity) - y) < .038;
    if (!level(0, 0) || !level(sin * .142, cos * .142) || !level(-sin * .142, -cos * .142) ||
        !level(cos * .058, -sin * .058) || !level(-cos * .058, sin * .058)) return;
    // Stop a ripple on its own tread. Only wet contacts need the larger probes.
    let spread = 0;
    if (wet) for (const r of [.23, .48]) {
      if (!level(r, 0) || !level(-r, 0) || !level(0, r) || !level(0, -r)) break;
      spread = r;
    }
    const splash = wet ? Math.min(1, e.strength * (e.landing ? 1.3 : .84)) : 0;
    const mark: Impression = {
      pos: { x, y, z }, age: 0, life: wet ? 4.2 : 10 + 13 * water, side: foot, sin, cos,
      water, splash, spread, seed: (this.serial++ * .61803398875) % 1, speed: e.speed,
    };
    if (this.marks.length === MEMORY) this.marks.shift();
    this.marks.push(mark);
    return mark;
  }

  advance(dt: number): void {
    if (dt <= 0) return;
    const dries = Math.exp(-dt / 6);
    this.soles.L *= dries; this.soles.R *= dries;
    let n = 0;
    for (const m of this.marks) if ((m.age += dt) < m.life) this.marks[n++] = m;
    this.marks.length = n;
  }
}
