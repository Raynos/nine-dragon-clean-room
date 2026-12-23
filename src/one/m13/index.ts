// Mission 13, Nobody Believes a Screen (missions/m11-m15.md, M13), for the page that plays missions (?m=13). The order is beats.ts's.
// So far only the order and the talks. What is not built yet says so in one black line and goes on; it is named in `plain`.
import type { Beat, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { unbuilt } from '../m8/staged';
import { street } from '../m8/street';
import { talk } from '../plain';
import { M13, type M13Beat } from './beats';

/** the story's level for it (story/quests/m13.json) */
export const LEVEL = 13;
const missing = Object.fromEntries(M13.map((b) => [b.id, unbuilt('Nobody Believes a Screen.')])) as Record<M13Beat, Beat>, build = { build: street };
export const mission: Mission = {
  id: 'm13', beats: M13, starts: { ...missing, ten: talk('m13/ten'), tea: talk('m13/tea'), 'one-night': talk('m13/one-night'), 'one-way': talk('m13/one-way'), slowly: talk('m13/slowly') },
  places: { falls: build, bridge: build, studio: build, valley: build, valves: build }, plain: M13.map((b) => b.id),
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); },
};
