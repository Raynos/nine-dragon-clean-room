// Dragon Gate Square, D1. Its card, ten lines, so that no two districts are alike:
//   shape      one open deck, 62 m square, sky above it, an opening in its middle down to the market halls
//   moves      flat and wide: he runs round the opening; ways out by the gate, over three bridges and down the stair
//   light      last daylight on wet stone, red lanterns on lines from house to house
//   landmark   the temple with two roofs at its south end; the gate with its name at the north
//   trade      breakfast: tea, noodles, cakes, roast
//   runs it    nobody. It is home; the tea house is Auntie Seven's
//   only here  the ring where those he has beaten come and ask again (from mission 15 on)
//   sounds     cups, a bell, the halls below
//   danger     none: no camps, no head
//   next to    West Market below and south-west, Station Road, Kitchen Line
import type { Card } from '../../zone/city/district';
import { DOOR, OLD_POST, ROOM } from './hall';
import { DECK, FLOOR, HOUSES, KIOSKS, PORCH, RING, STAIR, WELL } from './plan';

const RAD = Math.PI / 180;
/** `turn` in degrees: 0 looks south to the temple, 90 east */
const spot = (x: number, z: number, turn: number): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: FLOOR + .05, z }, facing: turn * RAD });
export const card: Card = {
  open: true,
  id: 'dragon-gate', number: 1, name: 'Dragon Gate Square',
  box: { min: { x: DECK[0], y: 236, z: 73 }, max: { x: DECK[1], y: FLOOR + 24, z: 158 } },
  // he may go down to the net and up to every roof
  // (the second: over the gorge, where the cable cars hang before the lookout, src/one/m1/line.ts)
  walk: [{ min: { x: -34.6, y: 236, z: 73 }, max: { x: 35, y: FLOOR + 30, z: 157 } }, { min: { x: -22, y: 212, z: 12 }, max: { x: 15, y: FLOOR + 14, z: 76 } }],
  // The two rows and the tea and corner houses were packed with world
  // lengths, then turned to face the street. The three beyond this deck
  // already have their own walls.
  footprints: Object.values(HOUSES).filter(([,,,z]) => z <= DECK[3]).map(([x0,x1,z0,z1,y]) =>
    ({ min:{ x:x0, y:FLOOR, z:z0 }, max:{ x:x1, y, z:z1 } })),
  // The closed hall becomes a room, and two uprights stand either side of the old post.
  carved: [ROOM, DOOR, PORCH],
  // the post and the kiosk before the head of the iron stair
  gone: [OLD_POST, { min: { x: 7, y: FLOOR - .05, z: 99.8 }, max: { x: 11, y: FLOOR + 3.2, z: 103.8 } }],
  // sheds, tanks, balconies and parapets above 3 m, which are not drawn here and would still stand in his way: the roofs are flat and free
  unpainted: [{ min: { x: DECK[0] - 3, y: FLOOR + 3.2, z: DECK[2] - .4 }, max: { x: DECK[1] + 3, y: FLOOR + 34, z: DECK[3] + .6 } }, { min: { x: -32.5, y: FLOOR + 3.2, z: DECK[3] + .1 }, max: { x: 34.8, y: FLOOR + 20, z: 163 } },
    // and what comes up through the floor, which `covers` therefore misses: two bare columns beside the opening, three struts and a pipe before the slanted house
    ...([[-10, 250.8, 100, .5], [13.2, 250.8, 103.6, .5], [23.4, 249.8, 151.8, .6], [27.5, 249.8, 149.1, .6], [30, 249.8, 147.6, .6], [27.56, 253.1, 149.9, .4]] as const).map(([x, y, z, r]) => ({ min: { x: x - r, y: y - r, z: z - r }, max: { x: x + r, y: y + r, z: z + r } })),
    // The old full-height counters and flat kiosk roofs. The square has
    // its own counters and both pitches of the canvas on each one.
    ...KIOSKS.map(([x, z]) => ({ min: { x: x - .02, y: FLOOR + 1.28, z: z - .02 }, max: { x: x + .02, y: FLOOR + 2.82, z: z + .02 } })),
    // The old narrow lookout's six uprights, five rails and lamp arm, and its two left kerbs.
    // The widened treads have their own continuous rail (boarding.ts).
    { min: { x: -10, y: 248.96, z: 74.4 }, max: { x: -7.3, y: 251.4, z: 77.2 } },
    { min: { x: -11.7, y: 249.5, z: 79.1 }, max: { x: -10.95, y: 250.15, z: 82.9 } },
    // the painted rails of the city's stair down to the Night Market, which reach out of the deck
    ...[89.2, 91.95].map((z) => ({ min: { x: 13.45, y: 247, z: z - .06 }, max: { x: 17.75, y: 250.6, z: z + .06 } }))],
  // (the lookout in the north leads nowhere, and the stair to the Night Market ends at its door: stairway.ts)
  ways: [
    { at: { x: 1, y: FLOOR, z: 151.9 }, facing: 0, wide: 5.4, high: 4.2, to: 'shutter-street' }, { at: { x: -33.3, y: FLOOR, z: 149.8 }, facing: -125.7 * RAD, wide: 8, high: 4, /* from the barrier he could jump onto the shutter and over it */ over: 8, to: 'west-market' },
    { at: { x: 34.6, y: FLOOR, z: 152.4 }, facing: 2.116, wide: 8, high: 5, to: 'new-tower' },
    { at: { x: -32.2, y: FLOOR, z: 152.4 }, facing: -.2, wide: 3.3, high: 2.9, to: 'lantern-terrace' },
    { at: { x: 35.2, y: FLOOR, z: 156.2 }, facing: 0, wide: 6, high: 4.2, over: 8, to: 'radio-lane' },
  ],
  // all that the city itself draws on the deck: its plain houses with the shelves, kiosks and lamps painted before them, the temple, the stair's rails
  covers: [{ min: { x: DECK[0] - 3, y: FLOOR - .03, z: DECK[2] - .4 }, max: { x: DECK[1] + 3, y: FLOOR + 34, z: DECK[3] + .6 } },
    // the houses of the south side
    { min: { x: -32.5, y: FLOOR - .05, z: 145.3 }, max: { x: 34.8, y: FLOOR + 20, z: 163 } },
    // the lookout before the gate
    { min: { x: -11.8, y: 247.6, z: 73 }, max: { x: -6, y: 249.9, z: 83.1 } },
    // the first flight of the city's stair down to the Night Market
    { min: { x: 11.2, y: 246.4, z: 85.05 }, max: { x: 20.9, y: 251.3, z: 94.5 } },
    // and in the opening: its ring of beams and its four columns, which opening.ts draws
    { min: { x: -14.1, y: 247.1, z: 102.4 }, max: { x: 16.1, y: 249.1, z: 125.6 } }, ...([[-9, 114], [11, 114], [1, 104], [1, 124]] as const).map(([x, z]) => ({ min: { x: x - .7, y: 225.9, z: z - .7 }, max: { x: x + .7, y: 250.1, z: z + .7 } }))],
  // (the paving is one closed sheet: whoever stands on it sees the Night Market only down the opening and the stair, or past the edge)
  lid: { y: FLOOR, thick: .05, floor: DECK, openings: [WELL, STAIR] },
  // first: where every new player first stands, behind the title already (pages/one/living.ts): the lane of lanterns before him, the gate and the first mission's cable car at its end, the arch and the ring's tower over it
  // the first travel stop, by the gate, on his way to that car; its post stands 1.2 m at his right. On the other side stands the work (work.ts)
  stops: { stop: 'Dragon Gate Square' },
  spots: { /* (a step further south the lamp's post at the opening's corner stands before his own lens) */ first: spot(-10.3, 120, 180), start: spot(-2.6, 88.6, 4), stop: spot(1.2, 87.6, 322), /* where he gets up when he was beaten here: before the temple's steps, looking over the square's corner, and with 12 m free behind him for the lens: straight before the temple its pillars filled the picture as soon as he took a step back */ rise: spot(9, 127.1, 225), gate: spot(-9.05, 86, 0), /* whoever has come to try again looks to the gate, and he who asks stands there with the gate behind him (zone/open/rematches.ts) */ ring: spot(RING[0], RING[1], 180), 'ring-in': spot(RING[0], 89.6, 0), tea: spot(-11.8, 90.45, 0), incense: spot(1, 127.6, 0), noodles: spot(-18.15, 101.92, 270), tailor: spot(20.15, 136.31, 90), smith: spot(20.15, 130.27, 90), 'look down': spot(-9.8, 116.4, 90), /* before the market's door at the foot of the stair; and where he comes out of it, clear of the arch, the square before him */ stair: { ...spot(18.3, 90.7, 90), at: { x: 18.3, y: FLOOR - 2.95, z: 90.7 } }, 'from market': spot(9.8, 91.2, 270), /* before the company's old hall, where the complaints desk is */ 'front hall': spot(-21.85, 150.3, 0), 'south edge': spot(-29.6, 146.4, 300),
    // The front is recessed .03 along the north wall. Its worktop runs
    // .12 out, .97 above the .04 plinth. Leave the rim just shy of the
    // glass rail 75 mm behind the leading edge.
    'tea-shelf': { at:{x:-11.62, y:FLOOR+1.01, z:HOUSES.tea![2]-.145}, facing:0 },
    // who sells stands behind the counter, inside the shop's front (the house itself is solid there: nobody walks in)
    'tea-keeper': spot(-11.8, 92, 180), 'noodles-keeper': spot(-19.7, 101.92, 90), 'tailor-keeper': spot(21.7, 136.31, 270), 'smith-keeper': spot(21.7, 130.27, 270) },
};
