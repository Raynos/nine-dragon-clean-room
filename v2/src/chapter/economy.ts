import { asks, ROOM, stow, UNIQUE_REWARDS, type Gear, type Item, type RewardId } from '../game/items';
import { MIN_XP, TOP_LEVEL, type ProgressSave } from '../game/progress';
import type { Quest } from '../quests/types';

export type ChapterSeller = 'seven' | 'smith' | 'pang' | 'ho' | 'fei' | 'fong' | 'chow';
interface Offer extends Item {
  seller: ChapterSeller;
  atLevel?: number;
  flag?: string;
  asking: number;
  /** seconds of city play before another can be had */
  restock?: number;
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
  { id: -11, seller: 'pang', base: 'tram-bow', grade: 1, level: 2, asking: 39, restock: 160 },
  { id: -12, seller: 'pang', base: 'post-coat', grade: 2, level: 2, asking: 82, restock: 250 },
  { id: -13, seller: 'pang', base: 'visor-bow', grade: 2, level: 3, asking: 97, atLevel: 3, flag: 'station-footbridge', restock: 250 },
  { id: -14, seller: 'ho', base: 'carp-jian', grade: 1, level: 3, asking: 56, restock: 180 },
  { id: -15, seller: 'ho', base: 'reed-hat', grade: 2, level: 3, asking: 85, restock: 240 },
  { id: -16, seller: 'ho', base: 'roof-boots', grade: 2, level: 4, asking: 104, flag: 'kite-spool', restock: 250 },
  { id: -17, seller: 'fei', base: 'step-boots', grade: 2, level: 4, asking: 84, restock: 165 },
  { id: -18, seller: 'fei', base: 'roof-boots', grade: 2, level: 5, asking: 111, atLevel: 4, restock: 250 },
  { id: -19, seller: 'fei', base: 'roof-boots', grade: 3, level: 5, asking: 196, flag: 'brake-strap', restock: 280 },
  { id: -20, seller: 'fong', base: 'post-coat', grade: 2, level: 5, asking: 96, restock: 175 },
  { id: -21, seller: 'fong', base: 'opera-hat', grade: 2, level: 5, asking: 113, restock: 245 },
  { id: -22, seller: 'fong', base: 'plate-coat', grade: 3, level: 5, asking: 209, flag: 'archive-files-returned', restock: 265 },
  { id: -23, seller: 'chow', base: 'rail-jian', grade: 2, level: 6, asking: 102, restock: 180 },
  { id: -24, seller: 'chow', base: 'visor-bow', grade: 3, level: 6, asking: 215, restock: 250 },
  { id: -25, seller: 'chow', base: 'wrist-spring', grade: 3, level: 6, asking: 161, flag: 'heat-crawlway', restock: 265 },
  { id: -26, seller: 'smith', base: 'rail-jian', grade: 1, level: 2, asking: 47, atLevel: 2, restock: 165 },
];

function available(i: Offer, gear: Gear, now: number): boolean {
  return i.restock ? now >= (gear.restock[i.id] ?? 0) : !gear.purchases.includes(i.id);
}

export function chapterStock(gear: Gear, level: number, flags: readonly string[], seller: ChapterSeller, now = 0): Item[] {
  return OFFERS
    .filter((i) => i.seller === seller && level >= (i.atLevel ?? 1) && (!i.flag || flags.includes(i.flag)) && available(i, gear, now))
    .map(({ id, base, grade, level, asking }) => ({ id, base, grade, level, asking }));
}

/** Buys a listing from the active counter. The bag, coins and shelf update together. */
export function buyChapterItem(gear: Gear, progress: ProgressSave, listed: Item, now = 0): boolean {
  const offer = OFFERS.find((i) => i.id === listed.id);
  if (!offer || !available(offer, gear, now) || gear.bag.length >= ROOM || progress.coins < asks(offer)) return false;
  const { base, grade, level } = offer;
  progress.coins -= asks(offer);
  if (offer.restock) gear.restock[offer.id] = now + offer.restock;
  else gear.purchases.push(offer.id);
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
