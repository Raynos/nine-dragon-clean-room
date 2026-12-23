// The walk round the New Tower's foot (D24): one gets round it on foot without a gap, the shortcuts can be jumped, and nothing of it is inside the tower.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/tower-walk/card';
import { ARM, END, FANS, FIRST, half, HOUSE, LAST, on, OUT, solids, UP, WIDE } from '../../src/districts/tower-walk/plan';
import { CARDS, whose } from '../../src/zone/city/district';
import type { Solid } from '../../src/core/place';
import { M } from '../../src/metrics';

const ALL = solids(), within = (b: Solid, [x, , z]: readonly number[], more = 0): boolean => { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), dx = x! - b.x, dz = z! - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const floor = (p: readonly number[]): boolean => ALL.some((b) => b.tone === 'floor' && within(b, p)), wall = (p: readonly number[], more: number): boolean => ALL.some((b) => b.tone === 'wall' && within(b, p, more));
/** the way on foot, as he walks it: round the fan houses by the outer landing. (x falls while the slices rise) */
const way: number[][] = []; for (let n = FIRST; n <= LAST; n++) { const h = half(1.25), z = 1.25, a = (ARM.from + ARM.to) / 2, o = (OUT.from + OUT.to) / 2; for (const [x, y] of (FANS as readonly number[]).includes(n) ? [[h, z], [a, z], [a, o], [-a, o], [-a, z], [-h, z]] : [[h, z], [n === LAST ? END + .2 : -h, z]]) way.push([...on(n, x!, y!)]); }

test('there is floor all the way round, and nothing within .4 m of where he walks', () => {
  way.slice(1).forEach((b, i) => { const a = way[i]!, long = Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!), n = Math.max(1, Math.ceil(long / .25)); for (let k = 0; k <= n; k++) { const p = a.map((v, j) => v + (b[j]! - v) * k / n); expect(floor(p), p.map((v) => v.toFixed(1)).join(', ')).toBe(true); expect(wall(p, .4), `wall at ${p.map((v) => v.toFixed(1)).join(', ')}`).toBe(false); } });
});
test('from landing to landing is a jump he makes running, and there is no railing in it', () => {
  expect(2 * ARM.from).toBeLessThan(M.designGapRun); expect(OUT.from - HOUSE.z).toBeGreaterThan(2);
  for (const n of FANS) for (let x = -ARM.to + .5; x < ARM.to - .5; x += .3) expect(wall(on(n, x, (HOUSE.z + OUT.from) / 2), .3), `slice ${n}, ${x.toFixed(1)}`).toBe(false);
});
test('the outer edge has a railing everywhere but at the jumps', () => {
  for (let n = FIRST; n < LAST; n++) if (!(FANS as readonly number[]).includes(n)) for (let x = -half(WIDE); x < half(WIDE); x += .5) expect(wall(on(n, x, WIDE - .06), .03), `slice ${n}, ${x.toFixed(1)}`).toBe(true);
});
test('it is outside the tower, and outside the room behind the east gate', () => {
  for (const b of ALL) if (b.tone === 'floor') expect(Math.hypot(b.x - 120, b.z - 140) - b.hz).toBeGreaterThan(44.9); expect(on(FIRST, half(0), 0)[0]).toBeGreaterThan(164.6);
  for (const p of way) expect(card.walk!.some((b) => p[0]! >= b.min.x && p[0]! <= b.max.x && p[2]! >= b.min.z && p[2]! <= b.max.z)).toBe(true); expect(UP).toBeLessThan(250.1);
});
test('from the bridge in the east to the platform in the west it is Station Road all the way, without a step that belongs to nobody', () => {
  const east = [[178, 136.2], [166, 136.2], way[0]!.filter((_, i) => i !== 1)], line = [...east.map(([x, z]) => [x!, UP, z!]), ...way]; let was: string | null = null; const wrong: string[] = [];
  line.slice(1).forEach((b, i) => { const a = line[i]!; for (let k = 0; k <= 20; k++) { const [x, y, z] = a.map((v, j) => v + (b[j]! - v) * k / 20) as [number, number, number]; for (const before of [null, was]) { const c = whose({ x, y, z }, before, CARDS); if ((c?.partOf ?? c?.id) !== 'station-road') wrong.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${c?.id ?? 'nobody'}`); was = c?.id ?? null; } } });
  expect(wrong).toEqual([]);
});
