// What there is to do in the shadow players' yards.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { OIL, Y } from './where';

const TAKES = 'shadow-yard.takers', S = card.spots, M = S.camp!.at, who = (id: string) => people.stands.find((p) => p.id === id)!.at, on = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number, facing = -Math.PI / 2): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: S, people, board: on(9.4, -84.9),
  talkers: [{ id: 'keeper', at: who('keeper'), word: 'Talk to the shadow player', says: ['Nobody speaks in it. People still argue about what was said.', 'The dragon has not caught that pearl in forty years. Do not tell him.'] }],
  camps: [{ id: TAKES, name: 'Coin takers', level: 8, respawn: 75, mark: M, box: { min: { x: 26.6, y: Y - 1.5, z: -90.4 }, max: { x: 34.8, y: Y + 2.5, z: -82 } }, bands: [
    [man('hookman', -1.4, .4), man('docker', 1.2, -1.6), man('dashsword', 1.4, 1.6)], [man('spear', 0, -1), man('docker', -1.6, 1.4), man('hookman', 1.8, .6)],
  ] }],
  jobs: [
    { id: 'shadow-yard.takes', name: 'Nobody pays for a shadow', text: 'Beat the men who take coins for the play', of: 3, counts: (f) => f.den === TAKES, at: M },
    workOf('shadow-yard.oil', 'It is getting dark', 'Bring oil to the lamp in the southern yard', { kind: 'bring', take: { at: on(OIL[1][0] - .9, OIL[1][1] + .5), word: 'Take the oil' }, give: { at: who('lamp-man'), word: 'Fill the lamp' }, to: 'The lamp is before the great sheet', secs: 30 }),
    workOf('shadow-yard.arm', 'The left arm', 'Ask who has the swordsman\'s left arm', { kind: 'find', at: ['sees-9', 'cuts', 'looks', 'talks-1'].map(who), word: 'Ask about the arm', no: 'I have two, and both are mine.' }),
  ],
  finds: { views: [], hidden: [{ id: 'corner', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'gap', look: 'bundle', on: S['find 2']!, holds: { pockets: 6 } }, { id: 'jars', look: 'suitcase', on: S['find 3']!, holds: { pockets: 9 } }] },
};
