// D2, West Market, levels 1 to 3: Luk's porters and everything they carry.
//
//   Shape      one ledge road on a cliff: 75 m of rock on one side, the gorge on the other. Nothing here is square but the yard.
//   Moving     along the edge, up by stairs and bamboo, down through a gate into a house that hangs below the street.
//   Light      late sun across the gorge on the rock; after dark paper lanterns and bulbs, little neon.
//   Landmark   the hoist, 20 m of bamboo with 市 on top. One sees it from the bridge and from over the gorge.
//   Trade      what is weighed and carried: rice, tea, rope, baskets, fruit, dried fish. No cart climbs up here; one did once (event.ts).
//   Runs it    Luk, head stair porter, 52, and his thirty porters. Paid when a load is sold.
//   People     porters in rubber shoes with a towel on one shoulder, shopkeepers, whoever lives in the homes on the rock.
//   Trouble    a toll on the stair, a gang that empties loads, water cans held back (Luk's three camps).
//   Only here  carrying poles in their racks, loads in the air on the hoist, the public scale, homes hung over the shops.
//   Sound      the hoist's wheel, prices called out, wind from the gorge.
import type { Card } from '../../zone/city/district';
import { GATE, HALF, HOIST, MENDER, ROAD, SHELF, SHUT, east, inRoom, spot } from './where';

const RAD = Math.PI / 180, mark = (s: number, q: number, turn: number) => { const [x, , z] = spot(s, q); return { at: { x, y: (q < -4 ? SHELF : ROAD) + .05, z }, facing: turn * RAD }; };
/** in the room on the lodging's roof; `turn`: degrees off the view over the gorge */
const inside = (x: number, z: number, up: number, turn: number) => { const [a, y, b] = inRoom(x, z, up); return { at: { x: a, y, z: b }, facing: (east(MENDER.s) + turn) * RAD }; };
/** the street from the bridge to its northern end, from its railing to the rock. Kitchen Line's terrace lies along the other side of the railing, and its box over both */
const NORTH = 101, STEPS = Array.from({ length: 12 }, (_, i) => NORTH * i / 11), rim = (s: number, q: number): readonly [number, number] => { const [x, , z] = spot(s, q); return [x, z]; };
/** a place `s` metres along the road, `q` across it, `up` over the shelf */
const place = (s: number, q: number, up: number): [number, number, number] => { const [x, , z] = spot(s, q); return [x, SHELF + up, z]; };

export const card: Card = {
  // by his line from roof to roof in the north: the tea lodging, then the scale house, the highest one, with a red chest at its back edge
  climb: { name: 'the market’s roofs', sign: { at: place(75.4, -8.42, 9.5), turn: east(75.4) }, from: place(75.4, -2, 0), steps: [{ line: 'lodging' }, { line: 'scale-house' }, { goes: place(89, -13.4, 16.6) }], view: 'high-house', prize: 'high-house' },
  open: true, fails: true, id: 'west-market', number: 2, name: 'West Market',
  box: { min: { x: -246, y: 240, z: 34 }, max: { x: -192, y: 310, z: 174.4 } },
  // the road with its shelf and roofs, and the whole bridge to the square
  walk: [{ min: { x: -250, y: 247, z: 36 }, max: { x: -190, y: 296, z: 173.6 } }, { min: { x: -214, y: 247, z: 128 }, max: { x: -35, y: 296, z: 154 } }],
  floor: [...STEPS.map((s) => rim(s, HALF + .3)), ...[...STEPS].reverse().map((s) => rim(s, -30))],
  // north along the walk, over the bridge, and south through the freight portal (end.ts)
  ways: [
    { ...mark(100.9, -3.6, east(100) + 90), wide: 15.4, high: 5, over: 8, to: 'kitchen-line-arm' }, { at: { x: -35.6, y: SHELF, z: 148.5 }, facing: 54.6 * RAD, wide: 8, high: 4, to: 'dragon-gate' },
/* Porters' Row, shut until it is dressed: no folder has that name */ { ...mark(-36, -2, east(-36) - 90), wide: 8.4, high: 4.5, over: 8, to: 'porters-row' },
  ],
  // the city's plain towers with all that hangs on their fronts, and the ledges at their feet
  covers: [{ min: { x: -232, y: 250.3, z: 78 }, max: { x: -213, y: 260.2, z: 100 } }, { min: { x: -234, y: 246, z: 105 }, max: { x: -213, y: 306, z: 126 } }, { min: { x: -241.5, y: 246, z: 151 }, max: { x: -224, y: 290, z: 166 } }, { min: { x: -221, y: 246, z: 20 }, max: { x: -194, y: 278, z: 50 } }],
  stops: { stop: 'West Market' },
  spots: {
    /* halfway over the bridge, for the arrow alone: all other places lie at its far end, too far from the square for a way in one piece */ halfway: { at: { x: -120, y: SHELF, z: 142 }, facing: -90 * RAD },
    bridge: { at: { x: GATE.at[0] + 8, y: ROAD - .1, z: GATE.at[2] + 1.8 }, facing: 257 * RAD }, landing: mark(0, 1, east(0) + 180), yard: mark(-6, -9.6, east(-6)), scale: mark(-3.4, -6.4, east(0) + 180), hoist: mark(HOIST.s, HOIST.q + 3.4, east(HOIST.s) + 180),
    rice: mark(1, -13.3, east(0)), tea: mark(6, -13.6, east(5)), noodles: mark(17.3, -4.55, east(17) + 180), 'noodles-keeper': mark(17.3, -6.5, east(17)), trader: mark(38, -4.95, east(38) + 180), 'trader-keeper': mark(38, -6.95, east(38)), herbs: mark(-22, -7.2, east(-22)), roofs: mark(35, -7.6, east(35)), south: mark(-33, 0, east(-33) - 90),
    // Two of Luk's three camps, on the open road, 4 m free round each and more (the third is in Porters' Row). The toll is taken where the bridge ends, in view of whoever comes over it
    loads: mark(-25.5, -4, east(-25) + 90), toll: mark(-1, -1, east(-1)),
    // where one arrives, a patrol's two ends, a rare foe, somebody with a story
    /* he gets up here when he was beaten: between the noodles and Luk's yard, far from both gangs and the patrol */ rise: mark(29.5, 0, east(29) + 90), stop: mark(34, -4, east(34) + 90), patrol: mark(60, -3.5, east(60) + 90), 'patrol-end': mark(88, -2, east(88) - 90), rare: mark(95, -4, east(95) - 90), story: mark(62.5, -5.6, east(62)), rail: mark(27.1, 3.1, east(27)),
    // the set on the radio mender's desk (room.ts), and where he stands to tune it
    ...(!SHUT && { radio: inside(1.75, .55, .05, 90), 'radio-set': inside(2.8, .55, .815, -90) }),
    north: mark(38, 0, east(38) + 90), gate: mark(46.4, 0, east(46) + 90), luk: mark(48.7, -10, east(49)), 'luk-in': mark(48.7, -2.6, east(49) + 180), houses: mark(75, 0, east(75) + 90), 'to kitchen line': mark(99, 0, east(99) + 90), view: mark(6.8, 2.7, east(6)),
  },
};
