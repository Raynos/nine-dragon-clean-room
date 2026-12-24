// D6, Hum Street: the street inside the round tower, 42 m down from under the White Wards to the old door towards Coffin Row. It is counted as the wards count it
// (../white-wards/where.ts): a bay is 15 degrees and .96 m, `on(bay, x, y, z)` with z 0 at the fronts, 4.35 at the rail and more over the hollow. Metres, about the tower's middle, 331 m up.
import type { Mark } from '../../../pages/one/types';
import type { V3 } from '../../look/parts/shape';
import { AT, floorOf, on, toCity, turnOf } from '../white-wards/where';

export { AT, floorOf, on, toCity, turnOf };
export const FIRST = -89, LAST = -133;
export const BAYS: readonly number[] = Array.from({ length: FIRST - LAST + 1 }, (_, i) => FIRST - i);
/** Three trades, one below the other: they who sew, they who mend what hums, and they who bend glass and fill it with light */
export type Trade = 'cloth' | 'wire' | 'glass';
export const TRADES = ['cloth', 'wire', 'glass'] as const;
export const tradeOf = (bay: number): Trade => (bay > -105 ? 'cloth' : bay > -120 ? 'wire' : 'glass');
/** what stands in a bay where the city has no house. `door`: the way out through the tower's wall */
export type Room = 'bolts' | 'fitting' | 'machines' | 'press' | 'cutting' | 'radios' | 'bench' | 'coils' | 'bender' | 'door';
export const ROOMS_AT: Readonly<Record<number, Room>> = {
  [-91]: 'bolts', [-92]: 'fitting', [-97]: 'cutting', [-98]: 'machines', [-99]: 'machines', [-100]: 'press', [-101]: 'machines', [-102]: 'machines', [-103]: 'bolts',
  [-109]: 'radios', [-110]: 'bench', [-117]: 'coils', [-118]: 'coils', [-122]: 'door', [-127]: 'bender', [-131]: 'door',
};
export type Kind = 'pane' | 'door' | 'shut';
/** the city's houses: how high each is over its own floor, what its ground floor is, and the sign over the way, if it has one */
export const HOUSES: Readonly<Record<number, readonly [high: number, kind: Kind, sign?: string]>> = {
  [-89]: [4.2, 'pane', 'tailor'], [-90]: [4.2, 'door'], [-93]: [7.2, 'pane', 'cobbler'], [-94]: [7.2, 'shut'], [-95]: [13.2, 'pane', 'tailor'], [-96]: [13.2, 'door'], [-104]: [10.2, 'pane', 'laundry'],
  [-105]: [4.2, 'shut'], [-106]: [19.6, 'pane', 'electric'], [-107]: [19.6, 'door'], [-108]: [19.6, 'pane', 'watch'], [-111]: [19.6, 'pane', 'radio-repair'], [-112]: [19.6, 'door'], [-113]: [19.6, 'pane', 'cafe'], [-114]: [19.6, 'shut'], [-115]: [10.2, 'pane', 'hardware'], [-116]: [10.2, 'door'], [-119]: [13.2, 'shut'],
  [-120]: [13.2, 'pane', 'noodle'], [-121]: [10.2, 'door'], [-123]: [4.2, 'pane', 'wine'], [-124]: [4.2, 'shut'], [-125]: [13.2, 'pane', 'mahjong'], [-126]: [13.2, 'door'], [-128]: [19.6, 'pane', 'inn'], [-129]: [19.6, 'door'], [-130]: [19.6, 'shut'], [-132]: [19.6, 'pane', 'pawn'], [-133]: [4.2, 'door'],
};
/** how high the rooms are, how deep, what the skin of a front reaches up to, and the floor of the next turn above */
export const CEILING = 4.4, DEEP = 6.0, SKIN = 10.2, NEXT = 22.1;
/** Below the last bay the city's own steps go on, with its low rail, and nothing is built there yet: a fence of planks stands before that rail, on these bays, this far in and this high */
export const FENCE = { bays: [-134, -135], x0: -3.5, x1: .84, z: 4.08, high: 1.75 } as const;
/** the gates in the rail, where a bay's level floor meets it: x from, to */
export const GATE = { x0: -3.45, x1: -.9 } as const;
export const RAIL = { x0: -3.55, x1: .8, z: 4.33, high: 1.12 } as const;

