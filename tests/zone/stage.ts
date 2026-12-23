// A plain test ground for quests: places are names, and the hero is at one of them or nowhere. `walk` plays a story
// through every one of its endings, whatever the story is.
import { Book } from '../../src/zone/book';
import type { Facts } from '../../src/zone/goals';
import type { Goal, Quest } from '../../src/zone/quest';
import { optionsOf } from '../../src/zone/quest';
import { newStory, Quests, type StorySave } from '../../src/zone/quests';
import { Streets } from '../../src/zone/street';
import type { When } from '../../src/zone/when';

export class Stage {
  at = 'nowhere'; level = 1; calm = true; beaten = new Set<string>(); riding = ''; counts: Record<string, number> = {}; looked = new Set<string>();
  readonly quests: Quests;
  readonly streets: Streets;
  constructor(readonly book: Book, save: StorySave = newStory()) { this.quests = new Quests(book, save); /* (it plays what is written, built or not) */ this.quests.whole = true; this.streets = new Streets(this.quests); }
  facts(dt = 1): Facts {
    return { dt, level: this.level, calm: this.calm, near: (p) => p === this.at, beaten: (f) => this.beaten.has(f), aboard: (r) => r === this.riding, count: (l) => this.counts[l] ?? null, looked: (a) => this.looked.has(a) };
  }
  tick(n = 1): void { for (let i = 0; i < n; i++) { this.quests.tick(this.facts()); this.streets.tick(this.facts()); } }
  /** does whatever that step asks */
  act(q: Quest, g: Goal, step: string, option?: string): void {
    this.at = (g.at as string | undefined) ?? q.place;
    if (g.do === 'choose') this.quests.choose(q.id, step, option!);
    else if (g.do === 'beat') this.beaten.add(g.foes as string);
    else if (g.do === 'ride') this.riding = g.on as string;
    else if (g.do === 'count') this.counts[g.line as string] = g.to as number;
    else if (g.do === 'look') this.looked.add(g.at as string);
    else this.quests.did(q.id, step);
    this.tick(g.do === 'stay' ? Math.ceil(g.secs as number) : 1);
  }
  /** everything the story shows, once he has gone */
  street(): Record<string, readonly string[]> { this.at = 'nowhere'; this.tick(); return Object.fromEntries(this.streets.places().map((p) => [p, this.streets.at(p)])); }
}

/** makes a condition true in a save, for a story that opens in the middle of the game */
export function grant(s: StorySave, w: When | undefined): number {
  if (!w || 'not' in w || 'late' in w) return 1;
  if ('all' in w) return Math.max(...w.all.map((x) => grant(s, x)));
  if ('any' in w) return grant(s, w.any[0]);
  if ('level' in w) return w.level;
  if ('done' in w) s.over.push({ id: w.done, how: 'done' });
  else if ('on' in w) s.on[w.on] = '?';
  else if ('past' in w) (s.past[w.past[0]] ??= []).push(w.past[1]);
  else if ('chose' in w) s.chose[`${w.chose[0]}.${w.chose[1]}`] = w.chose[2];
  else s.flags.push(w.flag);
  return 1;
}

export interface Ending { chose: string[]; steps: string[]; stage: Stage }
/** plays it from the start once for every way through its choices */
export function endings(book: Book, q: Quest): Ending[] {
  const out: Ending[] = [], routes: string[][] = [[]];
  for (let r = 0; r < routes.length; r++) {
    const save = newStory(), stage = new Stage(book, save);
    stage.level = Math.max(q.level, grant(save, q.opens));
    stage.tick();
    if (!stage.quests.on(q.id) && !stage.quests.start(q.id)) throw new Error(`${q.id} does not open`);
    const steps: string[] = [], route = [...routes[r]];
    for (let guard = 0; stage.quests.on(q.id); guard++) {
      const s = stage.quests.step(q.id)!;
      if (guard > q.steps.length) throw new Error(`${q.id} is stuck at "${s.id}"`);
      grant(save, s.waits);
      steps.push(s.id);
      let pick: string | undefined;
      if (s.goal.do === 'choose') {
        const all = optionsOf(s).map((o) => o.id), so = steps.filter((x) => q.steps.find((y) => y.id === x)!.goal.do === 'choose').length - 1;
        if (route[so] === undefined) { for (const o of all.slice(1)) routes.push([...route.slice(0, so), o]); route[so] = all[0]; }
        pick = route[so];
      }
      stage.act(q, s.goal, s.id, pick);
    }
    out.push({ chose: route, steps, stage });
  }
  return out;
}
