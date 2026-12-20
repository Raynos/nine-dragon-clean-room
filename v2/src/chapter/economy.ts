import { asks, ROOM, stow, UNIQUE_REWARDS, type Gear, type Item, type RewardId } from '../game/items';
import { MIN_XP, TOP_LEVEL, type ProgressSave } from '../game/progress';
import type { Quest } from '../quests/types';

export type ChapterSeller = 'seven' | 'smith';
interface Offer extends Item {
  seller: ChapterSeller;
  atLevel?: number;
  flag?: string;
  asking: number;
}

/** Listing numbers persist in the save. Owned items get their own positive numbers. */
const OFFERS: readonly Offer[] = [
  { id: -1, seller: 'seven', base: 'rail-jian', grade: 1, level: 1, asking: 34 },
  { id: -2, seller: 'seven', base: 'post-coat', grade: 1, level: 1, asking: 30 },
  { id: -3, seller: 'seven', base: 'step-boots', grade: 1, level: 1, asking: 42 },
  { id: -4, seller: 'seven', base: 'wrist-spring', grade: 2, level: 2, asking: 78, flag: 'switch-lit' },
  { id: -5, seller: 'seven', base: 'roof-boots', grade: 2, level: 3, asking: 92, flag: 'market-open', atLevel: 3 },
  { id: -6, seller: 'smith', base: 'tram-bow', grade: 1, level: 2, asking: 44, atLevel: 2 },
  { id: -7, seller: 'smith', base: 'plate-coat', grade: 1, level: 2, asking: 52, atLevel: 2 },
  { id: -8, seller: 'smith', base: 'carp-jian', grade: 2, level: 3, asking: 96, atLevel: 3 },
  { id: -9, seller: 'smith', base: 'visor-bow', grade: 2, level: 4, asking: 135, atLevel: 4 },
  { id: -10, seller: 'smith', base: 'plate-coat', grade: 3, level: 5, asking: 220, atLevel: 5 },
];

export function chapterStock(gear: Gear, level: number, flags: readonly string[], seller: ChapterSeller): Item[] {
  return OFFERS
    .filter((i) => i.seller === seller && level >= (i.atLevel ?? 1) && (!i.flag || flags.includes(i.flag)) && !gear.purchases.includes(i.id))
    .map(({ id, base, grade, level, asking }) => ({ id, base, grade, level, asking }));
}

/** Buys a listing from the active counter. The bag, coins and shelf update together. */
export function buyChapterItem(gear: Gear, progress: ProgressSave, listed: Item): boolean {
  const offer = OFFERS.find((i) => i.id === listed.id);
  if (!offer || gear.purchases.includes(offer.id) || gear.bag.length >= ROOM || progress.coins < asks(offer)) return false;
  const { base, grade, level } = offer;
  progress.coins -= asks(offer);
  gear.purchases.push(offer.id);
  stow(gear, { id: gear.next++, base, grade, level });
  return true;
}

export function grantReward(gear: Gear, id: RewardId): { item: Item; queued: boolean } | null {
  if (gear.rewards.includes(id)) return null;
  const item = { id: gear.next++, ...UNIQUE_REWARDS[id] };
  gear.rewards.push(id);
  return { item, queued: !stow(gear, item) };
}

/**
 * The main line has a minimum of level one at the end of Dead Drop,
 * then rises a level with each mission through Hawk. Only XP written
 * on required quest steps and completions counts toward the floor.
 */
export function chapterCompletionXp(quests: readonly Quest[], id: string): number {
  let mandatory = 0, level = 1;
  for (const q of quests) {
    if (!q.main) {
      if (q.id === id) return q.xp;
      continue;
    }
    mandatory += q.steps.reduce((sum, step) => sum + (step.xp ?? 0), 0) + q.xp;
    const shortfall = Math.max(0, MIN_XP[level - 1] - mandatory);
    if (q.id === id) return q.xp + shortfall;
    mandatory += shortfall;
    level = Math.min(TOP_LEVEL, level + 1);
  }
  return 0;
}
