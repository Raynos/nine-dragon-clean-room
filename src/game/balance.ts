// Balance of Nine Dragon Stack: pure numbers and formulas, no state.
//
// Everything grows 13% per level (levelScale) except XP (15%) and the weapon tier (+22% per tier).
// Enemy hp assumes the weapon tier a player following the main quest has at that level
// (expectedTier: 1 at lv1 -> 5 at lv20), so a same-level normal dies in ~4 jian light hits
// and hits the player 9 times to kill.
//
// Path: city 5 (lv1-3) -> 4,6 (4-6) -> 3,7 (7-9) -> 2,8 (10-12) -> 1 (13-15, fort + restaurant)
//       -> 9 (16-18, pagoda) -> final boss at 20.
// Kills/level rise 7 -> 16 and give 55% of the XP; quests give the other 45% (questXp).
// ~230 kills x ~12 s + ~45 min of travel, talk and set pieces = ~90 min playthrough.
//
//  lv | to next | kills | mob xp | mob hp | mob dmg | pl hp | jian hit (exp. tier)
//   1 |     250 |   7.0 |     20 |     40 |      11 |   100 |  10 (t1.0)
//   2 |     310 |   7.5 |     23 |     47 |      13 |   113 |  12 (t1.2)
//   3 |     380 |   8.0 |     26 |     56 |      14 |   128 |  14 (t1.4)
//   4 |     460 |   8.5 |     30 |     66 |      16 |   144 |  16 (t1.6)
//   5 |     570 |   9.0 |     35 |     77 |      18 |   163 |  19 (t1.8)
//   6 |     690 |   9.5 |     40 |     91 |      20 |   184 |  23 (t2.1)
//   7 |     840 |  10.0 |     46 |    106 |      23 |   208 |  27 (t2.3)
//   8 |    1010 |  10.5 |     53 |    125 |      26 |   235 |  31 (t2.5)
//   9 |    1220 |  11.0 |     61 |    146 |      30 |   266 |  36 (t2.7)
//  10 |    1460 |  11.5 |     70 |    170 |      33 |   300 |  43 (t2.9)
//  11 |    1770 |  12.0 |     81 |    199 |      38 |   339 |  50 (t3.1)
//  12 |    2110 |  12.5 |     93 |    232 |      43 |   384 |  58 (t3.3)
//  13 |    2530 |  13.0 |    107 |    270 |      48 |   433 |  67 (t3.5)
//  14 |    3020 |  13.5 |    123 |    314 |      54 |   490 |  78 (t3.7)
//  15 |    3610 |  14.0 |    142 |    365 |      61 |   553 |  91 (t3.9)
//  16 |    4300 |  14.5 |    163 |    424 |      69 |   625 | 106 (t4.2)
//  17 |    5100 |  15.0 |    187 |    492 |      79 |   707 | 123 (t4.4)
//  18 |    6060 |  15.5 |    215 |    571 |      89 |   799 | 143 (t4.6)
//  19 |    7210 |  16.0 |    248 |    662 |     100 |   902 | 165 (t4.8)
//  20 |     max |     - |    285 |    767 |     113 |  1020 | 192 (t5.0)
// Elite / boss types carry their size in hpMul/dmgMul/xpMul (elites ~4x hp, bosses ~25x hp / 1.6x dmg);
// rollEnemy(opts.elite) promotes a normal type by ELITE (x4 hp, x1.4 dmg, x3.5 xp).
// Rare variants replace hpMul/dmgMul with their own and give x2 xp.

import type { EnemySpec, EnemyTypeDef, GameState, ItemDef, LootDrop, LootTableDef, PlayerStats, QuestDef, WeaponDef } from './types';

export const MAX_LEVEL = 20;
const GROWTH = 1.13;
const XP_GROWTH = 1.15;
export const TIER_STEP = 0.22;
export const MAX_TIER = 5;
/** share of total XP that comes from kills; the rest is quests */
export const KILL_XP_SHARE = 0.55;

