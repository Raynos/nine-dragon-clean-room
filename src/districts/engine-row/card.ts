// D23, Engine Row, levels 19 and 20: the street under the wind engines, where the city's air and light are made.
//
//   Shape      one flat shelf on top of the west cliff: houses and sheds on one side, the drop on the other, five wheels over all of it
//   Moving     along the boards and between an engine's feet, up its mast on a board that the wheel pulls, down by glider
//   Light      bare sun, and the shadow of a blade every two seconds; after dark red lamps on the masts
//   Landmark   the wheels, 21 m across. One sees all of them from the start square
//   Trade      grease, rope, sailcloth, tea with a lid on it
//   Runs it    the keepers, one to an engine; Fung keeps the sixth and hears nothing
//   People     keepers with a line round the waist, and families who have lived under the blades for three generations
//   Trouble    the company's men, who count what each engine makes
//   Only here  everybody lives by the beat of the blades: a shadow, a gust, and in between one pours, steps and jumps
//   Sound      the wheels, very low; canvas; iron that hums underfoot
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { ROW } from '../last-stair/where';
import { STANDS as SKY } from '../sky-cable/gap';
import { MIDDLE } from './plate';
import { BRAKE, ROAD, SHEDS, YARD } from './where';

const RAD = Math.PI / 180, mark = (x: number, z: number, degrees: number, y: number = ROAD): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * RAD });
/** Engine five may be braked until he has finished that mission. From then on the story counts on each of the last three that run, and engine three stands. What
 *  the row is like after the end of the story isn't decided */
export const BRAKES = { until: 'm18' } as const;
/** the bolted gate behind the sheds is shut until the story has ended */
export const BOLTED = { until: 'm20' } as const;
export const card: Card = {
  // from the planks before the last wheel up on the tin of the shed beside it
  climb: { name: 'the last tin roof', sign: { at: [-232, 456.3, -184.22], turn: 0 }, from: [-230.2, 450.4, -178.5], steps: [{ line: 'city/-233.65_457.95_-184.53' }], view: 'tin', prize: 'tin' },
  id: 'engine-row', number: 23, name: 'Engine Row',
  box: { min: { x: -250.4, y: 440, z: -243.6 }, max: { x: -217, y: 490, z: -84 } },
  walk: [{ min: { x: -242, y: 447, z: -227.2 }, max: { x: -221.5, y: 470, z: -86 } }, /* the deck behind the sixth engine */ { min: { x: -250.2, y: 447, z: -108.6 }, max: { x: -241.9, y: 470, z: -88.2 } }],
  // (the gangway to the Last Stair is barred by the row itself: where.ts, MOUTH)
  // the head of the stair that comes up out of the gorge, behind the grease shed: the way in on foot
  ways: [{ at: { x: ROW.x, y: ROW.y, z: ROW.z }, facing: ROW.facing + Math.PI, wide: ROW.wide, high: 2.6, over: 5, to: 'last-stair' }],
  // the city's houses, sheds and engines, which are drawn here anew. Its gangway and the feet of the engines stay as they are
  covers: [{ min: { x: -250.4, y: 449, z: -164 }, max: { x: -217, y: 490, z: -127 } }, { min: { x: -250.4, y: 449, z: -127.1 }, max: { x: -223.2, y: 490, z: -123.9 } }, { min: { x: -250.4, y: 449, z: -132.4 }, max: { x: -223.2, y: 490, z: -120 } }, { min: { x: -250.4, y: 449, z: -124 }, max: { x: -217, y: 490, z: -84 } }, { min: { x: -250.4, y: 457, z: -229 }, max: { x: -217, y: 490, z: -164 } }, /* the two sheds in the north */ ...SHEDS.map((s) => ({ min: { x: s.x0 - 1, y: 448, z: s.z0 - 1 }, max: { x: s.x1 + 1, y: s.top + 2, z: s.z1 + 1 } }))],
  // what the city has painted on the roofs, sheds and tanks: nothing of ours stands in their place, and he would run into nothing. In the north all of it, and the block behind the end of the rock, where the water tower is
  unpainted: ([[-233.31, 458.65, -187.42], [-233.09, 461.84, -104.36], [-230.86, 458.56, -150.84], [-236.25, 459.81, -150.09], [-238.65, 458.44, -152.01], [-232.62, 458.31, -104.9], [-232.82, 458.5, -103.36]] as const).map(([x, y, z]) => ({ min: { x: x - .2, y: y - .2, z: z - .2 }, max: { x: x + .2, y: y + .2, z: z + .2 } })).concat(/* a hut in the yard, where the spare blade lies: hidden, its walls would still stand there */ { min: { x: -238.2, y: 451, z: -108.7 }, max: { x: -237.4, y: 452.9, z: -107.9 } }, { min: { x: -246, y: 449.6, z: -243.5 }, max: { x: -222, y: 466, z: -163.6 } }),
  open: true, stops: { stop: 'Engine Row', /* the upper end of ../sky-cable */ ...(SKY ? { lantern: 'Lantern Car' } : {}) },
  spots: {
    rise: mark(-225.6, -146, 0), stop: mark(-224.6, -141, -90), row: mark(-225.6, -128.6, 0), brake: mark(BRAKE.x, BRAKE.z - .9, 0), yard: mark(-235.6, -118.4, 45), gust: mark(-226.9, -98, 180), south: mark(-228.2, -92.8, 180), meters: mark(-227, -167.6, -90), wheels: mark(-227.2, -182, 180), last: mark(-236.3, -211.7, 180), gate: mark(-239.6, -106.4, -90),
    // on the deck behind the bolted gate: she stands there once the story has ended, and whoever loses gets up inside the gate
    fung: mark(MIDDLE.x, MIDDLE.z, 180), 'fung-in': mark(-243.4, -106.9, 0), ...(SKY ? { lantern: mark(-226.62, -100.97, 76.3) } : {}),
  },
};
