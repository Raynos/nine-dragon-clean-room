// D11, The Foundry, levels 10 to 12: the last street before the river, and the only one in the city whose light is poured.
//
//   Shape      a street 15 m wide that bends once, on the roof of the river hall; at its head the gate in the flood wall, at its end the low houses.
//   Moving     round the melt: over iron plates, or in one jump. While it is cold one walks where one likes.
//   Light      every three minutes a furnace is tapped and the melt runs down a channel through the street. Then the whole street darkens with the cooling iron.
//   Landmark   the furnace at the head of the channel, with a white mouth; and behind it the gate.
//   Trade      bars, bed frames, moulds. One counter with no sign, and one does not haggle there.
//   Runs it    Master Lo, sixty, deaf in one ear: she taps the iron and listens.
//   People     founders in aprons, carriers with bars, torch men who cut up what comes through the gate.
//   Only here  a sword made while you wait.
//   Sound      hammers, each shop with its own note; the roar at the tap; and iron that ticks as it cools.
//   Next to    Riverside behind the gate, the Black Streets under the floor, First Station beyond the river.
import type { Card } from '../../zone/city/district';
import { GATE, inHall } from './hall';
import { DECK, DEEP, PASSAGE, SHOPS, WEST, inPassage, mark } from './where';

const hallMark = (x: number, z: number, turn: number) => { const [a, b, c] = inHall(x, z, .05); return { at: { x: a, y: b, z: c }, facing: (GATE.turn + turn) * Math.PI / 180 }; };

const passage = (z: number) => { const [x, y, c] = inPassage(0, z, .05); return { x, y, z: c }; }, BACK = passage(-DEEP), OUT = (SHOPS[PASSAGE.shop]!.turn + 180) * Math.PI / 180;
/** the back of the workshop in the west that is open too, to the slag road */ const [WX, WY, WZ] = inPassage(0, -DEEP, .05, WEST.shop);
/** The gate is whole until he has finished that mission; after it, bars lie across it (after.ts). It opens in neither case, so it is no way out */
export const WHOLE = { until: 'm10' } as const;
export const card: Card = {
  // from the noodle stall up on the tin roof over the smith's
  climb: { name: 'the tin roof', sign: { at: [-52.9, 70.5, 130.65], turn: -8 }, from: [-52.4, 65.05, 134.6], steps: [{ line: 'city/-51.48_74.95_130.85' }], view: 'tin-roof', prize: 'tin-roof' },
  id: 'foundry', number: 11, name: 'The Foundry', open: true, stops: { stop: 'The Foundry' },
  box: { min: { x: -92, y: DECK - 2, z: 74 }, max: { x: -46, y: DECK + 20, z: 172 } },
  walk: [{ min: { x: -81, y: DECK - .5, z: 76 }, max: { x: -53, y: DECK + 17, z: 106 } }, { min: { x: -78.6, y: DECK - .5, z: 104 }, max: { x: -46, y: DECK + 9, z: 137 } }, { min: { x: -92, y: DECK - .5, z: 135 }, max: { x: -46, y: DECK + 9, z: 163 } }],
  // on down the street, to where the bars are rolled (../foundry-rolls): the one way on while the gate is shut
  ways: [{ ...mark(86.8, 0), wide: 17, high: 5, over: 4, to: 'foundry-rolls' }, /* through the workshop that is open to its back, to the river */ { at: BACK, facing: OUT, wide: PASSAGE.half * 2, high: PASSAGE.high, to: 'river-bank' }, { at: { x: WX, y: WY, z: WZ }, facing: (SHOPS[WEST.shop]!.turn - 180) * Math.PI / 180, wide: PASSAGE.half * 2, high: PASSAGE.high, to: 'slag-road' }],
  // and through the hole in the street, down the climb (stair.ts, ../black-streets/climb.ts)
  joins: [{ at: { x: -56.6, y: DECK, z: 113.4 }, to: 'black-streets' }],
  // the city's shells of those two workshops: ours have a passage in them
  gone: [{ min: { x: -54.8, y: DECK - .1, z: 103.9 }, max: { x: -46.9, y: DECK + 6.5, z: 112.5 } }, { min: { x: -82.2, y: DECK - .1, z: 92.7 }, max: { x: -73.3, y: DECK + 6.5, z: 102.2 } }],
  // the plain workshops, which stay solid: the west row and the east row, and not the floor
  covers: [/* the hall: the workshops both sides of it and the old shutter in the flood wall's gap */ { min: { x: -88.6, y: DECK - .1, z: 75 }, max: { x: -65.6, y: DECK + 9, z: 109 } }, { min: { x: -66.4, y: DECK - .1, z: 71 }, max: { x: -48, y: DECK + 9, z: 104.4 } }, { min: { x: -91.8, y: DECK - .1, z: 107 }, max: { x: -69, y: DECK + 9, z: 161.6 } }, { min: { x: -72.4, y: DECK - .1, z: 155 }, max: { x: -58.8, y: DECK + 9, z: 172.4 } }, { min: { x: -54.9, y: DECK - .1, z: 103.6 }, max: { x: -46.5, y: DECK + 9, z: 131.6 } }],
  // the plain city's stalls, signs and awnings in this piece
  unpainted: [{ min: { x: -88, y: DECK - .1, z: 78 }, max: { x: -46, y: DECK + 19, z: 107 } }, { min: { x: -92, y: DECK - .1, z: 106.6 }, max: { x: -46, y: DECK + 14, z: 162.6 } }],
  spots: { gate: hallMark(3.8, 4.4, 180), yard: hallMark(3.8, 21, 180), 'lo-door': hallMark(10.4, 5.6, 90), /* (before the running iron and the whole street, not behind the furnace) */ stop: mark(33, .4), head: mark(26.5, .8), channel: mark(35, 1), plate: mark(36.2, -1.2, -90), grille: mark(37.8, 3, -90), bed: mark(49, .4, -30), cooling: mark(70, 1, 0), end: mark(86, .6, 180), passage: { at: passage(1.6), facing: OUT },
    smith: mark(42.7, 6.9, 90), 'smith-keeper': mark(42.7, 9.25, -90), contract: mark(54.5, 5.2, 90), /** he eats here, and the cook behind it */ noodles: mark(57.4, 8.3, 90), 'noodles-keeper': mark(57.4, 10.45, -90),
    'find 1': mark(30.3, -7.1, -90), 'find 2': mark(59.8, 12.6, 40), 'find 3': mark(86.4, -6.6, -60), 'find 4': hallMark(-4.1, 3.2, -150), 'find 5': mark(62.8, -6.4, -90), 'find 6': mark(85.4, 6.5, 90), /** at the railing, where the slag ends and the low houses begin */ view: mark(61.7, 11.9, 90) },
};
