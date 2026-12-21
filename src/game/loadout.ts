import { expectedTier, heroHit, heroHp } from '../combat/balance';
import { isRanged, RULES, WEAPONS, type WeaponId } from '../combat/data';
import { slotOf, wornOf, type Gear, type Item, type Slot } from './items';
import { EDGE, type ProgressSave } from './progress';
import { LINING } from './shop';

/** Use the same damage, rounding and maximum-health rules as a fight. A
 * comparison uses an ordinary frontal strike against an equal-level foe,
 * in the middle of its damage range. No move or critical bonus. */
export function blow(id: WeaponId, p: ProgressSave, gear: Gear): number {
  const w = wornOf(gear,p.level);
  const tier = expectedTier(p.level) + p.edge * EDGE.tier + (isRanged(id) ? w.bow : w.blade);
  return heroHit({ heroLevel:p.level, foeLevel:p.level, tier, base:WEAPONS[id].base, mul:1, roll:.5 });
}

export const fine = (n:number) => Math.round(n*10)/10;
export function totals(p: ProgressSave, gear: Gear) {
  const w = wornOf(gear,p.level);
  return {
    health:heroHp(p.level) + p.lining * LINING + w.health,
    blade:blow('jian',p,gear), bow:blow('crossbow',p,gear),
    breath:fine(w.breath), critical:fine(100*(RULES.critChance+w.luck)),
  };
}

const labels: Record<Slot, string> = {
  coat:'Max health', boots:'Stamina per hit', module:'Critical chance',
  blade:'Vibro-jian hit', bow:'Crossbow hit',
};

/** Pure preview. Gear also owns the claim box, purchases, parts and unique
 * reward history. A fitting room must never call wear or mutate the save. */
export function fitting(item: Item, gear: Gear, p: ProgressSave, drawn?: WeaponId) {
  const slot = slotOf(item), current = gear.worn[slot];
  const worn = { ...gear.worn, [slot]:item };
  const after = { ...gear, worn };
  const gun = slot === 'bow';
  const weapon = drawn && isRanged(drawn) === gun ? drawn : gun ? 'crossbow' : 'jian';
  const attack = gun || slot === 'blade';
  const label = attack && weapon !== 'crossbow' && weapon !== 'jian' ? WEAPONS[weapon].name + ' hit' : labels[slot];
  const value = (g: Gear) => {
    if (attack) return blow(weapon,p,g);
    const n = totals(p,g);
    return slot === 'module' ? n.critical : slot === 'coat' ? n.health : n.breath;
  };
  const from=value(gear), to=value(after);
  return { slot, current, label, from, to, delta:fine(to-from), unit:slot==='module'?'%':'' };
}
