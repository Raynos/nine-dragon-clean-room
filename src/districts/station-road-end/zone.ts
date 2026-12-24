// What there is to do at the ring road's end: a moon to be brought to who ordered it, a question for those who know the stair, a race down the road and back; those who want money for the way to the stair; two views, three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const TOUTS = 'station-road-end.touts', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], rares: [], spots: S, people, keepers: ['noodles'], quiet: [S.noodles!.at], board: at(221.1, 158.4),
  finds: {
    views: [{ id: 'gorge', name: 'The city from under the moons', on: S.gorge!, from: -2.6, to: -.8, shows: 110, down: .1 }, { id: 'sea', name: 'The sea from the end of the road', on: S.sea!, from: -.9, to: .9, shows: 90, down: .1 }],
    hidden: [{ id: 'end', look: 'suitcase', on: S['find 1']!, holds: { pockets: 8 } }, { id: 'stall', look: 'satchel', on: S['find 2']!, holds: { pockets: 6 } }, { id: 'rail', look: 'bundle', on: S['find 3']!, holds: { pockets: 6 } }],
  },
  camps: [{ id: TOUTS, name: 'Stair touts', level: 3, respawn: 60, mark: M, box: { min: { x: 216.2, y: Y - 1.5, z: 165.8 }, max: { x: 222.2, y: Y + 3, z: 173 } }, bands: [[man('cleaver', -1, -.8), man('runner', 1, .6)], [man('runner', -.9, .8), man('cleaver', 1, -.7), man('runner', .1, 1.8)]] }],
  jobs: [
    { id: 'station-road-end.touts', name: 'The way is free', text: 'Beat the touts at the head of the stair', of: 2, counts: (f) => f.den === TOUTS, at: M },
    workOf('station-road-end.moon', 'A moon for his daughter', 'Bring Porter Ming the small moon', { kind: 'bring', take: { at: by('makes-moons'), word: 'Take the moon' }, give: { at: by('waits-moon'), word: 'Give him the moon' }, to: 'It is made of paper: mind the crowd' }),
    workOf('station-road-end.stair', 'How many steps', 'Ask who has counted the stair', { kind: 'find', at: ['knows-1', 'knows-2', 'knows-3'].map(by), word: 'Ask about the steps', no: 'I lost count at the terrace.' }),
    workOf('station-road-end.run', 'Before the bowls are cold', 'Run the road and back', { kind: 'run', word: 'Start running', secs: 30, through: [at(217.4, 146), at(218, 156), at(219, 166), at(220, 175.4), at(218.4, 164), at(217.2, 152), at(216.2, 141.6)] }),
  ],
};
