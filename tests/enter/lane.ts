// One narrow lane with the five small rooms on it: where each stands, and how their people come and go. No renderer: the tests walk it too.
import type { V3 } from '../../src/look/parts/shape';
import type { Frame } from '../../src/enter/folk';
import { into, out } from '../../src/enter/folk';
import { way } from '../../src/plan/rooms/sheet';
import type { Place } from '../../src/residents/day';
import type { Net, Point } from '../../src/residents/ways';
import { SMALL, type Small } from '../look/small-rooms';

/** the lane runs along x between its two walls, which are so thick; and its ends */
export const WIDE = 3.2, THICK = 0.3, ENDS = [-9.5, 8.5] as const;
export interface Plot { id: string; small: Small; frame: Frame; wide: number; deep: number; /** its doorway in the lane's wall: where along the lane, and which wall */ door: { x: number; half: number; south: boolean } }
const plot = (id: string, frame: Frame): Plot => {
  const small = SMALL.find((s) => s.sheet.id === id)!, rows = small.sheet.plan[0].split('\n'), w = way(small.sheet.doors[0])!, mid = (w.lo + w.hi) / 2, p = w.ax === 'x' ? out(frame, w.line, mid) : out(frame, mid, w.line);
  return { id, small, frame, wide: rows[0].length, deep: rows.length, door: { x: p.x, half: (w.hi - w.lo) / 2, south: p.z > 1 } };
};
const S = WIDE + THICK;
export const PLOTS: readonly Plot[] = [
  plot('noodle shop', { x: -7.6, z: -THICK - 5, turn: 0 }), plot('umbrella mender', { x: 1.1, z: -THICK - 3, turn: -90 }), plot('dentist', { x: 1.8, z: -THICK - 4, turn: 0 }),
  plot('mah-jong den', { x: -7.4, z: S, turn: 0 }), plot('radio girl', { x: 1.7, z: S, turn: 0 }),
];
export const plotOf = (id: string): Plot => PLOTS.find((p) => p.id === id)!;
/** before that door, looking in */
export const before = (p: Plot): { x: number; z: number; facing: number } => ({ x: p.door.x, z: p.door.south ? WIDE - 1.15 : 1.15, facing: p.door.south ? 0 : Math.PI });

const points: Record<string, Point> = { west: [ENDS[0] - 7, 0, WIDE / 2, 0.3], east: [ENDS[1] + 7, 0, WIDE / 2, 0.3] }, links: (readonly [string, string])[] = [], places: Place[] = [{ id: 'west', tags: [], inside: true }, { id: 'east', tags: [], inside: true }];
for (const p of PLOTS) { points[`by ${p.id}`] = [p.door.x, 0, WIDE / 2, 0.4]; points[p.id] = [p.door.x, 0, p.door.south ? S - 1 : 1 - THICK, 0]; links.push([`by ${p.id}`, p.id]); places.push({ id: p.id, tags: ['home'], inside: true }); }
const row = ['west', ...PLOTS.map((p) => `by ${p.id}`).sort((a, b) => points[a][0] - points[b][0]), 'east']; for (let i = 1; i < row.length; i++) links.push([row[i - 1], row[i]]);
export const NET: Net = { points, links };
export const PLACES: readonly Place[] = places;

/** a box in a room's own metres, out in the lane */
export function moved(f: Frame, [a, b]: readonly [V3, V3]): [V3, V3] { const p = out(f, a[0], a[2]), q = out(f, b[0], b[2]); return [[Math.min(p.x, q.x), a[1], Math.min(p.z, q.z)], [Math.max(p.x, q.x), b[1], Math.max(p.z, q.z)]]; }
/** the room he is in, if any */
export const roomAt = (p: { x: number; y: number; z: number }): Plot | null => PLOTS.find((q) => { const [x, z] = into(q.frame, p); return x > 0 && z > 0 && x < q.wide && z < q.deep; }) ?? null;
