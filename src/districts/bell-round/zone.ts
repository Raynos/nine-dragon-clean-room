// What there is to do on the bell makers' round: the cracked bell in the row, found by ear; a drop of tin for the tuner; a place on a bench before the great bell; the view over the rim, and two things put away behind the houses. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { BENCHES, ROW, Y } from './where';

const seat = (n: number, side: number) => { const [x, z, turn] = BENCHES[n]!, t = turn * Math.PI / 180; return { at: { x: x + side * Math.cos(t), y: Y + .02, z: z - side * Math.sin(t) }, facing: t, up: .46, word: 'Sit and listen' }; }, S = card.spots;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], rares: [], camps: [], spots: S, people, seats: [{ id: 'bell bench', ...seat(1, -.35) }, { id: 'lane bench', ...seat(2, .35) }],
  finds: { views: [{ id: 'rim', name: 'Where the wind comes from', on: S.view!, from: 1, to: 2.2, shows: 90, down: .12 }], hidden: [{ id: 'behind', look: 'satchel', on: S['find 1']!, holds: { pockets: 10 } }, { id: 'pier', look: 'bundle', on: S['find 2']!, holds: { pockets: 9 } }] },
  rounds: [{ id: 'bell-round.row', name: 'The cracked bell', word: 'Tap along the row', bells: true, start: { x: ROW.x0, y: Y + .03, z: ROW.z + 1.1 }, facing: Math.PI / 2, from: { x: ROW.x0, y: Y + ROW.y, z: ROW.z }, to: { x: ROW.x1, y: Y + ROW.y, z: ROW.z }, heads: 11, finds: 3, medals: { bronze: 75, silver: 50, gold: 34 } }],
  jobs: [workOf('bell-round.tin', 'Tin for the tuner', 'Bring the tuner a bar of tin', { kind: 'bring', take: { at: { x: 211.7, y: Y + .03, z: -156.8 }, word: 'Take the bar of tin' }, give: { at: { x: ROW.x1 + 1.3, y: Y + .03, z: ROW.z + .5 }, word: 'Give him the tin' }, to: 'To the row of brass bells on the south side' })],
};
