// Mission 16, Their Windows (missions/m16-m20.md, M16), for the page that plays missions (?m=16). Four small places of its own, the first and the last with the
// Kite Roofs' own numbers in the city's own metres: the ridge late in the afternoon, the ledge before the steel door, the room behind it, and the ridge at nine.
import type { Beat, Game, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { beach as sand } from './beach';
import { M16, type M16Beat } from './beats';
import { boy, fighter, cable, lamps, ridge, siu } from './evening';
import { clash, door, herself, ledge } from './ledge';
import { count, goes, nine, windows } from './nine';
import { night, ridge as roofs } from './ridge';
import { beach, shored, supper, wheel } from './shore';

const LEVEL = 16;
const starts: Record<M16Beat, Beat> = { ridge, siu, lamps, cable, door, clash, beach, wheel, supper, count, nine, goes };
export const mission: Mission = {
  id: 'm16', beats: M16, starts, places: { ridge: { build: roofs }, ledge: { build: ledge }, beach: { build: sand }, night: { build: night } }, scenes: { ridge: null, siu: 'run', lamps: null, count: 'count-play', goes: null }, retry: { siu: 'run' }, armed: ['ridge', 'siu', 'cable', 'clash'], plain: M16.map((b) => b.id),
  // (she, the sun and all that is worn stand there before he sees anything)
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'ridge') { boy(game); fighter(game); return; } await herself(game); if (game.id === 'beach') shored(game); if (game.id === 'night') windows(game); },
};
