// The buttons of the first mission: each is shown only where it would help, only after six seconds of not finding it, and once
// (hints.ts); only the way out of the first car, the hook over the gap and the handle there come at once and come back, for without them nothing goes on. `where` says which part he is in; in a part that is not named here nothing is shown at all.
import type { Fight } from '../combat/fight';
import { HATCH } from '../move/cars';
import type { Vec } from '../core/hook';
import type { Hint } from './hints';

export type Part = /** his first steps in the city: how to walk, and to look round */ 'square' | 'car' | 'roof' | 'plank' | 'gap' | 'wreck' | /** Zhen on the roof */ 'duel';
export interface FirstWhere { /** null: a fight he has to win by himself, a talk or a scene */ part(): Part | null; /** he stands at the brake handle */ handle?(): boolean; /** something hangs in reach of his hook */ hooks?(): boolean; /** where the hatch is, if the car is not the place's own frame */ hatch?(): Vec | null; /** rad: which way he looks */ yaw?(): number }
/** In the open city no mission is the page's own: the one that is played says here which part he is in (src/one/stories/city/one-hand.ts), and the page reads it */
export const lesson: { part: Part | null; hatch: (() => Vec | null) | null } = { part: null, hatch: null };

/** m: so near to the middle of the hatch he is at it: he jumps from a step before it */
const UNDER = 2.2;

export function firstHints(fight: Fight, at: FirstWhere): Hint[] {
  const h = fight.hero, him = fight.fighter, is = (...p: Part[]): boolean => { const now = at.part(); return !!now && p.includes(now) && him.alive; };
  const near = (far: number): boolean => fight.foes.some((f) => f.alive && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < far);
  const coming = (): boolean => fight.foes.some((f) => f.alive && !!f.act && !f.act.tell.struck && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < 5);
  // (off the roof: what helps against a blow helps him no more. The hook does)
  const falls = (): boolean => !h.grounded && ((h as { drop?: number }).drop ?? 0) > 3;
  // (step by step: as a page opens he is put to his place and the lens turns with him, and neither is walking nor looking round: a second passes first. Each that is still to be learnt asks, so up to three times a tick)
  let was = { ...h.pos }, from = { ...h.pos }, car = false, stood = false, lost = 0, /** blows he has taken on the roof */ hit = 0, faced = at.yaw?.() ?? 0, walked = 0, turned = 0, here = 0;
  const goes = (): void => {
    const now = is('car'), yaw = at.yaw?.() ?? 0, by = Math.abs(Math.atan2(Math.sin(yaw - faced), Math.cos(yaw - faced))), step = Math.hypot(h.pos.x - was.x, h.pos.z - was.z); if (now && !car) from = { ...h.pos }; car = now; faced = yaw; was = { ...h.pos };
    if (!is('car', 'square')) { here = 0; return; } if (++here < 150) return; if (step < 0.5 && h.grounded && Math.hypot(h.vel.x, h.vel.z) > 0.5) walked += step; if (by < 0.5) turned += by;
  };
  /** under the hatch of his car */ const under = (): boolean => { const { x, z } = at.hatch?.() ?? HATCH; return Math.abs(h.pos.x - x) < UNDER && Math.abs(h.pos.z - z) < UNDER; };
  // (hit with nothing left to lose: in the duel nobody dies of it, and he has not found out yet what would spare him it)
  fight.on((e) => { if (e.type !== 'hurt') return; if (is('duel') && him.hp <= him.maxHp * 0.11) lost++; if (is('roof', 'plank')) hit++; });
  // (once it goes over, the gap is behind him. Whoever only steps away from it, moving or not, has not pulled it: the words were gone for good then)
  const pulled = (): boolean => { const gap = is('gap'), gone = stood && !gap && him.alive; if (gap) stood = !!at.handle?.(); else stood = false; return gone; };
  return [
    { id: 'walk', way: 'walk', say: 'Walk', can: () => is('car', 'square') && h.grounded, did: () => { goes(); return walked > 1; } },
    { id: 'look', way: 'look', say: 'Look round', can: () => is('square') && h.grounded, did: () => { goes(); return turned > 0.6; } },
    { id: 'jump', way: 'jump', say: 'Jump twice, then forward', can: () => is('car'), /* (two jumps that miss the edge have not brought him up: then he still needs it) */ did: () => { goes(); return is('car') && h.grounded && h.pos.y - from.y > 2; }, again: { here: under, after: 15 } },
    { id: 'cut', over: falls, way: 'attack', say: 'Cut', can: () => is('roof') && near(6), did: () => !!him.act },
    /* (twice hit, he is told at the next blow: his man's sign says parry, but not with which key) */ { id: 'block', over: falls, way: 'parry', say: 'Parry as it lands', brief: true, can: () => is('roof', 'plank') && coming(), did: () => him.parrying > 0, fails: () => hit },
    { id: 'dash', over: falls, way: 'dodge', say: 'Dash inside his swing', brief: true, can: () => is('roof') && coming(), did: () => h.st === 'dodge' },
    { id: 'block-her', over: falls, way: 'parry', say: 'Parry as it lands', brief: true, can: () => is('duel') && lost > 0 && coming(), did: () => is('duel') && him.parrying > 0, fails: () => lost },
    { id: 'hook', way: 'grapple', say: 'Across to the other car', can: () => is('gap') && !!at.hooks?.(), /* (in the market below it stood there too, in the middle of the guards, and nothing there wants a hook) (`hero.hook` is only what the hook would take: it flies when he hangs on it) */ did: () => h.st === 'zip', again: { here: () => is('gap'), after: 6 } },
    // (they go with the pull. Whoever stops just out of its reach loses them, too, and has them again as soon as he is back)
    { id: 'handle', over: () => !at.handle?.() && Math.hypot(h.vel.x, h.vel.z) < 1, way: 'interact', say: 'Pull the handle', can: () => is('gap') && !!at.handle?.(), did: pulled, again: { here: () => is('gap') && !!at.handle?.(), after: 0 } },
  ];
}
