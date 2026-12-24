// What there is to do in the coffin makers' street: a gang that sells the same grave twice, handles and lanterns to carry, three finds, one of them up on the lookout, and three long views.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const PLOTS = 'coffin-wall.plots', M = card.spots.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** they look up the street, to where he comes from */
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [8, 10], rares: [], spots: card.spots, people, keepers: ['tea'], quiet: [card.spots.tea!.at],
  finds: {
    views: [{ id: 'gorge', name: 'The whole gorge', on: card.spots.gorge!, from: .4, to: 2.7, shows: 90, down: .2 }, { id: 'bridge', name: 'The tower and its bridge', on: card.spots.bridge!, from: .5, to: 1.9, shows: 90, down: .1 }, { id: 'lookout', name: 'From the timber lookout', on: card.spots.lookout!, from: .3, to: 2.8, shows: 90, down: .25 }],
    hidden: [{ id: 'shelves', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 4 } }, { id: 'boxes', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 4 } }, { id: 'lookout', look: 'red-chest', on: card.spots['find 3']!, holds: { pockets: 8 } }],
  },
  camps: [{ id: PLOTS, name: 'Plot sellers', level: 9, respawn: 60, mark: M, box: { min: { x: -93.4, y: M.y - 1.5, z: M.z - 7.4 }, max: { x: -86.6, y: M.y + 2.5, z: M.z + 7.4 } }, bands: [
    [man('hookman', -.6, 1.8), man('baton', 1.2, -.4), man('torch', -1.6, -1)],
    [man('shield', 0, -1.6), man('baton', -1.7, .6), man('hookman', 1.1, 2), man('torch', 1.3, .2)],
  ] }],
  jobs: [
    { id: 'coffin-wall.plots', name: 'Sold twice', text: 'Beat the men who sell the same grave twice', of: 3, counts: (f) => f.den === PLOTS, at: M },
    workOf('coffin-wall.handles', 'Eight brass handles', 'Bring the master his handles', { kind: 'bring', take: { at: /* in the street before him: behind his work the floors know no way */ { ...by('smith'), x: -89 }, word: 'Take the handles' }, give: { at: by('master'), word: 'Give him the handles' }, to: 'Bring them to the hall in the rock' }),
    workOf('coffin-wall.lanterns', 'Two white lanterns', 'Carry the lanterns to the altar', { kind: 'bring', take: { at: by('painter'), word: 'Take the lanterns' }, give: { at: by('widow'), word: 'Give her the lanterns' }, to: 'She waits at the altar by the bridge' }),
  ],
};
