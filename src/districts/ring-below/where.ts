// D15, White Wards: the street goes on below the clinic, three turns and 70 m down round the inside of the tower. It is counted as the wards count it
// (../white-wards/where.ts): a bay is 15 degrees and .96 m, `on(bay, x, y, z)` with z 0 at the fronts and 4.35 at the rail. Metres, about the tower's middle, 331 m up.
import type { Mark } from '../../../pages/one/types';
import type { V3 } from '../../look/parts/shape';
import { AT, floorOf, on, toCity, turnOf } from '../white-wards/where';

export { AT, floorOf, on, toCity, turnOf };
/** the first bay below the wards' own gate, the first that is dressed here (above it the wards' card draws), and the last */
export const HEAD = -13, FIRST = -25, LAST = -88;
export const BAYS: readonly number[] = Array.from({ length: FIRST - LAST + 1 }, (_, i) => FIRST - i);
/** Three trades, one below the other: they who wash what the wards have used, they who dry and boil what the wards give, and they who cut hair and make it */
export type Trade = 'wash' | 'herb' | 'hair';
export const tradeOf = (bay: number): Trade => (bay > -45 ? 'wash' : bay > -63 ? 'herb' : 'hair');
/** what stands in a bay where the city has no house: a room as deep as the tower's wall allows, open to the street */
export type Room = 'coppers' | 'mangle' | 'folding' | 'drawers' | 'drying' | 'boiling' | 'salon' | 'wigs' | 'store';
export const ROOMS_AT: Readonly<Record<number, Room>> = {
  [-25]: 'coppers', [-26]: 'mangle', [-31]: 'folding', [-39]: 'coppers', [-40]: 'folding',
  [-45]: 'drawers', [-46]: 'drying', [-47]: 'boiling', [-48]: 'drying', [-53]: 'drying', [-54]: 'store', [-55]: 'drawers', [-57]: 'boiling', [-58]: 'drying', [-61]: 'drawers', [-62]: 'boiling',
  [-71]: 'salon', [-72]: 'wigs', [-77]: 'wigs', [-78]: 'store', [-79]: 'salon', [-83]: 'salon', [-84]: 'wigs',
};
export type Kind = 'pane' | 'door' | 'shut';
/** the city's houses: how high each is over its own floor, what its ground floor is, and the sign over the way, if it has one */
export const HOUSES: Readonly<Record<number, readonly [high: number, kind: Kind, sign?: string]>> = {
  [-27]: [4.2, 'pane', 'laundry'], [-28]: [4.2, 'door'], [-29]: [7.2, 'shut'], [-30]: [7.2, 'pane'], [-32]: [19.6, 'pane', 'laundry'], [-33]: [19.6, 'door'], [-34]: [13.2, 'shut'], [-35]: [10.2, 'pane', 'tailor'], [-36]: [10.2, 'door'], [-37]: [19.6, 'pane'], [-38]: [19.6, 'shut'], [-41]: [13.2, 'pane', 'laundry'], [-42]: [13.2, 'door'], [-43]: [7.2, 'pane', 'tea'], [-44]: [7.2, 'door'],
  [-49]: [7.2, 'pane', 'herbalist'], [-50]: [7.2, 'door'], [-51]: [4.2, 'pane', 'herbal'], [-52]: [19.7, 'shut'], [-56]: [13.2, 'pane', 'incense'], [-59]: [4.2, 'door'], [-60]: [4.2, 'pane', 'herbalist'],
  [-63]: [19.6, 'pane', 'barber'], [-64]: [19.7, 'door'], [-65]: [19.7, 'pane'], [-66]: [19.7, 'shut'], [-67]: [13.2, 'pane', 'watch'], [-68]: [13.2, 'door'], [-69]: [13.2, 'shut'], [-70]: [13.2, 'pane', 'barber'], [-73]: [19.6, 'door'], [-74]: [19.6, 'pane', 'cobbler'], [-75]: [19.6, 'shut'], [-76]: [7.2, 'pane', 'noodle'], [-80]: [19.6, 'pane', 'barber'], [-81]: [19.6, 'door'], [-82]: [19.7, 'shut'], [-85]: [19.6, 'pane', 'wine'], [-86]: [19.6, 'door'], [-87]: [19.6, 'pane'], [-88]: [13.2, 'shut'],
};
/** Where a bay ends at both sides, for whoever stands in it: the level floor before the front reaches to `level`, the steps to the next bay from there to `up` */
export const LEVEL = -.22, UP = 1.28;
/** how high the rooms are, how deep, and what the skin of a front reaches up to */
export const CEILING = 4.4, DEEP = 6.0, SKIN = 10.2, /** the floor of the next turn above */ NEXT = 22.1;
/** a point of a bay in the city's own metres, a hand's breadth over the floor */
export const mark = (bay: number, x: number, z: number, turn: number, y = .05): Mark => ({ at: toCity(on(bay, x, y, z)), facing: (turnOf(bay) + turn) * Math.PI / 180 });
/** the striped poles before the barbers', at the uphill edge of a room or beside a pane: bay, x */
export const POLES: readonly (readonly [bay: number, x: number])[] = [[-63, .62], [-70, .62], [-71, -2.36], [-79, -2.36], [-80, .62], [-83, -2.36]];
/** what boils: bay, x, height, z */
export const STEAMS: readonly (readonly [bay: number, x: number, y: number, z: number, wide: number])[] = [
  [-25, -1.25, 1.1, -2.7, .5], [-25, .75, 1.1, -3.3, .5], [-39, -1.25, 1.1, -2.7, .5], [-39, .75, 1.1, -3.3, .5], ...[-47, -57, -62].flatMap((bay) => [-1.5, .1].map((x) => [bay, x, 1.35, -1.5, .16] as const)),
];
export const lift = ([x, y, z]: V3, up: number): V3 => [x, y + up, z];
