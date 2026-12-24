// What there is to do in the stone cutters' street: a gang that takes stones from the graves and sells them again, chisels and a name to bring, three finds, one of them up on the pier, three views.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const STONES = 'coffin-river.stones', M = card.spots.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** they look up the street, to where he comes from */
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: card.spots, people, keepers: ['noodles', 'smith'], quiet: [card.spots.noodles!.at, card.spots.smith!.at],
  finds: {
    views: [{ id: 'gallery', name: 'The gorge from its middle', on: card.spots.gallery!, from: .4, to: 2.7, shows: 90, down: .15 }, { id: 'bridge', name: 'The low bridge', on: card.spots.bridge!, from: .8, to: 2.1, shows: 90, down: .1 }, { id: 'ledge', name: 'From the ledge on the pier', on: card.spots.ledge!, from: 1.7, to: 3.1, shows: 90, down: .2 }],
    hidden: [{ id: 'flowers', look: 'bundle', on: card.spots['find 1']!, holds: { pockets: 4 } }, { id: 'pier', look: 'satchel', on: card.spots['find 2']!, holds: { pockets: 4 } }, { id: 'ledge', look: 'red-chest', on: card.spots['find 3']!, holds: { pockets: 8 } }],
  },
  camps: [{ id: STONES, name: 'Stone thieves', level: 8, respawn: 60, mark: M, box: { min: { x: M.x - 3.6, y: M.y - 1.5, z: M.z - 8 }, max: { x: M.x + 3, y: M.y + 2.5, z: M.z + 7.4 } }, bands: [
    [man('docker', -.4, 1.6), man('cleaver', 1.1, -.4), man('runner', -1.2, -1)],
    [man('docker', 0, -1.6), man('hookman', -1.1, .6), man('cleaver', 1, 2), man('baton', .9, .2)],
  ] }],
  jobs: [
    { id: 'coffin-river.stones', name: 'Second-hand stones', text: 'Beat the men who take the stones from graves', of: 3, counts: (f) => f.den === STONES, at: M },
    workOf('coffin-river.chisels', 'Six sharp chisels', 'Bring the cutter his chisels', { kind: 'bring', take: { at: by('sharpener'), word: 'Take the chisels' }, give: { at: by('cutter'), word: 'Give him the chisels' }, to: 'He waits past the pier, before his stones' }),
    workOf('coffin-river.name', 'By the stroke', 'Carry the name to the writer', { kind: 'bring', take: { at: by('daughter'), word: 'Take the paper' }, give: { at: by('writer'), word: 'Give her the paper' }, to: 'She writes on the square behind the pier' }),
  ],
};
