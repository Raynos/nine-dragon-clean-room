// What there is to do on the washers' bank: a gang that takes the sheets off the cords, ash to bring to the coppers and washing to carry up the drying tower; two views, three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const SHEETS = 'wash-steps.sheets', M = card.spots.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: 0 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: card.spots, people, keepers: ['tea'], quiet: [card.spots.tea!.at],
  finds: {
    views: [{ id: 'tower', name: 'Over the wet roofs', on: card.spots.top!, from: -.5, to: .5, shows: 110, down: .25 }, { id: 'stage', name: 'The bridges from the water', on: card.spots.stage!, from: -.6, to: .6, shows: 60, down: .05 }],
    hidden: [{ id: 'yard', look: 'bundle', on: card.spots['find 1']!, holds: { pockets: 6 } }, { id: 'stage', look: 'satchel', on: card.spots['find 2']!, holds: { pockets: 6 } }, { id: 'tower', look: 'suitcase', on: card.spots['find 3']!, holds: { pockets: 9 } }],
  },
  camps: [{ id: SHEETS, name: 'Sheet thieves', level: 8, respawn: 75, mark: M, box: { min: { x: -37, y: M.y - 1.5, z: -198.6 }, max: { x: -25.8, y: M.y + 2.5, z: -190 } }, bands: [
    [man('hookman', -1, -1.4), man('docker', .4, 1.4), man('docker', 4.1, -.6)],
    [man('spear', -.6, .2), man('hookman', 1, -2.4), man('docker', 4.1, .8)],
  ] }],
  jobs: [
    { id: SHEETS, name: 'Clean away', text: 'Beat the men who take the sheets', of: 3, counts: (f) => f.den === SHEETS, at: M },
    workOf('wash-steps.ash', 'It takes ash', 'Bring the ash to the coppers', { kind: 'bring', take: { at: by('ferryman'), word: 'Take the ash' }, give: { at: by('boils'), word: 'Give her the ash' }, to: 'She is at the coppers' }),
    workOf('wash-steps.dry', 'Where the wind is', 'Carry the washing up the drying tower', { kind: 'bring', take: { at: by('counts'), word: 'Take the washing' }, give: { at: by('hangs'), word: 'Give her the washing' }, to: 'She is on top of the tower' }),
  ],
};
