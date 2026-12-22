// A city, and the heroes in it. The city holds what everybody shares; a visit holds one hero, his own version of the
// streets, and his story. Nothing here is kept outside those objects, so there can be more than one hero.
import { story, type Book } from './book';
import { Clock, whereabouts, type Round } from './clock';
import { Earner } from './earn';
import type { Facts } from './goals';
import campsPart from './parts/camps';
import hourPart from './parts/hour';
import personPart from './parts/person';
import storyPart from './parts/story';
import timePart from './parts/time';
import wonPart, { type Won } from './parts/won';
import { Quests } from './quests';
import { CityFile, HeroFile, PARTS, type AnyPart, type Kept, type Shelf } from './saves';
import { Streets } from './street';

/** a camp fills again after this long, unless its own data says (s) */
export const CAMP_BACK = 10 * 60;
/** a rare taken is gone for the rest of that day and all of the next (s) */
export const RARE_BACK = 72 * 60;

export class City {
  readonly file: CityFile;
  readonly clock: Clock;
  constructor(shelf: Shelf | null, id = '1', parts: readonly AnyPart[] = PARTS) {
    this.file = new CityFile(shelf, id, parts);
    this.clock = new Clock(this.file.city.get(timePart));
  }
  private get camps() { return this.file.city.get(campsPart); }
  /** seconds until it is full again; 0: they are there */
  campBack(id: string, after = CAMP_BACK): number { return Math.max(0, (this.camps.beaten[id] ?? -Infinity) + after - this.clock.now); }
  beat(id: string): void { this.camps.beaten[id] = this.clock.now; }
  /** where a rare is now, if it is about and nobody has had it lately */
  rare(r: Round): string | null { return (this.camps.rares[r.id] ?? -Infinity) + RARE_BACK > this.clock.now ? null : whereabouts(r, this.clock); }
  takeRare(id: string): void { this.camps.rares[id] = this.clock.now; }
  tick(dt: number): void { this.clock.tick(dt); }
}

export class Visit {
  readonly file: HeroFile;
  readonly quests: Quests;
  readonly streets: Streets;
  readonly won: Won;
  readonly earner: Earner;
  constructor(readonly city: City, shelf: Shelf | null, slot = '1', parts: readonly AnyPart[] = PARTS, book: Book = story()) {
    this.file = new HeroFile(shelf, slot, parts);
    this.quests = new Quests(book, this.file.mine.get(storyPart));
    this.streets = new Streets(this.quests);
    this.won = this.file.mine.get(wonPart);
    this.earner = new Earner(this.file.hero.get(personPart), `${slot}/${city.clock.now}`);
    this.quests.onEvent((e) => { if (e.type === 'over' && e.how === 'done') this.earner.over(e.quest); });
  }
  /** the hour he sees: his mission's, or the city's */
  get hour(): number { return this.file.mine.get(hourPart).held ?? this.city.clock.hour(); }
  holdHour(hour: number | null): void { this.file.mine.get(hourPart).held = hour; }
  /** he had a hand in beating it: the city's camp is empty, and his own street is changed for good */
  beatCamp(id: string): void { this.city.beat(id); if (!this.won.camps.includes(id)) this.won.camps.push(id); }
  tick(f: Facts): void { this.earner.person.played += f.dt; this.quests.tick(f); this.streets.tick(f); }
  keep(): Kept { const mine = this.file.keep(), all = this.city.file.keep(); return mine === 'kept' ? all : mine; }
}
