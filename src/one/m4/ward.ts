// The street from the theatre's roof down to the flooded hall, as a plan for the city's own street kit (src/look/street): seven metres wide under the
// three footbridges he glides over, nine in the old ward, where four men with shields come in. The place itself (places.ts) stands on it.
import type { Front, FrontDoor, StreetPlan, WayPoint } from '../../look/street/plan';

/** the footbridges, each a street lower than the last; half their length along z */
export const BRIDGES = [{ y: 22.5, z: 34 }, { y: 15, z: 68 }, { y: 7.5, z: 102 }] as const, DEEP = 3.4;
/** half the street's width: under the bridges, and in the ward, which begins at `ward.from` */
export const LANE = 3.5, WARD = { half: 4.5, from: 106, to: 135 } as const, /** how far back the houses go */ BACK = 10;
/** how high he glides here if he holds the umbrella all the way: nothing hangs over the street from 6.5 m under this line upwards */
export const glideAt = (z: number): number => { let y = 30, from = 0; for (const b of BRIDGES) if (z > b.z) { y = b.y; from = b.z; } return y - (z - from) * 0.221; };

const ROWS: readonly [from: number, to: number, right: number, left: number][] = [[0.3, 15, 21, 24], [15, 30.5, 25, 20], [30.5, 37.5, 27, 27], [37.5, 51, 18, 21.5], [51, 64.5, 21, 17], [64.5, 71.5, 19.5, 19.5], [71.5, 85, 14.5, 17], [85, 98.5, 16.5, 12.5], [98.5, 106, 12.5, 12.5], [106, 121, 10.5, 13], [121, 135, 13, 10]];
/** shut doors, m from each front's left end; none at the bridges */
const RIGHT: readonly (number | null)[] = [5, 4.4, null, 9.5, 7.5, null, 10, 7.5, null, 4.5, 9], LEFT: readonly (number | null)[] = [10, 6, null, 3.6, 9.8, null, 4, 9.6, null, 10.5, 3.5];
const door = (id: string, at: number | null | undefined): FrontDoor[] => (at ? [{ id, at, y: 0, wide: 1.2, high: 2.4, open: false }] : []);
const fronts = ROWS.flatMap(([from, to, right, left], i): Front[] => {
  const half = from >= WARD.from ? WARD.half : LANE, bridge = BRIDGES.some((b) => b.z > from && b.z < to), old = from >= WARD.from, more = old ? { tidy: true } : {}, clear = bridge ? { clear: [0, to - from] as const } : {}, ground = old ? 'homes' as const : i % 3 === 1 ? 'homes' as const : 'shops' as const;
  // (as somebody in the street sees them: the right wall runs from the theatre on, the left one back to it)
  return [{ id: `m4 right ${i}`, left: [half, from], right: [half, to], foot: [0, 0], top: right, deep: BACK, doors: door(`m4 door right ${i}`, RIGHT[i]), ground, ...clear, ...more }, { id: `m4 left ${i}`, left: [-half, to], right: [-half, from], foot: [0, 0], top: left, deep: BACK, doors: door(`m4 door left ${i}`, LEFT[i]), ground: old || i % 3 === 2 ? 'homes' : 'shops', ...clear, ...more }];
});
const at = (z: number, free: number): WayPoint => ({ at: [0, 0, z], free });
/** the ward's own shops are shut or carried out: homes there, shops under the bridges */
export const STREET: StreetPlan = { id: 'm4-ward', seed: 4409, day: true, sky: (_x, z) => glideAt(z) - 6.5, way: [at(0.3, 5.4), at(WARD.from - 0.5, 5.4), at(WARD.from + 0.5, 7.2), at(WARD.to, 7.2)], fronts };
