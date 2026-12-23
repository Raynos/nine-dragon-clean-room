// Three cards each, one stake, and one raise that may be a lie. Whoever sits across has a habit when they lie, and
// sometimes the same habit when they do not. Watching pays better than luck.
import guesses from '../../story/guesses.json';
import type { Rng } from '../core/rng';
import type { House, No } from './house';

/** 0 to 51: the face is c % 13, where 12 is the ace; the suit is c / 13 */
export type Hand = readonly [number, number, number];
/** bigger beats smaller: three alike, a run in one suit, one suit, a run, a pair, a high card */
export function strength(h: Hand): number {
  const f = h.map((c) => c % 13).sort((a, b) => b - a), suit = h.every((c) => Math.floor(c / 13) === Math.floor(h[0] / 13));
  const low = f[0] === 12 && f[1] === 1 && f[2] === 0, run = low || (f[0] - f[1] === 1 && f[1] - f[2] === 1);
  const pair = f[0] === f[1] ? f[0] : f[1] === f[2] ? f[1] : -1, high = low ? 1 : f[0];
  const kind = f[0] === f[2] ? 5 : suit && run ? 4 : suit ? 3 : run ? 2 : pair >= 0 ? 1 : 0;
  if (kind === 1) return kind * 1e6 + pair * 169 + (f[0] === f[1] ? f[2] : f[0]);
  return kind * 1e6 + (run ? high : f[0] * 169 + f[1] * 13 + f[2]);
}
/** who sits across: how often they raise on nothing, how often the habit shows then, and how often it shows in truth */
export interface Rival { bluffs: number; shows: number; alsoTrue: number }
/** a hand worth a raise: a pair, or better */
const GOOD = 1e6;

export interface Dealt { mine: Hand; theirs: Hand; raise: boolean; /** the habit showed */ habit: boolean }
export function deal(rng: Rng, r: Rival): Dealt {
  const pack = rng.shuffle(Array.from({ length: 52 }, (_, i) => i)), mine = pack.slice(0, 3) as unknown as Hand, theirs = pack.slice(3, 6) as unknown as Hand;
  const good = strength(theirs) >= GOOD, raise = rng.next() < (good ? 0.9 : r.bluffs);
  return { mine, theirs, raise, habit: raise && rng.next() < (good ? r.alsoTrue : r.shows) };
}
/** the house keeps this part of what is won, in whole coins: nothing of a small win */
export const RAKE = guesses.house.rake;

export class CardTable {
  constructor(private readonly house: House, readonly rival: Rival) {}
  /** what is on the table, also after the page was closed and opened */
  get dealt(): Dealt | null { return this.house.night.hand ? deal(this.house.dice, this.rival) : null; }
  get stake(): number { return this.house.night.hand?.stake ?? 0; }
  sit(stake: number): No | null { return this.house.open(stake); }
  /** 'stay': he meets the raise with as much again, or just turns the cards when there was none. Coins won or lost */
  end(how: 'fold' | 'stay'): number {
    const d = this.dealt, s = this.stake;
    if (!d) return 0;
    if (how === 'fold') return this.house.close(-s);
    const at = d.raise ? 2 * s : s, a = strength(d.mine), b = strength(d.theirs);
    return this.house.close(a === b ? 0 : a > b ? at - Math.ceil(at * RAKE - 0.5) : -at);
  }
}
