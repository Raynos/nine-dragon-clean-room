// Which buttons a thumb gets, and when: the three it always has, and a weapon's own while there is somebody to
// use it on or it is in the hand. Never more than seven (ui/thumbs.ts holds their places).
import { ALWAYS, type ThumbAction } from '../ui/thumbs';
import type { ThumbKit } from '../ui/touch';
import type { Fight } from './fight';

/** a foe this near brings the blade's buttons out, and they stay this long after the last one (m, s) */
const NEAR = 22, STAY = 2;

const list = (...more: ThumbAction[]): readonly ThumbAction[] => [...ALWAYS, ...more];
const BLADE = list('attack', 'parry'), BLADE_BOW = list('attack', 'parry', 'holster'), BLADES_BOW = list('attack', 'parry', 'holster', 'nextMelee'), BOW = list('fire', 'aim', 'holster');

export class Kit {
  private seen = -Infinity;
  constructor(private fight: Fight) {}
  now(): ThumbKit {
    const { fight } = this, f = fight.fighter, h = fight.hero.pos;
    if (f.drawn === 'ranged') return { shown: BOW, names: { holster: 'Blade' }, lit: f.aiming ? ['aim'] : undefined };
    if (fight.foes.some((x) => x.open && (x.awake || Math.hypot(x.pos.x - h.x, x.pos.y - h.y, x.pos.z - h.z) < NEAR))) this.seen = fight.time;
    if (fight.time - this.seen > STAY) return { shown: ALWAYS };
    return { shown: f.has('butterfly') ? BLADES_BOW : f.has('crossbow') ? BLADE_BOW : BLADE, names: { holster: 'Bow', nextMelee: 'Swap', attack: f.finish ? 'Finish' : f.counter > 0 ? 'Counter' : 'Cut' }, lit: f.finish || f.counter > 0 ? ['attack'] : undefined };
  }
}
