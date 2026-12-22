// How fights scale with level: pure numbers and formulas. Ported from V1's game/balance.ts (13% a level,
// 22% a weapon tier), with a foe worth eight jian lights, not four, and a hero who falls to six plain hits,
// not nine: R1 found "in band nobody dies", so level 1 has bite.
export const MAX_LEVEL = 20;
const GROWTH = 1.13;
const TIER_STEP = 0.22;
/** the weapon the main quest gives at level 20 */
const MAX_TIER = 5;
/** what gear and a honed edge may add over it: without this the best blade faded to nothing at level 20 */
const OVER = 1.5;
const BASE_HP = 100;
/** damage of one plain jian light at level 1, tier 1: the yardstick for every other number */
const YARDSTICK = 10;
const HITS_TO_KILL = 8;
const HITS_TO_DIE = 6;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export const levelScale = (level: number): number => Math.pow(GROWTH, clamp(level, 1, MAX_LEVEL) - 1);
export const tierMul = (tier: number): number => 1 + TIER_STEP * (clamp(tier, 1, MAX_TIER + OVER) - 1);
/** the weapon tier a hero on the main quest has at this level: 1 at level 1, 5 at level 20 */
export const expectedTier = (level: number): number => 1 + ((clamp(level, 1, MAX_LEVEL) - 1) * (MAX_TIER - 1)) / (MAX_LEVEL - 1);

export const heroHp = (level: number): number => Math.round(BASE_HP * levelScale(level));
/** hp of a plain foe of this level */
export const foeHp = (level: number): number => HITS_TO_KILL * YARDSTICK * levelScale(level) * tierMul(expectedTier(level));
/** blows bite a little more each level, up to level 6 and on: six plain ones fell a level 1, fewer than five a level 6 */
export const bite = (level: number): number => 1 + 0.05 * (clamp(level, 1, 6) - 1);
/** damage of a plain blow from a foe of this level */
export const foeDamage = (level: number): number => (BASE_HP * levelScale(level) * bite(level)) / HITS_TO_DIE;
/** how hard foes press: the length of their rests between attacks, against the table */
export const restScale = (level: number): number => 1.15 - 0.07 * (clamp(level, 1, 6) - 1);

/** foes three or more levels above the hero hit harder ... */
export const overLevelHits = (foe: number, hero: number): number => 1 + 0.15 * Math.max(0, foe - hero - 2);
/** ... and take less */
export const overLevelTakes = (foe: number, hero: number): number => Math.max(0.4, 1 - 0.1 * Math.max(0, foe - hero - 2));

export const CRIT_MUL = 1.75;
export const BEHIND_MUL = 1.5;

export interface HeroBlow { heroLevel: number; foeLevel: number; tier: number; base: number; mul: number; behind?: boolean; crit?: boolean; /** 0..1 */ roll: number }
/** one hit of the hero's on a foe; it varies by 8% */
export function heroHit(b: HeroBlow): number {
  let d = b.base * tierMul(b.tier) * levelScale(b.heroLevel) * b.mul * (0.92 + 0.16 * b.roll);
  if (b.behind) d *= BEHIND_MUL;
  if (b.crit) d *= CRIT_MUL;
  return Math.max(1, Math.round(d * overLevelTakes(b.foeLevel, b.heroLevel)));
}
/** one hit of a foe's on the hero */
export const foeHit = (foeLevel: number, heroLevel: number, mul: number): number => Math.max(1, Math.round(foeDamage(foeLevel) * mul * overLevelHits(foeLevel, heroLevel)));

/** XP of a plain foe at the hero's own level, and what a level apart does to it (V1) */
export function foeXp(foe: number, hero: number): number {
  const d = foe - hero;
  return Math.round(20 * Math.pow(1.15, clamp(foe, 1, MAX_LEVEL) - 1) * (d >= 1 ? 1 + 0.1 * Math.min(d, 4) : d === 0 ? 1 : d === -1 ? 0.8 : d === -2 ? 0.3 : d === -3 ? 0.15 : 0.05));
}
