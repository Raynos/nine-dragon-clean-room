// Mission 6, One More Cut: what the page plays for each of its beats (pages/one/README.md). The order is beats.ts's, the roof is roof.ts's, the fall is
// the kit's house (fall.ts), and the rest is way.ts's.
import { film } from '../../../pages/one/film';
import type { Beat, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { M6, type M6Beat } from './beats';
import { below, Cast, type Who } from './cast';
import { fall, houseLamps } from './fall';
import { cartThings, painted } from '../../look/terrace/furnish';
import { house, red, street, theatre } from './ground';
import { herBody } from './her';
import { Laden } from './laden';
import { cart, doorLamp, exchange, free } from './roof';
import { neighbours, terrace } from '../../look/terrace/terrace';
import { across } from './across';
import { awaited } from './after';
import { c7 } from './drop';
import { door, hand, hisPlay, hoist, lastScene, out, race, supper, wall } from './way';
import { c8 } from './shutter';

const STARTS: Record<M6Beat, Beat> = {
  door, race, platform: hoist, 'last-scene': film('last-scene', lastScene), 'his-play': hisPlay, supper, wall, exchange, free, cart, c7: film('c7', c7),
  'open-room': fall('open-room'), well: fall('well'), corridor: fall('corridor'), 'one-stair': fall('one-stair'), 'old-floors': fall('old-floors'), theatre: out, c8: film('c8', c8), 'another-hand': hand,
};
/** the story's level for it (story/quests/m6.json) */
const LEVEL = 6;

export const mission: Mission = {
  id: 'm6', beats: M6, starts: STARTS, places: { terrace: { build: terrace }, block: { build: red }, fall: { build: house }, theatre: { build: theatre }, street: { build: street } },
  scenes: { door: null, race: 'way-up', 'last-scene': null, exchange: 'stair-head', c7: null, 'open-room': 'fall', 'old-floors': null, theatre: null, c8: null, 'another-hand': null }, streets: { door: 'street-before' }, retry: { exchange: 'stair-head' }, after: 'street-after', ends: 'start',
  async opened(game) {
    game.fight.fighter.grow(LEVEL, expectedTier(LEVEL));
    const who: Partial<Record<string, readonly Who[]>> = { terrace: ['kang', 'yun', 'fei'], block: ['yun', 'ho'], theatre: ['kang'] };
    await Promise.all([game.id === 'terrace' && neighbours(game), painted() && Cast.of(game).peopled(who[game.id] ?? []), game.id === 'block' && cartThings().catch(() => null), painted() && game.id === 'street' && awaited(game).catch(() => null), painted() && game.id === 'theatre' && across(game)]);
    if (game.id === 'block' || game.id === 'fall' || game.id === 'theatre' || game.id === 'street') { game.zhen = await herBody(); below(game, game.zhen); }
    if (painted() && game.id === 'block') doorLamp(game);
    if (painted() && game.id === 'fall') houseLamps(game);
    if (painted() && (game.id === 'fall' || game.id === 'theatre')) Laden.ready(game, game.id === 'fall' ? ['peng', 'lok', 'sister'] : ['lok', 'sister']);
  },
  /** as short as they can be for now: the ride down the hoist, the two films, and the last lines of the show */
  plain: ['platform', 'last-scene', 'c7', 'c8'] satisfies M6Beat[],
};
