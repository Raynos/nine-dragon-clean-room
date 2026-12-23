// A gambling house. A bad night costs a fifth of the coins he came with (with a very small purse: two) and nothing else: the house takes no gear and
// no things of a story, because a stake is a number of coins and there is no other kind. Then it sends him home, and
// tomorrow he may come again. It also stops when he has won twice that much.
//
// What is dealt hangs on the night and the round, which are kept. So closing the page never deals another card.
import guesses from '../../story/guesses.json';
import { Rng } from '../core/rng';
import type { Clock } from '../zone/clock';
import type { Earner } from '../zone/earn';
import type { Night } from '../zone/parts/night';

/** the part of his purse that one night may cost */
export const NIGHT = guesses.house.night;
/** and how many times that he may win */
const WON = guesses.house.won;
export const LEAST = guesses.house.least;
export type No = 'short' | 'lost enough' | 'won enough' | 'too much' | 'a hand is open';

/** a game with one throw: found by folder, in games/ */
export interface Game<Throw = unknown> {
  id: string;
  picks: readonly string[];
  throw(rng: Rng): Throw;
  /** coins back for each coin staked, over the stake itself; -1 when it is lost */
  pays(pick: string, t: Throw): number;
  /** the most that pick can pay */
  best(pick: string): number;
}
const files = import.meta.glob<Game>('./games/*.ts', { eager: true, import: 'default' });
export const GAMES: ReadonlyMap<string, Game> = new Map(Object.values(files).map((g) => [g.id, g]));

export class House {
  constructor(readonly night: Night, private readonly earner: Earner, private readonly clock: Clock) {}
  /** a new night when the city's day has changed. (A hand that is open is played out first) */
  private tonight(): Night {
    const n = this.night, day = this.clock.day();
    if (n.day !== day && !n.hand) Object.assign(n, { day, came: this.earner.person.coins, net: 0 });
    return n;
  }
  /** (however little he has: the smallest hand of cards can be played, which costs the least stake twice) */
  private get limit(): number { return Math.max(2 * LEAST, Math.floor(this.night.came * NIGHT)); }
  /** what he can still lose tonight */
  get left(): number { return Math.max(0, Math.min(this.earner.person.coins, this.limit + this.tonight().net)); }
  /** the most he may stake now on something that can cost `times` the stake and pay `best` */
  most(best = 1, times = 1): number {
    const n = this.tonight();
    return Math.max(0, Math.floor(Math.min((this.limit + n.net) / times, (this.limit * WON - n.net) / best, this.earner.person.coins / times)));
  }
  /** why he may not play, or null. `times`, `best`: what the least stake can cost and win here, as in `most`. Null means that he can bet */
  no(times = 1, best = 1): No | null {
    const n = this.tonight(), costs = LEAST * times;
    if (n.hand) return 'a hand is open';
    if (this.limit * WON - n.net < LEAST * best) return 'won enough';
    if (this.limit + n.net < costs) return 'lost enough';
    return this.earner.person.coins < costs ? 'short' : null;
  }
  private rng(): Rng { const r = new Rng(`${this.night.dice}/${this.night.dealt}`); r.next(); return r; }
  private settle(net: number): number {
    // (a whole number, and never more than he may lose)
    this.night.net += net;
    if (net < 0) this.earner.spend(-net); else this.earner.take({ xp: 0, coins: net });
    this.night.dealt++;
    return net;
  }

  /** he may look at what is dealt next: once a night, and only while he can still bet on it */
  get looks(): boolean { return !this.no() && this.night.looked !== this.clock.day(); }
  look<T>(game: Game<T>): T | null { if (!this.looks) return null; this.night.looked = this.clock.day(); return game.throw(this.rng()); }

  /** one throw, staked and settled at once */
  bet<T>(game: Game<T>, pick: string, stake: number): { thrown: T; net: number } | No {
    const no = this.no();
    if (no) return no;
    if (!game.picks.includes(pick) || !Number.isInteger(stake) || stake < LEAST || stake > this.most(game.best(pick))) return 'too much';
    const thrown = game.throw(this.rng()), pays = game.pays(pick, thrown);
    return { thrown, net: this.settle(pays < 0 ? -stake : Math.floor(stake * pays)) };
  }

  // ---------------------------------------------------------------- a hand of cards (cards.ts)
  /** the cards that are out, the same however often it is asked */
  get dice(): Rng { return this.rng(); }
  open(stake: number): No | null {
    const no = this.no(2, 2);
    if (no) return no;
    if (!Number.isInteger(stake) || stake < LEAST || stake > this.most(2, 2)) return 'too much';
    this.night.hand = { stake, raised: false };
    return null;
  }
  close(net: number): number {
    const h = this.night.hand;
    if (!h) return 0;
    this.night.hand = null;
    return this.settle(Math.max(-2 * h.stake, Math.min(2 * h.stake, Math.trunc(net))));
  }
}
