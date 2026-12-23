// His rooms: from the door he gets to the window, the shelf and his bed, and nothing stands in his way or on his spots.
import { expect, it } from 'vitest';
import type { Solid } from '../../src/core/place';
import { GROUND } from '../../src/rooms/ground';
import { solidsOf } from '../../src/rooms/solid';
import { GROUND as STAIR, walls } from '../../src/rooms/stair-room';
import type { Ground } from '../../src/zone/grounds';

/** the names of what he cannot walk to from where he comes in */
function shut(ground: Ground, all: readonly Solid[], more: Record<string, { x: number; z: number }>): string[] {
  const solids = all.filter((q) => q.y + q.hy > 0.35 && q.y - q.hy < 1.8), R = 0.38, STEP = 0.1, free = (x: number, z: number): boolean => !solids.some((q) => Math.abs(x - q.x) < q.hx + R && Math.abs(z - q.z) < q.hz + R);
  const key = (x: number, z: number): string => `${Math.round(x / STEP)} ${Math.round(z / STEP)}`, from = ground.spots!.in!.at, seen = new Set([key(from.x, from.z)]), open: (readonly [number, number])[] = [[Math.round(from.x / STEP), Math.round(from.z / STEP)]];
  for (let at = open.pop(); at; at = open.pop()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const i = at[0] + a, k = at[1] + b, name = `${i} ${k}`; if (Math.abs(i) > 200 || Math.abs(k) > 200 || seen.has(name) || !free(i * STEP, k * STEP)) continue; seen.add(name); open.push([i, k]); }
  const wants = { ...Object.fromEntries(Object.entries(ground.spots!).map(([n, m]) => [n, m.at])), 'the way out': ground.ways![0]!.from as { x: number; z: number }, 'before the shelf': ground.home!.look, ...more };
  expect(seen.size).toBeLessThan(20000); return Object.entries(wants).filter(([, p]) => !seen.has(key(p.x, p.z))).map(([n]) => n);
}
it('lets him walk to all of the room over the theatre', () => { expect(shut(GROUND, solidsOf().solids, { bed: { x: 7.7, z: 1.7 } })).toEqual([]); });
it('lets him walk to all of the room on the stair', () => { expect(shut(STAIR, walls().solids, { bed: { x: 1.75, z: 1.4 } })).toEqual([]); });

/** how far the lens can go back behind him where he comes in (m). With too little it turns round and shows him the door (src/move/fall-cam.ts, ROOM) */
function behind(ground: Ground, all: readonly Solid[]): number {
  const { at, facing } = ground.spots!.in!, R = 0.2; let t = 0;
  for (; t < 3; t += 0.05) { const x = at.x - Math.sin(facing) * t, y = 1.6 + t * 0.12, z = at.z - Math.cos(facing) * t; if (all.some((q) => Math.abs(x - q.x) < q.hx + R && Math.abs(y - q.y) < q.hy + R && Math.abs(z - q.z) < q.hz + R)) break; }
  return t;
}
it('has room for the lens behind him where he comes in', () => {
  const a = solidsOf(), b = walls(); expect(behind(GROUND, [...a.solids, ...a.lens])).toBeGreaterThan(1.9); expect(behind(STAIR, [...b.solids, ...b.lens])).toBeGreaterThan(1.9);
});
