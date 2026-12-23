// The high bridge from Tower Road to the White Wards (D19): one walks from end to end over floor, nothing stands in the way, and both sides are closed all along.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/east-bridge/card';
import { BAYS, DECK, END, FOOT, HALF, HEDGE, HIGH, JOIN, on, RAIL, rail, ROAD, SIDES, solids, stairs } from '../../src/districts/east-bridge/plan';
import { shapes } from '../../src/districts/east-bridge/shapes';
import { CARDS, whose } from '../../src/zone/city/district';

const ALL = solids(), within = (b: Solid, [x, , z]: readonly number[], more = 0): boolean => { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), dx = x! - b.x, dz = z! - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const top = (p: readonly number[]): number => Math.max(...ALL.filter((b) => b.tone === 'floor' && within(b, p)).map((b) => b.y + b.hy)), wall = (p: readonly number[], more: number): boolean => ALL.some((b) => b.tone === 'wall' && !b.edge && within(b, p, more));

test('from the clinic to the road there is floor, no step higher than 17 cm, and .45 m free to both sides', () => {
  let was = DECK; for (let s = 0; s <= HEDGE - .1; s += .1) { const y = s < JOIN ? DECK : top(on(s, 0)); expect(Math.abs(y - was), `s ${s.toFixed(1)}`).toBeLessThan(.17); was = y; expect(wall(on(s, 0), .45), `s ${s.toFixed(1)}`).toBe(false); } expect(was).toBeCloseTo(ROAD, 3); expect(stairs().at(-1)!.s1).toBeCloseTo(FOOT, 5);
});
test('both railings run on without a gap, each with the edge that holds him, and its drop on the outer side', () => {
  for (const side of SIDES) { const line = rail(side); line.slice(1).forEach((q, i) => { const p = line[i]!, long = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k <= long; k += .25) { const s = p[0] + (q[0] - p[0]) * k / long, a = p[1] + (q[1] - p[1]) * k / long, at = on(s, a); expect(wall(at, .02), `s ${s.toFixed(1)} a ${a.toFixed(1)}`).toBe(true); expect(ALL.some((b) => b.edge && within(b, at, .02))).toBe(true); } }); }
  // an edge's drop: its +z times `edge` (src/core/physics.ts). From there the middle of the bridge at the same s lies behind it
  for (const b of ALL) if (b.edge) { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), out = [Math.sin(yaw) * b.edge, Math.cos(yaw) * b.edge] as const, s = (b.x - on(0, 0)[0]) * Math.cos(.1309) - (b.z - on(0, 0)[2]) * Math.sin(.1309), bay = BAYS.find((q) => Math.abs(s - q.from) < .1 || Math.abs(s - q.to) < .1), [mx, , mz] = bay ? on((bay.from + bay.to) / 2, bay.side * 4) : on(Math.min(s, END - 1), 0); expect((b.x - mx) * out[0] + (b.z - mz) * out[1], `s ${s.toFixed(1)}`).toBeGreaterThan(0); }
  expect(HIGH).toBeGreaterThan(1); expect(RAIL).toBeLessThan(HALF);
});
test('it is one place from end to end, and he may be everywhere on it', () => {
  for (let s = 1; s < HEDGE - 1.4; s += .5) for (const a of [-2.4, 0, 2.4]) { if (s > END - .3 && a) continue; const [x, y, z] = on(s, a, s > END ? -.5 : .05); expect(whose({ x, y, z }, null, CARDS.map((c) => (c.id === card.id ? { ...c, open: true as const } : c)))?.id, `s ${s} a ${a}`).toBe('east-bridge'); expect(card.walk!.some((b) => x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z)).toBe(true); }
});
test('it is drawn without a hole in its numbers, and not too heavy', () => { const { look, lamps } = shapes({ phone: false }); expect(look.shapes['east-bridge']!.triangles).toBeLessThan(90_000); expect(look.green!.triangles).toBeLessThan(60_000); expect(lamps.length).toBeLessThan(20); });
