// Mission 11, The Count (missions/m11-m15.md, M11), for the page that plays missions (?m=11). Two places: the riverside with its queue and the pump pit, and
// the drains under it, down to the iron door and the dry stair behind it.
import type { Beat, Game, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { M11, type M11Beat } from './beats';
import { click, door, doored, warm } from './door';
import { drains } from './drains';
import { carried } from './flame';
import { drained, drop, forks, rope } from './line';
import { pit, pitted, sealed, six } from './pit';
import { dark, queue, queued, way } from './queue';
import { river } from './river';

const LEVEL = 11;
const starts: Record<M11Beat, Beat> = { dark, queue, way, sealed, pit, six, forks, rope, drop, door, click, warm };
export const mission: Mission = {
  id: 'm11', beats: M11, starts, places: { riverside: { build: river }, drains: { build: drains } }, scenes: { dark: 'dark', way: null, forks: null }, armed: ['pit', 'door'], plain: M11.map((b) => b.id),
  // (his lamp, the queue and the men's pictures all stand there before he sees anything)
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); carried(game); if (game.id === 'drains') { drained(game); doored(game); } else { queued(game); pitted(game); } },
};
