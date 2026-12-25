// What the arrow has to show while a beat of a mission is played: whenever the hint on the screen says hook, jump or glide, and as long as he flies, climbs or hangs, it is the thing that is meant itself,
// and never the way on foot. That way began on the floor under him: it sent him down from Yun's scaffold in mission 6, and under the umbrella in mission 5 on to the next roof, time and again.
import type { Vec } from '../../core/hook';

/** m: so far off the hint may mean it; and so far beside him, and over him, what he climbs up to */ export const MEANT = { hint: 60, beside: 25, over: 1 } as const;
const AIR = new Set(['glide']), WALL = new Set(['climb', 'hang', 'mantle', 'zip', 'wallrun']), HINTS = new Set(['jump', 'grapple']);
/** `asks`: which key the hint on the screen names now */
export function meant(asks: string | null | undefined, him: { readonly pos: Vec; readonly st?: string }, goal: Vec): boolean {
  const { pos, st = '' } = him, beside = Math.hypot(goal.x - pos.x, goal.z - pos.z); if (AIR.has(st)) return true;
  return (!!asks && HINTS.has(asks) && Math.hypot(beside, goal.y - pos.y) < MEANT.hint) || (WALL.has(st) && beside < MEANT.beside && goal.y > pos.y + MEANT.over);
}
