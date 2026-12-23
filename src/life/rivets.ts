// A row of rivets in a beam, and one of them is bad. He taps them one by one: a sound one rings, the bad one is dull, and it shivers and lets dust fall for
// whoever plays without sound. He marks it, it is changed, and another one is bad; so many times, against the clock. A sound one marked by mistake costs
// seconds. The rules only: what it looks like is rivets-look.ts, where it stands is a place's own data (`rounds` of its Ground), and it is played by
// src/zone/open/rounds.ts.
import type { Vec } from '../core/hook';

export type Medal = 'bronze' | 'silver' | 'gold';
export const MEDALS: readonly Medal[] = ['bronze', 'silver', 'gold'];
export interface RoundAt {
  id: string; name: string; word: string; /** where he begins and how he faces */ start: Vec; facing: number;
  /** the row: its first and its last rivet, and how many */ from: Vec; to: Vec; heads: number;
  /** how many bad ones there are, one after the other */ finds: number; /** at most so many seconds for each */ medals: Readonly<Record<Medal, number>>;
}
/** m: from so near he can tap one; s: what a wrong mark costs; s: so long after a tap the button marks that rivet */
export const REACH = 1.35, WRONG = 5, MARKS = 2.6;
export type Heard = 'rings' | 'dull';

export const headAt = ({ from, to, heads }: Pick<RoundAt, 'from' | 'to' | 'heads'>, i: number): Vec => { const k = heads > 1 ? i / (heads - 1) : 0; return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k }; };
export const medalOf = (r: Pick<RoundAt, 'medals'>, time: number | undefined): Medal | null => (time === undefined ? null : [...MEDALS].reverse().find((m) => time <= r.medals[m]) ?? null);

export class Rivets {
  /** s on the clock, wrong marks and all */ t = 0; found = 0; wrong = 0; /** the bad one now */ bad: number; /** the last one he tapped, and s since */ last: { i: number; heard: Heard; ago: number } | null = null;
  constructor(readonly at: RoundAt, /** 0 to 1 */ private readonly dice: () => number, begins = 0) { this.bad = this.next(begins); }
  /** another one, never within two of where he stands: he has to walk */
  private next(near: number): number { const { heads } = this.at, all = Array.from({ length: heads }, (_, i) => i).filter((i) => Math.abs(i - near) > 2); return all[Math.min(all.length - 1, Math.floor(this.dice() * all.length))] ?? heads - 1; }
  get over(): boolean { return this.found >= this.at.finds; }
  tick(dt: number): void { if (this.over) return; this.t += dt; if (this.last && (this.last.ago += dt) > MARKS) this.last = null; }
  /** which rivet is before him; null: none in reach */
  before(p: Vec): number | null { let best: number | null = null, near = REACH; for (let i = 0; i < this.at.heads; i++) { const h = headAt(this.at, i), d = Math.hypot(h.x - p.x, h.z - p.z); if (d < near && Math.abs(h.y - p.y) < 2) { near = d; best = i; } } return best; }
  /** the button now: tap that rivet, or mark the one he has just tapped */
  does(i: number): 'tap' | 'mark' { return this.last?.i === i ? 'mark' : 'tap'; }
  tap(i: number): Heard { const heard: Heard = i === this.bad ? 'dull' : 'rings'; this.last = { i, heard, ago: 0 }; return heard; }
  mark(i: number): boolean { this.last = null; if (i !== this.bad) { this.wrong++; this.t += WRONG; return false; } this.found++; if (!this.over) this.bad = this.next(i); return true; }
}
