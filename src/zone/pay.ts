// What everything pays, for levels 1 to 20: formulas only. The table they make is in docs/research/v2-for-real/plan/
// zone.md, part 3.4, and tests/zone/pay.test.ts holds the two together.
import { foeXp, MAX_LEVEL } from '../combat/balance';
import type { Rng } from '../core/rng';
import { SLOTS, type Grade, type Slot } from '../game/items';

export { MAX_LEVEL };
export interface Pay { xp: number; coins: number }
export type Rank = 'common' | 'elite' | 'rare' | 'boss';
/** in plain foes */
export const WORTH: Record<Rank, number> = { common: 1, elite: 5, rare: 8, boss: 12 };

/** a plain foe at the hero's own level */
export const foePays = (level: number): number => foeXp(level, level);
/** how many plain foes make a level */
export const foesWorth = (level: number): number => 24 + 6 * level;
/** experience from this level to the next. (At 20 there is none, and it is still what "a level" is worth) */
export const toNext = (level: number): number => foePays(level) * foesWorth(level);
/** experience in all that this level begins at */
export const levelAt = (level: number): number => { let sum = 0; for (let l = 1; l < level; l++) sum += toNext(l); return sum; };

/** what a foe in the street gives this hero. Its level is its own; far below his it is worth little */
export const foePay = (rank: Rank, foe: number, hero: number): Pay => ({ xp: foeXp(foe, hero) * WORTH[rank], coins: (2 + foe) * WORTH[rank] });
/** the coins in one pocket: about that many, never the same */
export const pocket = (coins: number, rng: Rng): number => Math.round(coins * rng.range(0.6, 1.4));

/** A main mission: one level's worth. Half is for the end of it, half is a purse its foes carry, and so are some coins.
 *  What the hero ran past is his at the end, so nobody has to fight for a level. */
export const mission = (level: number): { end: Pay; purse: Pay } => {
  const xp = toNext(level), half = Math.floor(xp / 2);
  return { end: { xp: xp - half, coins: 40 + 20 * level }, purse: { xp: half, coins: Math.round(0.35 * (2 + level) * (level === MAX_LEVEL ? 120 : foesWorth(level))) } };
};
/** [share of the hero's level, share of a mission's coins]. The coins are guesses: the plan gives only the first */
const SHARE = { side: [0.1, 0.5], job: [0.02, 0.15], event: [0.05, 0.3] } as const;
export function errand(kind: keyof typeof SHARE, hero: number): Pay {
  const [xp, coins] = SHARE[kind];
  return { xp: Math.round(toNext(hero) * xp), coins: Math.round((40 + 20 * hero) * coins) };
}

/** Every second mission gives a piece: each slot twice, Fine to level 8 and Master after */
export function storyPiece(level: number): { slot: Slot; grade: Grade; level: number } | null {
  if (level % 2) return null;
  return { slot: SLOTS[(level / 2 - 1) % SLOTS.length], grade: level <= 8 ? 1 : 2, level };
}
