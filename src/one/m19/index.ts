// Mission 19, The Last Day (missions/m16-m20.md, M19), for the page that plays missions (?m=19). So far: the dark train (down.ts), the market
// (market.ts, rules blades.ts) and the valve hall (hall.ts, rules valves.ts, the last wheel last.ts).
// A first plain staging: every beat is named in `plain`.
import type { Beat, Game, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import type { Beat as Listed } from '../run';
import { darkTrain, downhill } from './down';
import { hallOf, LEVEL, pairs, valveHall } from './hall';
import { lastWheel, sixth, streetsOf } from './last';
import { before, blades, marketAgain, peopled } from './market';

/** What isn't there yet says so, and the mission stops there: it cannot be finished, so nobody's save has it done */
const unbuilt = (what: string): Beat => () => ({ hands: 'none', stays: true, black: `${what} That part is still being built.`, tick: () => 'on', stop() { /* nothing to leave */ } });
export const M19 = [
  { id: 'downhill', place: 'downhill', goal: true },
  { id: 'blades', place: 'market', goal: true }, { id: 'before', place: 'market', goal: false, step: 'streets' },
  { id: 'steam', place: 'valves', goal: true }, { id: 'water', place: 'valves', goal: true }, { id: 'dark', place: 'valves', goal: true },
  { id: 'last-wheel', place: 'valves', goal: false, step: 'valves' }, { id: 'sixth', place: 'valves', goal: false },
  { id: 'studio', place: 'valves', goal: false, step: 'studio' }, { id: 'highest', place: 'valves', goal: false, step: 'highest' },
] as const satisfies readonly Listed[];
export const mission: Mission = {
  id: 'm19', beats: M19, places: { downhill: { open: darkTrain }, market: { build: marketAgain, mark: 'start' }, valves: { build: valveHall } },
  starts: { downhill, blades, before, steam: pairs(0), water: pairs(1), dark: pairs(2), 'last-wheel': lastWheel, sixth, studio: unbuilt('The Last Day goes on, up the water main.'), highest: unbuilt('The Last Day goes on, up to the roofs.') },
  scenes: { downhill: null, blades: null, before: null, steam: 'hall', water: 'hall', dark: 'hall', 'last-wheel': null, sixth: null, studio: null, highest: null }, retry: { steam: 'hall', water: 'hall', dark: 'hall' }, armed: ['downhill', 'blades', 'steam', 'water', 'dark'], plain: M19.map((b) => b.id),
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'market') await peopled(game); if (game.id === 'valves') { hallOf(game); streetsOf(game); } },
};