export const ELITE = { hp: 4, dmg: 1.4, xp: 3.5, cash: 3, loot: 2 };
/** hp/dmg/xp are the guide for boss type data; the engine applies only cash/loot */
export const BOSS = { hp: 25, dmg: 1.6, xp: 15, cash: 8, loot: 3 };
export const RARE_XP = 2;
const CRIT_BASE = 0.05;
const CRIT_MUL = 1.75;
const BACKSTAB_MUL = 1.5;
const AIRBORNE_MUL = 1.15;
export const CHARGED_MUL = 2;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const round10 = (v: number) => Math.round(v / 10) * 10;

export function levelScale(level: number): number {
  return Math.pow(GROWTH, clamp(level, 1, MAX_LEVEL) - 1);
}

export function tierMul(tier: number): number {
  return 1 + TIER_STEP * (clamp(tier, 1, MAX_TIER) - 1);
}

/** The (fractional) weapon tier a main-quest player has at this level: 1 at lv1, 5 at lv20. */
export function expectedTier(level: number): number {
  return 1 + ((clamp(level, 1, MAX_LEVEL) - 1) * (MAX_TIER - 1)) / (MAX_LEVEL - 1);
}

/** Same-level normal kills per level the curve is built on: 7 at lv1 rising to 16 at lv19. */
export function killsPerLevel(level: number): number {
  return 7 + ((clamp(level, 1, MAX_LEVEL - 1) - 1) * 9) / 18;
}

/** XP of a same-level normal enemy (xpMul 1). */
export function enemyXp(level: number): number {
  return Math.round(20 * Math.pow(XP_GROWTH, clamp(level, 1, MAX_LEVEL) - 1));
}

/** XP needed to go from `level` to `level + 1`. 0 at max level. */
export function xpToNext(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return round10((killsPerLevel(level) * enemyXp(level)) / KILL_XP_SHARE);
}

/** Total XP from level 1 to reaching `level`. */
export function totalXpTo(level: number): number {
  let t = 0;
  for (let l = 1; l < Math.min(level, MAX_LEVEL); l++) t += xpToNext(l);
  return t;
}

/**
 * Quest XP (used whenever a QuestDef leaves reward.xp out, which the shipped quests all do): a share of
 * the bar at the quest's level, so it keeps pace with the 15%-per-level curve. Kills carry the rest; the
 * playthrough bot (tests/playthrough.test.ts) measures ~60% kills / ~40% quests and happenings for the
 * main line plus a third of the side content, which reaches the final boss at 19-20.
 */
export function questXp(level: number, kind: QuestDef['kind']): number {
  const share = kind === 'main' ? 0.4 : kind === 'side' ? 0.2 : 0.12;
  return round10(xpToNext(Math.min(level, MAX_LEVEL - 1)) * share);
}

// ---------------------------------------------------------------- player

export const BASE_HP = 100;
export const BASE_STAMINA = 100;

export interface StatBonuses {
  /** summed charm values by stat */
  charms: Partial<Record<'damage' | 'defense' | 'crit' | 'hp' | 'lifesteal' | 'glide' | 'grapple', number>>;
  /** multiplied buff muls by stat */
  buffs: Partial<Record<'damage' | 'defense' | 'speed' | 'crit', number>>;
}

export function playerStats(level: number, bonus?: StatBonuses): PlayerStats {
  const c = bonus?.charms ?? {};
  const b = bonus?.buffs ?? {};
  const s = levelScale(level);
  // a defense buff of mul m divides incoming damage by m
  const charmDef = clamp(c.defense ?? 0, 0, 0.6);
  const defense = clamp(1 - (1 - charmDef) / (b.defense ?? 1), 0, 0.75);
  return {
    maxHp: Math.round(BASE_HP * s * (1 + (c.hp ?? 0))),
    damageMul: s * (1 + (c.damage ?? 0)) * (b.damage ?? 1),
    defense,
    critChance: clamp((CRIT_BASE + (c.crit ?? 0)) * (b.crit ?? 1), 0, 0.75),
    critMul: CRIT_MUL,
    maxStamina: BASE_STAMINA + 2 * (clamp(level, 1, MAX_LEVEL) - 1),
  };
}

// ---------------------------------------------------------------- enemies

export const JIAN_BASE = 10;
const HITS_TO_KILL = 4;
const HITS_TO_DIE = 9;

