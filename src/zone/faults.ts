// What is wrong with the quests. A quest with a mistake is refused with reasons: nothing is repaired in silence,
// because a story that cannot end is only found out by a player. Tools run this file as it is, so it imports by full
// name and nothing that a browser build has to put together.
import { askFaults } from '../play/ask.ts';
import type { GoalKind } from './goals.ts';
import { optionsOf, type Leaves, type Quest, type Step } from './quest.ts';
import { parts, type When } from './when.ts';

/** a book, or anything that can be asked as one */
export interface Shelf { leaves?: Leaves; quests: readonly Quest[]; soon: readonly string[]; goals: ReadonlyMap<string, GoalKind>; get(id: string): Quest | undefined }

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** What a condition asks about has to exist. `before`: the step of `q` it is asked at, which cannot wait for something that comes later */
function asks(book: Shelf, bad: (why: string) => void, w: When | undefined, where: string, q?: Quest, before = Infinity): void {
  if (!w) return;
  for (const p of parts(w, (why) => bad(`${where}: ${why}`))) {
    if ('level' in p || 'flag' in p) continue;
    const id = 'done' in p ? p.done : 'on' in p ? p.on : 'late' in p ? p.late : 'past' in p ? p.past[0] : p.chose[0];
    const other = book.get(id);
    if (!other) { if (!book.soon.includes(id)) bad(`${where}: there is no quest "${id}"`); continue; }
    if (!('past' in p) && !('chose' in p)) continue;
    const mark = 'chose' in p ? other.marks?.find((m) => m.id === p.chose[1]) : undefined;
    if (mark && 'chose' in p) { if (!mark.options.includes(p.chose[2])) bad(`${where}: "${mark.id}" in "${id}" is never "${p.chose[2]}"`); continue; }
    const name = 'past' in p ? p.past[1] : p.chose[1], n = other.steps.findIndex((s) => s.id === name);
    if (n < 0) { bad(`${where}: "${id}" has no step "${name}"`); continue; }
    if ('chose' in p && !optionsOf(other.steps[n]).some((o) => o.id === p.chose[2])) bad(`${where}: "${name}" in "${id}" has no option "${p.chose[2]}"`);
    if (other === q && n >= before) bad(`${where}: it asks about "${name}", which comes later`);
  }
}
/** the same of what the whole story leaves behind */
function leftovers(book: Shelf, out: string[]): void {
  const bad = (why: string): void => { out.push(`leaves: ${why}`); }, { streets = [], people = {} } = book.leaves ?? {};
  for (const place of streets) {
    if (!place.at || !place.looks?.length) bad('a street needs a place and at least one look');
    for (const l of place.looks ?? []) { asks(book, bad, l.when, `the street at "${place.at}"`); if (!Array.isArray(l.shows)) bad(`the street at "${place.at}": a look has a list of what it shows`); }
  }
  for (const [who, list] of Object.entries(people)) for (const x of list) {
    asks(book, bad, x.when, `what ${who} wears`);
    if (!x.wears || !x.when) bad(`what ${who} wears needs a name and a "when"`);
    if (x.over && !list.some((y) => y.wears === x.over)) bad(`${who}: "${x.wears}" takes the place of "${x.over}", which is never worn`);
  }
}

/** what is wrong, in plain words. An empty list: it may be played */
export function faults(book: Shelf): string[] {
  const out: string[] = [], seen = new Set<string>();
  leftovers(book, out);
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
    const ask = (w: When | undefined, where: string, before = Infinity): void => asks(book, bad, w, where, q, before);
    ask(q.opens, 'opens'); ask(q.stands, 'stands');
    for (const id of q.yields ?? []) if (q.kind !== 'side' || book.get(id)?.kind !== 'main') bad(`a side story makes room for a mission, and "${id}" is none`);
    if (q.stands && (q.kind !== 'main' || q.steps.length !== 1)) bad('a goal that stands over the story is "main", and has one step');
    for (const m of q.marks ?? []) {
      if (!ID.test(m.id ?? '') || !m.by) bad(`a mark needs an id, and "by": what decides it`);
      if (at.has(m.id)) bad(`"${m.id}" is a step and a mark`);
      if (!Array.isArray(m.options) || m.options.length < 2 || new Set(m.options).size !== m.options.length) bad(`the mark "${m.id}" needs two options or more, all different`);
    }
    if (q.until !== 'never') ask(q.until, 'until');
    else if (q.kind !== 'side') bad('only a side story says "never"');
    q.steps.forEach((s, n) => {
      const where = `step "${s.id}"`, kind = book.goals.get(s.goal?.do);
      if (s.shown !== undefined && s.shown !== false) bad(`${where}: "shown" is false, or left out`);
      if (!s.text && s.shown !== false) bad(`${where} tells the player nothing`);
      if (s.text && s.shown === false) bad(`${where} has words, and says they are not shown`);
      ask(s.only, where, n); ask(s.waits, where, n);
      for (const c of s.counts ?? []) { ask(c.when, where); if (!c.line || (c.to === undefined && c.by === undefined && c.pencil === undefined)) bad(`${where}: a count needs a "line", and "to", "by" or "pencil"`); }
      if (!kind) { bad(`${where}: there is no goal "${s.goal?.do}". There are ${[...book.goals.keys()].sort().join(', ')}`); return; }
      for (const [key, what] of Object.entries(kind.needs)) {
        const x = s.goal[key];
        if (what === 'ask') { for (const why of askFaults(x)) bad(`${where}: ${why}`); } else if (what === 'options') {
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
function circles(book: Shelf): string[] {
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
