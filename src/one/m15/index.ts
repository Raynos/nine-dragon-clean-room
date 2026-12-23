// Mission 15, "Supper" (missions/m11-m15.md): the path and Old Sze, the saw, and Mrs Fong's fish. Being built: it is there with ?m=15 and nothing leads into it.
import type { Game, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import type { Beat as Listed } from '../run';
import { path, sits, sze, walk } from './path';
import { card, folk, square } from './square';
import { anchor, beams, saws, under } from './under';

/** the story's level for it (story/quests/m15.json) */
const LEVEL = 15;
const M15 = [
  { id: 'square', place: 'square', goal: false }, { id: 'path', place: 'path', goal: true, step: 'ropes' }, { id: 'sze', place: 'path', goal: true, step: 'sze' },
  { id: 'under', place: 'under', goal: true }, { id: 'anchor', place: 'under', goal: true, step: 'saw' },
] as const satisfies readonly Listed[];
export const mission: Mission = {
  id: 'm15', beats: M15, places: { square: { build: square }, path: { build: path }, under: { build: under } }, starts: { square: card, path: walk, sze, under: beams, anchor }, scenes: { square: 'square', path: null, sze: 'sze-fight', under: null, anchor: 'anchor' }, streets: { square: 'street-before' }, after: 'street-after', retry: { sze: 'sze-fight' }, armed: ['sze'], plain: M15.map((b) => b.id),
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'square') folk(game); else if (game.id === 'path') sits(game); else if (game.id === 'under') { sits(game); saws(game); } },
};
