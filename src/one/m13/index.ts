// Mission 13, Nobody Believes a Screen (missions/m11-m15.md, M13), for the page that plays missions (?m=13). The order is beats.ts's.
// The way out of the station is falls.ts, the gantry with the fight in the projector's beam bridge.ts, tea with Uncle Shing and Mrs Fong's cup studio.ts, the way
// down under the umbrella valley.ts. All of it is a first plain staging: every beat is named in `plain`.
import type { Beat, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { talk } from '../plain';
import { M13, type M13Beat } from './beats';
import { beam, bridge, film, isItOn, relay, wu } from './bridge';
import { climb, fall, falls, shaft } from './falls';
import { clinics, desk, lift, oneNight, slowly, studio, tea, valves } from './studio';
import { glide, oneWay, tenPast, valley } from './valley';

/** the story's level for it (story/quests/m13.json) */
export const LEVEL = 13;
export const mission: Mission = {
  id: 'm13', beats: M13, starts: { fall, climb, shaft, relay, ten: talk('m13/ten'), beam, 'is-it-on': isItOn, lift, tea, desk, 'one-night': oneNight, glide, 'ten-past': tenPast, 'one-way': oneWay, slowly, clinics } satisfies Record<M13Beat, Beat>,
  armed: ['shaft', 'beam'], places: { falls: { build: falls }, bridge: { build: bridge }, studio: { build: studio }, valley: { build: valley }, valves: { build: valves } }, plain: M13.map((b) => b.id),
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'bridge') { film(game); wu(game); } },
};
