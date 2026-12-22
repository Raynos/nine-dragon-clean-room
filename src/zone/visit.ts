// A city, and the heroes in it. The city holds what everybody shares; a visit holds one hero, his own version of the
// streets, and his story. Nothing here is kept outside those objects, so there can be more than one hero.
import guesses from '../../story/guesses.json';
import { PARTS } from './all-parts';
import { story, type Book } from './book';
import { Clock, whereabouts, type Round } from './clock';
import { Earner } from './earn';
import { Counter, Looked } from './counter';
import type { Facts, World } from './goals';
import campsPart from './parts/camps';
import counterPart from './parts/counter';
import gearPart from './parts/gear';
import hourPart from './parts/hour';
import lookedPart from './parts/looked';
import personPart from './parts/person';
import spotPart, { type Spot } from './parts/spot';
import storyPart from './parts/story';
import timePart from './parts/time';
import wonPart, { type Won } from './parts/won';
import type { Vec } from '../core/hook';
import type { Gear } from '../game/items';
import { Quests } from './quests';
import { CityFile, HeroFile, type AnyPart, type Kept, type Shelf } from './saves';
import { Streets } from './street';

/** a camp fills again after this long, unless its own data says (s) */
export const CAMP_BACK = guesses.time.campBack;
/** a rare taken is gone for the rest of that day and all of the next (s) */
export const RARE_BACK = guesses.time.rareBack;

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
  beat(id: string): void { this.camps.beaten[id] = this.clock.now; delete this.camps.thinned[id]; }
  /** one of a camp is down, by his place in it, and stays down until somebody else has had time to come */
  thin(id: string, place: number, after = CAMP_BACK): void {
    const now = this.clock.now, was = this.camps.thinned[id], t = was && was.until > now ? was : { from: now, until: 0, down: [] };
    this.camps.thinned[id] = { from: t.from, until: now + after, down: t.down.includes(place) ? t.down : [...t.down, place] };
  }
  /** who of it is down now, and how long until it is full (s) */
  thinned(id: string): { down: readonly number[]; back: number } {
    const t = this.camps.thinned[id], back = t ? t.until - this.clock.now : 0;
    return back > 0 ? { down: t.down, back } : { down: [], back: 0 };
  }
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
  readonly gear: Gear;
  readonly spot: Spot;
  /** Kang's, once he has it */
  readonly counter: Counter;
  /** what he has looked at for a full second, by name */
  readonly looked: Looked;
  constructor(readonly city: City, shelf: Shelf | null, slot = '1', parts: readonly AnyPart[] = PARTS, book: Book = story()) {
    this.file = new HeroFile(shelf, slot, parts);
    this.quests = new Quests(book, this.file.mine.get(storyPart));
    this.streets = new Streets(this.quests);
    this.won = this.file.mine.get(wonPart);
    this.gear = this.file.hero.get(gearPart);
    this.spot = this.file.hero.get(spotPart);
    this.counter = new Counter(this.file.mine.get(counterPart));
    this.looked = new Looked(this.file.mine.get(lookedPart));
    this.earner = new Earner(this.file.hero.get(personPart), `${slot}/${city.clock.now}`);
    this.quests.onEvent((e) => { if (e.type === 'step_done' && typeof e.step.goal.foes === 'string') delete this.won.fallen[e.step.goal.foes]; });
    this.quests.onEvent((e) => { if (e.type === 'over' && e.how === 'done' && !e.quest.stands) this.earner.over(e.quest); });
    this.quests.onEvent((e) => { if (e.type === 'step_done') for (const c of e.step.counts ?? []) if (this.quests.holds(c.when)) this.counter.move(c); });
  }
  /** the hour he sees: his mission's, or the city's */
  get hour(): number { return this.file.mine.get(hourPart).held ?? this.city.clock.hour(); }
  holdHour(hour: number | null): void { this.file.mine.get(hourPart).held = hour; }
  /** he had a hand in beating it: the city's camp is empty, and his own street is changed for good */
  beatCamp(id: string): void { this.city.beat(id); if (!this.won.camps.includes(id)) this.won.camps.push(id); }
  /** calm ground, or a calm moment on something that moves. In a fight it is not told, so he comes back to where he stood before it */
  stands(on: string | null, at: Vec, shape: string, ride: Spot['ride'] = null): void { Object.assign(this.spot, { on, at: { ...at }, shape, ride }); }
  /** one of the foes a quest sent is down, and stays down */
  fell(foes: string, place: number): void { const f = (this.won.fallen[foes] ??= []); if (!f.includes(place)) f.push(place); }
  /** `w`: what the place he is in says. What he counted and looked at, his own save says */
  tick(w: World): void {
    const f: Facts = { dt: w.dt, level: w.level, calm: w.calm, near: (p, r, dy) => w.near(p, r, dy), beaten: (x) => w.beaten(x), aboard: (x) => w.aboard(x), count: (line) => this.counter.of(line), looked: (at) => this.looked.has(at) };
    this.earner.person.played += f.dt; this.quests.tick(f); this.streets.tick(f);
  }
  keep(): Kept { const mine = this.file.keep(), all = this.city.file.keep(); return mine === 'kept' ? all : mine; }
}
