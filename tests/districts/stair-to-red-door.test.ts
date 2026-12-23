// The stair from Station Road down to Red Door (D24): on the ledge there is floor and room from the stair to Red Door's gate, nothing stands in a flight, and every edge has its drop on the far side.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/stair-to-red-door/card';
import { people } from '../../src/districts/stair-to-red-door/people';
import { GATE, PAVE, ROAD, TOP, Y } from '../../src/districts/stair-to-red-door/plan';
import { shapes } from '../../src/districts/stair-to-red-door/shapes';
import told from '../../src/districts/stair-to-red-door/things.json';

const MADE = shapes({ phone: false }), ALL = MADE.ground.solids, within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const floor = (x: number, y: number, z: number): boolean => ALL.some((b) => b.tone === 'floor' && Math.abs(b.y + b.hy - y) < .06 && within(b, x, z)), wall = (x: number, y: number, z: number, more: number): Solid | undefined => ALL.find((b) => b.tone === 'wall' && !b.edge && y > b.y - b.hy && y < b.y + b.hy && within(b, x, z, more));
const line = (way: readonly (readonly [number, number])[]): (readonly [number, number])[] => way.slice(1).flatMap((b, i) => { const a = way[i]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2); return Array.from({ length: n + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n] as const); });
const said = (b: Solid | undefined): string => (b ? `${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)} (${b.hx.toFixed(1)} x ${b.hz.toFixed(1)})` : '');

test('from the stair over the ledge to Red Door\'s gate he has floor under him and 1 m to each side', () => {
  for (const [x, z] of line([[129.5, -33], [131, -26], [134, -18], [139.5, -14.2], [148, -14.6], [152.4, -12.6], [156.4, -7]])) { expect(floor(x, PAVE, z), `floor ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(said(wall(x, PAVE + 1, z, 1)), `wall at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(''); }
});
test('from the gap in the road\'s railing to the head of the stair nothing is in his way', () => {
  for (const [x, z] of line([[ROAD.x, ROAD.z + .3], [132, -47], [129.4, -43.6], [127.8, -40]])) expect(said(wall(x, TOP + 1, z, .6)), `wall at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe('');
});
test('the flights are free: nothing drawn or put there stands in them', () => {
  for (const y of [Y, 198.44, 204.89, 211.33, 217.78, 224.22, 230.67, 237.11, 243.56]) { const [p, q] = y < 208 ? [[134.13, -39.9], [132.04, -41.75]] as const : [[134.5, -40.33], [132.41, -42.17]] as const;
    for (const [from, to, up] of [[[131.19, -36.57], p, 0], [q, [129.1, -38.42], 3.22]] as const) for (let t = 0; t <= 1; t += .05) { const x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t, h = y + up + 3.22 * t; expect(said(wall(x, h + 1, z, .5)), `flight at ${h.toFixed(1)}: ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(''); } }
});
test('every edge holds one way, both ways out lie in its box, and nobody and nothing is outside it', () => {
  for (const b of ALL) if (b.edge) expect(Math.abs(b.edge)).toBe(1); expect(ALL.filter((b) => b.edge).length).toBeGreaterThan(60);
  const inside = ({ x, y, z }: { x: number; y: number; z: number }): boolean => card.walk!.some((b) => x >= b.min.x && x <= b.max.x && y >= b.min.y && y <= b.max.y && z >= b.min.z && z <= b.max.z);
  for (const { at, to } of card.ways!) expect(inside(at), to).toBe(true); for (const { id, at } of people.stands) expect(inside(at), id).toBe(true); for (const { id, along } of people.rounds) for (const p of along) expect(inside(p), id).toBe(true); for (const { name, at: [x, y, z] } of told) expect(inside({ x, y, z }), name).toBe(true);
  expect(Math.hypot(GATE.x - 153, GATE.z + 10)).toBeLessThan(8);
});
test('it is drawn within its limits', () => { let n = 0; for (const s of [...Object.values(MADE.look.shapes), MADE.look.wet!]) n += s.triangles; expect(n).toBeGreaterThan(20_000); expect(n).toBeLessThan(220_000); expect(MADE.lamps.length).toBeLessThan(60); console.log('triangles', n, 'lamps', MADE.lamps.length, 'solids', ALL.length); });
