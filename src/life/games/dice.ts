import type { Game } from '../house';

/** Big or small: three dice under a cup. Three alike, and the house takes both sides */
const game: Game<readonly [number, number, number]> = {
  id: 'dice', picks: ['small', 'big', 'three-alike'],
  throw: (rng) => [rng.int(1, 6), rng.int(1, 6), rng.int(1, 6)],
  pays(pick, [a, b, c]) {
    const alike = a === b && b === c, sum = a + b + c;
    if (pick === 'three-alike') return alike ? 30 : -1;
    return !alike && (sum <= 10) === (pick === 'small') ? 1 : -1;
  },
  best: (pick) => (pick === 'three-alike' ? 30 : 1),
};
export default game;
