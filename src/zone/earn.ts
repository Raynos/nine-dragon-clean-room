// One hero's earnings: what he is paid, and the levels it brings. Every hero is paid for himself, so two who beat
// the same camp each have the whole of it.
import { Rng } from '../core/rng';
import type { Person } from './parts/person';
import { errand, foePay, levelAt, MAX_LEVEL, mission, pocket, toNext, WORTH, type Pay, type Rank } from './pay';
import type { Quest } from './quest';

export type Earned = Pay & { levels: number };

export class Earner {
  private readonly rng: Rng;
  constructor(readonly person: Person, seed: number | string = 'earn') { this.rng = new Rng(seed); }
  /** 0 to 1, to the next level */
  get share(): number { return this.person.level === MAX_LEVEL ? 1 : this.person.xp / toNext(this.person.level); }
  /** all he ever earned */
  get total(): number { return levelAt(this.person.level) + this.person.xp + this.person.extra; }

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
  errand(kind: 'side' | 'job' | 'event'): Earned { return this.take(errand(kind, this.person.level)); }
  /** the end of a quest. For a main mission, with whatever its foes still had */
  over(q: Quest): Earned {
    if (q.kind !== 'main') return this.errand(q.kind);
    const { end, purse } = mission(q.level), had = this.person.purse;
    const p = { xp: end.xp + purse.xp - (had.xp[q.id] ?? 0), coins: end.coins + purse.coins - (had.coins[q.id] ?? 0) };
    delete had.xp[q.id]; delete had.coins[q.id];
    return this.take(p);
  }
}
