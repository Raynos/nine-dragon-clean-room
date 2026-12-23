// Mission 11, The Count (missions/m11-m15.md, M11), for the page that plays missions (?m=11). The riverside with its queue and the pump pit; the drains under it
// are still to come, and say so.
import type { Beat, Game, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { unbuilt } from '../m8/staged';
import { M11, type M11Beat } from './beats';
import { carried } from './flame';
import { pit, pitted, sealed, six } from './pit';
import { dark, queue, queued, way } from './queue';
import { river } from './river';

const LEVEL = 11, later = unbuilt('The drains.');
const starts: Record<M11Beat, Beat> = { dark, queue, way, sealed, pit, six, forks: later, rope: later, drop: later, door: later, click: later, warm: later };
export const mission: Mission = {
  id: 'm11', beats: M11, starts, places: { riverside: { build: river }, drains: { build: river } }, scenes: { dark: 'dark', way: null }, armed: ['pit'], plain: M11.map((b) => b.id),
  // (his lamp, the queue and the men's pictures all stand there before he sees anything)
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); carried(game); queued(game); pitted(game); },
};
