// Whose heads are worked out while the site is built: everybody the game knows before it begins. A person added to one of
// these lists is in the file with the next build, with nothing to do by hand. Only the bake reads this.
import { CAST } from '../../hero/cast';
import { MAGPIE } from '../game/magpie';
import { GANG } from '../hero/gang';
import type { Tier } from '../hero/params';
import { NAMED, storyTier } from '../hero/trades';
import type { Who } from './file';
import { SQUARE_HEADS } from './parts';

/** The Stack phone can fetch its opening actors without the other proof and campaign heads. */
export const PARTS = ['first', 'rest', 'stack', 'square', 'cleavers'] as const;
export type Part = (typeof PARTS)[number];
export type Screen = 'phone' | 'desktop';

export function whose(screen: Screen, part: Part): Who[] {
  const hero: Tier = screen === 'phone' ? 'heroPhone' : 'hero', npc: Tier = screen === 'phone' ? 'npcPhone' : 'npc';
  if (part === 'stack') return [{ ...CAST.courier, tier: hero }, { ...MAGPIE, tier: npc }];
  if (part === 'square') return SQUARE_HEADS.map(id => ({ ...NAMED[id], tier: storyTier(id, screen) }));
  if (part === 'cleavers') return GANG.cleaver_boy.map(r => ({ ...r, tier: npc }));
  return part === 'first'
    ? [...[CAST.courier, CAST.grandpa, CAST.girl].map((r) => ({ ...r, tier: hero })), { ...MAGPIE, tier: npc }]
    : [...Object.entries(GANG).filter(([kind]) => screen !== 'phone' || kind !== 'cleaver_boy')
        .flatMap(([, roles]) => roles.map(r => ({ ...r, tier: npc }))),
      ...Object.entries(NAMED).filter(([id]) => screen !== 'phone' || !SQUARE_HEADS.some(key => key === id))
        .map(([id, r]) => ({ ...r, tier: storyTier(id, screen) }))];
}
