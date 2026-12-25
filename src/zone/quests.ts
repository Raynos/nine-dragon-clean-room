// The quest engine: which quests are open, which step each is at, and what was chosen. It is told facts once a tick
// and answers with events. It never touches the world, the screen or a save file, and it knows no quest by name.
import type { Book } from './book';
import type { Facts } from './goals';
import { optionsOf, type Quest, type Step } from './quest';
import { holds, type Known, type When } from './when';

/** one hero's story: part of "my version of the city" */
export interface StorySave {
  /** quests begun: the step each is at */
  on: Record<string, string>;
  /** in the order they ended */
  over: { id: string; how: 'done' | 'late' }[];
  /** steps done, for each quest, in order. A step left out is not here */
  past: Record<string, string[]>;
  /** "quest.choice": option. Talks keep theirs here too, under the same kind of name (src/talk/data.ts) */
  chose: Record<string, string>;
  flags: string[];
  carry: string[];
  /** the one on the screen */
  tracked: string | null;
  /** the side story he had chosen before another one began on his way */
  before?: string;
  /** The side story he chose himself, in the log or on the map. After that one the arrow may go on to the next */
  his?: string;
  /** the one the arrow went on to by itself; how many are over in this row; and those he turned away from when it led him there */
  led?: string; row?: number; aside?: string[];
}
/** so many side stories in a row, and it is the main quest's turn again */
export const ROW = 3;
export const newStory = (): StorySave => ({ on: {}, over: [], past: {}, chose: {}, flags: [], carry: [], tracked: null });

export type QuestEvent =
  | { type: 'begun'; quest: Quest }
  | { type: 'step'; quest: Quest; step: Step }
  | { type: 'step_done'; quest: Quest; step: Step }
  | { type: 'chosen'; quest: Quest; step: Step; option: string }
  | { type: 'over'; quest: Quest; how: 'done' | 'late' };

/** a hero this near keeps an undecided story, and an old street, as they are (m) */
export const AWAY = 45;

export class Quests implements Known {
  private ears: ((e: QuestEvent) => void)[] = [];
  private readonly memo = new Map<string, { t: number }>();
  private hero = 1;

  constructor(readonly book: Book, readonly save: StorySave = newStory()) {}
  /** gives back what signs off again: the quests live as long as the page, and whoever listens may not */
  onEvent(f: (e: QuestEvent) => void): () => void { this.ears.push(f); return () => { const i = this.ears.indexOf(f); if (i >= 0) this.ears.splice(i, 1); }; }
  private emit(e: QuestEvent): void { for (const f of [...this.ears]) f(e); }

  // ---------------------------------------------------------------- what is known
  private how(id: string): string | null { return this.save.over.find((o) => o.id === id)?.how ?? null; }
  done(id: string): boolean { return this.how(id) === 'done'; }
  on(id: string): boolean { return id in this.save.on && !!this.book.get(id); }
  past(id: string, step: string): boolean { return !!this.save.past[id]?.includes(step); }
  chose(id: string, choice: string): string | null { return this.save.chose[`${id}.${choice}`] ?? null; }
  late(id: string): boolean {
    const q = this.book.get(id);
    return this.how(id) === 'late' || (!!q && !this.on(id) && !this.done(id) && this.tooLate(q));
  }
  level(): number { return this.hero; }
  /** (his level, also before the first tick) */
  rises(level: number): void { this.hero = level; }
  flag(name: string): boolean { return this.save.flags.includes(name); }
  raise(name: string): void { if (!this.flag(name)) this.save.flags.push(name); }
  holds(w: When | undefined): boolean { return holds(w, this); }

  private tooLate(q: Quest): boolean { return !!q.until && q.until !== 'never' && this.holds(q.until); }
  /** no choice lies ahead: from here it plays to its end, however late */
  private decided(q: Quest): boolean {
    const here = q.steps.findIndex((s) => s.id === this.save.on[q.id]);
    return q.steps.slice(here).every((s) => s.goal.do !== 'choose' || !this.holds(s.only));
  }

