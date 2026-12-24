// The trick of the main drain: every so often somebody higher up lets the water go. It is heard and seen first, then it runs down the channel and takes along
// whoever stands in it, him or them. Whoever is on a walkway keeps dry. Rules only: look.ts draws it.
import type { Vec } from '../../core/hook';
import { DEEP, MAIN, wetIn, type Lane } from './where';

/** s from one flood to the next, of it so long the warning before, and how long it stays high behind its front; m/s */
export const FLOOD = { /** (a gang is beaten in 12 to 16 s: so each fight has one in it) */ every: 16, warns: 3.2, high: 1.6, speed: 12, /** the first one comes before he has met anybody: he sees what it does */ first: 6 } as const;
/** m before and behind the front that it takes somebody along */
const REACH = 1.4;
/** what it does to him: a share of his health, and how fast he goes */
export const SWEEPS = { share: 0.08, knock: 9, foe: 8.5, lift: 3 } as const;

/** m over the channel's floor: the crest, a metre higher than the walkways, so that it is seen from afar; and behind it */
export const CREST = MAIN.crest, FULL = 0.5;
/** the overflow lets it go more often: from niche to niche; the chief's comes only when he pulls the wheel, and then soon */
export const PACE = { main: FLOOD, flow: { ...FLOOD, every: 9, warns: 2.6, high: 1, first: 4 }, hall: { ...FLOOD, every: Infinity, warns: 2.4, high: 1.2, first: Infinity } } as const;
export class Flood {
  /** s until the water is let go; below 0 it runs */
  private left: number;
  constructor(readonly lane: Lane = MAIN, private readonly pace: { every: number; warns: number; high: number; speed: number; first: number } = FLOOD) { this.left = pace.first; }
  /** somebody pulls the wheel: it comes after its warning. No use while it runs already */
  goes(): boolean { if (this.left <= this.pace.warns) return false; this.left = this.pace.warns; return true; }
  /** how high the water stands in the channel, 0 to 1 */ level = 0;
  /** where its front is; null: no water comes */
  get front(): number | null { if (this.left > 0) return null; const z = this.lane.to + this.left * this.pace.speed; return z > this.lane.from ? z : null; }
  /** 0 to 1 while it is heard coming */
  get warns(): number { return this.left > 0 && this.left < this.pace.warns ? 1 - this.left / this.pace.warns : 0; }
  /** a tick; true in the moment the water is let go */
  tick(dt: number): boolean {
    const was = this.left; this.left -= dt; const runs = (this.lane.to - this.lane.from) / this.pace.speed + this.pace.high;
    this.level += ((this.left <= 0 && -this.left < runs ? 1 : 0) - this.level) * (1 - Math.exp(-dt * (this.left <= 0 && -this.left < runs ? 9 : 1.6)));
    if (-this.left >= runs) this.left = this.pace.every - runs; return was > 0 && this.left <= 0;
  }
  /** does it take somebody along who stands there now? */
  takes(p: Vec): boolean { const z = this.front; return z !== null && wetIn(this.lane, p) && Math.abs(p.z - z) < REACH; }
  /** the height of the water over the channel's floor at z (m), for the eye */
  over(z: number): number { const f = this.front; if (f === null) return this.level * (0 - DEEP) * 0.85; const d = z - f; /* (a steep face, a crest a step behind it, and then the drain runs full) */ return d < 0 ? 0.03 : d < 0.7 ? 0.03 + (this.lane.crest - 0.03) * Math.sin((d / 0.7) * Math.PI / 2) ** 1.6 : FULL + (this.lane.crest - FULL) * Math.exp(-(d - 0.7) / 1.1); }
}
