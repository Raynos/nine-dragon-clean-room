// The hen of The Well that doesn't care to go up in her basket. Whoever comes near sends her down the street a few metres; after some of that she sits down, out of breath, and lets herself be
// picked up. Left alone she gets her breath back. Here is where she is, and nothing of how she looks (hen.ts): the contract (zone.ts) points at `AT`, which goes with her.
import type { Vec } from '../../core/hook';
import { on, toCity } from './where';

const at = (deg: number, r: number): Vec => toCity(...on(deg, r, 0.03));
/** the street's free lane, from the noodle shop to the winch house */
const LANE: readonly Vec[] = Array.from({ length: 9 }, (_, i) => at(-8 - i * 4.1, 36.4));
const LEGS = LANE.slice(1).map((b, i) => Math.hypot(b.x - LANE[i]!.x, b.z - LANE[i]!.z)); /** m: the whole lane */ export const LONG = LEGS.reduce((a, b) => a + b, 0);
/** her basket hangs over the rail here, and here he stands to put her in */
export const BASKET = { deg: -15.6, r: 32.2, low: 1.75, high: 6.4, pace: .8 } as const, GIVE: Vec = toCity(...on(BASKET.deg, 34.1, .05));
/** m: nearer than this and she goes; how far she goes in one, and m/s; how often before she has no breath left; s without anybody near until she has it again */
export const SHY = 2.7, DART = 6.2, FAST = 6.4, BREATH = 4, RESTS = 9; const FROM = LONG * .78, WALKS = .5;

/** a point of the lane, `s` metres along it, and which way it runs there */
export function lane(s: number): { x: number; z: number; to: number } {
  let left = Math.min(LONG, Math.max(0, s)), i = 0; while (i < LEGS.length - 1 && left > LEGS[i]!) left -= LEGS[i++]!; const a = LANE[i]!, b = LANE[i + 1]!, k = left / LEGS[i]!; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, to: Math.atan2(b.x - a.x, b.z - a.z) };
}
export type Is = 'basket' | 'loose' | 'held';
export class Hen {
  /** where she is: one and the same object for as long as the page is open */ readonly at: Vec = { ...at(-39, 36.4) };
  is: Is = 'basket'; /** m along the lane, m aside of it, the way she looks (rad), and whether she runs, or sits out of breath */ s = FROM; facing = 0; runs = false; breath = BREATH;
  /** how high the hook of her basket is over the street */ hook: number = BASKET.high; private aside = 0; private goal = FROM; private calm = 0; private t = 0;
  /** how far her contract is: 0 she is to be caught, 1 he has her, 2 she is in the basket */
  readonly tells = (have: number): void => { const is: Is = have === 0 ? 'loose' : have === 1 ? 'held' : 'basket'; if (is === this.is) return; this.is = is; if (is === 'loose') { this.s = this.goal = FROM; this.breath = BREATH; this.runs = false; } this.lies(); };
  get tired(): boolean { return this.is === 'loose' && this.breath <= 0 && !this.runs; }
  tick(dt: number, him: Vec): void {
    this.t += dt; const to = this.is === 'basket' ? BASKET.high : BASKET.low, step = BASKET.pace * dt; this.hook += Math.max(-step * 2, Math.min(step, to - this.hook));
    if (this.is === 'loose') this.roams(dt, him); this.lies(him);
  }
  private roams(dt: number, him: Vec): void {
    const far = Math.abs(him.y - this.at.y) > 2.5 ? 99 : Math.hypot(him.x - this.at.x, him.z - this.at.z);
    if (this.runs) { const d = this.goal - this.s, m = FAST * dt; if (Math.abs(d) <= m) { this.s = this.goal; this.runs = false; } else { this.s += Math.sign(d) * m; this.facing = lane(this.s).to + (d < 0 ? Math.PI : 0); } return; }
    this.calm = far > SHY * 2 ? this.calm + dt : 0; if (this.calm > RESTS) this.breath = BREATH;
    if (far < SHY && this.breath > 0) {
      // (away from him; and where the lane ends, past him on the other side of it)
      const l = lane(this.s), ahead = (him.x - this.at.x) * Math.sin(l.to) + (him.z - this.at.z) * Math.cos(l.to); let way = ahead > 0 ? -1 : 1; if (this.s + way * DART * .6 < 0 || this.s + way * DART * .6 > LONG) way = -way;
      this.goal = Math.min(LONG, Math.max(0, this.s + way * DART)); this.aside = this.breath % 2 ? .75 : -.75; this.runs = true; this.breath--; return;
    }
    // alone she goes a few steps, and scratches
    if (this.breath > 0) { const w = Math.sin(this.t * .37); if (Math.abs(w) > .55 && this.s > 1 && this.s < LONG - 1) { this.s += Math.sign(w) * WALKS * dt; this.goal = this.s; this.facing = lane(this.s).to + (w < 0 ? Math.PI : 0); } }
  }
  private lies(him?: Vec): void {
    if (this.is === 'held') { if (him) { this.at.x = him.x; this.at.y = him.y; this.at.z = him.z; } return; }
    if (this.is === 'basket') { const p = toCity(...on(BASKET.deg, BASKET.r, this.hook - .45)); this.at.x = p.x; this.at.y = p.y; this.at.z = p.z; return; }
    const l = lane(this.s); this.at.x = l.x + Math.cos(l.to) * this.aside; this.at.y = LANE[0]!.y; this.at.z = l.z - Math.sin(l.to) * this.aside;
  }
}
export const HEN = new Hen();