/** hp of a same-level normal enemy with hpMul 1 */
export function enemyBaseHp(level: number): number {
  return Math.round(HITS_TO_KILL * JIAN_BASE * levelScale(level) * tierMul(expectedTier(level)));
}

/** damage of a standard attack of a same-level normal enemy with dmgMul 1 */
export function enemyBaseDamage(level: number): number {
  return Math.round((BASE_HP * levelScale(level)) / HITS_TO_DIE);
}

export interface RollOpts {
  elite?: boolean;
  forceRare?: boolean;
  /** multiplies the rare chance (happenings, charms) */
  rareChanceMul?: number;
}

/** Roll a concrete enemy. Level defaults to a uniform pick inside the type's band. */
export function rollEnemy(type: EnemyTypeDef, level: number | undefined, rng: () => number, opts: RollOpts = {}): EnemySpec {
  const lv = clamp(Math.round(level ?? type.minLevel + Math.floor(rng() * (type.maxLevel - type.minLevel + 1))), 1, MAX_LEVEL);
  const rare = !!type.rare && (opts.forceRare || rng() < type.rare.chance * (opts.rareChanceMul ?? 1));
  const boss = !!type.boss;
  const elite = !boss && (!!type.elite || !!opts.elite);
  // elite / boss types carry their own multipliers; rare multipliers replace the type's
  let hp = enemyBaseHp(lv) * (rare && type.rare ? type.rare.hpMul : type.hpMul);
  let dmg = enemyBaseDamage(lv) * (rare && type.rare ? type.rare.dmgMul : type.dmgMul);
  let xp = enemyXp(lv) * type.xpMul * (rare ? RARE_XP : 1);
  if (elite && !type.elite) { hp *= ELITE.hp; dmg *= ELITE.dmg; xp *= ELITE.xp; }
  return {
    typeId: type.id,
    archetype: type.archetype,
    name: rare && type.rare ? type.rare.name : type.name,
    zh: rare && type.rare ? type.rare.zh : type.zh,
    level: lv,
    maxHp: Math.max(1, Math.round(hp)),
    damage: Math.max(1, Math.round(dmg)),
    poise: boss ? Math.max(type.poise, 0.9) : elite ? Math.max(type.poise, 0.6) : type.poise,
    xp: Math.max(1, Math.round(xp)),
    rare,
    elite,
    boss,
    tint: rare && type.rare ? type.rare.tint : undefined,
    lootTable: type.lootTable,
  };
}

// ---------------------------------------------------------------- level difference

/** XP multiplier for killing an enemy `enemyLevel` as a player of `playerLevel`. */
export function xpLevelMul(enemyLevel: number, playerLevel: number): number {
  const d = enemyLevel - playerLevel;
  if (d >= 1) return 1 + 0.1 * Math.min(d, 4);
  if (d >= -2) return 1;
  if (d === -3) return 0.6;
  if (d === -4) return 0.3;
  return 0.1;
}

/** Grey enemies (5+ levels below) give a tenth of the XP. */
export function isGrey(enemyLevel: number, playerLevel: number): boolean {
  return playerLevel - enemyLevel >= 5;
}

/** Enemies 3+ levels above the player hit harder... */
export function overLevelDamageMul(enemyLevel: number, playerLevel: number): number {
  const d = enemyLevel - playerLevel;
  return d >= 3 ? 1 + 0.15 * (d - 2) : 1;
}

/** ...and take less. */
export function overLevelTakenMul(enemyLevel: number, playerLevel: number): number {
  const d = enemyLevel - playerLevel;
  return d >= 3 ? Math.max(0.4, 1 - 0.1 * (d - 2)) : 1;
}

// ---------------------------------------------------------------- damage

export interface PlayerHitArgs {
  state: Pick<GameState, 'level'>;
  stats: PlayerStats;
  weapon: WeaponDef;
  tier: number;
  /** move multiplier from the runtime's move set (light 1, heavy ~1.8, finisher ~2.5 ...) */
  moveMul: number;
  target: EnemySpec;
  rng: () => number;
  backstab?: boolean;
  airborne?: boolean;
  charged?: boolean;
}

