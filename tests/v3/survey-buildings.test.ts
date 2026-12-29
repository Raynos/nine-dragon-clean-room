import { expect, test } from 'vitest';
import { paintOf } from '../../src/page/pieces';
// @ts-expect-error The offline tool runs directly under Node.
import { access, levels } from '../../tools/survey/v3/buildings.mjs';
// @ts-expect-error The offline tool runs directly under Node.
import { classify } from '../../tools/survey/v3/building-fronts.mjs';
// @ts-expect-error The offline tool runs directly under Node.
import { probeDoor } from '../../tools/survey/v3/building-doors.mjs';
// @ts-expect-error The offline tool runs directly under Node.
import { inventory } from '../../tools/survey/v3/building-table.mjs';

test('the released wall phase determines the exact storeys, preserving small fragments above and below', () => {
  const piece = { g: 'street', id: 'piece' };
  const boxes = levels(piece, { y: 8, hy: 3.25, paint: paintOf(1, 0, 5.12) });
  expect(boxes.map(({ kind, low, high }: { kind: string; low: number; high: number }) => [kind, low, high]))
    .toEqual([['trim', 4.75, 5], ['storey', 5, 8], ['storey', 8, 11], ['trim', 11, 11.25]]);
  expect(levels(piece, { y: 8, hy: 3.25 })[0].kind).toBe('unknown');
  expect(levels(piece, { y: 3.2, hy: 3.2, paint: { as: 80 } })).toHaveLength(2);
});

test('count a shared narrow lane once and distinguish a real approach, a high roof and an isolated floor', () => {
  const b = { x: 0, y: 10, z: 0, hx: 2.25, hy: 1.5, hz: 1.25, rot: { y: Math.SQRT1_2, w: Math.SQRT1_2 } };
  const first = { low: 8.5, high: 11.5 }, second = { ...first };
  const grid = access();
  grid.add(b, [first]); grid.add({ ...b, x: 5 }, [second]);
  grid.see([2.5, 8.5, 0], 1, true);
  grid.see([0, 8.5, 2.91], 2, false);
  grid.see([0, 8.5, 0], 3, true);
  grid.see([0, 11.5, 0], 4, true);
  grid.see([7, 8.5, 5], 5, true);
  expect(grid.totals).toEqual({ atSides: 2, inShell: 1, atBoth: 0, otherLevel: 1, neither: 1 });
  expect(first).toMatchObject({ beside: { samples: 2, twoWay: 1, example: { side: 0, node: 1, away: 1.25 } },
    within: { samples: 1, twoWay: 1, example: { node: 3 } } });
  expect(second).toMatchObject({ beside: { samples: 1, twoWay: 1, example: { side: 2, node: 1 } } });
});

test('a room drawn behind glass or a shutter is separate from an open one', () => {
  const rows = [{ is: 'door', home: 'bedroom' }, { is: 'window', behind: { home: 'bedroom' } },
    { is: 'door', to: 'flat' }, { is: 'door' }, { is: 'shop', enter: false }, { is: 'shop', enter: true }];
  expect(rows.map(fill => classify({ fill }))).toEqual(['openHome', 'window', 'transfer', 'shutDoor', 'counter', 'openShop']);
});

test('a solid wall wins over a two-way graph walk, an upstairs sample and a detour never prove entry', () => {
  const step = (d: number) => ({ x: -d, y: 4.25, z: 15 });
  const nav = { nearest: (p: ReturnType<typeof step>) => p,
    path: (_a: ReturnType<typeof step>, b: ReturnType<typeof step>) => [b] };
  expect(probeDoor(nav, step, 4, ['city/house'])).toMatchObject({ twoWay: true, status: 'solid' });
  expect(probeDoor(nav, step, 4, [])).toMatchObject({ twoWay: true, status: 'needs player check' });
  const upper = { ...nav, nearest: (p: ReturnType<typeof step>) => p.x > 0 ? { ...p, y: 7.25 } : p };
  expect(probeDoor(upper, step, 4, []).status).toBe('no interior floor');
  const oneWay = { ...nav, path: (a: ReturnType<typeof step>, b: ReturnType<typeof step>) =>
    a.x < b.x ? [b] : null };
  expect(probeDoor(oneWay, step, 4, []).status).toBe('no short walk');
  const detour = { ...nav, path: (_a: ReturnType<typeof step>, b: ReturnType<typeof step>) => [step(6), b] };
  expect(probeDoor(detour, step, 4, []).status).toBe('no short walk');
});

test('count bands by ground and approaches by owning card, keep refusals when a graph walk is available', () => {
  const bands = [{ ground: 'bank', kind: 'storey', cuts: ['x', 'y'], beside: { twoWay: 3 } },
    { ground: null, kind: 'unknown' }];
  const doors = [{ district: 'yard', ground: 'bank', kind: 'counter', approach: {} },
    { id: 'door', district: 'yard', ground: 'bank', kind: 'openHome', approach: {}, twoWay: true,
      blockers: ['city/house'], status: 'solid' }];
  const cuts = [{ id: 'door', faults: ['used'] }];
  const { ground, entrances, candidates } = inventory(bands, doors, cuts);
  expect(ground).toMatchObject([{ area: 'bank', storey: 1, cut: 1, approach: 1 }, { area: 'unassigned', unknown: 1 }]);
  expect(entrances).toMatchObject([{ area: 'yard', openHome: 1, counter: 1, landing: 1, solid: 1,
    shortPath: 1, candidate: 0, rejected: 1 }]);
  expect(candidates).toMatchObject([{ id: 'door', fit: 'rejected', faults: ['used'] }]);
  expect(() => inventory(bands, doors, [])).toThrow('Missing dry cut');
  expect(() => inventory(bands, doors, cuts.concat(cuts))).toThrow('Duplicate cut');
  expect(() => inventory(bands, [], cuts)).toThrow('Unexpected dry cut');
});
