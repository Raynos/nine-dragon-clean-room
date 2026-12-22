// The one time a lesson's button may be shown (play/hints.ts decides when: he has had six seconds of chances and not found it).
// The first time, the fight drags for a third of a second, so that the chance is still there when he has read it.
import type { Fight } from '../combat/fight';
import type { Hint, Hints } from '../play/hints';
import type { Moves } from './moves';
import { BOOK } from './school';

export const DRAG = { k: 0.35, secs: 1 / 3 };

export function moveHints(m: Moves): Hint[] {
  return m.arts.flatMap((a): Hint[] => {
    const l = BOOK.lessons.find((x) => x.id === a.id);
    return l && a.chance ? [{ id: l.id, way: a.button, say: l.how.replace(/\.$/, ''), brief: true, can: () => m.knows.does(l.id) && a.chance!(), did: () => m.found.has(l.id) }] : [];
  });
}
/** call it after hints.tick: true on the tick that one of these comes up */
export function drags(fight: Fight, hints: Hints): () => boolean {
  let was: Hint | null = null;
  return () => { const now = hints.now, up = now !== null && now !== was; was = now; if (up && now.brief) fight.slow(DRAG.k, DRAG.secs); return up; };
}
