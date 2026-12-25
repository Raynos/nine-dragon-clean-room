// What everything pays, for levels 1 to 20: formulas only. The table they make is in docs/research/v2-for-real/plan/
// zone.md, part 3.4, and tests/zone/pay.test.ts holds the two together.
import guesses from '../../story/guesses.json';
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
/** THE CURVE. How many plain foes make a level. The first three are written down, by the clock of a new player who was watched for ten minutes (22 Dec): he
 *  beats some 8 plain foes a minute at level 1 and 11 foes' worth after it, so level 2 comes after 3 minutes, 3 after 7 for one who only fights and between
 *  5 and 6 for one who also takes contracts (tests/zone/pace.test.ts plays it). From level 4 on it is 135, 165 and so on. Everything else that pays is a
 *  part of a level (SHARE) or so many plain foes (WORTH, CONTRACT), and a main mission is one level: to make levels slower or faster, change these two
 *  lines and nothing else */
const FIRST = [26, 44, 95] as const;
export const foesWorth = (level: number): number => FIRST[level - 1] ?? 15 + 30 * level;
/** experience from this level to the next. (At 20 there is none, and it is still what "a level" is worth) */
export const toNext = (level: number): number => foePays(level) * foesWorth(level);
/** experience in all that this level begins at */
export const levelAt = (level: number): number => { let sum = 0; for (let l = 1; l < level; l++) sum += toNext(l); return sum; };

/** what a foe in the street gives this hero. Its level is its own; far below his it is worth little */
export const foePay = (rank: Rank, foe: number, hero: number): Pay => ({ xp: foeXp(foe, hero) * WORTH[rank], coins: (2 + foe) * WORTH[rank] });
/** the coins in one pocket: about that many, never the same */
export const pocket = (coins: number, rng: Rng): number => Math.round(coins * rng.range(0.6, 1.4));

/** A main mission: one level's worth. Half is for the end of it, half is a purse its foes carry, and so are some coins.
 *  What the hero ran past is his at the end, so nobody has to fight for a level. The first mission's foes carry all of it: his first level comes
 *  while he fights, and not on the last picture. */
export const mission = (level: number): { end: Pay; purse: Pay } => {
  const xp = toNext(level), half = level === 1 ? xp : Math.floor(xp / 2);
  return { end: { xp: xp - half, coins: 40 + 20 * level }, purse: { xp: half, coins: Math.round(0.35 * (2 + level) * (level === MAX_LEVEL ? 120 : 24 + 6 * level)) } };
};
/** a part of the hero's level. The coins are guesses */
const SHARE = { side: 0.1, job: 0.02, event: 0.03 } as const;
/** in plain foes, over those he beats for it: work pays better than fighting whoever stands there. The same at every level, for it is there again and again */
const CONTRACT = 6;
export function errand(kind: keyof typeof SHARE | 'contract', hero: number): Pay {
  return { xp: kind === 'contract' ? foePays(hero) * CONTRACT : Math.round(toNext(hero) * SHARE[kind]), coins: Math.round((40 + 20 * hero) * guesses.coins[kind]) };
}

/** The first part of a side story that then waits for a mission: about a street fight's worth, and never less than what happens in the street. (Three minutes on a roof paid 74 XP, and a man who set upon him on the way there 208) */
export const PART = { share: 0.08, most: 200 } as const;
export function firstPart(hero: number): Pay { const { xp, coins } = errand('event', hero); return { xp: Math.max(xp, Math.min(PART.most, Math.round(toNext(hero) * PART.share))), coins }; }

/** Every second mission gives a piece: each slot twice, Fine to level 8 and Master after */
export function storyPiece(level: number): { slot: Slot; grade: Grade; level: number } | null {
  if (level % 2) return null;
  return { slot: SLOTS[(level / 2 - 1) % SLOTS.length], grade: level <= 8 ? 1 : 2, level };
}
