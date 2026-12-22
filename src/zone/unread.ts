// A choice the game remembers and never speaks of again is a lie to the player. This finds them.
import { optionsOf, type Quest } from './quest';

/** Choices and marks nobody asks about. `readers`: whatever may ask, as data: quests, talks, what the story leaves behind */
export function unread(quests: readonly Quest[], readers: readonly unknown[]): string[] {
  const text = JSON.stringify(readers);
  return quests.flatMap((q) => [...(q.marks ?? []).map((m) => ({ id: m.id, options: [...m.options] })), ...q.steps.filter((s) => s.goal.do === 'choose').map((s) => ({ id: s.id, options: optionsOf(s).map((o) => o.id) }))]
    // (of two, one may be the plain way things go: it is enough that somebody asks about the other)
    .filter((c) => c.options.filter((o) => text.includes(JSON.stringify([q.id, c.id, o]))).length < c.options.length - 1).map((c) => `${q.id}.${c.id}`));
}
