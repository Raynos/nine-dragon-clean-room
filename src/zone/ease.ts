// The level he chose, in the fight he is in (rows P18 and T6). Whoever has both a fight and a hero says so once, here.
import { EASE, type Ease } from '../combat/ease';
import type { Visit } from './visit';

/** from now on this fight is as hard as he has it, also when he changes it in the middle */
export function holdEase(fight: { ease: Ease }, visit: Visit): void {
  fight.ease = EASE[visit.ease];
  visit.onEase((id) => { fight.ease = EASE[id]; });
}
