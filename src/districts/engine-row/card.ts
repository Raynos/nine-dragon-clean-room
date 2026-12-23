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
import { after } from './m6';
import { BRAKE, LIP, ROAD } from './where';

const RAD = Math.PI / 180, mark = (x: number, z: number, degrees: number, y: number = ROAD): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * RAD });
/** Engine five may be braked until he has finished that mission. From then on the story counts on each of the last three that run, and engine three stands. What
 *  the row is like after the end of the story isn't decided */
export const BRAKES = { until: 'm18' } as const;
export const card: Card = {
  id: 'engine-row', number: 23, name: 'Engine Row',
  box: { min: { x: -250.4, y: 440, z: -222 }, max: { x: -217, y: 490, z: -84 } },
  walk: [{ min: { x: -242, y: 447, z: -164 }, max: { x: -221.5, y: 470, z: -86 } }],
  ways: [{ at: { x: -225.6, y: ROAD, z: -163.2 }, facing: Math.PI, wide: 6, high: 4, over: 4, to: 'engine-row-north' }, { at: { x: LIP[0]!.at(-1)![0], y: ROAD, z: -125.5 }, facing: 90 * RAD, wide: 1.9, high: 3, over: 4, to: 'last-stair' }],
  // the city's houses, sheds and engines, which are drawn here anew. Its gangway and the feet of the engines stay as they are
  covers: [{ min: { x: -250.4, y: 449, z: -164 }, max: { x: -217, y: 490, z: -127 } }, { min: { x: -250.4, y: 449, z: -127.1 }, max: { x: -223.2, y: 490, z: -123.9 } }, { min: { x: -250.4, y: 449, z: -132.4 }, max: { x: -223.2, y: 490, z: -120 } }, { min: { x: -250.4, y: 449, z: -124 }, max: { x: -217, y: 490, z: -84 } }, { min: { x: -250.4, y: 457, z: -222 }, max: { x: -217, y: 490, z: -164 } }],
  after, stops: { stop: 'Engine Row' },
  spots: {
    rise: mark(-225.6, -146, 0), stop: mark(-224.6, -141, -90), row: mark(-225.6, -128.6, 0), brake: mark(BRAKE.x, BRAKE.z - .9, 0), yard: mark(-235.6, -118.4, 45), gust: mark(-226.9, -98, 180), south: mark(-228.2, -92.8, 180), gate: mark(-239.6, -106.4, -90),
  },
};
