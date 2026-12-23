// Lamps that are out, and he lights them all against the clock, in any order he likes: the shortest way round them is the game. Three medals and his best
// time, kept beside the races'. The rules only: src/zone/open/lamps.ts plays it, lamps-look.ts draws it, and where the lamps hang is a place's own data.
import type { Vec } from '../core/hook';
import type { BaseId } from '../game/items';
import type { Clock } from '../zone/clock';
import type { Earner } from '../zone/earn';
import type { Races } from '../zone/parts/races';
import guesses from '../../story/guesses.json';
import { IDLE, MEDALS, medalOf, type DashEnd, type Medal } from './dash';

/** a lamp on a post: where the post stands, and which way its arm goes (rad) */
export interface LampAt { id: string; at: Vec; arm: number }
export interface LampsAt { id: string; name: string; word: string; start: Vec; facing: number; lamps: readonly LampAt[]; /** at most so many seconds for each */ medals: Readonly<Record<Medal, number>>; /** falls before his feet at the first gold */ prize: BaseId }

/** he lights one when he is so near its post, and not from a floor above or below it (m) */ export const NEAR = 1.7, LEVEL = 1.5;
/** so far from the start he has moved off (m) */ const OFF = 0.6, PRIZE = guesses.coins.race;

/** What a game against the clock leaves behind: his best and its splits, each medal's pay, once */
export function settles(o: { id: string; medals: LampsAt['medals'] }, time: number, splits: readonly number[], saved: Races, earner: Earner, day: number): DashEnd {
  const was = saved.best[o.id] ?? null, medal = [...MEDALS].reverse().find((m) => time <= o.medals[m]) ?? null, best = was === null || time < was, key = (m: Medal): string => `${o.id}.${m}`; let xp = 0, coins = 0;
  if (best) { saved.best[o.id] = time; saved.splits[o.id] = [...splits]; }
  const fresh = medal ? MEDALS.slice(0, MEDALS.indexOf(medal) + 1).filter((m) => saved.paid[key(m)] === undefined) : [];
  for (const m of fresh) { const p = earner.errand('job'); xp += p.xp; coins += p.coins; saved.paid[key(m)] = day; }
  // (a medal pays once; after that a drink's worth, once a day)
  if (medal && !fresh.length && saved.paid[o.id] !== day) coins = earner.take({ xp: 0, coins: PRIZE[0]! + PRIZE[1]! * earner.person.level }).coins; if (medal) saved.paid[o.id] = day;
  return { time, medal, was, best, fresh, xp, coins };
}

export class Lighting {
  t = 0; going = false; left = false; over: DashEnd | null = null; readonly lit = new Set<number>(); readonly splits: number[] = [];
  /** as the clock at the top of the picture wants it (dash-clock.ts) */ readonly data: { readonly medals: LampsAt['medals']; readonly gates: { readonly length: number } }; private readonly had: readonly number[];
  constructor(readonly at: LampsAt, private readonly saved: Races, private readonly earner: Earner, private readonly clock: Clock) { this.data = { medals: at.medals, gates: at.lamps }; this.had = saved.splits[at.id] ?? []; }
  get next(): number { return this.lit.size; }
  /** s behind his best when that one had as many alight, below nought ahead of it */
  get behind(): number | null { const n = this.splits.length - 1, was = this.had[n]; return n < 0 || was === undefined ? null : this.splits[n]! - was; }
  /** the lamp he has just lit, or null */
  tick(dt: number, feet: Vec): number | null {
    if (this.over || this.left) return null; const { at, lit } = this;
    if (!this.going) { if (Math.hypot(feet.x - at.start.x, feet.y - at.start.y, feet.z - at.start.z) < OFF) return null; this.going = true; }
    this.t += dt; const n = at.lamps.findIndex((l, i) => !lit.has(i) && Math.abs(feet.y - l.at.y) < LEVEL && Math.hypot(feet.x - l.at.x, feet.z - l.at.z) < NEAR);
    if (n < 0) { if (this.t - (this.splits.at(-1) ?? 0) > IDLE) this.left = true; return null; }
    lit.add(n); this.splits.push(this.t); if (lit.size === at.lamps.length) this.over = settles(at, this.t, this.splits, this.saved, this.earner, this.clock.day()); return n;
  }
}
export { medalOf };
