// The six weapons of Nine Dragon Stack. Balance numbers only; move sets, timings and FX live in the runtime.
// baseDamage is one light hit / one projectile at tier 1, player level 1. The engine multiplies it by
// the player's level scale (balance.levelScale), the tier (+22% per tier) and the move multiplier.
//
// Rough sustained single-target DPS at tier 1, level 1 (runtime attack speeds are the assumption):
//   jian      10 x ~2.2 hits/s                      ~22
//   guandao   19 x ~1.2 hits/s, hits a 160° arc     ~23
//   ropedart   8 x ~2.0 hits/s, 300° sweeps         ~16 (x targets)
//   crossbow   6 / bolt, 10 bolts in 1.6 s + 1.5 s  ~19 (charged bolts chain)
//   firework  30 / rocket AoE, 4 in 2.7 s + 2.6 s   ~22 (x targets)
//   thunder    5 / talisman, 5 per cast, 6 casts    ~30 point blank, falls off with spread

import type { WeaponDef, WeaponId } from '../types';

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  jian: {
    id: 'jian',
    name: 'Neon Jian',
    zh: '霓虹劍',
    kind: 'melee',
    desc: 'A straight sword of folded steel and neon filament. Fast strokes that hang glowing in the mist.',
    baseDamage: 10,
    unlockLevel: 1,
  },
  crossbow: {
    id: 'crossbow',
    name: 'Repeating Crossbow',
    zh: '諸葛連弩',
    kind: 'ranged',
    desc: 'A Zhuge repeating crossbow. Hold to charge: charged bolts jump between foes on wet stone.',
    baseDamage: 6,
    unlockLevel: 4,
    magSize: 10,
    reloadSec: 1.5,
    fireInterval: 0.16,
  },
  guandao: {
    id: 'guandao',
    name: 'Hooked Guandao',
    zh: '鉤鐮關刀',
    kind: 'melee',
    desc: 'A heavy hooked polearm. Catches a foe and throws them over the rail.',
    baseDamage: 19,
    unlockLevel: 8,
  },
  firework: {
    id: 'firework',
    name: 'Firework Launcher',
    zh: '煙花筒',
    kind: 'ranged',
    desc: 'Rockets that weave down a crowded alley, then burst in gold and cinnabar.',
    baseDamage: 30,
    unlockLevel: 10,
    magSize: 4,
    reloadSec: 2.6,
    fireInterval: 0.9,
  },
  ropedart: {
    id: 'ropedart',
    name: 'Meteor Rope Dart',
    zh: '流星繩鏢',
    kind: 'melee',
    desc: 'A blade on a glowing rope. Wide sweeps that clear a stairwell.',
    baseDamage: 8,
    unlockLevel: 12,
  },
  thunder: {
    id: 'thunder',
    name: 'Thunder Talismans',
    zh: '五雷符',
    kind: 'ranged',
    desc: 'A fan of lightning talismans flung at once, like a shotgun blast of storm.',
    baseDamage: 5,
    unlockLevel: 14,
    magSize: 6,
    reloadSec: 2.0,
    fireInterval: 0.6,
  },
};

/** Shape of each weapon's damage delivery; the runtime reads these alongside WEAPONS. */
export interface WeaponPattern {
  /** projectiles per shot (thunder fires a fan) */
  pellets: number;
  /** spread of the fan, degrees */
  spreadDeg?: number;
  /** charged shots: extra enemies a bolt jumps to, damage x falloff per jump */
  chain?: { jumps: number; falloff: number };
  /** splash radius in metres; enemies inside take full damage at the centre, 40% at the edge */
  aoeRadius?: number;
  /** melee arc in degrees */
  arcDeg?: number;
}

export const WEAPON_PATTERNS: Record<WeaponId, WeaponPattern> = {
  jian: { pellets: 1, arcDeg: 110 },
  guandao: { pellets: 1, arcDeg: 160 },
  ropedart: { pellets: 1, arcDeg: 300 },
  crossbow: { pellets: 1, chain: { jumps: 3, falloff: 0.7 } },
  firework: { pellets: 1, aoeRadius: 4.5 },
  thunder: { pellets: 5, spreadDeg: 24 },
};

/** Main-quest order the weapons arrive in. */
export const WEAPON_ORDER: WeaponId[] = ['jian', 'crossbow', 'guandao', 'firework', 'ropedart', 'thunder'];

/** Smith materials for tier 1->2, 2->3, 3->4, 4->5 (item ids in data/items.ts). */
export const UPGRADE_MATERIALS = ['mat_scrap', 'mat_neon_tube', 'mat_jade_chip', 'mat_dragon_scale'];
