// Mission 15, "Supper" (missions/m11-m15.md): the path and Old Sze, the saw, and Mrs Fong's fish. Being built: it is there with ?m=15 and nothing leads into it.
import type { Game, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import type { Beat as Listed } from '../run';
import { dining, litter } from './dining';
import { out } from './out';
import { cast, chopsticks, count, palace, rail, supper, table } from './palace';
import { path, rope, sits, sze, walk } from './path';
import { card, folk, square } from './square';
import { anchor, beams, saws, under } from './under';

/** the story's level for it (story/quests/m15.json) */
const LEVEL = 15;
const M15 = [
  { id: 'square', place: 'square', goal: false }, { id: 'path', place: 'path', goal: true, step: 'ropes' }, { id: 'sze', place: 'path', goal: true, step: 'sze' }, { id: 'rope', place: 'path', goal: false },
  { id: 'under', place: 'under', goal: true }, { id: 'anchor', place: 'under', goal: true, step: 'saw' },
  { id: 'supper', place: 'palace', goal: true, step: 'supper' }, { id: 'table', place: 'palace', goal: false }, { id: 'chopsticks', place: 'palace', goal: true, step: 'chopsticks' },
  { id: 'dining-room', place: 'palace', goal: false }, { id: 'out', place: 'palace', goal: true }, { id: 'count', place: 'rail', goal: false, step: 'out' },
] as const satisfies readonly Listed[];
export const mission: Mission = {
  id: 'm15', beats: M15, places: { square: { build: square }, path: { build: path }, under: { build: under }, palace: { build: palace }, rail: { build: rail } }, starts: { square: card, path: walk, sze, rope, under: beams, anchor, supper, table, chopsticks, 'dining-room': dining, out, count }, scenes: { square: 'square', path: null, sze: 'sze-fight', rope: null, under: null, anchor: 'anchor', supper: 'door', table: null, chopsticks: 'bites', 'dining-room': 'dining-room', out: null, count: null }, streets: { square: 'street-before' }, after: 'street-after', retry: { sze: 'sze-fight' }, armed: ['sze', 'dining-room', 'out'], plain: M15.map((b) => b.id),
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'square') folk(game); else if (game.id === 'path') sits(game); else if (game.id === 'under') { sits(game); saws(game); } else if (game.id === 'palace') { cast(game); litter(game); } },
};
