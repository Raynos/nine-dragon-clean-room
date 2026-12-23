// Post to be sorted against the clock: nine boxes, on each a drawing, and letters with the same drawings that lie there any way up. Which box has which
// drawing is new each time, so it is his eyes that count, not his memory of the last time. A letter in the wrong box comes back and costs seconds. The rules
// only: src/zone/open/sorting.ts plays it, sorting-look.ts draws it, sorting-window.ts has its keys, and where the boxes hang is a place's own data.
import type { Vec } from '../core/hook';
import type { BaseId } from '../game/items';
import type { Clock } from '../zone/clock';
import type { Earner } from '../zone/earn';
import type { Races } from '../zone/parts/races';
import { IDLE, type DashEnd, type Medal } from './dash';
import { settles } from './lamps';

/** what is drawn on them. A kite and a fish, a sun and a flower, a boat and an umbrella on its head: who only glances takes one for the other */
export const MARKS = ['sun', 'flower', 'fish', 'kite', 'boat', 'umbrella', 'moon', 'cat', 'house'] as const;
export type MarkName = (typeof MARKS)[number];
export interface SortingAt {
  id: string; name: string; word: string; /** where he stands and how he faces */ start: Vec; facing: number;
  /** the middle of the middle box, on its front, and which way the boxes look (rad, as three.js turns things) */ wall: Vec; turn: number; /** m from one box to the next, across and up */ step: readonly [across: number, up: number];
  /** m from the middle box down to where the next letter leans */ rest: number; /** how many */ letters: number; /** at most so many seconds for each */ medals: Readonly<Record<Medal, number>>; /** falls before his feet at the first gold */ prize: BaseId;
}
/** s: what a wrong box costs, and how long he may look before the clock begins */
export const WRONG = 3, READY = 1.6;
export interface Letter { mark: MarkName; /** how far it lies turned (rad) */ turn: number }

function mixed<T>(all: readonly T[], dice: () => number): T[] { const out = [...all]; for (let i = out.length - 1; i > 0; i--) { const k = Math.min(i, Math.floor(dice() * (i + 1))); [out[i], out[k]] = [out[k]!, out[i]!]; } return out; }
/** The heap: each drawing as often as any other, never the same twice running, and every third letter on its head */
export function heap(n: number, dice: () => number): Letter[] {
  const all: MarkName[] = []; while (all.length < n) { const round = mixed(MARKS, dice); if (round[0] === all.at(-1)) round.push(round.shift()!); all.push(...round); }
  return all.slice(0, n).map((mark, i) => ({ mark, turn: (dice() - 0.5) * 0.7 + (i % 3 === 2 ? Math.PI : 0) }));
}

export class Sorting {
  t = 0; wrong = 0; left = false; over: DashEnd | null = null; /** the drawing on each box, row by row from the upper left */ readonly boxes: readonly MarkName[]; readonly heap: readonly Letter[]; readonly splits: number[] = [];
  /** as the clock at the top of the picture wants it (dash-clock.ts) */ readonly data: { readonly medals: SortingAt['medals']; readonly gates: { readonly length: number } }; private looks = READY; private readonly had: readonly number[];
  constructor(readonly at: SortingAt, private readonly saved: Races, private readonly earner: Earner, private readonly clock: Clock, dice: () => number) { this.boxes = mixed(MARKS, dice); this.heap = heap(at.letters, dice); this.data = { medals: at.medals, gates: this.heap }; this.had = saved.splits[at.id] ?? []; }
  get next(): number { return this.splits.length; }
  get going(): boolean { return this.looks <= 0; }
  /** the letter whose turn it is; null: there is none left */ get letter(): Letter | null { return this.heap[this.next] ?? null; }
  /** s behind his best when that one had as many away, below nought ahead of it */
  get behind(): number | null { const n = this.next - 1, was = this.had[n]; return n < 0 || was === undefined ? null : this.splits[n]! - was; }
  tick(dt: number): void {
    if (this.over || this.left) return; if (this.looks > 0) { this.looks -= dt; if (this.looks > 0) return; dt = -this.looks; }
    this.t += dt; if (this.t - (this.splits.at(-1) ?? 0) > IDLE) this.left = true;
  }
  /** The letter goes into that box. Whoever is quick enough to know one while he may still look begins the clock with it. Null: nothing to put there */
  put(box: number): 'right' | 'wrong' | null {
    const { letter, at } = this, on = this.boxes[box]; if (!letter || !on || this.over || this.left) return null; this.looks = 0;
    if (on !== letter.mark) { this.wrong++; this.t += WRONG; return 'wrong'; }
    this.splits.push(this.t); if (!this.letter) this.over = settles(at, this.t, this.splits, this.saved, this.earner, this.clock.day()); return 'right';
  }
}
