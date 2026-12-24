// What there is to do in the lane of the radio repairers and on the eastern terrace: men who strip the wires out of the walls, a lost station to ask for, a run round the block against the
// clock; two views and three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { ROW, Y } from './plan';

const WIRES = 'radio-lane.wires', M = card.spots.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], rares: [], spots: card.spots, people, keepers: ['noodles'], quiet: [card.spots.noodles!.at],
  finds: {
    views: [{ id: 'tower', name: 'The New Tower from its foot', on: card.spots.tower!, from: .3, to: 2.4, shows: 90, down: .05 }, { id: 'sea', name: 'The eastern corner over the sea', on: card.spots.sea!, from: -.9, to: 1.2, shows: 80, down: .15 }],
    hidden: [{ id: 'yard', look: 'kitbag', on: card.spots['find 1']!, holds: { pockets: 4 } }, { id: 'lane', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 4 } }, { id: 'corner', look: 'valise', on: card.spots['find 3']!, holds: { pockets: 6 } }],
  },
  camps: [{ id: WIRES, name: 'Wire men', level: 3, respawn: 60, mark: M, box: { min: { x: ROW + .6, y: M.y - 1.5, z: M.z - 9.5 }, max: { x: 42.6, y: M.y + 2.5, z: M.z + 9.5 } }, bands: [
    [man('cleaver', -1.2, -.8), man('cleaver', 1.4, .2), man('runner', .2, 2)],
    [man('docker', .2, .4), man('runner', -1.6, 1.2), man('cleaver', 1.5, -.6)],
  ] }],
  jobs: [
    { id: 'radio-lane.wires', name: 'It was in the wall', text: 'Beat the men who pull out the wires', of: 3, counts: (f) => f.den === WIRES, at: M },
    workOf('radio-lane.station', 'Who has the old songs?', 'Ask the repairers for her station', { kind: 'find', at: ['set-1', 'set-2', 'set-3', 'set-4'].map(by), word: 'Ask for the old songs', no: 'Only the news here. Ask further on.' }),
    workOf('radio-lane.block', 'Once round the block', 'Run round by the terrace and the sea', { kind: 'run', word: 'Start running', secs: 34, through: [at(21.8, 174), at(37, 167), at(39.4, 200), at(39.6, 243), at(22, 247.2), at(21.8, 205)] }),
  ],
};
