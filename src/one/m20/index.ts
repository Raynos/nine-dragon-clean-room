// Mission 20, Both Hands (missions/m16-m20.md, M20), for the page that plays missions (?m=20), as far as it goes without the endings: the last clash, the choice, the
// switch and what comes after are the owner's and are not here. A first plain staging: every beat is named in `plain`.
import type { Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import type { Beat as Listed } from '../run';
import { stairs } from './stairs';
import { stairsOne, stairsTwo } from './windows';

/** the story's level for it (story/quests/m20.json) */
export const LEVEL = 20;
export const M20 = [
  { id: 'stairs-one', place: 'stairs', goal: true, step: 'tower' }, { id: 'stairs-two', place: 'stairs', goal: true, step: 'tower' },
] as const satisfies readonly Listed[];
export const mission: Mission = {
  id: 'm20', beats: M20, places: { stairs: { build: stairs } }, starts: { 'stairs-one': stairsOne, 'stairs-two': stairsTwo }, scenes: { 'stairs-one': 'windows', 'stairs-two': 'windows' }, plain: M20.map((b) => b.id),
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); },
};
