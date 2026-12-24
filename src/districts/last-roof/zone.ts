// Under the Last Roof as a place of its own in his save: three gangs, each on a floor of its own, the Governor in the hall on top, work for whoever still feeds the stove, and in the hall and on the
// roof the best there is to be found in the city.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Camp, type Ground } from '../../zone/grounds';
import { card } from './card';
import { CHIEF, GOVERNOR } from './hall';
import { people } from './people';
import { DEEP, FLOORS, LINED, WIDE, x, z } from './where';

const S = card.spots, at = (i: number, a: number, c: number) => ({ x: x(a), y: FLOORS[i]! + .05, z: z(c) }), man = (id: string, i: number, a: number, c: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(i, a, c), facing: turn * Math.PI / 180 });
/** a gang has its room, from a to a, and keeps to it */
const gang = (id: string, name: string, i: number, a0: number, a1: number, c0: number, c1: number, bands: readonly (readonly DenFoe[])[], more: Partial<Camp> = {}): Camp => { const min = { x: x(a0), y: FLOORS[i]! - .5, z: z(c0) }, max = { x: x(a1), y: FLOORS[i]! + 3, z: z(c1) }; return { id, name, level: 20, respawn: 1800, mark: at(i, (a0 + a1) / 2, (c0 + c1) / 2), box: { min, max }, roof: { min, max }, bands, ...more }; };
const N = LINED + .3, B = DEEP - LINED - .3, E = WIDE - LINED - .3;
export const WATCH = 'last-roof.watch', SHIFT = 'last-roof.shift', BLADES = 'last-roof.blades';
export const zone: Ground = {
  id: card.id, name: 'Under the Last Roof', levels: [20, 20], fixed: true, closed: true, rares: [], spots: S, people, quiet: [S.stove!.at],
  camps: [
    gang(WATCH, 'Company watch', 0, 8.4, E, 2.6, 15.6, [[man('shield', 0, 14.6, 9.4, -90), man('baton', 0, 16.4, 7.4, -90), man('baton', 0, 16.2, 11.6, -90), man('rifle', 0, 24.6, 11.4, -90)]]),
    gang(SHIFT, 'Night shift', 3, 10.8, E, 2.8, 15.6, [[man('docker', 3, 15.2, 7.4, -90), man('docker', 3, 15.4, 11.4, -90), man('hookman', 3, 21, 6.6, -90), man('winchman', 3, 21.4, 11.2, -90)]]),
    gang(BLADES, 'Hired blades', 5, 17.8, E, 2.8, B, [[man('dashsword', 5, 20, 7.6, -90), man('knives', 5, 22, 10, -90), man('spear', 5, 23.8, 13.4, -90), man('dashsword', 5, 24.6, 6.4, -90)]], { hard: true }),
    gang(CHIEF, 'The Governor', 8, N, E, 2.8, 15.6, [[GOVERNOR]], { hard: true }),
  ],
  jobs: [
    { id: 'last-roof.watch-off', name: 'Nobody signs in', text: 'Beat the company watch', of: 4, counts: (f) => f.den === WATCH, at: at(0, 14, 9) }, { id: 'last-roof.shift-ends', name: 'The shift is over', text: 'Beat the night shift', of: 4, counts: (f) => f.den === SHIFT, at: at(3, 13, 9.4) },
    { id: 'last-roof.blades-out', name: 'Paid by the hour', text: 'Beat the hired blades', of: 4, counts: (f) => f.den === BLADES, at: at(5, 18.6, 9.4) }, { id: 'last-roof.governor-stops', name: 'What drives the wheels', text: 'Stop the Governor', of: 1, counts: (f) => f.den === CHIEF && f.rank === 'elite', at: at(8, 7, 12), pays: 4 },
    workOf('last-roof.coal', 'Something for the stove', 'Fetch wood for the stove', { kind: 'bring', take: { at: at(7, 14, 5.8), word: 'Take the wood' }, give: { at: at(7, 5.6, 6), word: 'Put it in the stove' }, to: 'Bring it to the stove' }),
  ],
  finds: {
    views: [{ id: 'roof', name: 'The city from its last roof', on: S.view!, from: Math.PI - 1.1, to: Math.PI + 1.1, shows: 140, down: .3 }],
    hidden: [{ id: 'stores', look: 'bundle', paint: 'grey', on: S['find 1']!, holds: { pockets: 14 } }, { id: 'bunk', look: 'kitbag', paint: 'olive', on: S['find 2']!, holds: { pockets: 16 } }, { id: 'lockers', look: 'satchel', on: S['find 3']!, holds: { base: 'roof-boots', grade: 2 } },
      { id: 'governor', look: 'iron-chest', on: S['find 4']!, holds: { base: 'pipe-jian', grade: 3 } }, { id: 'roof one', look: 'iron-chest', on: S['find 5']!, holds: { base: 'plate-coat', grade: 3 } }, { id: 'roof two', look: 'satchel', on: S['find 6']!, holds: { pockets: 45 } }],
  },
};
