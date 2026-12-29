// D6, Hum Street, levels 4 to 6: the electricians' ribs on the bare cliff.
//
//   Shape      ribs: thin streets one over another, each hung on its own steel needles, a strut beside every one
//   Moving     along a rib, up or down a stair, on by a bridge
//   Light      hardly any sky: work lamps at the benches, small red lamps on whatever is live
//   Landmark   the thick cables overhead, that all lead down to the switch hall; the neon bolt over the way in
//   Trade      twelve workshops: radios, fans, lamps, meters, motors, old sets, switchboards
//   Runs it    Foreman Wu, 68. Her boots stand by her door
//   People     menders in rubber soles, whoever has something broken under his arm
//   Trouble    gate contractors in grey coats, with a number and a net (three camps)
//   Only here  rows that are live between yellow lines; nobody sleeps on this street, every front is open and at work
//   Sound      one low note, a radio being tuned, a soldering iron, a fan with a bent blade
import type { Card } from '../../zone/city/district';
import { AWAY, CART, UP, over } from './bridge-where';
import { EDGE, END, FLOOR, FROM, FRONT, STEPS, spot } from './where';

const RAD = Math.PI / 180;
/** `turn` as the city has it: 0 looks along +z, on towards the stair; 180 back to the bridge; 90 at the workshops; -90 over the drop */
const mark = (s: number, out: number, turn: number) => { const [x, y, z] = spot(s, out, .05); return { at: { x, y, z }, facing: turn * RAD }; };
/** The dark stair well of "Who's on the Stairs", inside the rock behind the umbrella shop: nothing of the city is in there, neither solid nor drawn (the rock's face ends at x 82).
 *  The story brings it and takes it away, and he comes in and goes out through the dark at `kiu-stair` */
