// A machine has stopped, and somebody has to breathe for whoever lies there: he presses the bag by hand, on the click of the street (src/kit/breath.ts). Too
// early or too late counts, but not for much; a click he lets pass is a breath that was missing, and three missing ones in a row end it. The better he
// keeps the beat, the higher the medal. The rules only: it is played by src/zone/open/breaths.ts, where it stands is a place's own data.
import { EVERY } from '../kit/breath';
import type { Vec } from '../core/hook';

export interface BreathAt { id: string; name: string; word: string; /** where he stands and how he faces */ start: Vec; facing: number; /** so many breaths */ of: number }
/** s off the click: so near it is a good breath, so near it is one at all */ export const GOOD = 0.24, WIDE = 0.55;
/** clicks he may miss, one after the other */ export const MISSES = 3;
/** the share of good breaths a medal asks for */ export const SHARES = { bronze: 0.33, silver: 0.58, gold: 0.83 } as const;
export type Medal = keyof typeof SHARES;
export type Press = 'good' | 'early' | 'late' | 'again';

export class Breaths {
  /** s since it began; clicks are at EVERY, twice EVERY and so on: the first one he only hears */ t = 0; good = 0; given = 0; missed = 0; /** in a row, just now */ row = 0; /** the click he has pressed for already */ private had = 0; /** the next one that is judged when it is over */ private due = 2;
  /** `since`: s since the last click he heard, so that he and the street have the same ones */
  constructor(readonly of: number, since = 0) { this.t = since; }
  /** a click is due now: how far off it, below 0 before it */
  private off(): { n: number; off: number } { const n = Math.max(1, Math.round(this.t / EVERY)); return { n, off: this.t - n * EVERY }; }
  /** true once for each click he let pass */
  tick(dt: number): boolean {
    if (this.over) return false; this.t += dt; if (this.t <= this.due * EVERY + WIDE) return false;
    const passed = this.had < this.due; this.due++; if (passed) { this.missed++; this.row++; } return passed;
  }
  /** The bag, now. Null: not near any click, and nothing comes of it */
  press(): Press | null {
    if (this.over) return null; const { n, off } = this.off(); if (n < 2 || Math.abs(off) > WIDE) return null; if (this.had >= n) return 'again';
    this.had = n; this.given++; this.row = 0; if (Math.abs(off) <= GOOD) { this.good++; return 'good'; } return off < 0 ? 'early' : 'late';
  }
  /** 0 to 1: how near the next click is that he may press on, for whoever plays without sound; 1 on it */
  get near(): number { return (this.t % EVERY) / EVERY; }
  get lost(): boolean { return this.row >= MISSES; }
  get over(): boolean { return this.lost || this.given + this.missed >= this.of; }
  get share(): number { return this.good / this.of; }
  get medal(): Medal | null { return this.lost ? null : (['gold', 'silver', 'bronze'] as const).find((m) => this.share >= SHARES[m]) ?? null; }
}
