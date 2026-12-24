// What there is to do on the roof over the arches: men who take the copper off the scale at gunpoint, a coil to bring down two terraces, the scale to hold, a buyer to find, a run up to Rope
// Street; two views and three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { END, LEVELS, on, Y, type Level } from './where';

const COPPER = 'the-arches.copper', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (l: Level, a: number, b: number) => { const [x, z] = on(a, b); return { x, y: LEVELS[l] + .05, z }; };
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI }), HEAD = { ...OWN.tollgun!, elite: true, name: 'Penny Sit', hp: OWN.tollgun!.hp * 2.6 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [6, 8], rares: [], spots: S, people, keepers: ['noodles'], quiet: [S.noodles!.at],
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from the Arches', on: S.gorge!, from: .5, to: 2.5, shows: 120, down: .1 }, { id: 'yard', name: 'Over the freight yard to the sea', on: S.yard!, from: -.9, to: 1.2, shows: 90, down: .2 }],
    hidden: [{ id: 'corner', look: 'satchel', on: S['find 1']!, holds: { pockets: 8 } }, { id: 'trunk', look: 'suitcase', on: S['find 2']!, holds: { pockets: 10 } }, { id: 'terrace', look: 'bundle', on: S['find 3']!, holds: { pockets: 8 } }],
  },
  // two with guns behind, a heavy one before them: here one has to go at the back row first
  camps: [{ id: COPPER, name: 'Copper thieves', level: 7, respawn: 70, mark: M, box: { min: { x: -203.6, y: Y - 1.5, z: 209.6 }, max: { x: -189.4, y: Y + 3, z: END - .8 } }, bands: [
    [man('docker', 0, -1.6), man('tollgun', -1.8, 1.4), man('tollgun', 2, 1.6)], [man('docker', -1.4, -1.2), man('docker', 1.6, -1), man('tollgun', .2, 2)], [{ ...man('tollgun', 0, 1.6), own: HEAD }, man('docker', -1.6, -1), man('runner', 1.9, -.8)],
  ] }],
  jobs: [
    { id: 'the-arches.copper', name: 'Off the scale', text: 'Beat the copper thieves on the roof', of: 3, counts: (f) => f.den === COPPER, at: M },
    workOf('the-arches.coil', 'Weighed like gold', 'Bring Auntie Fong\'s coil to the buyer', { kind: 'bring', take: { at: by('has-coil'), word: 'Take the coil' }, give: { at: by('buys-copper'), word: 'Put it on the scale' }, to: 'Down the stair, to Copper Sam at the scale' }),
    workOf('the-arches.kettle', 'Grandfather\'s kettle', 'Ask who has melted it', { kind: 'find', at: ['sorts-1', 'smith', 'melts', 'sorts-2'].map(by), word: 'Ask for the kettle', no: 'All kettles look alike here. Ask on.' }),
    workOf('the-arches.stair', 'Up before the shift', 'Run up to the landing under Rope Street', { kind: 'run', word: 'Start running', secs: 80, through: [at(2, 7, 0), at(1, 7, 0), at(0, 7, 0), /* (the street itself is another's ground, where nothing of this is counted) */ { x: -208.5, y: 177.15, z: 188.4 }] }),
    { id: 'the-arches.sit', name: 'Penny Sit', text: 'Beat Penny Sit', of: 1, counts: (f) => f.den === COPPER && f.rank === 'elite', at: M },
  ],
};
