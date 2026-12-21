import { isRanged, MELEE_IDS, RANGED_IDS, WEAPONS, weaponLevel, type MeleeId, type RangedId } from './data';

export interface WeaponSave {
  melee: MeleeId;
  ranged: RangedId;
  drawn: 'melee' | 'ranged';
  ammo: Record<RangedId, number>;
}

export const fullMagazines = (): WeaponSave['ammo'] => ({
  crossbow: WEAPONS.crossbow.mag,
  firework: WEAPONS.firework.mag,
  'rail-rifle': WEAPONS['rail-rifle'].mag,
});

function bag(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

export function readWeapons(value: unknown, level: number, stack: boolean): WeaponSave {
  const old = bag(value), rounds = bag(old.ammo), ammo = fullMagazines();
  const melee = MELEE_IDS.find((id) => old.melee === id && weaponLevel(id, stack) <= level) ?? 'jian';
  const ranged = typeof old.ranged === 'string' && isRanged(old.ranged) && weaponLevel(old.ranged, stack) <= level ? old.ranged : 'crossbow';
  for (const id of RANGED_IDS) {
    const n = rounds[id];
    if (weaponLevel(id, stack) <= level && typeof n === 'number' && Number.isFinite(n)) ammo[id] = Math.max(0, Math.min(ammo[id], Math.floor(n)));
  }
  return { melee, ranged, drawn: old.drawn === 'ranged' && weaponLevel(ranged, stack) <= level ? 'ranged' : 'melee', ammo };
}