  /** Missions that aren't played in the one city yet. Nobody can finish one there, so no side story may wait for it: it opens at its level instead. (Whoever makes the page says which) */
  elsewhere: (id: string) => boolean = () => false;
  private readonly begins: Known = {
    done: (id) => this.done(id) || this.grown(id), on: (id) => this.on(id) || this.grown(id), past: (id, step) => this.past(id, step) || this.grown(id),
    chose: (id, choice) => this.chose(id, choice), late: (id) => this.late(id), level: () => this.hero, flag: (name) => this.flag(name),
  };
  /** What waits for a mission waits only once that one is in the city (a head: story/crews.json, `after`) */
  behind(id: string): boolean { return this.done(id) || this.elsewhere(id); }
  private grown(id: string): boolean { return this.elsewhere(id) && this.hero >= (this.book.get(id)?.level ?? 1); }

  /** May he go on with that step now? What it waits for counts as when a story begins: a mission that is not in the city yet, by its level */
  ready(s: Step): boolean { return (!s.unbuilt || this.whole) && holds(s.waits, this.begins); }
  /** also the steps that nobody has built: for a test that plays the bare data to its end */ whole = false;

  /** A beat of a mission is played right now (stories/beats.ts). (Whoever makes the page says so) */
  beat: () => boolean = () => false;
  /** A mission is played on its ground: not from the moment it is that one's turn, which comes by itself, but from his first beat of it to its end */
  rests(q: Quest): boolean { return !!q.yields?.some((id) => this.on(id) && (!!this.save.past[id]?.length || this.beat())); }

  /** may it begin now? */
  open(q: Quest): boolean { return !this.on(q.id) && !this.how(q.id) && holds(q.opens, q.kind === 'main' ? this : this.begins) && !this.rests(q) && !this.tooLate(q); }
  /** the ones that wait to be found */
  offers(): Quest[] { return this.book.quests.filter((q) => q.kind !== 'main' && this.open(q)); }
  step(id: string): Step | null { return this.book.get(id)?.steps.find((s) => s.id === this.save.on[id]) ?? null; }
  /** begun, and not waiting for a later stage or for the end of a mission */
  live(): { quest: Quest; step: Step }[] {
    return Object.keys(this.save.on).flatMap((id) => { const quest = this.book.get(id), step = this.step(id); return quest && step && !quest.stands && this.ready(step) && !this.rests(quest) ? [{ quest, step }] : []; });
  }
  /** what the screen shows: the one picked, else the main line */
  tracked(): { quest: Quest; step: Step } | null {
    const live = this.live();
    return live.find((l) => l.quest.id === this.save.tracked) ?? live.find((l) => l.quest.kind === 'main') ?? live[0] ?? null;
  }
  /** the goals that stand over the whole story, for the top of the list */
  standing(): { quest: Quest; step: Step }[] {
    return Object.keys(this.save.on).flatMap((id) => { const quest = this.book.get(id), step = this.step(id); return quest?.stands && step ? [{ quest, step }] : []; });
  }
  /** What the screen says to do: the goals that stand over the story, and the one he follows. Never the same words twice, and
   *  nothing for a step that shows none */
  says(): { standing: string[]; now: string | null } {
    const now = this.tracked()?.step.text || null;
    return { standing: this.standing().map((l) => l.step.text).filter((x) => x !== now), now };
  }
  /** He chooses it himself. What the arrow had led him to, and he doesn't want, it leads him to no more */
  track(id: string | null): void {
    const { save } = this, { led } = save; if (led && led !== id && save.tracked === led) save.aside = [...(save.aside ?? []).filter((x) => x !== led), led]; if (id && save.aside?.includes(id)) save.aside = save.aside.filter((x) => x !== id);
    this.sets(id); delete save.led; delete save.row; if (id && this.book.get(id)?.kind === 'side') save.his = id; else delete save.his;
  }
  private sets(id: string | null): void { this.save.tracked = id; delete this.save.before; }
  /** The nearest side story he can go on with, but not this one: whoever knows where they all lie says so (open/later.ts) */ near: ((not: string) => string | null) | null = null;
  /** a side story has just begun: he follows it now, and what he had chosen waits. (On the way to The Long Hour another one began at a railing; when that was over the arrow led to the main quest) */
  turns(id: string): void { const { save } = this, was = save.tracked; if (was === id) return; this.sets(id); if (was && this.book.get(was)?.kind === 'side') save.before = was; }
  /** That one is over, or waits for a mission: back to what he had chosen, if there is still something to do. If he had chosen this one himself, on to the nearest other one, and after ROW of them back to
   *  the main quest. (After each the arrow led to the cable car, though the next one was 6 m from him) */
  returns(id: string): void {
    const { save } = this, { before } = save; if (save.tracked !== id) return; const q = before && before !== id ? this.book.get(before) : null; if (q && !this.done(q.id) && !this.late(q.id) && (save.on[q.id] ? this.ready(this.step(q.id)!) : this.open(q))) return this.sets(q.id);
    const row = (save.row ?? 0) + 1, next = save.his === id && row < ROW ? this.near?.(id) ?? null : null; this.sets(next); if (next) { save.his = save.led = next; save.row = row; } else { delete save.his; delete save.led; delete save.row; }
  }

