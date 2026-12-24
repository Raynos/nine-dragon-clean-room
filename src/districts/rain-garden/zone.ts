// What there is to do in the rain garden: a jar that is too full to ring, a place on a bench to listen from, the look into the sun under the terraces, and what two people have put away. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { BENCHES, JARS, Y } from './where';

const seat = (n: number, side: number) => { const [x, z, turn] = BENCHES[n]!, t = turn * Math.PI / 180; return { at: { x: x + side * Math.cos(t), y: Y + .02, z: z - side * Math.sin(t) }, facing: t, up: .46, word: 'Sit and listen' }; }, S = card.spots, FULL = JARS[4]!;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], rares: [], camps: [], spots: S, people, seats: [{ id: 'jars', ...seat(0, .35) }, { id: 'north', ...seat(3, .35) }],
  finds: { views: [{ id: 'sun', name: 'Under the terraces, into the sun', on: S.view!, from: -2.2, to: -.9, shows: 110, down: .08 }], hidden: [{ id: 'wall', look: 'satchel', on: S['find 1']!, holds: { pockets: 10 } }, { id: 'pier', look: 'bundle', on: S['find 2']!, holds: { pockets: 9 } }] },
  jobs: [workOf('rain-garden.full', 'Too full to ring', 'Ladle out the jar that has gone quiet', { kind: 'bring', take: { at: { x: 239, y: Y + .03, z: .7 }, word: 'Take the ladle' }, give: { at: { x: FULL.x - .95, y: Y + .2, z: FULL.z - .55 }, word: 'Ladle out some water' }, to: 'To the jar in the north, beside the way' })],
};
