// The old generated plan (plan.ts) is no longer the city the game is played in. It is read, and worked out, only when
// somebody asks for that city (?old=1, or the walk in the empty one), and by the tests that still do: half a second on a phone.
import type * as Plan from './plan';

let held: typeof Plan | null = null;
export async function fetchPlan(): Promise<typeof Plan> { return (held ??= await import('./plan')); }
export function holdPlan(p: typeof Plan): void { held = p; }
/** what is held, or null: the game on the hand-built city never has it */
export const heldPlan = (): typeof Plan | null => held;
export function oldPlan(): typeof Plan { if (!held) throw new Error('the old plan is asked for, and only ?old=1 brings it (city/held.ts)'); return held; }
