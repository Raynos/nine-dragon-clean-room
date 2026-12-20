// Whose heads are worked out while the site is built: everybody the game knows before it begins. A person added to one of
// these lists is in the file with the next build, with nothing to do by hand. Only the bake reads this.
import { CAST } from '../../hero/cast';
import { MAGPIE } from '../game/magpie';
import { GANG } from '../hero/gang';
import { COURIER_OUTFIT } from '../hero/garments';
import type { Tier } from '../hero/params';
import { NAMED, storyTier } from '../hero/trades';
import type { Who } from './file';

/** `first`: those the page itself puts together before play. `rest`: those the worker makes (town/tailor.ts) */
export const PARTS = ['first', 'rest'] as const;
export type Part = (typeof PARTS)[number];
export type Screen = 'phone' | 'desktop';

export function whose(screen: Screen, part: Part): Who[] {
  const hero: Tier = screen === 'phone' ? 'heroPhone' : 'hero', npc: Tier = screen === 'phone' ? 'npcPhone' : 'npc';
  return part === 'first'
    ? [{ params: {}, seed: 1, tier: hero, outfit: COURIER_OUTFIT }, ...[CAST.grandpa, CAST.girl].map((r) => ({ ...r, tier: hero })), { ...MAGPIE, tier: npc }]
    : [...Object.values(GANG).flat().map(r => ({ ...r, tier: npc })),
      ...Object.entries(NAMED).map(([id, r]) => ({ ...r, tier: storyTier(id, screen) }))];
}
