// Every quest there is, found by folder, and what is wrong with it. A quest with a mistake is refused with reasons:
// nothing is repaired in silence, because a story that cannot end is only found out by a player.
import { GOALS, type GoalKinds } from './goals';
import { optionsOf, type Quest, type Step } from './quest';
import { parts, type When } from './when';
import planned from '../../story/planned.json';

const files = import.meta.glob<Quest>('../../story/quests/*.json', { eager: true, import: 'default' });

export class Book {
  private readonly byId: Map<string, Quest>;
  /** `soon`: quests others may already wait for, though their file is not written. Nothing about them ever holds */
  constructor(readonly quests: readonly Quest[], readonly soon: readonly string[] = [], readonly goals: GoalKinds = GOALS) {
    this.byId = new Map(quests.map((q) => [q.id, q]));
  }
  get(id: string): Quest | undefined { return this.byId.get(id); }
}
const sorted = Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1));
/** the game's own */
export const story = (): Book => new Book(sorted.map(([, q]) => q), Object.keys(planned));
/** [name of the file, quest], for the test that a file is named after its quest */
export const storyFiles = (): [string, Quest][] => sorted.map(([path, q]) => [path.split('/').pop()!.replace('.json', ''), q]);

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** what is wrong, in plain words. An empty list: it may be played */
export function faults(book: Book): string[] {
  const out: string[] = [], seen = new Set<string>();
  for (const q of book.quests) {
    const bad = (why: string): void => { out.push(`${q.id}: ${why}`); };
    if (!ID.test(q.id)) bad('the id is small letters, numbers and dashes');
    if (seen.has(q.id)) bad('two quests have this id');
    seen.add(q.id);
    if (!['main', 'side', 'job'].includes(q.kind)) bad(`"${q.kind}" is no kind of quest`);
    if (!Number.isInteger(q.level) || q.level < 1 || q.level > 20) bad('the level is 1 to 20');
    if (!q.name || !q.place) bad('it needs a name and a place');
    if (!q.steps?.length) { bad('it has no steps'); continue; }

    const at = new Map<string, number>();
    q.steps.forEach((s, n) => { if (!ID.test(s.id ?? '')) bad(`step ${n + 1} needs an id`); if (at.has(s.id)) bad(`two steps are called "${s.id}"`); at.set(s.id, n); });
    /** `before`: the step it is asked at. It cannot wait for something that comes later */
    const ask = (w: When | undefined, where: string, before = Infinity): void => {
      if (!w) return;
      for (const p of parts(w, (why) => bad(`${where}: ${why}`))) {
        if ('level' in p || 'flag' in p) continue;
        const id = 'done' in p ? p.done : 'on' in p ? p.on : 'late' in p ? p.late : 'past' in p ? p.past[0] : p.chose[0];
        const other = book.get(id);
        if (!other) { if (!book.soon.includes(id)) bad(`${where}: there is no quest "${id}"`); continue; }
        if (!('past' in p) && !('chose' in p)) continue;
        const name = 'past' in p ? p.past[1] : p.chose[1], n = other.steps.findIndex((s) => s.id === name);
        if (n < 0) { bad(`${where}: "${id}" has no step "${name}"`); continue; }
        if ('chose' in p && !optionsOf(other.steps[n]).some((o) => o.id === p.chose[2])) bad(`${where}: "${name}" in "${id}" has no option "${p.chose[2]}"`);
        if (other === q && n >= before) bad(`${where}: it asks about "${name}", which comes later`);
      }
    };
    ask(q.opens, 'opens');
    if (q.until !== 'never') ask(q.until, 'until');
    else if (q.kind !== 'side') bad('only a side story says "never"');
    q.steps.forEach((s, n) => {
      const where = `step "${s.id}"`, kind = book.goals.get(s.goal?.do);
      if (!s.text) bad(`${where} tells the player nothing`);
      ask(s.only, where, n); ask(s.waits, where, n);
      if (!kind) { bad(`${where}: there is no goal "${s.goal?.do}". There are ${[...book.goals.keys()].sort().join(', ')}`); return; }
      for (const [key, what] of Object.entries(kind.needs)) {
        const x = s.goal[key];
        if (what === 'options') {
          const list = Array.isArray(x) ? x as { id?: string; text?: string }[] : [];
          if (list.length < 2 || new Set(list.map((o) => o.id)).size !== list.length || !list.every((o) => ID.test(o.id ?? '') && o.text)) bad(`${where}: a choice needs two options or more, each with its own id and words`);
        } else if (what === 'number' ? !(typeof x === 'number' && x > 0) : !(typeof x === 'string' && x)) bad(`${where}: "${s.goal.do}" needs "${key}"`);
      }
    });
    // (a last step that can be left out is well: the quest is over when no step is left)
    for (const place of q.street ?? []) {
      if (!place.at || !place.looks?.length) bad('a street needs a place and at least one look');
      for (const l of place.looks ?? []) { ask(l.when, `the street at "${place.at}"`); if (!Array.isArray(l.shows)) bad(`the street at "${place.at}": a look has a list of what it shows`); }
    }
    if (q.kind === 'side') {
      if (!q.until) bad('a side story says when it is too late, or "never"');
      const choices = q.steps.filter((s) => s.goal?.do === 'choose');
      if (!choices.length) bad('a side story turns on a choice, and this has none');
      for (const c of choices) if (!matters(q, c)) bad(`the choice "${c.id}" changes nothing in the street`);
    }
  }
  out.push(...circles(book));
  return out;
}

/** does the street hang on what was chosen there? */
function matters(q: Quest, choice: Step): boolean {
  const names = JSON.stringify(q.street ?? []);
  return optionsOf(choice).filter((o) => names.includes(JSON.stringify([q.id, choice.id, o.id]))).length >= optionsOf(choice).length - 1;
}
/** quests that wait for each other never begin */
function circles(book: Book): string[] {
  const needs = (w: When | undefined): string[] => {
    if (!w || 'not' in w || 'any' in w) return [];
    if ('all' in w) return w.all.flatMap(needs);
    return 'done' in w ? [w.done] : 'past' in w ? [w.past[0]] : 'chose' in w ? [w.chose[0]] : 'on' in w ? [w.on] : [];
  };
  return book.quests.filter((q) => {
    const seen = new Set<string>(), walk = (id: string): boolean => needs(book.get(id)?.opens).some((n) => n === q.id || (!seen.has(n) && !!seen.add(n) && walk(n)));
    return walk(q.id);
  }).map((q) => `${q.id}: it waits for itself, by way of the quests it opens after`);
}
