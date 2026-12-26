// Which rooms open: the list says it, and what is not in it is shut without going dark.
import { expect, test } from 'vitest';
import type { Box } from '../../src/fronts/around';
import { faults } from '../../src/fronts/form';
import { CityFronts, packFronts, roomName } from '../../src/fronts/plain';

// thirty houses on one long street
const boxes: Box[] = [{ x: 0, y: 19.75, z: 26, hx: 700, hy: .25, hz: 4, paint: { as: 18, tint: 1 } }, ...Array.from({ length: 30 }, (_, i) => ({ x: -580 + i * 40, y: 26, z: 14, hx: 18, hy: 6.5, hz: 8, paint: { as: 64 + (i % 12), tint: 1, pitch: 2.9 } }))];
const bays = (opens?: ReadonlySet<string>) => { const all = new CityFronts(packFronts(boxes, undefined, opens)); return all.cells.flatMap((c) => all.in(c)).flatMap((f) => { expect(faults(f)).toEqual([]); return f.bays.filter((b) => b.walk).map((b) => ({ name: roomName(f, b), b })); }); };
const goes = (b: ReturnType<typeof bays>[number]['b']): boolean => (b.fill.is === 'shop' && b.fill.enter) || (b.fill.is === 'door' && !!b.fill.home);

test('only the rooms on the list are open, the same ones as without it', () => {
  const all = bays(), rooms = all.filter((q) => goes(q.b)), some = new Set(rooms.filter((_, i) => i % 3 === 0).map((q) => q.name)), now = bays(some); expect(rooms.length).toBeGreaterThan(20);
  expect(new Set(now.filter((q) => goes(q.b)).map((q) => q.name))).toEqual(some); expect(now.map((q) => q.name)).toEqual(all.map((q) => q.name));
  for (const q of now) if (some.has(q.name)) expect(q.b).toEqual(all.find((p) => p.name === q.name)!.b);
});
test('with none open there are shutters and shut doors, lit counters and lit glass, and each has a light of its own', () => {
  const shut = bays(new Set()), n = (is: string): number => shut.filter((q) => q.b.fill.is === is).length; expect(shut.filter((q) => goes(q.b))).toEqual([]); expect(n('shutter')).toBeGreaterThan(0); expect(n('shop')).toBeGreaterThan(0); expect(n('window')).toBeGreaterThan(0);
  for (const { b } of shut) { if (b.fill.is === 'shop') expect(b.deep).toBeGreaterThanOrEqual(1); if (b.fill.is === 'window') expect(b.fill.behind.lit).toBeGreaterThan(.4); if (b.fill.is === 'shutter' || b.fill.is === 'window') expect(b.hung.some((h) => h.is === 'awning')).toBe(false); if (b.fill.is === 'shutter') expect(b.hung.some((h) => h.is === 'board' && h.lit)).toBe(true); if (b.fill.is === 'door') expect(b.fill.lit).toBeGreaterThan(.3); }
});
