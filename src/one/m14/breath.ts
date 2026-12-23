// The man on the table (missions/m11-m15.md, M14): he sleeps on the breath of the White Wards (src/kit/breath.ts), and half woken he breathes faster. It gives
// Doctor Lin's fight its beat and nothing else: it pushes nobody, hurts nobody and counts nothing down. Whoever draws it goes by `swell`, so that it is
// read without sound: the bellows and the sheet over his chest.
import { clamp, lerp } from '../../core/rng';
import { Breath, EVERY } from '../../kit/breath';
import { M } from '../../metrics';

export const SLEEP = {
  /** half awake he breathes so much faster. Never more than that, whatever is done near him */ woken: 1.32,
  /** nothing done near him for so long (s), and he sinks again, at so much a second */ rests: 1.6, sinks: 0.1,
} as const;

export class Sleeper extends Breath {
  /** 0 deep asleep, 1 half awake */ woken = 0; /** breaths since it began */ n = 0; /** true for the one tick of the click */ clicks = false; private quiet = 0;
  constructor(/** so much longer is every breath, for somebody who has lost to her */ private readonly waits = 1) { super(); this.pace = 1 / waits; }
  /** how long this breath is (s) */ get lasts(): number { return EVERY / this.pace; }
  get out(): boolean { return this.t < EVERY / 2; }
  /** something was done near him */
  stirs(much: number): void { this.woken = clamp(this.woken + much, 0, 1); this.quiet = 0; }
  goes(): void {
    if ((this.quiet += M.tick) > SLEEP.rests) this.woken = Math.max(0, this.woken - SLEEP.sinks * M.tick);
    this.pace = lerp(1, SLEEP.woken, this.woken) / this.waits; this.clicks = this.tick(M.tick); if (this.clicks) this.n++;
  }
}
