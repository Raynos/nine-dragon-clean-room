// One hero's earnings: what he is paid, and the levels it brings. Every hero is paid for himself, so two who beat
// the same camp each have the whole of it.
import { Rng } from '../core/rng';
import type { Person } from './parts/person';
import { errand, firstPart, foePay, levelAt, MAX_LEVEL, mission, pocket, toNext, WORTH, type Pay, type Rank } from './pay';
import type { Quest } from './quest';

export type Earned = Pay & { levels: number };

export class Earner {
  private readonly rng: Rng;
  constructor(readonly person: Person, seed: number | string = 'earn') { this.rng = new Rng(seed); }
  /** 0 to 1, to the next level */
  get share(): number { return this.person.level === MAX_LEVEL ? 1 : this.person.xp / toNext(this.person.level); }
  /** all he ever earned */
  get total(): number { return levelAt(this.person.level) + this.person.xp + this.person.extra; }

  /** He is in a mission of that level. Whoever opened it without the ones before it is lent what is missing, and in an earlier mission it is his no
   *  longer: what he earned himself stays. `played`: how many main missions he has truly played, for a save that does not say what was lent */
  lends(level: number, played: number): void {
    const s = this.person, lent = s.lent ?? { xp: Math.max(0, levelAt(s.level) - levelAt(Math.min(MAX_LEVEL, played + 2))), level: MAX_LEVEL };
    const own = Math.max(0, this.total - lent.xp), all = level >= lent.level ? Math.max(this.total, levelAt(level)) : Math.max(own, levelAt(level));
    s.lent = { xp: all - own, level: all > own ? level : 1 }; if (all === this.total) return;
    let to = 1; while (to < MAX_LEVEL && levelAt(to + 1) <= all) to++; s.level = to; const over = all - levelAt(to); s.xp = to === MAX_LEVEL ? 0 : over; s.extra = to === MAX_LEVEL ? over : 0;
  }
  /** The mission that lent him levels is finished: they are his for good, and no other one takes them back. False: he had none */
  keeps(): boolean { const { lent } = this.person, had = !!lent && lent.xp > 0; this.person.lent = { xp: 0, level: 1 }; return had; }
  take(p: Pay): Earned {
    const s = this.person, was = s.level;
    s.coins += p.coins; s.xp += p.xp;
    while (s.level < MAX_LEVEL && s.xp >= toNext(s.level)) s.xp -= toNext(s.level++);
    if (s.level === MAX_LEVEL) { s.extra += s.xp; s.xp = 0; }
    return { ...p, levels: s.level - was };
  }
  /** False: he cannot pay it */
  spend(coins: number): boolean { if (!(coins >= 0) || this.person.coins < coins) return false; this.person.coins -= coins; return true; }

  /** a foe of the street, a camp or a head */
  foe(rank: Rank, level: number): Earned { const p = foePay(rank, level, this.person.level); return this.take({ xp: p.xp, coins: pocket(p.coins, this.rng) }); }
  /** a foe that belongs to a main mission: out of its purse, while that lasts */
  missionFoe(q: Quest, rank: Rank = 'common'): Earned {
    const { purse } = mission(q.level), had = this.person.purse, plain = foePay('common', q.level, q.level), of = (k: 'xp' | 'coins'): number => {
      const each = q.foes ? purse[k] / q.foes : plain[k], left = purse[k] - (had[k][q.id] ?? 0), n = Math.min(left, Math.round(each * WORTH[rank]));
      had[k][q.id] = (had[k][q.id] ?? 0) + n;
      return n;
    };
    return this.take({ xp: of('xp'), coins: of('coins') });
  }
  /** something as long as a side story, a job or an event, that is no quest */
  errand(kind: 'side' | 'job' | 'event' | 'contract', /** as much as so many of them */ times = 1): Earned { const { xp, coins } = errand(kind, this.person.level); return this.take({ xp: xp * times, coins: coins * times }); }
  /** the first part of a side story, which then waits for a mission */
  part(): Earned { return this.take(firstPart(this.person.level)); }
  /** the end of a quest. For a main mission, with whatever its foes still had */
  over(q: Quest): Earned {
    if (q.kind !== 'main') return this.errand(q.kind);
    const { end, purse } = mission(q.level), had = this.person.purse, left = end.xp + purse.xp - (had.xp[q.id] ?? 0);
    // (levels it lent him are his from now on, and count as its pay: nobody rises two levels by one mission)
    const p = { xp: Math.max(Math.round(end.xp / 4), left - (this.person.lent?.xp ?? 0)), coins: end.coins + purse.coins - (had.coins[q.id] ?? 0) };
    delete had.xp[q.id]; delete had.coins[q.id];
    return this.take(p);
  }
}
