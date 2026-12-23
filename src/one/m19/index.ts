// Mission 19, The Last Day (missions/m16-m20.md, M19), for the page that plays missions (?m=19). So far only the valve hall is here: hall.ts, its rules valves.ts.
// A first plain staging: every beat is named in `plain`.
import type { Game, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import type { Beat as Listed } from '../run';
import { hallOf, LEVEL, pairs, valveHall } from './hall';
import { lastWheel, sixth, streetsOf } from './last';

export const M19 = [
  { id: 'steam', place: 'valves', goal: true }, { id: 'water', place: 'valves', goal: true }, { id: 'dark', place: 'valves', goal: true },
  { id: 'last-wheel', place: 'valves', goal: false, step: 'valves' }, { id: 'sixth', place: 'valves', goal: false },
] as const satisfies readonly Listed[];
export const mission: Mission = {
  id: 'm19', beats: M19, places: { valves: { build: valveHall } },
  starts: { steam: pairs(0), water: pairs(1), dark: pairs(2), 'last-wheel': lastWheel, sixth },
  scenes: { steam: 'hall', water: 'hall', dark: 'hall', 'last-wheel': null, sixth: null }, retry: { steam: 'hall', water: 'hall', dark: 'hall' }, armed: ['steam', 'water', 'dark'], plain: M19.map((b) => b.id),
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'valves') { hallOf(game); streetsOf(game); } },
};
