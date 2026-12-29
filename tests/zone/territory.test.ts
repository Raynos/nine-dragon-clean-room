// The ground of the 24 districts (src/districts/ground.ts): each large enough, none over another, and every travel stop on its own.
import { expect, it } from 'vitest';
import { TERRITORY } from '../../src/districts/ground';
import { CARDS, type Box } from '../../src/zone/city/district';
import { groundOf, named } from '../../src/zone/city/territory';

const size = ({ min, max }: Box): number => (max.x - min.x) * (max.y - min.y) * (max.z - min.z), CUBE = 500 ** 3, all = Object.entries(TERRITORY).flatMap(([id, boxes]) => boxes.map((b, i) => ({ id, i, b })));
const over = (a: Box, b: Box): number => (['x', 'y', 'z'] as const).reduce((n, k) => n * Math.max(0, Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k])), 1);
it('every district of the plan has ground, and at least a hundredth of the cube; together a third and more', () => {
  const plan = CARDS.filter((c) => c.number > 0 && !c.partOf).map((c) => c.id).sort(); expect(Object.keys(TERRITORY).sort()).toEqual(plan); expect(plan).toHaveLength(24);
  let sum = 0; for (const [id, boxes] of Object.entries(TERRITORY)) { const share = boxes.reduce((n, b) => n + size(b), 0) / CUBE; sum += share; expect(share, id).toBeGreaterThan(.01); for (const { min, max } of boxes) for (const k of ['x', 'y', 'z'] as const) { expect(min[k], id).toBeGreaterThanOrEqual(k === 'y' ? 0 : -250); expect(max[k], id).toBeLessThanOrEqual(k === 'y' ? 500 : 250); } }
  console.log(`the districts have ${(sum * 100).toFixed(1)} % of the cube`); expect(sum).toBeGreaterThan(.33);
});
it('no two lie over each other', () => { for (const [n, a] of all.entries()) for (const b of all.slice(n + 1)) expect(over(a.b, b.b), `${a.id} ${a.i} and ${b.id} ${b.i}`).toBe(0); });
it('each travel stop stands on the ground of its own district', () => {
  const off = CARDS.filter((c) => c.open && c.number > 0).flatMap((c) => Object.keys(c.stops ?? {}).flatMap((s) => { const at = c.spots[s]!.at, is = groundOf(at); return is === (c.partOf ?? c.id) ? [] : [`${c.id}/${s} on ${is}`]; })); expect(off).toEqual([]);
});
it('between two dressed streets the name is that of the ground, and in a dressed one that of the street', () => {
  // The former gap now has Letter Quay’s return balcony through it.
  const quay = named({ x: 60, y: 250.1, z: 200 }, null);
  expect(quay?.id).toBe('letter-quay');
  expect(quay?.partOf).toBe('dragon-gate');
  const between = { x: 47, y: 250.1, z: 200 };
  expect(groundOf(between)).toBe('dragon-gate');
  expect(named(between, null)?.id).toBe('dragon-gate');
  expect(named({ x: 22, y: 250.1, z: 200 }, null)?.partOf).toBe('dragon-gate');
  expect(named({ x: 0, y: 160.1, z: 120 }, null)?.id).toBe('night-market');
  expect(named({ x: 1, y: 250.1, z: 100 }, null)?.id).toBe('dragon-gate');
});
it('in the open air the name is that of the nearest ground, and it does not change to and fro', () => {
  const at = (x: number, y: number, z: number, was: string | null = null): string | null => named({ x, y, z }, was)?.id ?? null;
  expect(at(-60, 330, 120, 'four-towers')).toBe('dragon-gate'); expect(at(0, 490, 100, 'dragon-gate')).not.toBe('dragon-gate'); expect(at(235, 340, 60, 'dragon-gate')).toBe('station-road');
  const way = Array.from({ length: 101 }, (_, i) => -100 + i * 2); let is: string | null = null, turns = 0; for (const x of [...way, ...[...way].reverse()]) { const now = at(x, 440, 100, is); expect(now).not.toBe(null); if (now !== is) turns++; is = now; } expect(turns).toBeLessThan(9);
});
