// The walk round the New Tower's foot (D24): one gets round it on foot without a gap, nobody runs off it, and nothing of it is inside the tower.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/tower-walk/card';
import { ARM, END, FANS, FIRST, half, LAST, on, OUT, solids, UP, WIDE } from '../../src/districts/tower-walk/plan';
import { CARDS, whose } from '../../src/zone/city/district';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const ALL = solids(), within = (b: Solid, [x, , z]: readonly number[], more = 0): boolean => { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), dx = x! - b.x, dz = z! - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const floor = (p: readonly number[]): boolean => ALL.some((b) => b.tone === 'floor' && within(b, p)), wall = (p: readonly number[], more: number): boolean => ALL.some((b) => b.tone === 'wall' && within(b, p, more));
/** the way on foot, as he walks it: round the fan houses by the outer landing. (x falls while the slices rise) */
const way: number[][] = []; for (let n = FIRST; n <= LAST; n++) { const h = half(1.25), z = 1.25, a = (ARM.from + ARM.to) / 2, o = (OUT.from + OUT.to) / 2; for (const [x, y] of (FANS as readonly number[]).includes(n) ? [[h, z], [a, z], [a, o], [-a, o], [-a, z], [-h, z]] : [[h, z], [n === LAST ? END + .2 : -h, z]]) way.push([...on(n, x!, y!)]); }

test('there is floor all the way round, and nothing within .4 m of where he walks', () => {
  way.slice(1).forEach((b, i) => { const a = way[i]!, long = Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!), n = Math.max(1, Math.ceil(long / .25)); for (let k = 0; k <= n; k++) { const p = a.map((v, j) => v + (b[j]! - v) * k / n); expect(floor(p), p.map((v) => v.toFixed(1)).join(', ')).toBe(true); expect(wall(p, .4), `wall at ${p.map((v) => v.toFixed(1)).join(', ')}`).toBe(false); } });
});
test('whoever runs along the wall into a fan house, and out along it, gets into no hole', async () => {
  // (mission 18, 24 December 2026: past the house's corner he was over the open side of the landing, 72 m above Sparrow Town, twice in five walks)
  /* (the tower's own wall is the city's) */ const tower = FANS.flatMap((n) => [n - 1, n, n + 1]).map((n): Solid => { const [x, y, z] = on(n, 0, -.85, 2), t = Math.atan2(x - on(n, 0, -1)[0], z - on(n, 0, -1)[2]) / 2; return { tone: 'wall', x, y, z, hx: half(0), hy: 3, hz: .5, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; });
  const place = new Place(await Physics.create(), { solids: [...ALL, ...tower], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: UP, z: 0 } }), out: string[] = []; place.phys.step(); place.phys.refreshQueries();
  for (const n of FANS) for (const side of [1, -1]) for (const from of [[2.3, .4], [2.3, 2], [2.8, 4]] as const) for (let turn = 0; turn < 360; turn += 15) for (const dash of [false, true]) {
    const [x, y, z] = on(n, from[0] * side, from[1], .05), a = turn * Math.PI / 180, h = new Climber(place, { x, y, z }, a), pad = new CodePad(), look = { yaw: a + Math.PI, pitch: 0 }; h.roams = true; let low = Infinity;
    for (let t = 0, k = 0; t < 1.5; t += M.tick, k++) { pad.now += M.tick; if (k > 3) pad.world(Math.sin(a), Math.cos(a), look); if (dash && k === 10) pad.press('dodge'); if (k === 16) pad.release('dodge'); h.tick(pad, look); place.phys.step(); low = Math.min(low, h.pos.y); } if (low < UP - .5) out.push(`slice ${n}, from ${from[0] * side}, ${from[1]}, ${turn} degrees${dash ? ', a dash' : ''}: down to ${low.toFixed(1)}`);
  }
  expect(out.slice(0, 20), `${out.length} of them`).toEqual([]);
}, 120_000);
test('the outer edge has a railing everywhere', () => {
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