  // ---------------------------------------------------------------- moving on
  start(id: string): boolean {
    const q = this.book.get(id);
    if (!q || !this.open(q)) return false;
    this.save.past[id] = [];
    this.emit({ type: 'begun', quest: q });
    this.reach(q, 0);
    return true;
  }
  /** the first step from the nth that is not left out; none: it is over */
  private reach(q: Quest, n: number): void {
    const next = q.steps.slice(n).find((s) => this.holds(s.only));
    this.memo.delete(q.id);
    if (!next) return this.end(q, 'done');
    this.save.on[q.id] = next.id;
    this.emit({ type: 'step', quest: q, step: next });
  }
  private end(q: Quest, how: 'done' | 'late'): void {
    delete this.save.on[q.id];
    this.save.over.push({ id: q.id, how });
    this.returns(q.id);
    // (nothing of a story that came to nothing stays in his hands)
    if (how === 'late') this.save.carry = this.save.carry.filter((x) => !q.steps.some((s) => s.gives === x));
    this.emit({ type: 'over', quest: q, how });
  }
  private finish(q: Quest, s: Step): void {
    const { save } = this;
    (save.past[q.id] ??= []).push(s.id);
    for (const f of s.flags ?? []) this.raise(f);
    if (s.gives && !save.carry.includes(s.gives)) save.carry.push(s.gives);
    if (s.takes) save.carry = save.carry.filter((x) => x !== s.takes);
    this.emit({ type: 'step_done', quest: q, step: s });
    this.reach(q, q.steps.indexOf(s) + 1);
  }
  private now(id: string, step: string): { quest: Quest; step: Step } | null { return this.live().find((l) => l.quest.id === id && l.step.id === step) ?? null; }