/** What crosses the hollow: three floors, each hung in another direction, and stairs from each up to a higher bay and down to a lower one. So there are three ways down beside the street, and no two of them lie over each other.
 *  A floor's own metres are those of its bay, `y` over the bay's floor */
export interface Deck { id: string; bay: number; y: number; x0: number; x1: number; z0: number; z1: number; trade: Trade; /** railed sides: x, z to x, z */ rails: readonly (readonly [number, number, number, number])[] }
export interface Flight { id: string; trade: Trade; from: V3; to: V3; wide: number }
export const LOFT = -97, DANCE = -112, YARD = -127;
/** the small floor before a gate, flush with its bay. `side`: the stair comes over its inner edge alone, so its end is railed as far as the stair */
const step = (bay: number, x0: number, x1: number, open: 'up' | 'down' | 'in', side = false): Deck => ({
  id: `gate${bay}`, bay, y: 0, x0, x1, z0: 4.2, z1: 7, trade: tradeOf(bay), rails: open === 'in' ? [[x0, 4.4, x0, 7], [x1, 4.4, x1, 7]] : /* (a stair comes in aslant, over the inner edge as well) */ open === 'up' ? [[x0, 4.4, x0, 7], [x0, 7, x1 - (side ? 2.15 : 1.6), 7], ...(side ? [[x1, 4.4, x1, 5.55] as const] : [])] : [[x1, 4.4, x1, 7], [x0 + .95, 7, x1, 7]],
});
/** and where a stair comes up beside such a floor: the corner between its last step, the floor and the street's rail, which was a hole */
const corner = (bay: number): Deck => ({ id: `corner${bay}`, bay, y: 0, x0: -5.9, x1: -4.9, z0: 5.3, z1: 5.9, trade: tradeOf(bay), rails: [] });
export const DECKS: readonly Deck[] = [
  // the cutters' loft
  step(LOFT, GATE.x0, GATE.x1, 'in'), { id: 'loft', bay: LOFT, y: 0, x0: -5.3, x1: 3.6, z0: 7, z1: 13.2, trade: 'cloth', rails: [[-5.3, 7, GATE.x0, 7], [GATE.x1, 7, 3.6, 7], [3.6, 7, 3.6, 9.1], [3.6, 11.3, 3.6, 13.2], [3.6, 13.2, -2.9, 13.2], [-5.1, 13.2, -5.3, 13.2], [-5.3, 13.2, -5.3, 7]] },
  { id: 'loft-turn', bay: LOFT, y: -2.87, x0: -5.4, x1: -2.8, z0: 18.8, z1: 21.5, trade: 'cloth', rails: [[-2.8, 18.8, -2.8, 21.5], [-2.8, 21.5, -5.4, 21.5]] },
  step(-93, -4.9, GATE.x1, 'down'), corner(-93), step(-103, GATE.x0, .75, 'up', true),
  // the dance floor, and the band's end of it
  step(DANCE, GATE.x0, GATE.x1, 'in'), { id: 'dance', bay: DANCE, y: 0, x0: -6.4, x1: 6.4, z0: 7, z1: 15.8, trade: 'wire', rails: [[-6.4, 7, GATE.x0, 7], [GATE.x1, 7, 6.4, 7], [6.4, 7, 6.4, 15.8], [6.4, 15.8, 4.7, 15.8], [2.5, 15.8, 1.4, 15.8], [-6.4, 14.8, -6.4, 15.8], [-6.4, 12.6, -6.4, 7]] },
  { id: 'band', bay: DANCE, y: 0, x0: -6.4, x1: 1.4, z0: 15.8, z1: 19.6, trade: 'wire', rails: [[1.4, 15.8, 1.4, 19.6], [1.4, 19.6, -6.4, 19.6], [-6.4, 19.6, -6.4, 15.8]] },
  { id: 'dance-up', bay: DANCE, y: 3.3, x0: 2.3, x1: 5, z0: 22, z1: 24.7, trade: 'wire', rails: [[2.3, 22, 2.3, 24.7], [2.3, 24.7, 5, 24.7]] }, { id: 'dance-down', bay: DANCE, y: -2.5, x0: -13.2, x1: -10.8, z0: 12.4, z1: 15.1, trade: 'wire', rails: [[-10.8, 12.4, -13.2, 12.4], [-13.2, 12.4, -13.2, 15.1]] },
  step(-105, GATE.x0, -.7, 'in'), step(-119, GATE.x0, .5, 'up'),
  // the benders' yard
  step(YARD, GATE.x0, GATE.x1, 'in'), { id: 'yard', bay: YARD, y: 0, x0: -6, x1: 4.6, z0: 7, z1: 14.6, trade: 'glass', rails: [[-6, 7, GATE.x0, 7], [GATE.x1, 7, 4.6, 7], [4.6, 7, 4.6, 9.9], [4.6, 12.1, 4.6, 14.6], [4.6, 14.6, -3.5, 14.6], [-5.7, 14.6, -6, 14.6], [-6, 14.6, -6, 7]] },
  { id: 'yard-turn', bay: YARD, y: -2.87, x0: -5.9, x1: -3.2, z0: 20.2, z1: 22.9, trade: 'glass', rails: [[-3.2, 20.2, -3.2, 22.9], [-3.2, 22.9, -5.9, 22.9]] },
  step(-122, -4.9, GATE.x1, 'down'), corner(-122), step(-133, GATE.x0, .75, 'up', true),
];
export const FLIGHTS: readonly Flight[] = [
  { id: 'loft-up', trade: 'cloth', from: on(LOFT, 3.6, 0, 10.2), to: on(-93, -4.8, 0, 5.9), wide: 2.2 }, { id: 'loft-a', trade: 'cloth', from: on(LOFT, -4, 0, 13.2), to: on(LOFT, -4, -2.87, 18.9), wide: 2.2 }, { id: 'loft-b', trade: 'cloth', from: on(LOFT, -5.3, -2.87, 20.2), to: on(-103, -.4, 0, 5.7), wide: 2.2 },
  { id: 'dance-a', trade: 'wire', from: on(DANCE, 3.6, 0, 15.8), to: on(DANCE, 3.6, 3.3, 22.1), wide: 2.2 }, { id: 'dance-b', trade: 'wire', from: on(DANCE, 4.9, 3.3, 23.4), to: on(-105, -2.2, 0, 6.8), wide: 2.2 }, { id: 'dance-c', trade: 'wire', from: on(DANCE, -6.4, 0, 13.7), to: on(DANCE, -10.9, -2.5, 13.7), wide: 2.2 }, { id: 'dance-d', trade: 'wire', from: on(DANCE, -12, -2.5, 15), to: on(-119, -.4, 0, 5.7), wide: 2.2 },
  { id: 'yard-up', trade: 'glass', from: on(YARD, 4.6, 0, 11), to: on(-122, -4.8, 0, 5.9), wide: 2.2 }, { id: 'yard-a', trade: 'glass', from: on(YARD, -4.6, 0, 14.6), to: on(YARD, -4.6, -2.87, 20.3), wide: 2.2 }, { id: 'yard-b', trade: 'glass', from: on(YARD, -5.8, -2.87, 21.6), to: on(-133, -.4, 0, 5.7), wide: 2.2 },
];
/** the bays beside whose rail a stair comes up to the next gate: there it climbs late (../ring-rail.ts) */
export const LATE: ReadonlySet<number> = new Set(DECKS.filter((d) => d.id.startsWith('corner')).map((d) => d.bay - 1));
/** the bays whose rail is open */
export const OPEN: ReadonlySet<number> = new Set(DECKS.filter((d) => d.id === `gate${d.bay}`).map((d) => d.bay));
/** a point of a bay in the city's own metres, a hand's breadth over the floor */
export const mark = (bay: number, x: number, z: number, turn: number, y = .05): Mark => ({ at: toCity(on(bay, x, y, z)), facing: (turnOf(bay) + turn) * Math.PI / 180 });
