// A race against the clock over real roofs: gates in order, three medals, and his best time kept. Losing costs nothing, and the clock begins only
// when he moves off. The other kind, against somebody who runs beside him, is race.ts.
import guesses from '../../story/guesses.json';
import type { Vec } from '../core/hook';
import type { Clock } from '../zone/clock';
import type { Earner } from '../zone/earn';
import type { Races } from '../zone/parts/races';

/** a hoop he goes through, or a mark he comes to: its middle, how near counts (m), and the way through it (rad; he runs towards sin, cos) */
export interface Gate { at: Vec; r: number; yaw: number; /** he flies through it: once he is past it he can't turn round, so a miss costs time and the race goes on */ flown?: true; /** its hoop's radius where the way is narrow (m); left out: as wide as all others. Only what one sees: what counts is `r` */ wide?: number }
export const MEDALS = ['bronze', 'silver', 'gold'] as const;
export type Medal = typeof MEDALS[number];
export interface DashData { id: string; name: string; start: Vec; facing: number; gates: readonly Gate[]; /** at most so many seconds for each */ medals: Readonly<Record<Medal, number>> }
export interface DashEnd { time: number; medal: Medal | null; /** his best before this one, or null */ was: number | null; best: boolean; /** medals he had never had before */ fresh: readonly Medal[]; xp: number; coins: number }

/** so far from the start he has moved off (m) */
const OFF = 0.6;
/** a hoop he flew past costs this (s), and so far behind it he has missed it (m) */
export const MISS = 3; const PAST = 2.5;
/** so long without a hoop (s), and he does something else: it is over by itself */
export const IDLE = 30;
const PRIZE = guesses.coins.race;
/** (his middle, not his feet) */
const MIDDLE = 0.95;
export const medalOf = (d: Pick<DashData, 'medals'>, time: number | undefined): Medal | null => (time === undefined ? null : [...MEDALS].reverse().find((m) => time <= d.medals[m]) ?? null);
/** the next medal up from this time, and how fast it is; null: he has gold */
export const nextOf = (d: Pick<DashData, 'medals'>, time: number | undefined): { medal: Medal; time: number } | null => { const m = MEDALS.find((x) => time === undefined || time > d.medals[x]); return m ? { medal: m, time: d.medals[m] } : null; };

export class Dash {
  t = 0; next = 0; missed = 0; over: DashEnd | null = null; going = false; /** he has done something else for too long: no time */ left = false;
  /** when he came to each gate (s) */ readonly splits: number[] = []; private readonly had: readonly number[];
  constructor(readonly data: DashData, private readonly saved: Races, private readonly earner: Earner, private readonly clock: Clock) { this.had = saved.splits[data.id] ?? []; }
  /** s behind his own best at the last gate, below nought ahead of it; null: there is no best yet */
  get behind(): number | null { const n = this.splits.length - 1, was = this.had[n]; return n < 0 || was === undefined ? null : this.splits[n]! - was; }
  get gate(): Gate | null { return this.data.gates[this.next] ?? null; }
  /** 'gate': he has just come to one; 'miss': he has just flown past one */
  tick(dt: number, feet: Vec): 'gate' | 'miss' | null {
    if (this.over || this.left) return null; const { data } = this;
    if (!this.going) { if (Math.hypot(feet.x - data.start.x, feet.y - data.start.y, feet.z - data.start.z) < OFF) return null; this.going = true; }
    this.t += dt; const g = this.gate!;
    const x = feet.x - g.at.x, z = feet.z - g.at.z, is = Math.hypot(x, feet.y + MIDDLE - g.at.y, z) <= g.r, missed = !is && !!g.flown && x * Math.sin(g.yaw) + z * Math.cos(g.yaw) > PAST;
    if (!is && !missed) { if (this.t - (this.splits.at(-1) ?? 0) > IDLE) this.left = true; return null; }
    if (missed) { this.t += MISS; this.missed++; }
    this.splits.push(this.t); this.next++; if (this.next === data.gates.length) this.ends(); return missed ? 'miss' : 'gate';
  }
  private ends(): void {
    const { data, saved, earner, t } = this, was = saved.best[data.id] ?? null, medal = medalOf(data, t), best = was === null || t < was, key = (m: Medal): string => `${data.id}.${m}`;
    if (best) { saved.best[data.id] = t; saved.splits[data.id] = [...this.splits]; }
    const fresh = medal ? MEDALS.slice(0, MEDALS.indexOf(medal) + 1).filter((m) => saved.paid[key(m)] === undefined) : [], day = this.clock.day(); let xp = 0, coins = 0;
    // each medal pays once, like a short job; after that a drink's worth, once a day
    for (const m of fresh) { const p = earner.errand('job'); xp += p.xp; coins += p.coins; saved.paid[key(m)] = day; }
    if (medal && !fresh.length && saved.paid[data.id] !== day) coins = earner.take({ xp: 0, coins: PRIZE[0]! + PRIZE[1]! * earner.person.level }).coins;
    if (medal) saved.paid[data.id] = day;
    this.over = { time: t, medal, was, best, fresh, xp, coins };
  }
}
