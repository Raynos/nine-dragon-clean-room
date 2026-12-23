// What there is to do in the first black street: the men who take the pipes out of people's kitchens and put out whoever's lamp comes near, two
// contracts, a trader who buys what nobody comes back for, three things to find and a place on the deck to look over the river from.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Finds } from '../../zone/finds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { FLOOR, city, turnOf } from './where';

const CREW = 'black-streets.strippers', { spots } = card, from = (f: Foe): boolean => f.den === CREW;
const at = (n: number, x: number, z: number) => { const [a, y, b] = city(n, x, z, 0.05); return { x: a, y, z: b }; }, middle = at(6, 4.6, -0.4), ROUND = 7;
/** they look downstream: that is where he comes from, and any lamp */
const man = (id: string, n: number, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(n, x, z), facing: (turnOf(n) + 90) * Math.PI / 180 });
/** he says which wall is next: as strong as two and a half of his men */
const HEAD = { ...OWN.hookman!, elite: true, name: 'Head stripper', hp: OWN.hookman!.hp * 2.5 };
export const finds: Finds = {
  views: [{ id: 'deck', name: 'Over the black river', on: spots.view!, from: spots.view!.facing - 1, to: spots.view!.facing + 1, shows: 60, down: 0.15 }],
  hidden: [
    // behind the bed, at the far end, and among the thieves' own things
    { id: 'bed', look: 'satchel', on: spots['find 1']!, holds: { pockets: 7 } }, { id: 'last-door', look: 'cane-case', on: spots['find 2']!, holds: { pockets: 9 } }, { id: 'kitchen', look: 'iron-chest', on: spots['find 3']!, holds: { base: 'plate-coat', grade: 3 } },
  ],
};
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], finds, rares: [], board: spots.contract!.at, spots: { ...spots, trader: spots.shop!, 'trader-keeper': spots['shop-keeper']! },
  camps: [{ id: CREW, name: 'Pipe strippers', level: 11, respawn: 60, mark: middle, box: { min: { x: middle.x - ROUND, y: FLOOR - 1.5, z: middle.z - ROUND }, max: { x: middle.x + ROUND, y: FLOOR + 2.5, z: middle.z + ROUND } }, bands: [
    [man('lampbreaker', 6, 5.9, -1.4), man('hookman', 6, 2.8, -0.7), man('cleaver', 6, 4.5, 0.4)],
    [man('hookman', 6, 5.6, 0.2), man('lampbreaker', 6, 2.7, -1.2), man('hookman', 6, 4.3, -1.9)],
    [{ ...man('hookman', 6, 4.6, -0.9), own: HEAD }, man('lampbreaker', 6, 2.8, -0.2), man('cleaver', 6, 5.8, 0.3)],
  ] }],
  jobs: [
    { id: 'black-streets.pipes', name: 'Somebody\'s pipes', text: 'Beat the pipe strippers', of: 3, counts: from, at: middle },
    { id: 'black-streets.pipes-again', name: 'They stay in the wall', text: 'Beat them and those who come after', of: 6, counts: from, at: middle },
  ],
};