  /** the game says that step was done: a talk heard, a thing used, a scene over. False: it was not that step's turn */
  did(id: string, step: string): boolean {
    const l = this.now(id, step);
    if (!l || l.step.goal.do === 'choose' || this.book.goals.get(l.step.goal.do)?.holds) return false;
    this.finish(l.quest, l.step);
    return true;
  }
  /** A mission's beat is over that led him to where this step wants him. The city itself sees nobody arrive while something is played (goals/go.ts); so the beat says it. The same with whom he
   *  had to beat in it, what he had to count, and what carried him (stories/ticks.ts) */
  came(id: string, step: string): boolean {
    const l = this.now(id, step); if (!l || !['go', 'beat', 'count', 'ride', 'look', 'stay'].includes(l.step.goal.do)) return this.did(id, step);
    this.finish(l.quest, l.step); return true;
  }
  /** a choice is made once, and kept for good */
  choose(id: string, step: string, option: string): boolean {
    const l = this.now(id, step);
    if (!l || !optionsOf(l.step).some((o) => o.id === option)) return false;
    this.save.chose[`${id}.${step}`] = option;
    this.emit({ type: 'chosen', quest: l.quest, step: l.step, option });
    this.finish(l.quest, l.step);
    return true;
  }
  /** What was chosen in a talk. It is kept, and where a quest was waiting for that very choice, it moves on */
  heard(chosen: Readonly<Record<string, string>>): void {
    for (const [name, option] of Object.entries(chosen)) {
      const l = this.live().find((x) => x.step.goal.do === 'choose' && `${x.quest.id}.${x.step.id}` === name);
      if (l) this.choose(l.quest.id, l.step.id, option); else this.save.chose[name] = option;
    }
  }
  /** The play decided something: once, and for good. False: no such thing, or it was decided before */
  mark(id: string, name: string, option: string): boolean {
    const key = `${id}.${name}`;
    if (key in this.save.chose || !this.book.get(id)?.marks?.some((m) => m.id === name && m.options.includes(option))) return false;
    this.save.chose[key] = option;
    return true;
  }
  /** once a tick: the main line begins by itself, what is plainly true is done, and what is too late closes */
  tick(f: Facts): void {
    this.hero = f.level;
    for (const q of this.book.quests) if (q.kind === 'main' && this.open(q)) this.start(q.id);
    for (const { quest, step } of this.standing()) if (this.holds(quest.stands)) this.finish(quest, step);
    for (const { quest, step } of this.live()) {
      const memo = this.memo.get(quest.id) ?? { t: 0 };
      this.memo.set(quest.id, memo);
      if (this.book.goals.get(step.goal.do)?.holds?.(step.goal, f, memo)) this.finish(quest, step);
    }
    // not while he stands in it: a stage that has begun waits for him to go. (And never while it rests before a part that isn't built: that is not his doing)
    for (const id of Object.keys(this.save.on)) {
      const q = this.book.get(id);
      if (q && this.tooLate(q) && !this.decided(q) && (this.whole || !this.step(id)?.unbuilt) && !f.near(q.place, AWAY, AWAY)) this.end(q, 'late');
    }
  }
}

type Bag = Record<string, unknown>;
const bag = (x: unknown): Bag => (x && typeof x === 'object' && !Array.isArray(x) ? x as Bag : {});
const strings = (x: unknown): string[] => [...new Set(Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : [])];

/** What was kept, as far as it can be true. A quest that has gone from the book is kept untouched: its file may come
 *  back. A step that has gone puts the hero at the first one after what he has done. */
export function readStory(raw: unknown, book: Book): StorySave {
  const o = bag(raw), out = newStory();
  for (const x of Array.isArray(o.over) ? o.over.map(bag) : []) {
    if (typeof x.id === 'string' && (x.how === 'done' || x.how === 'late') && !out.over.some((y) => y.id === x.id)) out.over.push({ id: x.id, how: x.how });
  }
  for (const [id, steps] of Object.entries(bag(o.past))) out.past[id] = strings(steps);
  for (const [key, option] of Object.entries(bag(o.chose))) if (typeof option === 'string') out.chose[key] = option;
  out.flags = strings(o.flags);
  out.carry = strings(o.carry);
  out.tracked = typeof o.tracked === 'string' ? o.tracked : null; if (typeof o.before === 'string') out.before = o.before;
  if (typeof o.his === 'string') out.his = o.his; if (typeof o.led === 'string') out.led = o.led; if (typeof o.row === 'number' && o.row > 0) out.row = Math.floor(o.row); if (Array.isArray(o.aside)) out.aside = strings(o.aside);
  for (const [id, step] of Object.entries(bag(o.on))) {
    if (typeof step !== 'string' || out.over.some((y) => y.id === id)) continue;
    const q = book.get(id);
    if (!q || q.steps.some((s) => s.id === step)) { out.on[id] = step; continue; }
    const last = Math.max(-1, ...(out.past[id] ?? []).map((p) => q.steps.findIndex((s) => s.id === p)));
    const next = q.steps.slice(last + 1).find((s) => holds(s.only, new Quests(book, out)));
    if (next) out.on[id] = next.id; else out.over.push({ id, how: 'done' });
  }
  return out;
}
