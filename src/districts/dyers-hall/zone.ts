// What there is to do in the Dyers' Hall: cloth thieves among the drying lines and whoever sells cut colour in the south, dye to carry, red cloth to bring to who waits; views and finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './plan';

const LINES = 'dyers-hall.lines', CUT = 'dyers-hall.cut', M = card.spots.camp!.at, C = { x: 21, y: M.y, z: 139.6 }, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const men = (at: typeof M, facing: number) => (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: at.x + x, y: at.y, z: at.z + z }, facing }), a = men(M, 0), c = men(C, Math.PI);
const round = (at: typeof M, hx: number, hz: number) => ({ min: { x: at.x - hx, y: Y - 1, z: at.z - hz }, max: { x: at.x + hx, y: Y + 2.6, z: at.z + hz } });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [3, 6], rares: [], spots: card.spots, people, keepers: ['tea', 'trader'], quiet: [card.spots.tea!.at, card.spots.trader!.at, by('foreman')],
  finds: {
    views: [{ id: 'wheel', name: 'Under the wheel of cloth', on: card.spots.wheel!, from: -0.5, to: 1.1, shows: 45, down: 0.35 }, { id: 'gorge', name: 'Where the wind comes in', on: card.spots.gorge!, from: -2.4, to: -0.7, shows: 90, down: 0.15 }],
    hidden: [{ id: 'catwalk', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 9 } }, { id: 'last-line', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 6 } }, { id: 'south-corner', look: 'suitcase', on: card.spots['find 3']!, holds: { pockets: 6 } }, { id: 'behind-the-vat', look: 'parcels', on: card.spots['find 4']!, holds: { pockets: 5 } }],
  },
  camps: [
    { id: LINES, name: 'Cloth thieves', level: 4, respawn: 60, mark: M, box: round(M, 5.4, 9), bands: [[a('knives', -1.6, -1), a('runner', 1.4, 0.6), a('cleaver', -0.2, 2.6)], [a('runner', 0.4, -1.4), a('cleaver', -2, 1.4), a('knives', 1.9, 2)]] },
    { id: CUT, name: 'Colour cutters', level: 6, respawn: 75, mark: C, box: round(C, 8, 4.6), bands: [[c('docker', -2, 0), c('baton', 0.8, -1.4), c('cleaver', 2.4, 1)], [c('docker', 0.4, 0.8), c('cleaver', -2.4, -1), c('knives', 3, -0.8)]] },
  ],
  jobs: [
    { id: 'dyers-hall.lines', name: 'Off the line', text: 'Beat the men who steal the wet cloth', of: 3, counts: (f) => f.den === LINES, at: M },
    { id: 'dyers-hall.cut', name: 'Half of it is brick dust', text: 'Beat the men who cut the red', of: 3, counts: (f) => f.den === CUT, at: C },
    workOf('dyers-hall.indigo', 'Blue before noon', 'Carry the washed cloth to the vat', { kind: 'bring', take: { at: by('washer'), word: 'Take the wet cloth' }, give: { at: by('stirs-1'), word: 'Into the blue' }, to: 'Bring it to the blue vat in the north-west' }),
    workOf('dyers-hall.red', 'The right red', 'Show the forewoman the red', { kind: 'bring', take: { at: by('red-hands'), word: 'Take the strip of red' }, give: { at: by('foreman'), word: 'Show it to her' }, to: 'She stands in the east, before the tables' }),
  ],
};
