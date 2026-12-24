// What there is to do in the lantern makers' yards.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const CUTS = 'lantern-yard.cutters', S = card.spots, M = S.camp!.at, who = (id: string) => people.stands.find((p) => p.id === id)!.at, on = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number, facing = Math.PI): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: S, people, board: on(-5.7, -70.6),
  talkers: [{ id: 'paster', at: who('paster'), word: 'Talk to the lantern maker', says: ['White is paper. Red is work. Blue gets on everything you own.', 'The big one is for the river. Nobody has measured the door yet.'] }],
  camps: [{ id: CUTS, name: 'Sheet cutters', level: 8, respawn: 75, mark: M, box: { min: { x: -6.9, y: Y - 1.5, z: -55.8 }, max: { x: 8.2, y: Y + 2.5, z: -47.2 } }, bands: [
    [man('dashsword', -1.6, .6), man('docker', 1.4, 1.4), man('dashsword', 2.4, -1.6)], [man('spear', -.4, -1.2), man('dashsword', 2.2, .8), man('docker', -2.4, 1.2)],
  ] }],
  jobs: [
    { id: 'lantern-yard.cut', name: 'Six months of paper', text: 'Beat the men who cut the sheets', of: 3, counts: (f) => f.den === CUTS, at: M },
    workOf('lantern-yard.paste', 'It is drying', 'Bring paste to those at the great lantern', { kind: 'bring', take: { at: who('paster'), word: 'Take the paste' }, give: { at: who('great-1'), word: 'Hand up the paste' }, to: 'He is at the great lantern', secs: 40 }),
    workOf('lantern-yard.round', 'Every colour once', 'Run round the house through every colour', { kind: 'run', word: 'Start running', secs: 24, through: [on(-2.8, -67), on(-9.4, -65.8), on(-12.5, -58.4), on(-12.5, -47.6), on(-9.2, -48.4), on(-6, -51.4), on(3.4, -54.8), on(4.6, -60), on(4.4, -65), on(-1, -66.6)] }),
  ],
  finds: {
    views: [],
    hidden: [{ id: 'crack', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'sheets', look: 'bundle', on: S['find 2']!, holds: { pockets: 9 } }, { id: 'fence', look: 'suitcase', on: S['find 3']!, holds: { pockets: 6 } }],
  },
};
