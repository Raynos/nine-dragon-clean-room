// A mission in the city ticks its quest's steps itself, each with the beat it is over with. Most goals of a mission's steps hold by themselves (go, beat, count, ride ...), and nobody in the
// city sees them hold while a beat is played: so what a goal looks at is made true, and then the step is over.
import type { Visit } from '../visit';

/** That step of it is done; false: he isn't at it, or it is his to choose (Quests.choose), and no beat's */
export function ticks(visit: Visit, id: string, step: string): boolean {
  const { quests } = visit, s = quests.step(id); if (s?.id !== step) return false; const { goal: g } = s;
  if (g.do === 'beat' && typeof g.foes === 'string') visit.beatCamp(g.foes); else if (g.do === 'count' && typeof g.line === 'string') visit.counter.move({ line: g.line, to: Number(g.to ?? 0) });
  else if (g.do === 'ride' && typeof g.on === 'string') visit.rode.add(g.on); else if (g.do === 'look' && typeof g.at === 'string') visit.looked.add(g.at);
  return quests.came(id, step);
}
/** What is left of its steps, one after the other: he has played it to its end, wherever he came in. False: one of them can't be done by a beat, and the mission stays on */
export function finishes(visit: Visit, id: string): boolean {
  const { quests } = visit; for (let s = quests.step(id); s && quests.on(id); s = quests.step(id)) if (!ticks(visit, id, s.id)) { console.warn(`${id} is over, and its step ${s.id} can't be done`); return false; } return true;
}
