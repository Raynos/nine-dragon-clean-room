import { describe, it, expect } from 'vitest';
import { FloorHeap } from '../../src/ground/flat-nav';
// @ts-expect-error Offline tools use plain JavaScript.
import { field, bit } from '../../tools/survey/v3/volume.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { collisionIndex } from '../../tools/survey/v3/collision.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { reverseGraph } from '../../tools/survey/v3/paths.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { measureRoutes, framed, navigator } from '../../tools/survey/v3/campaign.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { travelTime } from '../../tools/survey/v3/rides.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { flags, edgeFlags, transitions } from '../../tools/survey/v3/foot.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { frames } from '../../tools/survey/v3/contact.mjs';

describe('clearance', () => {
  it('does not report the floor as a trap or a lens-only body as a solid', () => {
    const w = field(8, 4), collision = collisionIndex(w);
    const floor = { x: 0, y: 1, z: 0, hx: 3, hy: 1, hz: 3 };
    collision.put(floor, 'road');
    expect(collision.probe([0, 2, 0])).toBeNull();
    collision.put({ ...floor, x: -.2, y: 3, hx: .1 }, 'stall', true);
    expect(collision.probe([0, 2, 0])).toMatchObject({ lens: 'stall', body: null, centre: false });
    collision.put({ ...floor, x: -.25, y: 3, hx: .04 }, 'rail');
    expect(collision.probe([0, 2, 0])).toMatchObject({ lens: 'stall', body: 'rail', centre: false });
    collision.put({ ...floor, x: 0, y: 3, hx: .04 }, 'wall');
    expect(collision.probe([0, 2, 0])).toMatchObject({ body: 'wall', centre: true });
    expect(collision.probe([2, 2, 2])).toBeNull();
  });
});

describe('directed travel', () => {
  const points = [[0, 3, 0], [0, 2, 0], [1, 2, 0], [3, 2, 0], [1, 3, 0]];
  const g = reverseGraph(points, (n: number) => [[1, 4], [2], [3], [2], [3]][n]);
  it('finds the cheaper 3D route and requires a different path home', () => {
    const walk = navigator(g, FloorHeap);
    expect(walk(0, 3).path).toEqual([points[0], points[4], points[3]]);
    expect(walk(3, 0)).toBeNull();
    expect(walk(3, 2)).toEqual({ metres: 2, path: [points[3], points[2]] });
    expect(walk(2, 2)).toEqual({ metres: 0, path: [points[2]] });
    expect(edgeFlags(g, 0) & flags.oneWay).toBeTruthy();
    expect(edgeFlags(g, 0) & flags.stair).toBeTruthy();
    expect(edgeFlags(g, 3) & flags.oneWay).toBeFalsy();
  });
  it('turns local room marks into city points without drawing a line between remote rooms', () => {
    const room = { to: (x: number, y: number, z: number) => ({ x: -z + 1, y: y + 1, z: x }) };
    const a = { at: { x: 0, y: 2, z: 1 } }, b = { at: { x: 0, y: 1, z: -2 } };
    const route = { mission: 1, stops: [...framed('stair', room, { a, b }, 'a b'),
      ...framed('vault', null, { entrance: { x: -3, y: 1, z: -3 } }, 'entrance')] };
    expect(route.stops[0].at).toEqual(points[0]);
    expect(framed('tower', null, { sixth: [2, 3, 4] }, 'sixth')[0].at).toEqual([2, 3, 4]);
    const graph = { ...g, snap: ({ x }: { x: number }) => x === 0 ? 0 : 3 };
    const world = field(8, 4);
    const report = measureRoutes([route], graph, world, { walkSpeed: 2, runSpeed: 6 }, FloorHeap);
    expect(report).toMatchObject({ walks: 1, returns: 0, handoffs: 1, movements: 0 });
    expect(world.bins.some((v: number) => v & bit.travel)).toBe(false);
    expect(world.bins[world.at(-3, 1, -3)] & bit.portal).toBeTruthy();
  });
  it('keeps both sides of a material change and distinguishes a one-way crossing', () => {
    const graph = reverseGraph(points.slice(0, 4), (i: number) => [[1], [0, 2], [3], [2]][i]);
    const levels = new Map([[0, [{ nodes: [0, 1] }]], [1, [{ nodes: [2, 3] }]]]);
    const pairs = transitions(graph, levels, [1, 1, 1, 1], [5, 3, 3, 3]);
    expect(pairs).toMatchObject([{ id: '1/1/3/5', forward: 1, backward: 1 }, { id: '1/2/3/3', forward: 1, backward: 0 }]);
  });
  it('keeps one eye for a turn, both vertical bearings and the requested weather', () => {
    const eye = [79.5, 212.52, -.5], camera = { id: 'sample/1', eye };
    const list = frames(camera, 'rain', [2, 6, 8, 9]);
    expect(list.map((s: any) => s.eye)).toEqual([eye, eye, eye, eye]);
    expect(list.map((s: any) => s.look[0])).toEqual([80.5, 78.5, 79.5, 79.5]);
    expect(list[2].look[1]).toBeGreaterThan(eye[1]);
    expect(list[3].look[1]).toBeLessThan(eye[1]);
    expect(list[0].weather).toBe('rain');
    expect(() => frames(camera, 'night', [10])).toThrow();
  });
  it('charges time to start, stop and wait even on a short ride', () => {
    expect(travelTime(8, 20, 2, 1, .5)).toBeCloseTo(5.5);
    expect(travelTime(100, 10, 2, 4, .5)).toBeCloseTo(19.5);
    expect(() => travelTime(3, 0, 1)).toThrow();
  });
});
