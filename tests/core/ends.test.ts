import { afterEach, expect, it, vi } from 'vitest';
import { cellsNear } from '../../src/core/space';
import { road, type Door } from '../../src/zone/city/road';
import { TileNav } from '../../src/ways/nav';
import { crickets, drawers } from '../../src/zone/rooms/things-to-do';

// 24 December 2026: the page stood still for 24 minutes on the way into The New Tower, without an error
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
