// His room over the theatre: from the door he gets to the window, the shelf and his bed, and nothing stands in his way or on his spots.
import { expect, it } from 'vitest';
import { GROUND } from '../../src/rooms/ground';
import { solidsOf } from '../../src/rooms/solid';
import { ROOM, SPOTS } from '../../src/rooms/spots';

it('lets him walk to all of it', () => {
  const solids = solidsOf().solids.filter((q) => q.y + q.hy > 0.35 && q.y - q.hy < 1.8), R = 0.38, STEP = 0.1, free = (x: number, z: number): boolean => !solids.some((q) => Math.abs(x - q.x) < q.hx + R && Math.abs(z - q.z) < q.hz + R);
  const key = (i: number, k: number): string => `${i} ${k}`, from = SPOTS.in!.at, start = [Math.round(from.x / STEP), Math.round(from.z / STEP)] as const, seen = new Set([key(...start)]), open: (readonly [number, number])[] = [start];
  for (let at = open.pop(); at; at = open.pop()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const i = at[0] + a, k = at[1] + b; if (i < 0 || k < 0 || i > ROOM.wide / STEP || k > ROOM.deep / STEP || seen.has(key(i, k)) || !free(i * STEP, k * STEP)) continue; seen.add(key(i, k)); open.push([i, k]); }
  for (const [name, { at }] of [...Object.entries(SPOTS), ['way out', { at: GROUND.ways![0]!.from as { x: number; z: number } }], ['bed', { at: { x: 7.7, z: 1.7 } }]] as [string, { at: { x: number; z: number } }][]) expect([name, seen.has(key(Math.round(at.x / STEP), Math.round(at.z / STEP)))]).toEqual([name, true]);
});
