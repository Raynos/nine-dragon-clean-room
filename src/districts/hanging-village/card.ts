// D16, the Hanging Village: wooden houses on a bare cliff, held by four ropes as thick as a man. There is no street here, only a path of planks before the
// doors, and under the floors a second village for whoever dares to hang there. Bright, windy and quiet; the trade is rope, and Old Sze makes it.
import type { Card } from '../../zone/city/district';
import { YARDS } from '../cliff-stair/where';
import { HANGS } from '../last-stair/where';
import { BELOW } from './below';
import { SECOND, STAIR, before } from './second';
import { KITCHEN, MENDER } from './stall';
import { HIDDEN } from './tops';
import { ROW_END, STANDS as WHEEL } from '../village-wheel/where';
import { DECK, GOLD, LANDINGS, ROW, floorOf } from './where';

const spot = (x: number, y: number, z: number, degrees: number): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
const at = (id: string, along: number, degrees: number): ReturnType<typeof spot> => { const [x, y, z] = before(SECOND.find((h) => h.id === id)!, along, 2.2); return spot(x, y, z, degrees); };
export const card: Card = {
  id: 'hanging-village', number: 16, name: 'Hanging Village',
  // after mission 6 the station knows it, and the map says how hard it is there
  open: true, stops: { stop: 'Hanging Village' },
  // from the topmost gallery over the bridge of planks, up to Engine Row
  ways: [{ at: { x: HANGS.x, y: HANGS.y, z: HANGS.z }, facing: HANGS.facing, wide: HANGS.wide, high: 2.6, over: 2.4, to: 'last-stair' },
    // and down to the back yards, by the public stair to Kitchen Line
    { at: { x: YARDS.x, y: YARDS.y, z: YARDS.z }, facing: YARDS.facing + Math.PI, wide: YARDS.wide, high: 2.4, to: 'cliff-stair' }],
  // the three rows, their stair and the boards under them; and the second street, from its terrace to its stair. The yards below it wait (stall.ts)
  ...(WHEEL ? { joins: [{ at: { x: ROW_END.x, y: ROW, z: (ROW_END.z0 + ROW_END.z1) / 2 }, to: 'village-wheel' }] } : {}),
  walk: [{ min: { x: -181.5, y: BELOW - .6, z: -133.2 }, max: { x: -172.6, y: 367, z: -88.6 } }, { min: { x: -181.5, y: 330.6, z: -163 }, max: { x: -172, y: 367, z: -133 } }],
  box: { min: { x: -182, y: GOLD - 2, z: -172 }, max: { x: -165.4, y: 371, z: -86 } },
  // two things the city hangs over the third row's roofs, solid and not drawn: a high jump met them
  unpainted: [/* a block of the old city, 1.1 m wide, beside the way in, hidden and still solid */ { min: { x: -168.95, y: 325.4, z: -136.6 }, max: { x: -167.45, y: 327, z: -135.4 } }, { min: { x: -181, y: 349, z: -114 }, max: { x: -173.5, y: 351.2, z: -108 } }],
  // the city's plain steps, planks, houses, props and washing under what is drawn here. They stay solid: he walks on the city's own floors
  covers: [
    { min: { x: -181, y: GOLD - 1.2, z: -149.4 }, max: { x: -171.5, y: 336.2, z: -131 } }, { min: { x: -181, y: 331.5, z: -134.5 }, max: { x: -171.5, y: 362.9, z: -121 } },
    { min: { x: -184.5, y: 326.5, z: -124.6 }, max: { x: -171.2, y: 352, z: -88.3 } },
    // the planks at the head of the stair
    { min: { x: -181, y: 357, z: -125 }, max: { x: -171.5, y: 362.9, z: -117 } },
    // the back yards at the cliff's foot
    { min: { x: -177.6, y: GOLD - 1, z: -162 }, max: { x: -164.2, y: 331, z: -85.2 } }, { min: { x: -187, y: GOLD - 1, z: -92.8 }, max: { x: -174.3, y: GOLD + .3, z: -62 } },
    // and the plain shacks there, with what lies on their roofs
    { min: { x: -186.6, y: GOLD - 1, z: -80.6 }, max: { x: -174.6, y: 328.4, z: -67.6 } }, { min: { x: -170.2, y: GOLD - 1, z: -70.8 }, max: { x: -164.6, y: 328.4, z: -65.4 } }, { min: { x: -190.8, y: GOLD - 1, z: -70 }, max: { x: -183.6, y: 328.4, z: -63.4 } }, { min: { x: -191.8, y: GOLD - 1, z: -79.6 }, max: { x: -185.6, y: 328.4, z: -73.3 } },
    // the second street and its stair
    { min: { x: -184.5, y: 326.6, z: -155.3 }, max: { x: -172, y: 367.5, z: -134.6 } }, { min: { x: -181, y: GOLD - 1.6, z: -163.2 }, max: { x: -172.4, y: 358, z: -154.9 } },
    // the plain huts on the roofs across the gap
    ...HIDDEN,
  ],
  // the city's railing across the north end of the second street's topmost gallery: the stair comes up there (upper.ts)
  gone: [/* and its rail at the first row's end, where the wheel's basket stops */ ...(WHEEL ? [{ min: { x: -177, y: ROW + .2, z: -93.4 }, max: { x: -175.4, y: ROW + 2.2, z: -89.4 } }] : []), { min: { x: -176.53, y: 362.45, z: -156.3 }, max: { x: -174.52, y: 364.5, z: -154 } },
    // the plain city's awnings over every third landing of both stairs, hidden and still solid: the arrow took them for floor, and he ran out over the end of one, down 24 m
    ...[LANDINGS, STAIR.landings].flatMap((all) => all.filter((_, k) => k % 3 === 0).map(({ x, y, z }) => ({ min: { x: x - 1.95, y: y + 2.4, z: z - 1.1 }, max: { x: x + 1.95, y: y + 2.7, z: z + 1.1 } }))),
    // and three of its slabs over the back yards of the second street, hidden and still solid, 2.4 m over the ground (their middles)
    ...[[-174.24, 327.67, -142.49], [-172.22, 327.35, -147.61], [-172.01, 327.35, -152.74]].map(([x, y, z]) => ({ min: { x: x! - .2, y: y! - .2, z: z! - .2 }, max: { x: x! + .2, y: y! + .2, z: z! + .2 } })),
    // and the plain hut on the terrace beside it, hidden and still solid, right before the deck
    { min: { x: -180.6, y: 362.45, z: -141 }, max: { x: -173.1, y: 365.8, z: -133.7 } }],
  spots: {
    /** where the train's stop is, and where he gets up when he was beaten: on the wide planks under the stair, with the row before him */ stop: spot(-174.95, ROW, -127.4, 0), rise: spot(-174.95, ROW, -125.4, 0),
    /** before the kitchen, and the cook behind it */ noodles: spot(KITCHEN.front + .72, KITCHEN.y - .03, -121.2, 270), 'noodles-keeper': spot(KITCHEN.back - .36, KITCHEN.y - .03, -121.2, 90),
    /** before the mender's bench on the third row, and the mender behind it */ bench: spot(MENDER.front + .6, MENDER.y - .03, -121.2, 270), 'bench-keeper': spot(MENDER.back - .38, MENDER.y - .03, -121.2, 90),
    /** on the ropes' deck, in the air under the Golden Carp's stair: the village's own, though the Carp's outline lies over it */ deck: spot(DECK.x, DECK.y, DECK.z, 270),
    foot: spot(-173.6, GOLD, -153.4, -22), path: spot(-175.3, ROW, -132.4, 0), work: spot(-174.9, ROW, -121, 0), doors: spot(-174, ROW, -110, 0), end: spot(-176.9, ROW, -91.5, 180),
    second: spot(-175.7, floorOf(1), -121.4, 0), third: spot(-175, floorOf(2), -122.95, 0), view: spot(-175, LANDINGS[7]!.y, -123.8, 90),
    kitchens: at('b0h0', 0, 0), 'kitchens-second': at('b0h1', 0, 0), 'kitchens-high': at('b1h3', 0, 90),
  },
};
