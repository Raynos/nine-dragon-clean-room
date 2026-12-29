import { expect, test } from 'vitest';
import { FloorHeap } from '../../src/ground/flat-nav';
// @ts-expect-error Offline survey tools are JavaScript.
import { closest } from '../../tools/survey/v3/approaches.mjs';
// @ts-expect-error Offline survey tools are JavaScript.
import { reverseGraph } from '../../tools/survey/v3/paths.mjs';
// @ts-expect-error Offline survey tools are JavaScript.
import { leads } from '../../tools/survey/v3/map.mjs';

test('prefer two real returns over a closer one-way step or a shorter trip outside the cube', () => {
  const p = [[0, 1, 0], [.5, 1, 0], [0, 1, .1], [1, 1, 0], [1.5, 1, 0], [250, 1, 0], [1, 1, .1], [0, 5, 0]];
  const adj = [[1, 2, 5], [0, 3], [], [1, 4], [3], [0, 6], [5], []];
  const g = { ...reverseGraph(p, (i: number) => adj[i]), snap: (at: { y: number }) => at.y === 1 ? 0 : 7 };
  const b = { territory: ([x, , z]: number[]) => z ? 'near' : x! >= 1.5 ? 'far' : x ? 'road' : '' };
  const find = closest(g, b, ['', 'near', 'road', 'far'], FloorHeap);
  expect(find(p[0])).toEqual([
    { owner: 'road', via: [], distance: .5, path: p.slice(0, 2) },
    { owner: 'far', via: ['road'], distance: 1.5, path: [p[0], p[1], p[3], p[4]] },
  ]);
  expect(find(p[7])).toEqual([null, null]);
});

test('stage the largest actual gap per territory and space independent exterior cameras apart in 3D', () => {
  const sample = (i: number, bank: number, n: number, y: number) => [i, bank, 500, n, 0, 0, y, y, 0, y, 5];
  const levels = [sample(1, 1, 20, 0), sample(2, 1, 30, 5), sample(3, 0, 10, 12), sample(4, 0, 9, 14), sample(5, 0, 7, 120)];
  const picks = leads({ levels, owners: ['', 'bay'] });
  expect(picks.map((r: number[]) => r[2])).toEqual([2, 3, 5]);
  expect(picks[0][1].slice(0, 3)).toEqual([0, 5.05, 5]);
});
