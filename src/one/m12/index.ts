// Mission 12, The First Station (missions/m11-m15.md, M12), for the page that plays missions (?m=12). The order is beats.ts's. Captain Yip's rules are yip.ts's.
// What is not built yet says so in one black line and goes on; it is named in `plain`.
import type { Beat, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { unbuilt } from '../m8/staged';
import { street } from '../m8/street';
import { M12, type M12Beat } from './beats';
import { helmets, knock, people, yip } from './captain';
import { nave } from './nave';

/** the story's level for it (story/quests/m12.json) */
export const LEVEL = 12;
const missing = Object.fromEntries(M12.map((b) => [b.id, unbuilt('The First Station.')])) as Record<M12Beat, Beat>;
export const mission: Mission = {
  id: 'm12', beats: M12, starts: { ...missing, knock, helmets, yip }, scenes: { knock: 'wall', yip: 'walkway' }, retry: { yip: 'walkway' }, armed: ['yip'], places: { nave: { build: nave }, hall: { build: street } }, plain: M12.map((b) => b.id),
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'nave') people(game); },
};