/** One hit / one projectile of the player on an enemy. Backstabs always crit. Variance ±10%. */
export function playerHit(a: PlayerHitArgs): { amount: number; crit: boolean } {
  const variance = 0.9 + 0.2 * a.rng();
  const crit = !!a.backstab || a.rng() < a.stats.critChance;
  let dmg = a.weapon.baseDamage * tierMul(a.tier) * a.stats.damageMul * a.moveMul * variance;
  if (a.backstab) dmg *= BACKSTAB_MUL;
  if (a.airborne) dmg *= AIRBORNE_MUL;
  if (a.charged) dmg *= CHARGED_MUL;
  if (crit) dmg *= a.stats.critMul;
  dmg *= overLevelTakenMul(a.target.level, a.state.level);
  return { amount: Math.max(1, Math.round(dmg)), crit };
}

/** Damage the player takes from one enemy attack (`mul` = the attack's multiplier), after defense. */
export function enemyHit(spec: EnemySpec, mul: number, stats: PlayerStats, playerLevel?: number): number {
  const lvMul = playerLevel === undefined ? 1 : overLevelDamageMul(spec.level, playerLevel);
  return Math.max(1, Math.round(spec.damage * mul * lvMul * (1 - stats.defense)));
}

// ---------------------------------------------------------------- loot

export function cashScale(level: number): number {
  return 1 + 0.2 * (clamp(level, 1, MAX_LEVEL) - 1);
}

export interface LootOpts { elite?: boolean; boss?: boolean; rare?: boolean; }

/** One kill's loot: scaled cash + independent item rolls. Rares double item chances, elites/bosses more. */
export function rollLoot(table: LootTableDef, level: number, rng: () => number, o: LootOpts = {}): LootDrop[] {
  const cashMul = cashScale(level) * (o.boss ? BOSS.cash : o.elite ? ELITE.cash : 1) * (o.rare ? 2 : 1);
  const chanceMul = (o.boss ? BOSS.loot : o.elite ? ELITE.loot : 1) * (o.rare ? 2 : 1);
  const drops: LootDrop[] = [];
  const [lo, hi] = table.cash;
  const cash = Math.round((lo + rng() * (hi - lo)) * cashMul);
  if (cash > 0) drops.push({ cash, count: 1 });
  for (const r of table.rolls) {
    if (rng() >= Math.min(1, r.chance * chanceMul)) continue;
    const min = r.min ?? 1;
    const max = r.max ?? min;
    drops.push({ itemId: r.item, count: min + Math.floor(rng() * (max - min + 1)) });
  }
  return drops;
}

// ---------------------------------------------------------------- weapon upgrades

const UPGRADE_CASH = [200, 600, 1500, 3500];

/** Cost to raise a weapon from `tier` to `tier + 1`; null at max tier or not owned. */
export function upgradeCost(tier: number, materials: string[]): { cash: number; materials: { id: string; count: number }[] } | null {
  if (tier < 1 || tier >= MAX_TIER) return null;
  const mats: { id: string; count: number }[] = [];
  const id = materials[tier - 1];
  if (id) mats.push({ id, count: 2 + tier });
  return { cash: UPGRADE_CASH[tier - 1], materials: mats };
}

/** Picks four upgrade materials from the item list: weapon parts first, then materials, cheapest first. */
export function pickUpgradeMaterials(items: ItemDef[]): string[] {
  const byCost = (a: ItemDef, b: ItemDef) => a.rarity - b.rarity || a.value - b.value || a.id.localeCompare(b.id);
  const parts = items.filter((i) => i.kind === 'weapon_part').sort(byCost);
  const mats = items.filter((i) => i.kind === 'material').sort(byCost);
  const pool = parts.length >= 4 ? parts : [...parts, ...mats].sort(byCost);
  if (pool.length === 0) return [];
  const out: string[] = [];
  for (let t = 0; t < 4; t++) out.push(pool[Math.min(pool.length - 1, Math.round((t * (pool.length - 1)) / 3))].id);
  return out;
}

/** Tier a weapon arrives at when the quest hands it out, so late weapons are not behind the curve. */
export function grantTier(level: number): number {
  return clamp(Math.floor(expectedTier(level)), 1, MAX_TIER);
}

/** Cash lost on death. */
export function deathPenalty(cash: number): number {
  return Math.floor(cash * 0.05);
}
