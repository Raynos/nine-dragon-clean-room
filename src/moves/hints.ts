// The one time a lesson's button may be shown (play/hints.ts decides when: he has had six seconds of chances and not found it).
// The first time, the fight drags for a third of a second, so that the chance is still there when he has read it.
import type { Fight } from '../combat/fight';
import type { Hint, Hints } from '../play/hints';
import type { Moves } from './moves';
import { BOOK } from './school';
import { PROMPTS, words } from './words';
import type { Keys } from '../core/keys';
import type { Device } from '../core/sheet';

export const DRAG = { k: 0.35, secs: 1 / 3 };

/** `plays`: what he plays on now, and his keys */
export function moveHints(m: Moves, plays: () => { on: Device; keys: Keys }): Hint[] {
  return m.arts.flatMap((a) => [{ id: a.id, chance: a.chance?.bind(a) }, ...(a.also ? [a.also] : [])].flatMap(({ id, chance }): Hint[] => {
    const l = BOOK.lessons.find((x) => x.id === id);
    if (!l || !chance) return [];
    return [{ id, way: a.button, get say() { const { on, keys } = plays(); return words(PROMPTS[id] ?? l.how.replace(/\.$/, ''), on, keys); }, brief: true, can: () => m.knows.does(id) && chance(), did: () => m.found.has(id) }];
  }));
}
/** call it after hints.tick: true on the tick that one of these comes up */
export function drags(fight: Fight, hints: Hints): () => boolean {
  let was: Hint | null = null;
  return () => { const now = hints.now, up = now !== null && now !== was; was = now; if (up && now.brief) fight.slow(DRAG.k, DRAG.secs); return up; };
}
