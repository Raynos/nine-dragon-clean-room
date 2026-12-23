// The buttons of the first mission: each is shown only where it would help, only after six seconds of not finding it, and once
// (hints.ts); only the way out of the first car, the hook over the gap and the handle there come at once and come back, for without them nothing goes on. `where` says which part he is in; in a part that is not named here nothing is shown at all.
import type { Fight } from '../combat/fight';
import { HATCH } from '../move/cars';
import type { Hint } from './hints';

export type Part = 'car' | 'roof' | 'plank' | 'gap' | 'wreck' | /** Zhen on the roof */ 'duel';
export interface FirstWhere { /** null: a fight he has to win by himself, a talk or a scene */ part(): Part | null; /** he stands at the brake handle */ handle?(): boolean; /** something hangs in reach of his hook */ hooks?(): boolean }

/** m: so near to the middle of the hatch he is at it: he jumps from a step before it */
const UNDER = 2.2;

export function firstHints(fight: Fight, at: FirstWhere): Hint[] {
  const h = fight.hero, him = fight.fighter, is = (...p: Part[]): boolean => { const now = at.part(); return !!now && p.includes(now) && him.alive; };
  const near = (far: number): boolean => fight.foes.some((f) => f.alive && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < far);
  const coming = (): boolean => fight.foes.some((f) => f.alive && !!f.act && !f.act.tell.struck && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < 5);
  // (off the roof: what helps against a blow helps him no more. The hook does)
  const falls = (): boolean => !h.grounded && ((h as { drop?: number }).drop ?? 0) > 3;
  const from = { ...h.pos };
  let stood = false, lost = 0;
  /** under the hatch of his car (the car's own frame is the place's) */ const under = (): boolean => Math.abs(h.pos.x - HATCH.x) < UNDER && Math.abs(h.pos.z - HATCH.z) < UNDER;
  // (hit with nothing left to lose: in the duel nobody dies of it, and he has not found out yet what would spare him it)
  fight.on((e) => { if (e.type === 'hurt' && is('duel') && him.hp <= him.maxHp * 0.11) lost++; });
  // (once it goes over, the gap is behind him. Whoever only steps away from it, moving or not, has not pulled it: the words were gone for good then)
  const pulled = (): boolean => { const gap = is('gap'), gone = stood && !gap && him.alive; if (gap) stood = !!at.handle?.(); else stood = false; return gone; };
  return [
    { id: 'walk', way: 'walk', say: 'Walk', can: () => is('car') && h.grounded, did: () => Math.hypot(h.pos.x - from.x, h.pos.z - from.z) > 1 },
    { id: 'jump', way: 'jump', say: 'Jump, and again in the air', can: () => is('car'), /* (two jumps that miss the edge have not brought him up: then he still needs it) */ did: () => is('car') && h.grounded && h.pos.y - from.y > 2, again: { here: under, after: 15 } },
    { id: 'cut', over: falls, way: 'attack', say: 'Cut', can: () => is('roof') && near(6), did: () => !!him.act },
    { id: 'dash', over: falls, way: 'dodge', say: 'Dash inside his swing', brief: true, can: () => is('roof') && coming(), did: () => h.st === 'dodge' },
    { id: 'block', over: falls, way: 'parry', say: 'Block as it lands', brief: true, can: () => is('plank') && coming(), did: () => him.parrying > 0 },
    { id: 'block-her', over: falls, way: 'parry', say: 'Block as it lands', brief: true, can: () => is('duel') && lost > 0 && coming(), did: () => is('duel') && him.parrying > 0, fails: () => lost },
    { id: 'hook', way: 'grapple', say: 'Hook', can: () => is('gap', 'wreck') && !!at.hooks?.(), /* (`hero.hook` is only what the hook would take: it flies when he hangs on it) */ did: () => h.st === 'zip', again: { here: () => is('gap'), after: 6 } },
    // (they go with the pull. Whoever stops just out of its reach loses them, too, and has them again as soon as he is back)
    { id: 'handle', over: () => !at.handle?.() && Math.hypot(h.vel.x, h.vel.z) < 1, way: 'interact', say: 'Pull the handle', can: () => is('gap') && !!at.handle?.(), did: pulled, again: { here: () => is('gap') && !!at.handle?.(), after: 0 } },
  ];
}
