// What there is to do in the sailmakers' yard.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const TAKES = 'sail-yard.takers', S = card.spots, M = S.camp!.at, who = (id: string) => people.stands.find((p) => p.id === id)!.at, on = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number, facing = -Math.PI / 2): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: S, people, board: on(-17.2, -175.2),
  levers: [{ id: 'winch', at: S.winch!.at, hold: 1.6, on: 'Hoist the sail', off: 'Let the sail down', show: 'sail-yard.winch' }],
  talkers: [{ id: 'maker', at: who('maker'), word: 'Talk to the sailmaker', says: ['The river goes four hundred metres. The sails are for more than that.', 'Go on, turn it. She likes to be looked at.'] }],
  camps: [{ id: TAKES, name: 'Rope cutters', level: 8, respawn: 75, mark: M, box: { min: { x: 18.4, y: Y - 1.5, z: -179.4 }, max: { x: 28.4, y: Y + 2.5, z: -171.4 } }, bands: [
    [man('hookman', -1.8, .4), man('docker', 1.2, -1.6), man('dashsword', 1.2, 1.6)], [man('spear', 0, -1), man('docker', -1.8, 1.5), man('hookman', 1.8, .4)],
  ] }],
  jobs: [
    { id: 'sail-yard.takes', name: 'Cut rope, cut fingers', text: 'Beat the men who cut the ropes', of: 3, counts: (f) => f.den === TAKES, at: M },
    workOf('sail-yard.thread', 'Out of thread', 'Bring thread to the women who sew', { kind: 'bring', take: { at: on(11.4, -179.4), word: 'Take the thread' }, give: { at: on(-11.2, -178), word: 'Hand over the thread' }, to: 'They sit at the long sail' }),
    workOf('sail-yard.needle', 'The good needle', 'Ask who has the long needle', { kind: 'find', at: ['dyes-2', 'planes', 'looks', 'nook'].map(who), word: 'Ask about the needle', no: 'I only borrowed the short one.' }),
  ],
  finds: { views: [], hidden: [{ id: 'nook', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'tower', look: 'bundle', on: S['find 2']!, holds: { pockets: 9 } }, { id: 'gap', look: 'suitcase', on: S['find 3']!, holds: { pockets: 6 } }] },
};
