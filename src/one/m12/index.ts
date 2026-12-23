// Mission 12, The First Station (missions/m11-m15.md, M12), for the page that plays missions (?m=12). The order is beats.ts's. Captain Yip's rules are yip.ts's.
// Every beat can be played; none is polished, and all of them are named in `plain`.
import type { Beat, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { M12, type M12Beat } from './beats';
import { helmets, knock, people, yip } from './captain';
import { c9, gate, later, rim, running } from './gate';
import { board, hall, supper, white } from './hall';
import { nave } from './nave';
import { bunks, cable, cast, doors, fiveSeconds, lamps, oneMan, telephone, tookAges, wen } from './supper';

/** the story's level for it (story/quests/m12.json) */
export const LEVEL = 12;
export const mission: Mission = {
  id: 'm12', beats: M12, starts: { knock, helmets, yip, doors, telephone, 'one-man': oneMan, rim, gate, c9, running, bunks, 'took-ages': tookAges, wen, lamps, 'five-seconds': fiveSeconds, cable } satisfies Record<M12Beat, Beat>, scenes: { knock: 'wall', yip: 'walkway', doors: null, telephone: 'telephone', 'one-man': null, c9: null, lamps: 'board' }, retry: { yip: 'walkway' }, armed: ['yip'], places: { nave: { build: nave }, hall: { build: hall } }, plain: M12.map((b) => b.id),
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'nave') { people(game); later(game); } else { cast(game); board(game); white(game); supper(game); } },
};
