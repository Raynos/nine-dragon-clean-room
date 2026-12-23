// Mission 17, The Cut (missions/m16-m20.md, M17), for the page that plays missions (?m=17). The order is beats.ts's.
// The ledge in the cloud is ledge.ts, the ballroom and the dance with Miss Kwan ballroom.ts (her rules: kwan.ts), the cells cells.ts, and garden.ts has all the rest: Ho,
// the footbridge (rank.ts) and General Mok at the pool (his rules: mok.ts). A first plain staging: every beat is named in `plain`.
import type { Beat, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { ballroom, cast as guests, chair, chorus, coat, figure, hold } from './ballroom';
import { M17, type M17Beat } from './beats';
import { cells, doors, longCell, onHerBackBeat } from './cells';
import { before, breaks, cast, cut, draw, footbridgeBeat, garden, hers, ho, leaveItOff, stair, stamp } from './garden';
import { cloud, ledge } from './ledge';

/** the story's level for it (story/quests/m17.json) */
export const LEVEL = 17;
export const mission: Mission = {
  id: 'm17', beats: M17, starts: { cloud, coat, hold, figure, chorus, chair, stair, ho, doors, 'on-her-back': onHerBackBeat, 'long-cell': longCell, footbridge: footbridgeBeat, before, cut, draw, break: breaks, hers, stamp, 'leave-it-off': leaveItOff } satisfies Record<M17Beat, Beat>,
  armed: ['footbridge', 'cut', 'draw', 'hers'], places: { ledge: { build: ledge }, ballroom: { build: ballroom }, garden: { build: garden }, cells: { build: cells } }, plain: M17.map((b) => b.id), after: 'street-after', ends: 'lawn',
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'ballroom') guests(game); if (game.id === 'garden') cast(game); },
};
