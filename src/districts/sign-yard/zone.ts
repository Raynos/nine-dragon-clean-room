// What there is to do in the sign menders' yard: a red tube for the phoenix's last dark feather, a place on a bench before it, the bay from the lane's end, and what two people have put away behind the signs. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { LIGHT } from './phoenix-light';
import { BENCHES, Y } from './where';

const seat = (n: number, side: number) => { const [x, z, turn] = BENCHES[n]!, t = turn * Math.PI / 180; return { at: { x: x + side * Math.cos(t), y: Y + .02, z: z - side * Math.sin(t) }, facing: t, up: .46, word: 'Sit in the light' }; }, S = card.spots;
/** how far the contract was when it told last: the phoenix flies only when the tube has just been given */ let had = 0;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [4, 6], rares: [], camps: [], spots: S, people, seats: [{ id: 'phoenix bench', ...seat(1, -.35) }, { id: 'bay bench', ...seat(2, .35) }],
  finds: { views: [{ id: 'bay', name: 'The bay from below', on: S.view!, from: -.6, to: .6, shows: 80, down: .06 }], hidden: [{ id: 'alley', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'signs', look: 'kitbag', on: S['find 2']!, holds: { pockets: 6 } }] },
  jobs: [workOf('sign-yard.feather', 'The last dark feather', 'Bring him a red glass tube', { kind: 'bring', take: { at: { x: 172, y: Y + .03, z: 199.1 }, word: 'Take the red tube' }, give: { at: people.stands.find((p) => p.id === 'phoenix')!.at, word: 'Give him the tube' }, to: 'To the man at the phoenix', tells: (have) => { LIGHT.is?.tells(have, have === 2 && had === 1); had = have; } })],
};
