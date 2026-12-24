// The valve hall of mission 19 by itself, as its tests open it (m12-bare.ts): its walls, whoever is in it, and him as strong as he is by then. No test is in here.
import type { Game, Mission } from '../../pages/one/types';
import { expectedTier } from '../../src/combat/balance';
import { hallOf, LEVEL, valveHall } from '../../src/one/m19/hall';
import { streetsOf } from '../../src/one/m19/last';

export const mission = { id: 'm19', places: { valves: { build: valveHall } }, async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); hallOf(game); streetsOf(game); } } as unknown as Mission;
