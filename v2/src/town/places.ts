// The hand-built places that have people: each one's own list, as its layout exports it (places/<name>/plan.ts, LIFE). A
// place has to be in the city as well (ground/sunny.ts). Add a place here and it is lived in.
import { LIFE as square } from '../places/dragon-gate-square/plan';
import { LIFE as station } from '../places/through-tower-station/plan';
import { LIFE as market } from '../places/west-market/plan';
import type { PlaceLife } from './spots';

export const LIVES: readonly PlaceLife[] = [
  {
    ...square,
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
  { ...station, birds: [{ id: 'through-tower-station/birds-court', at: [41, 262, -138], wide: 2.4, many: 12 }] },
  market,
];
