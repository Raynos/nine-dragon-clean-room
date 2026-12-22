// D5, Drowned Market, levels 4 to 6: Madam Rain's flooded hall at the foot of the Drum.
//
//   Shape      a drum. A round tower, 90 m across, that stands in black water.
//   Moving     down and round: two stairs, duckboards, a boat. Whoever stands still hears more than he sees.
//   Light      nearly dark. Lamps at the height of a knee: the water is lit, and nothing above a belt.
//   Landmark   the broken noodle sign, turquoise and pink.
//   Trade      what comes out of the water: eels and shellfish in tanks, and what divers bring up.
//   Runs it    Madam Rain, market singer. The company cut her hall's lights, and she stayed.
//   Only here  a boat that never bumps the piers, and the boatwoman who poles it.
//   Sound      single drops, a pole on brick, a voice from no direction.
import type { Card } from '../../zone/city/district';
import { BOARDS, EAST, FOOT, HALL_AIR, facing, toCity } from './where';

const mark = (x: number, y: number, z: number, deg: number) => ({ at: toCity(x, y + 0.05, z), facing: facing(deg) });
export const card: Card = {
  id: 'drowned-market', number: 5, name: 'Drowned Market', box: { min: FOOT.min, max: { ...FOOT.max, x: EAST.max.x } }, covers: [FOOT, EAST], gone: BOARDS, unpainted: [HALL_AIR],
  spots: { bridge: mark(-6.2, 38.8, 63.2, 174.4), 'ring-street': mark(-5.2, 38.8, 27, -90), 'ring-stair': mark(-7.4, 38.8, 26.4, 200), hall: mark(0, 0, 9.4, 180), 'noodle-bar': mark(0, 0, -11.6, 180), 'stair-east': mark(0, 0, 19.4, 180), 'stair-west': mark(0, 0, -20.4, 0), boat: mark(5.6, 0, 22.6, 100) },
};
