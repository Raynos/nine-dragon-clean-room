// The monorail of the hand-built city, as core/rides.ts runs it: the line and its stops are the places' own numbers
// (places/line.ts), and it goes as far as the last District that is built. Plain data: no physics here.
import type { RideSpec } from '../core/rides';
import { TRAM } from '../course/cars';
import { BEND, LINE, STOPS } from '../places/line';

/** its name in the quests and the save */
export const LINE_ID = 'monorail';
/** three cars (places/line.ts DOORS says where their doors stand), 28 m in all: the shortest platform has 22 m of edge, and every door of the train is at it */
const CARS = 3, PITCH = 2 * TRAM.hz + 0.6;

/** the leg of the line a stop lies on */
function leg(at: readonly number[]): number {
  for (let i = 0; i + 1 < LINE.length; i++) {
    const [a, b] = [LINE[i], LINE[i + 1]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), t = ((at[0] - a[0]) * d[0] + (at[1] - a[1]) * d[1] + (at[2] - a[2]) * d[2]) / l;
    if (t >= 0 && t <= l && Math.hypot(a[0] + (d[0] * t) / l - at[0], a[1] + (d[1] * t) / l - at[1], a[2] + (d[2] * t) / l - at[2]) < 0.05) return i;
  }
  throw new Error(`no stop of the line: ${at.join()}`);
}

/** `built`: the Districts there are. With fewer than two stops there is nowhere to go, and no train. */
export function openRides(built: readonly { id: string; name: string }[]): RideSpec[] {
  // (a stop is called what its District is called: the quests, the save and the loudspeakers know it by that)
  const stops = Object.entries(STOPS).flatMap(([id, s]) => built.filter((p) => p.id === id).map((p) => ({ id: p.name, ...s, both: 'both' in s, leg: leg(s.at) }))).sort((a, b) => a.leg - b.leg);
  if (stops.length < 2) return [];
  return [{
    id: LINE_ID, kind: 'rail', loop: false, radius: BEND, car: TRAM, cars: CARS, pitch: PITCH, skin: 'train', view: 1, // (the city's side, the whole way: the other is the Bay)
    corners: LINE.slice(0, stops[stops.length - 1].leg + 2).map(([x, y, z]) => ({ x, y, z })),
    stops: stops.map(({ id, at, out, both, leg: i }) => {
      // door 0 is on the car's left as it goes, 1 on its right (course/cars.ts)
      const dx = LINE[i + 1][0] - LINE[i][0], dz = LINE[i + 1][2] - LINE[i][2], door = out[0] * dz - out[1] * dx > 0 ? 0 : 1;
      return { id, at: { x: at[0], y: at[1], z: at[2] }, doors: both ? [door, 1 - door] : [door] };
    }),
  }];
}
