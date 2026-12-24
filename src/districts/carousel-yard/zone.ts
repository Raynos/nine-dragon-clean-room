// What there is to do in the carousel yard.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { ROUND, Y } from './where';

const THIEVES = 'carousel-yard.thieves', S = card.spots, M = S.camp!.at, who = (id: string) => people.stands.find((p) => p.id === id)!.at, on = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number, facing = -Math.PI / 2): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing });
/** a place on the deck, between the animals and the mirrors, so many degrees round against the clock */
const deck = (a: number) => { const t = a * Math.PI / 180, r = 2.75; return { x: ROUND.x + Math.sin(t) * r, y: Y + ROUND.deck + .02, z: ROUND.z + Math.cos(t) * r }; };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: S, people, board: on(25.2, -54.9),
  talkers: [{ id: 'keeper', at: who('keeper'), word: 'Talk to the carousel keeper', says: ['Three times round, then the bell. Nobody has ever got off after one.', 'The goose is the fastest. It is not, but children ask.'] }],
  camps: [{ id: THIEVES, name: 'Beast thieves', level: 8, respawn: 75, mark: M, box: { min: { x: 45, y: Y - 1.5, z: -56.4 }, max: { x: 54.6, y: Y + 2.5, z: -44.6 } }, bands: [
    [man('docker', -1.6, .2), man('hookman', 1, -1.9), man('spear', 1.4, 1.8)], [man('dashsword', 0, -1), man('docker', -1.4, 1.6), man('hookman', 1.8, .4)],
  ] }],
  jobs: [
    { id: 'carousel-yard.beasts', name: 'Nobody steals a tiger', text: 'Beat the men who came for the animals', of: 3, counts: (f) => f.den === THIEVES, at: M },
    workOf('carousel-yard.round', 'Once round', 'Go once round on the carousel', { kind: 'run', word: 'Get on', secs: 45, through: [0, 60, 120, 180, 240, 300, 360].map(deck) }),
    workOf('carousel-yard.sweets', 'Something for the goose', 'Bring sweets to the carousel keeper', { kind: 'bring', take: { at: on(44.2, -58.6), word: 'Take the sweets' }, give: { at: who('keeper'), word: 'Give her the sweets' }, to: 'She stands at the crank, west of the carousel', secs: 30 }),
  ],
  finds: { views: [], hidden: [{ id: 'corner', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'tower', look: 'bundle', on: S['find 2']!, holds: { pockets: 9 } }, { id: 'west', look: 'suitcase', on: S['find 3']!, holds: { pockets: 6 } }] },
};
