// What there is to do on the terrace over the gorge and in the tailors' lane: a gang that takes coats off people's backs, two cups of tea to carry, a coat to hand over; two views and three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { LANE } from './plan';

const COATS = 'lantern-terrace.coats', M = card.spots.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], again: 240, beside: ['shutter-street.locks', 'shutter-street.key'], rares: [], spots: card.spots, people, keepers: ['tea'], quiet: [card.spots.tea!.at],
  finds: {
    views: [{ id: 'gorge', name: 'Over the gorge', on: card.spots.gorge!, from: -2.5, to: -.5, shows: 90, down: .2 }, { id: 'sea', name: 'The corner over the sea', on: card.spots.sea!, from: -1.2, to: .9, shows: 80, down: .15 }],
    hidden: [{ id: 'yard', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 4 } }, { id: 'lane', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 4 } }, { id: 'corner', look: 'suitcase', on: card.spots['find 3']!, holds: { pockets: 6 } }],
  },
  camps: [{ id: COATS, name: 'Coat men', level: 3, respawn: 60, mark: M, box: { min: { x: LANE[0] + .4, y: M.y - 1.5, z: M.z - 10 }, max: { x: LANE[1] - .5, y: M.y + 2.5, z: M.z + 10 } }, bands: [
    [man('cleaver', -1.5, -.8), man('runner', 1.6, .2), man('cleaver', .2, 2)],
    [man('docker', 0, .4), man('cleaver', -1.8, 1.2), man('runner', 1.7, -.6)],
  ] }],
  jobs: [
    { id: 'lantern-terrace.coats', name: 'The coat off his back', text: 'Beat the men who take the coats', of: 3, counts: (f) => f.den === COATS, at: M },
    workOf('lantern-terrace.tea', 'Two cups at the rail', 'Carry the tea to her old friend', { kind: 'bring', take: { at: by('sends-tea'), word: 'Take the cups' }, give: { at: by('old-friend'), word: 'Give him his tea' }, to: 'Bring it to the bench on the terrace' }),
    workOf('lantern-terrace.coat', 'It was to be ready today', 'Bring the coat to him who waits', { kind: 'bring', take: { at: by('tailor'), word: 'Take the coat' }, give: { at: by('waits-coat'), word: 'Give him the coat' }, to: 'He waits across the lane' }),
  ],
};
