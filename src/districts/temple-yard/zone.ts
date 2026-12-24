// What there is to do in the brass yard: men who come for the handles before the coffin is in the wall, and two rounds of work with what is left of the dead.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { TAKERS, Y } from './where';

const MEN = 'temple-yard.handles', S = card.spots, by = (id: string) => people.stands.find((p) => p.id === id)!.at, man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: TAKERS.x + x, y: Y + .05, z: TAKERS.z + z }, facing: -37 * Math.PI / 180 });
/** on the customer's side of a counter: the keeper himself stands behind it, where nobody else gets to */ const before = (id: string): { x: number; y: number; z: number } => { const { at, facing } = people.stands.find((p) => p.id === id)!; return { x: at.x + 1.75 * Math.sin(facing), y: at.y, z: at.z + 1.75 * Math.cos(facing) }; };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [8, 10], rares: [], spots: S, people, quiet: [S.lift!.at],
  finds: { views: [{ id: 'gorge', name: 'The gorge from the brass yard', on: S.view!, from: .4, to: 2.2, shows: 90, down: .25 }, { id: 'yard', name: 'Temple Street from its yard', on: S.back!, from: 2, to: 3.1, shows: 90, down: .1 }], hidden: [{ id: 'gate', look: 'satchel', on: S['find 1']!, holds: { pockets: 7 } }, { id: 'lane-end', look: 'suitcase', on: S['find 2']!, holds: { pockets: 9 } }, { id: 'shed', look: 'bundle', on: S['find 3']!, holds: { pockets: 8 } }] },
  camps: [{ id: MEN, name: 'Handle men', level: 9, respawn: 80, mark: S.takers!.at, box: { min: { x: -160, y: Y - 1.5, z: 73 }, max: { x: -150, y: Y + 3, z: 81.4 } }, bands: [
    [man('hookman', -1.4, .8), man('docker', 1.2, -.6), man('knives', .4, 2)], [man('cleaver', -1.4, .8), man('hookman', 1.2, -.6), man('docker', .4, 2)],
  ] }],
  jobs: [
    { id: 'temple-yard.handles', name: 'Let them keep the handles', text: 'Beat the handle men', of: 3, counts: (f) => f.den === MEN, at: S.takers!.at },
    workOf('temple-yard.knobs', 'Four knobs of one bed', 'Bring a bed\'s brass to the lift', { kind: 'bring', take: { at: { x: -142.85, y: Y + .05, z: 56.3 }, word: 'Take the bed knobs' }, give: { at: by('liftman'), word: 'Give him the knobs' }, to: 'Down the lane to the lift, to the man with his hands on his hips' }),
    workOf('temple-yard.note', 'The wrong note', 'Ask who sold the bell that rings flat', { kind: 'find', at: [before('oil'), before('soup'), before('bells')], word: 'Ring the bell', no: 'Not from here. Ours are only loud.' }),
  ],
};
