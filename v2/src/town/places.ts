// The hand-built places that have people: each one's own list, as its layout exports it (places/<name>/plan.ts, LIFE). A
// place has to be in the city as well (ground/sunny.ts). Add a place here and it is lived in.
import { LIFE as square } from '../places/dragon-gate-square/plan';
import { LIFE as station } from '../places/through-tower-station/plan';
import { LIFE as market } from '../places/west-market/plan';
import type { At, LifeSpot, PlaceLife, SpotWho } from './spots';

/**
 * People out on the balconies of the homes (the B and the P in a layout's walls): they wave to who comes by. Given the middle
 * of its slab, on top. As it is dressed (look/modules.ts) the front stands 0.95 m out from the wall and the floor 0.16 higher.
 */
const N = Math.PI, E = Math.PI / 2, S = 0, W = -Math.PI / 2, OUT = 0.6 - 0.675, UP = 0.16;
const homes = (place: string, list: readonly (readonly [slab: At, facing: number, who: SpotWho])[]): LifeSpot[] => list.map(([[x, y, z], facing, who], i) => ({ id: `${place}/home-${i}`, at: [x + Math.sin(facing) * OUT, y + UP, z + Math.cos(facing) * OUT], facing, doing: 'lean', who, dry: true }));

export const LIVES: readonly PlaceLife[] = [
  {
    ...square,
    spots: [...square.spots, ...homes('dragon-gate-square', [
      [[91.2, 269.4, -49.33], S, 'granny'], [[16.3, 269.2, -49.33], S, 'girl'], [[14.5, 265.4, 49.33], N, 'auntie'], [[49.6, 265.4, 49.33], N, 'granny'], [[81.6, 265.4, 49.33], N, 'girl'],
      [[104.33, 265.7, -12.4], W, 'child'], [[104.33, 265.6, 15.3], W, 'auntie'], [[5.67, 265.5, 30.6], E, 'old man'],
    ])],
    // the wind is from the west and a little from the south: they stand over the square, and who comes up the road sees them over the temple
    kites: [
      { id: 'dragon-gate-square/kite-dragon', kind: 'dragon', hand: [4, 270.5, 33], up: [33, 290, 5] },
      { id: 'dragon-gate-square/kite-goldfish', kind: 'goldfish', hand: [22, 270.3, 51.4], up: [42, 286, 24], who: 'child' },
      { id: 'dragon-gate-square/kite-swallow', kind: 'swallow', hand: [46, 270.3, 51.4], up: [66, 289, 20], who: 'auntie' },
      { id: 'dragon-gate-square/kite-blue', kind: 'blue swallow', hand: [80, 270.3, 51.4], up: [95, 285, 33] },
      { id: 'dragon-gate-square/kite-diamond', kind: 'diamond', hand: [56, 263.3, 23], up: [70, 277, 13], who: 'child' },
    ],
    birds: [
      { id: 'dragon-gate-square/birds-gate', at: [97.5, 262, -0.6], wide: 2.3, many: 14 },
      { id: 'dragon-gate-square/birds-middle', at: [55.5, 262, 14], wide: 3, many: 16 },
      { id: 'dragon-gate-square/birds-temple', at: [45.4, 262, 0.4], wide: 1.7, many: 8 },
    ],
  },
  {
    ...station,
    // Train Street, both sides, the first and second floors over the shops; and one over the forecourt
    spots: [...station.spots, ...homes('through-tower-station', [
      [[24.68, 266.2, -58.35], E, 'granny'], [[24.68, 269.7, -70.4], E, 'man'], [[24.68, 266.2, -83], E, 'girl'], [[24.68, 269.7, -99.8], E, 'auntie'], [[24.68, 266.2, -111.4], E, 'child'],
      [[37.33, 266.2, -99.4], W, 'granny'], [[37.33, 269.7, -112.7], W, 'girl'], [[49.13, 269, -138.4], W, 'auntie'],
    ])],
    birds: [{ id: 'through-tower-station/birds-court', at: [41, 262, -138], wide: 2.4, many: 12 }],
  },
  market,
];
