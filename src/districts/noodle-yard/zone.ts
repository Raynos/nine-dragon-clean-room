// What there is to do in the noodle makers' yard.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const TAKES = 'noodle-yard.takers', S = card.spots, M = S.camp!.at, who = (id: string) => people.stands.find((p) => p.id === id)!.at, on = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number, facing = Math.PI): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: S, people, board: on(44.6, -100),
  talkers: [{ id: 'maker', at: on(50.2, -96.4), word: 'Talk to the noodle maker', says: ['Longer is luck. Shorter is lunch.', 'Walk between them, not through them. I can count.'] }],
  camps: [{ id: TAKES, name: 'Flour thieves', level: 8, respawn: 75, mark: M, box: { min: { x: 47.4, y: Y - 1.5, z: -78.6 }, max: { x: 56.4, y: Y + 2.5, z: -68.8 } }, bands: [
    [man('hookman', -1.6, .4), man('docker', 1.4, -1.4), man('dashsword', 1.2, 1.8)], [man('spear', 0, -1), man('docker', -1.8, 1.6), man('hookman', 1.8, .8)],
  ] }],
  jobs: [
    { id: 'noodle-yard.takes', name: 'No flour, no lunch', text: 'Beat the men who steal the flour', of: 3, counts: (f) => f.den === TAKES, at: M },
    workOf('noodle-yard.hot', 'While it is hot', 'Bring a bowl to the end of the quay', { kind: 'bring', take: { at: on(52.5, -98), word: 'Take the bowl' }, give: { at: on(14.1, -104.2), word: 'Hand over the bowl' }, to: 'The stall is by the round tower', secs: 24 }),
    workOf('noodle-yard.run', 'Between the curtains', 'Run through the curtains and round by the tower', { kind: 'run', word: 'Start running', secs: 26, through: [on(41.2, -101.4), on(47.2, -105.4), on(54.4, -105.4), on(48, -101.2), on(33, -102), on(20, -106)] }),
  ],
  finds: { views: [], hidden: [{ id: 'tower', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'arch', look: 'bundle', on: S['find 2']!, holds: { pockets: 6 } }, { id: 'lane', look: 'suitcase', on: S['find 3']!, holds: { pockets: 9 } }] },
};
