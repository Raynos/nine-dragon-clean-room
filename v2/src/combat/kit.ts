// Which buttons a thumb gets: the blade's or the bow's, whichever is in the hand, and what else the level has brought.
// The cut is always there (docs/v2/DEAD-DROP.md, the HUD). ui/thumbs.ts holds their places.
import { ALWAYS, type ThumbAction } from '../ui/thumbs';
import type { ThumbKit } from '../ui/touch';
import type { Fight } from './fight';

const list = (...more: ThumbAction[]): readonly ThumbAction[] => [...ALWAYS, ...more];
const BLADE = list('attack', 'parry'), BLADE_BOW = list('attack', 'parry', 'holster'), BLADES_BOW = list('attack', 'parry', 'holster', 'nextMelee'), BOW = list('fire', 'aim', 'holster');

export class Kit {
  constructor(private readonly fight: Fight) {}
  now(): ThumbKit {
    const f = this.fight.fighter;
    if (f.drawn === 'ranged') return { shown: BOW, names: { holster: 'Blade' }, lit: f.aiming ? ['aim'] : undefined };
    const grab = f.grab, cut = f.finish ? 'Finish' : f.counter > 0 ? 'Counter' : f.follow;
    const lit: ThumbAction[] = [];
    if (cut) lit.push('attack');
    if (grab) lit.push('grapple');
    return {
      shown: f.has('butterfly') ? BLADES_BOW : f.has('crossbow') ? BLADE_BOW : BLADE,
      names: { holster: 'Bow', nextMelee: 'Swap', attack: cut ?? 'Cut', grapple: grab ? 'Throw' : 'Hook' },
      lit,
    };
  }
}
