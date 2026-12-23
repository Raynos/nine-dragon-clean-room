// D8, Coffin Row: the way up through three homes, from the lower plank road to the upper one. Shape only: what stops him, what he climbs by, and which faces are seen.
//
// Metres in one bay's own frame: x along the road, 0 in the bay's middle; y up from the lower road; z out of the rock, 0 where the upper road meets it. The gorge is at +z.
// The city leaves this room: the upper road is z 0 to 4.6 with its top at 8.54, its two beams lie at x -2.1 and 2.1 from 7.57 up, and a strut goes from the rock (y 4.1) to each beam (z 3.3).
//
// First home: in by the curtain, on to the bunk, up through the hatch. Second: across the room, out by another curtain on to a balcony, and up a ladder.
// Third: up out of somebody's floor, on to the chest, and through the roof with both hands to the edge of the road.
import type { HoldFace } from '../../move/catches';

export const RISE = 8.54;
type Span = readonly [number, number];
export interface Box { x: Span; y: Span; z: Span }
/** one face of a home, seen from inside or from outside: `out` is the way it looks */
export interface Face { x: Span; y: Span; z: Span; out: readonly [number, number, number]; home: number; inner: boolean }
export interface Home { box: Box; /** openings, as boxes cut right through the wall, floor or roof they lie in */ cuts: readonly Box[] }

/** how much of his pace he keeps in here (Climber.wade) */
export const INDOORS = 0.45;
const THICK = 0.08;
export const HOMES: readonly Home[] = [
  { box: { x: [-1.5, 1.25], y: [0, 2.62], z: [0.55, 3.05] }, cuts: [{ x: [0, 0.95], y: [0.08, 2.05], z: [2.9, 3.2] }, { x: [-1.4, -0.35], y: [2.5, 2.7], z: [1.5, 2.65] }] },
  { box: { x: [-1.5, 1.6], y: [2.62, 5.2], z: [0.55, 3.05] }, cuts: [{ x: [-1.4, -0.35], y: [2.5, 2.72], z: [1.5, 2.65] }, { x: [0.2, 1.15], y: [2.7, 4.7], z: [2.9, 3.2] }] },
  { box: { x: [-1.6, 1.6], y: [5.24, 7.5], z: [3.1, 6.2] }, cuts: [{ x: [0.35, 1.45], y: [5.1, 5.4], z: [4.1, 5.3] }, { x: [-1.5, 0.28], y: [7.35, 7.6], z: [4.55, 6.05] }] },
];
/** What stands in them and carries him: bunks, a chest, and the balcony between the second and the third. The two cupboards stop whoever walks on under a hatch: so he stands
 *  right below it, and forward and jump goes up everywhere */
export const STANDS: readonly (Box & { home: number; what: string })[] = [
  { home: 0, what: 'bunk', x: [-1.42, -0.5], y: [0.6, 0.72], z: [1.4, 2.9] },
  { home: 0, what: 'cupboard', x: [-1.42, -0.3], y: [0.08, 2.54], z: [0.63, 1.42] },
  { home: 0, what: 'table', x: [0.2, 1.0], y: [0.08, 0.45], z: [0.7, 1.4] },
  { home: 1, what: 'bunk', x: [0.1, 1.52], y: [3.0, 3.12], z: [0.63, 1.3] },
  { home: 1, what: 'balcony', x: [-1.0, 1.75], y: [2.54, 2.7], z: [3.05, 5.5] },
  { home: 2, what: 'chest', x: [-1.52, -0.55], y: [5.32, 6.42], z: [4.6, 6.1] },
  { home: 2, what: 'cupboard', x: [-1.52, -0.3], y: [5.32, 7.42], z: [4.0, 4.62] },
];
export const LADDER: HoldFace = { id: 'homes', x: 0.9, z: 4.1, nx: 0, nz: 1, half: 0.42, y0: 2.7, y1: 5.7 };

/** a rectangle less the holes in it, as rectangles */
function less(r: [Span, Span], holes: readonly [Span, Span][]): [Span, Span][] {
  let all: [Span, Span][] = [r];
  for (const [[a0, a1], [b0, b1]] of holes) all = all.flatMap(([[u0, u1], [v0, v1]]) => {
    const p0 = Math.max(u0, a0), p1 = Math.min(u1, a1), q0 = Math.max(v0, b0), q1 = Math.min(v1, b1);
    if (p0 >= p1 || q0 >= q1) return [[[u0, u1], [v0, v1]] as [Span, Span]];
    return ([[[u0, p0], [v0, v1]], [[p1, u1], [v0, v1]], [[p0, p1], [v0, q0]], [[p0, p1], [q1, v1]]] as [Span, Span][]).filter(([[a, b], [c, d]]) => b - a > 1e-3 && d - c > 1e-3);
  });
  return all;
}
const AXES = ['x', 'y', 'z'] as const;

/** the homes' walls, floors and roofs: as boxes for the ground, and as faces for the eye */
export function shells(): { boxes: Box[]; faces: Face[] } {
  const boxes: Box[] = [], faces: Face[] = [];
  HOMES.forEach(({ box, cuts }, home) => {
    for (const a of AXES) for (const end of [0, 1] as const) {
      const [u, v] = AXES.filter((k) => k !== a), at: Span = end ? [box[a][1] - THICK, box[a][1]] : [box[a][0], box[a][0] + THICK];
      const holes = cuts.filter((c) => c[a][0] < at[1] && c[a][1] > at[0]).map((c) => [c[u], c[v]] as [Span, Span]);
      for (const [us, vs] of less([box[u], box[v]], holes)) {
        const make = (span: Span): Box => ({ [a]: span, [u]: us, [v]: vs }) as unknown as Box; boxes.push(make(at));
        const way = (s: number): [number, number, number] => AXES.map((k) => (k === a ? s : 0)) as [number, number, number];
        const inside = end ? at[0] : at[1], outside = end ? at[1] : at[0];
        faces.push({ ...make([inside, inside]), out: way(end ? -1 : 1), home, inner: true }, { ...make([outside, outside]), out: way(end ? 1 : -1), home, inner: false });
      }
    }
  });
  return { boxes, faces };
}

/** Is he on this way: in a home, on the balcony, on the ladder, on the last roof? `slack`: how far outside it still counts, so that the lens does not change its mind at a curtain */
export function onTheWay(x: number, y: number, z: number, slack = 0): boolean {
  if (x < -1.7 - slack || x > 1.85 + slack || y < -0.2 || y > RISE - 0.1) return false;
  return y < 2.5 ? z < 2.95 + slack : y < 5.1 ? z < 5.6 + slack : z < 6.3 + slack;
}
/** is he behind the balcony, for a lens over the gorge? Until his feet are on the second floor */
export const underBalcony = (y: number): boolean => y < 2;
