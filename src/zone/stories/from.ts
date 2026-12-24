// Any beat of any story from a save of its own, for whoever builds or tries one, never offered to a player:
//
//   ?city=city&stories=all&from=m2.king.king&stand=187,285.05,-3.4      quest, step, and the beat he is in the middle of (left out: that step's beginning); and where he stands
//
// Every mission before it is over, its own steps before that one are done, and he has at least its level. It is written into the save itself and goes out of the address,
// so the page opened again goes on from there as a player's would. `stories=all` is needed too, for most of what one asks for is still shut.
import type { Vec } from '../../core/hook';
import beatPart from '../parts/beat';
import type { Quest } from '../quest';
import type { Visit } from '../visit';

export interface From { quest: string; step: string; beat: string | null; at: Vec | null }
/** what the address asks for; null: nothing, or without `stories=all` */
export function fromOf(q: URLSearchParams): From | null {
  const [quest, step, beat = null] = (q.get('from') ?? '').split('.'); if (!quest || q.get('stories') !== 'all') return null;
  const n = (q.get('stand') ?? '').split(',').map(Number); return { quest, step: step ?? '', beat, at: n.length === 3 && n.every(Number.isFinite) ? { x: n[0]!, y: n[1]!, z: n[2]! } : null };
}
/** the missions that have to be over before that one may begin, the first of them first */
export function behind(quests: readonly Quest[], id: string): string[] {
  const all: string[] = []; for (let q = quests.find((x) => x.id === id); q;) { const before = (q.opens as { done?: string } | undefined)?.done; if (!before || all.includes(before)) break; all.unshift(before); q = quests.find((x) => x.id === before); } return all;
}
/** His save is that beat's. An unknown quest or step throws and names those there are: whoever mistypes one would else try another beat than he thinks */
export function sets(visit: Visit, { quest: id, step, beat, at }: From): void {
  const { quests, file, earner: { person }, spot } = visit, { save, book } = quests, q = book.get(id); if (!q) throw new Error(`no quest ${id}`);
  const n = step ? q.steps.findIndex((s) => s.id === step) : 0; if (n < 0) throw new Error(`${id} has no step ${step}, but ${q.steps.map((s) => s.id).join(', ')}`);
  const over = behind(book.quests, id); for (const x of over) { delete save.on[x]; if (!quests.done(x)) save.over.push({ id: x, how: 'done' }); }
  save.over = save.over.filter((o) => o.id !== id); save.on[id] = q.steps[n]!.id; save.past[id] = q.steps.slice(0, n).map((s) => s.id); if (q.kind === 'main') save.tracked = null; else save.tracked = id;
  const { at: kept } = file.mine.get(beatPart); for (const k of [...over, id].flatMap((x) => [x, `${x} amid`])) delete kept[k]; if (beat) { kept[id] = beat; kept[`${id} amid`] = 'yes'; }
  person.level = Math.max(person.level, q.level ?? 1); person.told = Math.max(person.told, person.level); if (at) Object.assign(spot, { on: 'city', at: { ...at }, ride: null });
}
