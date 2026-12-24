// What there is to do on the towers' roofs: rope men who have taken the lofts and let nobody at the water without paying; a reel for the cinema, corn for the pigeons; two views and three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { HANDLES } from './hoist';
import { people } from './people';
import { LOFTS } from './plan';

const ROPES = 'mill-roofs.ropes', M = card.spots.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number, turn = 0): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: turn * Math.PI / 180 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], fixed: true, rares: [], spots: card.spots, people, keepers: ['noodles', 'tea', 'smith'], levers: [HANDLES.roof], quiet: [card.spots.stop!.at, card.spots.noodles!.at],
  finds: {
    views: [{ id: 'gorge', name: 'From the first mill', on: card.spots.gorge!, from: -2.6, to: -.6, shows: 110, down: .3 }, { id: 'city', name: 'From the last roof', on: card.spots.city!, from: -2.4, to: -.7, shows: 110, down: .25 }],
    hidden: [{ id: 'lofts', look: 'suitcase', on: card.spots['find 1']!, holds: { pockets: 6 } }, { id: 'mill', look: 'satchel', on: card.spots['find 2']!, holds: { pockets: 4 } }, { id: 'screen', look: 'bundle', on: card.spots['find 3']!, holds: { pockets: 5 } }],
  },
  camps: [{ id: ROPES, name: 'Rope men', level: 17, respawn: 120, mark: M, box: { min: { x: LOFTS.x - 5, y: M.y - 1.5, z: M.z - 6.5 }, max: { x: LOFTS.x + 5, y: M.y + 2.5, z: M.z + 6.5 } }, bands: [
    [man('knives', -1.4, -.6, 20), man('spear', 1.5, .4, -20), man('dashsword', .1, -2.4)],
    [man('spear', -1.5, 1, 20), man('knives', 1.3, 1.2, -20), man('spear', 0, -2)],
  ] }],
  jobs: [
    { id: 'mill-roofs.ropes', name: 'Water is not theirs', text: 'Beat the rope men at the lofts', of: 3, counts: (f) => f.den === ROPES, at: M },
    workOf('mill-roofs.reel', 'The second reel', 'Carry the reel to the cinema', { kind: 'bring', take: { at: by('reel'), word: 'Take the reel' }, give: { at: by('shows'), word: 'Give him the reel' }, to: 'Bring it over the hanging bridge to the last roof' }),
    workOf('mill-roofs.corn', 'Corn for the lofts', 'Bring the corn to the pigeons', { kind: 'bring', take: { at: by('corn'), word: 'Take the corn' }, give: { at: by('birds'), word: 'Give him the corn' }, to: 'Down the iron stair, to the lofts' }),
  ],
};
