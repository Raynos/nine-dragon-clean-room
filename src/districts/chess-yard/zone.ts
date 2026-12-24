// What there is to do in the chess yard: men who cut the lanterns' wires for the copper, a mended lantern that is missed at the board, and the way of the horse, run over the board itself.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { RIDE, STEPS, Y, point } from './where';

const WIRES = 'chess-yard.wires', S = card.spots, M = S.camp!.at, who = (id: string) => people.stands.find((p) => p.id === id)!.at, on = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number, facing = -Math.PI / 2): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing });
const seat = (z: number) => ({ at: { x: STEPS.x + .36, y: Y + .02, z }, facing: -Math.PI / 2, up: .46, word: 'Sit and watch' });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: S, people, board: on(88.4, -1.7), seats: [{ id: 'steps front', ...seat(-15) }, { id: 'steps corner', ...seat(-14.4) }],
  talkers: [{ id: 'caller', at: who('caller'), word: 'Talk to the caller', says: ['The same two since spring. Neither of them has looked down yet.', 'Eighty-three moves last time. Then they hung everything back and began again.'] }],
  camps: [{ id: WIRES, name: 'Copper cutters', level: 8, respawn: 75, mark: M, box: { min: { x: 61.8, y: Y - 1.5, z: -47 }, max: { x: 74.4, y: Y + 2.5, z: -35.6 } }, bands: [
    [man('docker', -1.4, .6), man('hookman', 1.2, -1.6), man('spear', 1.4, 1.8)], [man('dashsword', 0, -1), man('docker', -1.6, 1.4), man('hookman', 1.6, .6)],
  ] }],
  jobs: [
    { id: 'chess-yard.wires', name: 'Hands off the wires', text: 'Beat the men who cut the wires', of: 3, counts: (f) => f.den === WIRES, at: M },
    workOf('chess-yard.horse', 'The way of the horse', 'Go over the board as the horse goes', { kind: 'run', word: 'Start as the horse', secs: 30, through: RIDE.map(([f, r]) => on(...point(f, r))) }),
    workOf('chess-yard.lantern', 'One soldier short', 'Bring the mended lantern to the caller', { kind: 'bring', take: { at: on(68.4, -13), word: 'Take the lantern' }, give: { at: who('caller'), word: 'Give him the lantern' }, to: 'He stands east of the board' }),
  ],
  finds: { views: [], hidden: [{ id: 'steps', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'lane', look: 'bundle', on: S['find 2']!, holds: { pockets: 9 } }, { id: 'square', look: 'suitcase', on: S['find 3']!, holds: { pockets: 6 } }] },
};
