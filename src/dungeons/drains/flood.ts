// The trick of the main drain: every so often somebody higher up lets the water go. It is heard and seen first, then it runs down the channel and takes along
// whoever stands in it, him or them. Whoever is on a walkway keeps dry. Rules only: look.ts draws it.
import type { Vec } from '../../core/hook';
import { DEEP, wet, Z } from './where';

/** s from one flood to the next, of it so long the warning before, and how long it stays high behind its front; m/s */
export const FLOOD = { /** (a gang is beaten in 12 to 16 s: so each fight has one in it) */ every: 16, warns: 3.2, high: 1.6, speed: 12, /** the first one comes before he has met anybody: he sees what it does */ first: 6 } as const;
/** m before and behind the front that it takes somebody along */
const REACH = 1.4;
/** what it does to him: a share of his health, and how fast he goes */
export const SWEEPS = { share: 0.08, knock: 9, foe: 8.5, lift: 3 } as const;

/** m over the channel's floor: the crest, a metre higher than the walkways, so that it is seen from afar; and behind it */
export const CREST = 1.6, FULL = 0.5;
export class Flood {
  /** s until the water is let go; below 0 it runs */
  private left: number = FLOOD.first;
  /** how high the water stands in the channel, 0 to 1 */ level = 0;
  /** where its front is; null: no water comes */
  get front(): number | null { if (this.left > 0) return null; const z = Z.sluice + this.left * FLOOD.speed; return z > Z.drain ? z : null; }
  /** 0 to 1 while it is heard coming */
  get warns(): number { return this.left > 0 && this.left < FLOOD.warns ? 1 - this.left / FLOOD.warns : 0; }
  /** a tick; true in the moment the water is let go */
  tick(dt: number): boolean {
    const was = this.left; this.left -= dt; const runs = (Z.sluice - Z.drain) / FLOOD.speed + FLOOD.high;
    this.level += ((this.left <= 0 && -this.left < runs ? 1 : 0) - this.level) * (1 - Math.exp(-dt * (this.left <= 0 && -this.left < runs ? 9 : 1.6)));
    if (-this.left >= runs) this.left = FLOOD.every - runs; return was > 0 && this.left <= 0;
  }
  /** does it take somebody along who stands there now? */
  takes(p: Vec): boolean { const z = this.front; return z !== null && wet(p) && Math.abs(p.z - z) < REACH; }
  /** the height of the water over the channel's floor at z (m), for the eye */
  over(z: number): number { const f = this.front; if (f === null) return this.level * (0 - DEEP) * 0.85; const d = z - f; /* (a steep face, a crest a step behind it, and then the drain runs full) */ return d < 0 ? 0.03 : d < 0.7 ? 0.03 + (CREST - 0.03) * Math.sin((d / 0.7) * Math.PI / 2) ** 1.6 : FULL + (CREST - FULL) * Math.exp(-(d - 0.7) / 1.1); }
}
