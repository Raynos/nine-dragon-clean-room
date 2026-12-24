import { afterEach, expect, it, vi } from 'vitest';
import { GridNav } from '../../src/foes/nav';
import { cellsNear } from '../../src/core/space';
import { road, type Door } from '../../src/zone/city/road';
import { TileNav } from '../../src/ways/nav';
import { crickets, drawers } from '../../src/zone/rooms/things-to-do';

// whoever is given nonsense says so and goes on: a loop without an end is a dead page
const said = vi.spyOn(console, 'error').mockImplementation(() => {});
afterEach(() => { said.mockClear(); });

it('asks for the floor at infinity and gets an answer', () => {
  const nav = new TileNav(), far = { x: Infinity, y: 250, z: 0 }, here = { x: 0, y: 250, z: 0 };
  expect(nav.nearest(far)).toBeNull(); expect(nav.lineClear(here, far)).toBe(false); expect(nav.path(here, far)).toBeNull(); expect(said).toHaveBeenCalled();
  expect(cellsNear(Infinity, 250, 0, 5).length).toBeLessThan(100);
});

it('finds no road where the gates lead back for less than nothing, but comes to an end', () => {
  const card = (id: string, x: number) => ({ id, open: true, box: { min: { x: x - 5, y: 0, z: -5 }, max: { x: x + 5, y: 10, z: 5 } } }), at = { x: 5, y: 0, z: 0 };
  const cards = [card('a', 0), card('b', 10), card('c', 100)] as unknown as Parameters<typeof road>[2];
  const gates = new Map<string, Door[]>([['a', [{ at, to: 'b', after: -1000, before: -1000 }]], ['b', [{ at: { ...at, y: 9 }, to: 'a', after: -1000, before: -1000 }]]]);
  expect(road({ x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 }, cards, gates, 'a')).toBeNull();
});

it('lays out a thing to do even with dice that always fall the same', () => {
  for (const one of [drawers, crickets]) expect(one.begins(() => 0.5).done).toBe(false);
  expect(said).toHaveBeenCalledTimes(2);
});

it('gives up within a second or two on a room whose steps cost no number at all', () => {
  const N = 200, n = N * N, nav = Object.create(GridNav.prototype) as GridNav, pos = Array.from({ length: n }, (_, i) => ({ x: (i % N) * 0.5, y: 0, z: Math.floor(i / N) * 0.5 }));
  const links = pos.map((_, i) => [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1].map((d) => i + d).filter((q) => q >= 0 && q < n - 1).map((to) => ({ to, cost: NaN, drop: false })));
  Object.assign(nav, { nx: N, nz: N, box: { min: pos[0], max: { x: 100, y: 1, z: 100 } }, cols: pos.map((_, i) => [i]), pos, links, piece: pos.map(() => 0), gets: [new Set([0])], g: new Float64Array(n), seen: new Uint32Array(n), from: new Int32Array(n), byDrop: new Uint8Array(n), run: 0 });
  expect(nav.path({ x: 1, y: 0, z: 1 }, pos[n - 1]!)).toBeNull(); expect(said).toHaveBeenCalledTimes(1);
});
