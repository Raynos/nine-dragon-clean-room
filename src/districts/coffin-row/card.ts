// D8, Coffin Row, levels 7 to 9: homes the size of a bed, stacked on plank roads before a cliff, and a whole life behind each curtain.
//
//   Shape      thin plank roads on pegs, 4.6 m wide, one over the other; the rock on one side, the gorge on the other
//   Moving     up through people's homes: in by one curtain, past somebody's supper, out by another on to the next road. The stair in the rock is the plain way
//   Light      one small lamp to a home, hundreds of them; behind the curtains it is warm
//   Landmark   three homes open like drawers over the gorge, one above the other
//   Trade      beds by the shift, tea, mending, whatever fits on a shelf
//   Runs it    Chow, warden of nine hundred bunks, 55, with two bed-irons
//   People     whoever works nights sleeps by day; so somebody is always asleep, and somebody always minds
//   Only here  everybody he climbs over has something to say about it
//
// The two stairs in the rock join both roads, one at either end. So far he comes only by the travel stop (chart.json, `known`): on foot it is shut all round (`ways`).
import type { Card, Way } from '../../zone/city/district';
import { HIGH, LOW } from './roads';
import { DESK, DOOR, LOWER, on, out, ROOMS, TURN, UPPER, type Road } from './where';

const spot = (x: number, y: number, z: number, facing = 0): { at: { x: number; y: number; z: number }; facing: number } => ({ at: out(x, y + .05, z), facing: TURN + facing });
/** on a road: at what z, how far out, and which way he looks (degrees: 0 south, 90 over the gorge, -90 at the homes) */
const road = (which: Road, z: number, away: number, degrees: number): ReturnType<typeof spot> => ({ at: on(which, z, away, .05), facing: degrees * Math.PI / 180 });
/** what is not built yet: the roads go on north and south, the stairs up and down. A name that no folder has stays shut; 'coffin-wall' is the coffin makers' street over the upper road, by the northern stair alone */
const end = (which: Road, z: number, facing: number, to: string): Way => ({ at: on(which, z, -1), facing, wide: 7.6, high: 3.2, /* (he runs up a wall and pulls himself over it: under the upper road there is no more room, on it there is) */ over: which === 'low' ? 5 : 8, to }), flight = (x: number, y: number, z: number, to: string, facing = 0, over = 0): Way => ({ at: { x, y, z }, facing, wide: 1.7, high: 2.3, over, to });
/** in the bay, as [x, y, z] */ const bay = (x: number, y: number, z: number): readonly [number, number, number] => { const p = out(x, y, z); return [p.x, p.y, p.z]; };
export const card: Card = {
  // in at the first curtain, up through the hatch, up the ladder into the third home, and out of its roof on to the upper road. The red cloth hangs beside that curtain, clear of it and of the race's first hoop
  climb: { name: 'three people’s homes', sign: { at: bay(-1.1, 2.85, 3.22), turn: 88.3 }, from: bay(.45, 0, 3.7), steps: [{ goes: bay(.45, .08, 2) }, { holds: bay(-.2, 2.7, 2.1) }, { goes: bay(.7, 2.7, 3.6) }, { holds: bay(-.3, 5.32, 4.7) }, { holds: bay(-.95, 8.54, 3.6) }], view: 'row', prize: 'night-worker' },
  open: true, id: 'coffin-row', number: 8, name: 'Coffin Row',
  box: { min: { x: -112, y: LOWER - 3, z: -126 }, max: { x: -78, y: UPPER + 8, z: -48 } },
  // both roads with all that stands on them, a plate each: drawn anew, and as firm as they were
  covers: [...LOW.map((p) => [p, -5.6, 7] as const), ...HIGH.map((p) => [p, -5.6, 9.5] as const)].map(([[x, z, top], down, up]) => ({ min: { x: x - 8, y: top + down, z: z - 3.9 }, max: { x: x + 5, y: top + up, z: z + 3.9 } })),
  // the two plain homes of the lower road in the bay of the climb: his own way goes through there
  gone: [{ min: { x: -91.5, y: LOWER - .2, z: -95.6 }, max: { x: -83, y: LOWER + 3.4, z: -87.9 } },
    // and one of the upper road, where Chow's doorway stands (hall.ts)
    { min: { x: DOOR.x - 1.9, y: UPPER - .2, z: DOOR.z - 1.95 }, max: { x: DOOR.x + 1.9, y: UPPER + 2.8, z: DOOR.z + 1.95 } }],
  rooms: ROOMS,
  // the upper road's railing before the climb, and the lantern of the lower one: drawn anew, with a gap where he comes up
  unpainted: [{ min: { x: -85.2, y: UPPER - .1, z: -94 }, max: { x: -83.6, y: UPPER + 1.3, z: -89.4 } }],
  spots: { foot: spot(4.2, 0, 4.2, -Math.PI / 2), climb: spot(.5, 0, 4.2, Math.PI), top: spot(-1, UPPER - LOWER, 3.7, 0), 
    stop: road('high', -107, .75, 0), /** where he gets up after he was beaten */ rise: road('high', -104.6, .75, 0), /** where he stands before a counter, and who serves behind it */ noodles: road('low', -78.62, 1.25, -90), 'noodles-keeper': road('low', -78.62, -.75, 90), tea: road('high', -79, 1.2, -90), 'tea-keeper': road('high', -79, -.75, 90), bench: road('high', -67.63, 1.2, -90), 'bench-keeper': road('high', -67.63, -.75, 90),
    /** Chow at the foot of her third aisle, looking to the way in; and where one comes in, in the passage */ chow: { at: { ...DESK, y: UPPER + .05 }, facing: Math.PI / 2 }, 'chow-in': { at: { x: -90.4, y: UPPER + .05, z: DOOR.z }, facing: -Math.PI / 2 },
    /** the landing with the 306 letterboxes, and the postman's round from there: north on the upper road, down the stair in the rock, south on the lower one, to a quiet corner right under the landing */
    'letter-landing': road('high', -84.4, .3, -90), 'landing-curtain': road('high', -83.1, -.6, 90), 'letterbox-1': road('high', -97.6, 1.3, 90), 'letterbox-2': road('high', -114, 1.3, 90), 'letterbox-3': road('low', -112.4, 1.3, 90), 'letterbox-4': road('low', -84.4, 1.3, 90) },
  stops: { stop: 'Coffin Row' },
  ways: [
    end('low', -123.9, Math.PI, 'coffin-north'), end('high', -123.9, Math.PI, 'coffin-north'), end('low', -50.5, -.17, 'coffin-south'), end('high', -50.5, -.17, 'temple-stair'),
    flight(-100.9, LOWER, -121.9, 'coffin-river'), flight(-99.5, UPPER, -121.9, 'coffin-wall', 0, 2), flight(-97.75, UPPER, -124, 'coffin-north', Math.PI), /* (not the river street's: that lies 38 m off, down the northern stair) */ flight(-109.1, LOWER, -60.3, 'coffin-under'), flight(-107.8, 158.09, -60.1, 'coffin-heights', 0, 2),
  ],
};
