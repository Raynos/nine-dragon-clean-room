// Water comes in on the boots. The next few prints under cover give it
// back, more on porous boards and earth. A landing throws a wider crown.
import type { Footfall } from '../../audio/body-sounds';
import type { Vec } from '../../core/hook';

/** Return the stationary floor at this height, undefined over an edge or on a ride. */
export type Support = (x: number, y: number, z: number) => number | undefined;
export interface Impression {
  pos: Vec; age: number; life: number; side: number; sin: number; cos: number;
  /** Rise per metre along and across the boot. */
  rise: number; lean: number;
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
    const x = pos.x - sin * .058, z = pos.z - cos * .058;
    const y = this.floor(x, pos.y, z);
    if (y === undefined || Math.abs(y - pos.y) > .038) return;
    // Fit the plane through the same five probes that check for edges.
    // Each opposing pair must also meet at the centre, or it's a step.
    const toe = this.floor(x + sin * .142, y, z + cos * .142), heel = this.floor(x - sin * .142, y, z - cos * .142);
    const right = this.floor(x + cos * .058, y, z - sin * .058), left = this.floor(x - cos * .058, y, z + sin * .058);
    if (toe === undefined || heel === undefined || right === undefined || left === undefined ||
        Math.abs((toe + heel) / 2 - y) > .012 || Math.abs((left + right) / 2 - y) > .012) return;
    const rise = (toe - heel) / .284, lean = (right - left) / .116;
    const slope = rise * rise + lean * lean;
    if (slope > .45 ** 2) return;
    // Only standing water sustains ripples. Stop them on their own tread.
    let spread = 0;
    const level = (dx: number, dz: number): boolean => Math.abs((this.floor(x + dx, y, z + dz) ?? Infinity) - y) < .038;
    if (wet && slope < .03 ** 2) for (const r of [.23, .48]) {
      if (!level(r, 0) || !level(-r, 0) || !level(0, r) || !level(0, -r)) break;
      spread = r;
    }
    const splash = wet ? Math.min(1, e.strength * (e.landing ? 1.3 : .84)) : 0;
    const mark: Impression = {
      pos: { x, y, z }, age: 0, life: wet ? 4.2 : 10 + 13 * water, side: foot, sin, cos, rise, lean,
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
