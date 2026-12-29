import { expect, test } from 'vitest';
// @ts-expect-error Offline survey tools are JavaScript.
import { boundaries } from '../../tools/survey/v3/coverage.mjs';
// @ts-expect-error Offline survey tools are JavaScript.
import { field } from '../../tools/survey/v3/volume.mjs';
// @ts-expect-error Offline survey tools are JavaScript.
import { layers, volumes } from '../../tools/survey/v3/layers.mjs';
// @ts-expect-error Offline survey tools are JavaScript.
import { reverseGraph } from '../../tools/survey/v3/paths.mjs';
// @ts-expect-error Offline survey tools are JavaScript.
import { gapFrames } from '../../tools/survey/v3/contact.mjs';

test('repeat the original approach from either survey format without running the script', () => {
  const view = ['first-station', [-80, 64.05, 1, 90], 2208, 18, 1600, 'x08-y03-z13'];
  const shots = gapFrames(JSON.stringify([view]));
  expect(shots[0]).toMatchObject({ id: 'gaps/gap-first-station', at: view[1], where: view[5], hud: false, measure: true });
  const script = '// Generated\nwindow.cityMap = ' + JSON.stringify({ stops: [view] }) + ';\n';
  expect(gapFrames(script)).toEqual(shots);
  expect(() => gapFrames(script + 'throw 1')).toThrow();
  expect(() => gapFrames(JSON.stringify([view, view]))).toThrow();
  expect(() => gapFrames(JSON.stringify([['../up', ...view.slice(1)]]))).toThrow();
});

const box = (x: number, right: number) => ({ min: { x, y: 0, z: -4 }, max: { x: right, y: 8, z: 4 } });

test('the cut metre is divided once, its camera has just one owner and a closed slice has no stand', () => {
  const world = field(8, 4), walk = new Uint8Array(512).fill(1), glide = new Uint8Array(512);
  const b = boundaries({ banks: { one: [box(-4, -2), box(-2, -.5)], two: [box(0, 2)] }, cards: [] });
  for (let i = 0; i < 512; i++) {
    const [x, y] = world.middle(i);
    if (x >= 2) walk[i] = 0;
    else if (y < 4) glide[i] = 1;
  }
  const rows: number[][] = volumes(world, b, walk, glide);
  expect(rows).toHaveLength(16);
  for (let cell = 0; cell < 8; cell++) {
    const q = rows.filter(r => r[0] === cell);
    expect(q.reduce((v, r) => v + r[2]!, 0)).toBe(64);
    const exterior = q.find(r => !r[1])!;
    expect(exterior.slice(2, 5)).toEqual(cell % 2 ? [32, 0, 0] : [8, 8, cell < 4 ? 8 : 0]);
    expect(exterior[5]! < 0).toBe(!!(cell % 2));
  }
  for (const [cell, owner, , , , i] of rows) if (i! >= 0) {
    expect(world.cell(i)).toBe(cell);
    expect(b.territory(world.middle(i))).toBe(['', 'one', 'two'][owner!]);
    expect(walk[i!]).toBe(1);
  }
});

test('the flat, its roof, a one-way fall, two owners and the floor outside the graph are separate', () => {
  const p = [[0, 1, 0], [.5, 1, 0], [1, 1, 0], [1.5, 1, 0], [2, 1, 0], [0, 4, 0], [1, 5, 0], [250, 2, 0]];
  const links = [[1, 5], [0, 2], [3], [2, 4], [3], [0], [], []];
  const graph = reverseGraph(p, (i: number) => links[i]);
  const b = boundaries({ banks: { home: [box(-4, 2)] }, cards: [{ id: 'home', box: box(-4, 0) }] });
  const flags = [1, 1, 1, 1, 1, 1, 0, 1];
  const { rows, unused } = layers(graph, b, flags, [1, 0, 1, 1, 0, 1, 0, 1], [0, 1, 1, 1, 0, 0, 0, 1]);
  expect(rows.map((r: number[]) => r.slice(1))).toEqual([
    [0, 1, 1, 0, 0, 1, 1, 2, 1, 0],
    [1, 2, 1, 1, 1, 1, 1, .5, 1, 0, 0, 1, 0],
    [1, 2, 2, 2, 2, 1, 1, 1, 1, 0],
    [1, 1, 0, 1, 0, 4, 4, 0, 4, 0],
  ]);
  expect(unused.filter(Boolean)).toEqual([1]);
});
