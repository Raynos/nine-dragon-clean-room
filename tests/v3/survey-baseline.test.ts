import { describe, expect, it } from 'vitest';
import { CARDS } from '../../src/zone/city/district';
import { groundOf } from '../../src/zone/city/territory';
import { TERRITORY } from '../../src/districts/ground';
import { FloorHeap } from '../../src/ground/flat-nav';
// @ts-expect-error Build tools are plain JavaScript.
import { cellId, indexOf, metreOf, complete, territory, owners } from '../../tools/survey/v3/space.mjs';
// @ts-expect-error Build tools are plain JavaScript.
import { reverseGraph, reach, distances, verify, trace, splitFloors } from '../../tools/survey/v3/paths.mjs';

const air = { each: 20, zero: [-250, 0, -250], cubes: [] };
const city = { cards: CARDS, banks: TERRITORY, groundOf };
describe('data actually left out of the old survey', () => {
  it('includes air, uses the two coordinate conventions and never inherits a pass', () => {
    const cells = complete(air, { air: 15_625 }, city);
    expect(cells).toHaveLength(15_625);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (cellId(i) !== c.id || indexOf(...c.mid) !== i) throw new Error(c.id);
      if (c.ground !== groundOf({ x: c.mid[0], y: c.mid[1], z: c.mid[2] })) throw new Error(c.id);
    }
    const hall = cells[indexOf(40, 10, 0)];
    expect(hall).toMatchObject({ id: 'x14-y00-z12', surveyGround: 'first-station', ground: null });
    const quay = cells[indexOf(100, 70, -20)];
    expect(quay).toMatchObject({ id: 'x17-y03-z11', surveyGround: 'riverside', ground: null });
    expect(territory(TERRITORY, [99.999, 70, -20])).toBe('riverside');
    expect(cells.filter((c: any) => c.ground !== c.surveyGround)).toHaveLength(517);
    expect(cells.some((c: any) => c.passed)).toBe(false);
  });
  it('does not fold a point on z=250 into the row at z=-250 one metre higher', () => {
    expect(metreOf(-250, 0, -250)).toBe(0);
    expect(metreOf(249.9, 499.9, 249.9)).toBe(124_999_999);
    expect(metreOf(-240, 0, 250)).toBe(-1);
    expect(indexOf(250, 0, -250)).toBe(-1);
    expect(indexOf(0, 500, 0)).toBe(-1);
    expect(indexOf(0, -0.00001, 0)).toBe(-1);
    expect(indexOf(0, NaN, 0)).toBe(-1);
  });
  it('keeps both ends of the unclaimed crossing and every trade on a thin floor', () => {
    const c = { id: 'x16-y10-z12', at: [16, 10, 12], mid: [80, 210, 0], ground: null, stands: [80.5, 211, -2], floor: 0, state: 'half', passed: true, lack: ['pictures'], lanes: { surfaces: 0.2, things: 0.01 } };
    const rows = complete({ ...air, cubes: [c] }, { air: 15_624, half: 1 }, city);
    const pilot = rows[indexOf(...c.stands)];
    expect(pilot.passed).toBe(false);
    expect(owners(pilot, city).districts).toEqual(['the-well', 'red-door']);
    expect(owners(pilot, city).trades).toEqual(expect.arrayContaining(['surfaces', 'things']));
    expect(pilot.flags).toContain('thin');
    expect(rows.some((row: any) => !owners(row, city).districts.length)).toBe(false);
    expect(() => complete({ ...air, cubes: [c, c] }, {}, city)).toThrow(/duplicate/);
    expect(() => complete(air, { air: 15_624, half: 1 }, city)).toThrow(/count/);
  });
});

describe('directed streets', () => {
  // 0 can walk down to 1 but never back up. 4 is over 1 on a disconnected shelf. 5 is behind a wall.
  const points = [[0, 5, 0], [0, 4, 0], [3, 4, 0], [3, 4, 4], [0, 8, 0], [1, 4, 1]];
  const graph = reverseGraph(points, (i: number) => [[1, 2], [2], [1, 3], [2], [], [1]][i]);
  it('takes minimum 3D travel length in the correct direction and leaves islands open', () => {
    const reached = reach(graph, [0, 4]);
    expect([...reached]).toEqual([1, 1, 1, 1, 1, 0]);
    const roads = distances(graph, [0, 3, 5], reached, FloorHeap, 2);
    verify(graph, roads, reached);
    expect(trace(graph, roads, 0, 1).points).toEqual([points[0], points[2], points[3]]);
    expect(trace(graph, roads, 0, 1).metres).toBeCloseTo(Math.sqrt(10) + 4);
    expect(trace(graph, roads, 2, 0).target).toBe(1);
    expect(trace(graph, roads, 2, 1)).toBeNull();
    expect(trace(graph, roads, 4, 0)).toBeNull();
    expect(trace(graph, roads, 5, 0)).toBeNull();
    roads.cost[1] += 3;
    expect(() => verify(graph, roads, reached)).toThrow();
  });
  it('starts a second inspection where there is no in-cell path between overlapping floors', () => {
    const floors = splitFloors(graph, reach(graph, [0, 4]));
    const c = floors.get(indexOf(...points[0]));
    expect(c.map((row: any) => row.nodes.length).sort()).toEqual([1, 4]);
  });
  it('finds two different streets, even with a dozen nearer marks in the same street', () => {
    const nodes = Array.from({ length: 15 }, (_, i) => [i, 1, 0]);
    const queue = reverseGraph(nodes, (i: number) => i === 14 ? [] : [i + 1]);
    const visited = reach(queue, [0]);
    const goals = nodes.map((_, i) => ({ node: i, group: i < 14 ? 'one' : 'two' }));
    const result = distances(queue, goals, visited, FloorHeap, 2);
    verify(queue, result, visited);
    expect(trace(queue, result, 1, 1)).toMatchObject({ metres: 13, target: 14 });
  });
});
