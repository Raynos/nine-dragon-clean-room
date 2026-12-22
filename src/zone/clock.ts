// The city's own time. Everything that comes and goes by itself is worked out from it: the hour, who is where, when a
// camp fills again, which rare is out. Never from where one player stands. Others read it; nobody else keeps a clock.
import guesses from '../../story/guesses.json';
import { Rng } from '../core/rng';
import type { Time } from './parts/time';

/** one day of the city in seconds of play */
export const DAY = guesses.time.day;
/** the hour a new city begins at: dusk */
export const DAWN_OF_IT = guesses.time.firstHour;

export class Clock {
  constructor(private readonly save: Time) {}
  get now(): number { return this.save.t; }
  get seed(): number { return this.save.seed; }
  tick(dt: number): void { if (dt > 0) this.save.t += dt; }
  private days(t = this.now): number { return t / DAY + DAWN_OF_IT / 24; }
  /** 0 to 24 */
  hour(t = this.now): number { return (this.days(t) % 1) * 24; }
  /** the first is 0 */
  day(t = this.now): number { return Math.floor(this.days(t)); }
  /** seconds until it is next that hour */
  until(hour: number): number { return ((hour - this.hour() + 24) % 24) / 24 * DAY; }
  /** between two hours, over midnight too */
  between(from: number, to: number, hour = this.hour()): boolean { return from <= to ? hour >= from && hour < to : hour >= from || hour < to; }
}

/** somebody who comes round by the clock: a rare, a pedlar */
export interface Round {
  id: string;
  /** the hours of the day they are about */
  from: number; to: number;
  /** how many days in ten */
  days?: number;
  /** one of these, another each day */
  at: readonly string[];
}
/** Where they are now, if anywhere. The same for every hero in the city, and nothing of it is kept */
export function whereabouts(r: Round, clock: Clock): string | null {
  if (!clock.between(r.from, r.to)) return null;
  // (a round that runs over midnight belongs to the day it began)
  const day = clock.day() - (r.from > r.to && clock.hour() < r.to ? 1 : 0), dice = new Rng(`${clock.seed}/${r.id}/${day}`);
  dice.next();
  return dice.next() * 10 < (r.days ?? 10) ? dice.pick(r.at) : null;
}
