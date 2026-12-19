// What may be said soon, so its clips are there in time: the lines of a quest's step now, of the rest of the quest, and of
// what opens after it. It reads the quests as they are (quests/types.ts) and needs no list of its own.
import { LINES, type LineId } from './lines';

interface Planned { id: string; after?: readonly string[]; steps: readonly object[] }
/** how far into a quest that has not begun */
const PEEK = 3;

/** every line named anywhere in a piece of quest data, in its order */
export function linesIn(x: unknown, out: LineId[] = []): LineId[] {
  if (typeof x === 'string') { if (x in LINES) out.push(x as LineId); } else if (x && typeof x === 'object') for (const v of Object.values(x)) linesIn(v, out);
  return out;
}

/**
 * Soonest first. `live`: the quests that are on and the step each is at, the followed one first; `done`: the ids of those over.
 * Give it to Shelf.near (through Teller.ahead or ScenePlayer.ahead) whenever a step changes.
 */
export function linesAhead(quests: readonly Planned[], live: readonly { id: string; step: number }[], done: readonly string[] = []): LineId[] {
  const byId = new Map(quests.map((q) => [q.id, q])), out: LineId[] = [];
  // a step's own lines come in the order a step is lived: what starts it, who calls out, its goal, what ends it
  const step = (s: object) => { const { start, call, goal, end, ...rest } = s as Record<string, unknown>; linesIn([start, call, goal, end, rest], out); };
  for (const l of live) { const s = byId.get(l.id)?.steps[l.step]; if (s) step(s); }
  for (const l of live) byId.get(l.id)?.steps.slice(l.step + 1).forEach(step);
  const on = new Set(live.map((l) => l.id)), over = new Set([...done, ...on]);
  for (const q of quests) if (!over.has(q.id) && (q.after ?? []).some((a) => on.has(a)) && q.after!.every((a) => over.has(a))) q.steps.slice(0, PEEK).forEach(step);
  return [...new Set(out)];
}
