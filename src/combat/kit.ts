// Which buttons a thumb gets: the blade's or the bow's, whichever is in the hand, and what else the level has brought.
// The cut is always there (docs/v2/DEAD-DROP.md, the HUD). ui/thumbs.ts holds their places.
import { ALWAYS, type ThumbAction } from '../ui/thumbs';
import type { ThumbKit } from '../ui/touch';
import type { Fight } from './fight';

const list = (...more: ThumbAction[]): readonly ThumbAction[] => [...ALWAYS, ...more];
const BLADE = list('attack', 'parry'), BLADE_BOW = list('attack', 'parry', 'holster'), BLADES_BOW = list('attack', 'parry', 'holster', 'nextMelee'), BOW = list('fire', 'aim', 'holster');
const RANGE = list('fire', 'aim', 'holster', 'nextRanged');
const ARC = list('fire', 'aim', 'draw'), ARC_ARTS = list('fire', 'aim', 'draw', 'holster');
const SHEATHED = list('attack', 'parry', 'draw'), SHEATHED_ARTS = list('attack', 'parry', 'draw', 'holster');

export class Kit {
  /** In the city the old holster disc belongs to techniques at every level. */
  constructor(private readonly fight: Fight, private readonly blade = false) {}
  now(): ThumbKit {
    const f = this.fight.fighter;
    const skills = f.skills.map((s) => ({ id: s.id, name: s.name, wait: s.left / s.cooldown, count: s.left > 0 ? String(Math.ceil(s.left)) : '' }));
    const u = f.ultimate;
    if (u) skills.push({ id: u.id, name: u.name, wait: 1 - u.charge, count: u.charge < 1 ? String(Math.floor(u.charge * 100)) + '%' : '' });
    if (f.drawn === 'ranged') {
      if (f.arc) return { shown: skills.length ? ARC_ARTS : ARC, arts: !!skills.length, names: { draw: 'Blade' }, lit: f.aiming ? ['aim'] : undefined, skills };
      return { shown: f.has('firework') ? RANGE : BOW, names: { holster: 'Blade' }, lit: f.aiming ? ['aim'] : undefined, skills };
    }
    const grab = f.grab, cut = f.finish ? 'Finish' : f.counter > 0 ? 'Counter' : f.follow;
    const lit: ThumbAction[] = [];
    if (cut) lit.push('attack');
    if (grab) lit.push('grapple');
    return {
      ...(this.blade && skills.length ? { arts: true } : {}),
      shown: this.blade ? (f.arc?.ready ? skills.length ? SHEATHED_ARTS : SHEATHED : skills.length ? BLADE_BOW : BLADE) : f.has('butterfly') ? BLADES_BOW : f.has('crossbow') ? BLADE_BOW : BLADE,
      names: { holster: f.ranged === 'crossbow' ? 'Bow' : 'Ranged', nextMelee: 'Swap', attack: cut ?? 'Cut', grapple: grab ? 'Throw' : 'Hook' },
      lit, skills,
    };
  }
}
