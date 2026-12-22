import type { Game } from '../house';

/** Counting beads: a heap under a bowl is drawn off four at a time, and one bets on what is left. The house keeps one
 *  coin in twenty of what is won */
const game: Game<{ heap: number; left: number }> = {
  id: 'beads', picks: ['1', '2', '3', '4'],
  throw: (rng) => { const heap = rng.int(41, 84); return { heap, left: heap % 4 || 4 }; },
  pays: (pick, { left }) => (left === Number(pick) ? 2.85 : -1),
  best: () => 2.85,
};
export default game;