export const WELL = { min: { x: 82.3, y: 211, z: -170.8 }, max: { x: 86.1, y: 224, z: -163.6 } } as const;
/** at the tea cart on the bridge: he before its counter, she behind it */
const cart = (o: number, turned: number) => { const [x, y, z] = over((CART.from + CART.to) / 2 - .1, o, UP + .02); return { at: { x, y, z }, facing: AWAY - Math.PI / 2 + turned }; };
const [fx, fy, fz] = over(27, 0), FAR = { x: fx, y: fy, z: fz };
export const card: Card = {
  id: 'hum-street', number: 6, name: 'Hum Street',
  box: { min: { x: 20.5, y: FLOOR - 4, z: -171.5 }, max: { x: 87, y: FLOOR + 9, z: -110 } },
  // The old bridge occupies the north end. Below its inner corner the
  // next public floor west of the rib belongs to the winding shop.
  floor: [[20.5, -171.5], [87, -171.5], [87, -110], [66.2, -110], [66.2, -146.6], [20.5, -146.6]],
  // the city's plain decks, needles, struts and homes of this one rib. (The struts reach 6.92 m up, the needles of the rib above begin to count at 7.4)
  covers: [{ min: { x: 70.5, y: FLOOR - 2, z: -160.4 }, max: { x: 86, y: FLOOR + 7.1, z: -114 } }, /* the landing's plain slab; its pillar stays */ { min: { x: 65.9, y: FLOOR - .9, z: -170.9 }, max: { x: 81, y: FLOOR + .15, z: -163.6 } }],
  // The city has its own two short bridges since 878defec, to the landing and over the gap, right where the gratings lie: a porch and rails stood in the
  // middle of the way in. The gratings carry him, so these go. (A piece counts by the circle round it, so the boxes are larger than the bridges)
  gone: [{ min: { x: 72.7, y: FLOOR - .5, z: -165.4 }, max: { x: 76.6, y: FLOOR + 3.2, z: -159.3 } }, { min: { x: 73.3, y: FLOOR - .5, z: -161 }, max: { x: 75.7, y: FLOOR + .6, z: -158.4 } }, { min: { x: 70.9, y: FLOOR - .1, z: -136.1 }, max: { x: 76.9, y: FLOOR + 1.4, z: -129.9 } }],
  // Whatever is painted on the city along the gallery: nobody sees it under the dressed street, and it stood in his way all the same (a flat thing at 0.94 m, right
  // across the small gate at the end)
  unpainted: [{ min: { x: FRONT - EDGE - .4, y: FLOOR - .1, z: FROM - .5 }, max: { x: FRONT + .3, y: FLOOR + 3.6, z: FROM + END + .5 } }],
  // where he may be: the landing with Auntie Kiu's roof, the grating, the rib up to under the next one, and the well
  walk: [{ min: { x: 66, y: FLOOR - .2, z: -170.8 }, max: { x: 81, y: FLOOR + 9, z: -163.7 } }, { min: { x: FRONT - EDGE, y: FLOOR - .4, z: -164 }, max: { x: FRONT + .2, y: FLOOR + 6.8, z: FROM + END } }, WELL,
    // (and the Gauge's bridge, as far as the arch in the tower)
    { min: { x: 20.8, y: FLOOR - .4, z: -171 }, max: { x: 66.2, y: FLOOR + 9, z: -146.6 } }],
  // (the hall's door in the south is mission 5's, and shut)
  // (at the bridge's far end, before the arch, and on through a city that nobody has dressed: no district has that name, so it stays shut. The White Wards lie 116 m higher)
  ways: [{ at: FAR, facing: AWAY, wide: 4.84, high: 4, over: 4, to: 'ring-foot' },
    // (the small gate in the rail at the street's end: down the Hum stair to the public way)
    ...(STEPS.open ? [{ at: mark((STEPS.from + STEPS.to) / 2, EDGE - .1, 0).at, facing: -90 * RAD, wide: STEPS.to - STEPS.from, high: 2.4, to: 'hum-stair' }] : [])],
  // up on Auntie Kiu's umbrella roof from the landing: the cloth hangs between her shop and the house door
  climb: { name: 'the umbrella roof', sign: { at: spot(-6.9, -.98, 6.2), turn: -90 }, from: spot(-5.8, 4.6), steps: [{ line: 'kiu-roof' }], view: 'kiu-roof', prize: 'kiu-roof' },
  open: true, stops: { stop: 'Hum Street' },
  spots: {
    /** where he gets up, and where he comes in by the map */ rise: mark(-7.4, 3.4, 0), stop: mark(-5.8, 4.6, 0), landing: mark(-7.4, 7.2, -90),
    /** Auntie Kiu, 13 m and more from the nearest fight: before her bench, the free seat by the dark house door, and that door */ kiu: mark(-8.6, -.35, -90), 'kiu-seat': mark(-6.86, -.7, -90), 'kiu-stair': mark(-5.9, -.2, 90),
    bridge: mark(1, 2, 0), stair: mark(44.4, 2, 180), /** the switch hall's street door */ hall: mark(43.9, 1.85, 0), /** the radio he tunes himself: where he stands, and its foot on the counter */ radio: mark(5, .72, 90), 'radio-set': { at: { x: spot(4.66, -.22)[0], y: FLOOR + .95, z: spot(4.66, 0)[2] }, facing: -90 * RAD }, meter: mark(20.9, 1.1, 90), shop: mark(37, 1.1, 90), food: mark(16.7, 1.4, 90), /** her own door: she looks at whoever comes along the street; and where he comes out of the hall again */ wu: mark(43.6, 1.3, 180), 'wu-in': mark(39.4, 1.75, 0),
    // who sells, and where he stands for it (src/zone/open/food.ts, shops.ts)
    bench: mark(3.9, 1.1, 90), 'bench-keeper': mark(3.6, -.95, -90), noodles: mark(16.7, 1.4, 90), 'noodles-keeper': mark(16.4, -1, -90), tea: cart(CART.near - .5, 0), 'tea-keeper': cart(CART.far + .32, Math.PI),
    camp: mark(35.4, 1.9, 180), patrol: mark(12, 1.9, 0), gap: mark(26.8, 1.8, 0), overlook: mark(20, EDGE - .8, -90),
  },
};
