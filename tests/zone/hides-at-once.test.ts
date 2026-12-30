// What a district stands over goes out of the city in one picture, however many it took to make it ready (src/zone/city/stream.ts `hiding`)
import { expect, it, vi } from 'vitest';
import * as space from '../../src/core/space';
import { CityGround } from '../../src/zone/city/stream';
import type { Card } from '../../src/zone/city/district';

const box = (x: number): { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } } => ({ min: { x, y: 1, z: 1 }, max: { x: x + 160, y: 9, z: 9 } });
const ground = (): { g: CityGround; log: string[] } => {
  const log: string[] = [], ready = new Set<string>(), g = Object.create(CityGround.prototype) as CityGround;
  Object.assign(g, { turns: 0, hidden: new Map(), clear: new Map(), changed: new Map(), madeAt: new Map(), phys: { absent: () => false }, far: { again() { /* */ } }, cells: { ids: Array.from({ length: 1000 }, (_, i) => `${Math.floor(i / 100)},${Math.floor(i / 10) % 10},${i % 10}`), make: (id: string) => ({ id }), holding: () => [] },
    drawing: { has: () => true, readies: (id: string, by: string) => { log.push('ready'); ready.add(`${by} ${id}`); }, shows: (id: string, by: string) => { const is = ready.delete(`${by} ${id}`); if (is) log.push('shown'); return is; }, again: () => { log.push('again'); }, unreadies: (by: string) => { for (const n of ready) if (n.startsWith(by)) { ready.delete(n); log.push('dropped'); } } } });
  return { g, log };
};
const card = (id: string, x: number): Card => ({ id, covers: [box(x)] } as unknown as Card);

it('checks a cell once against many houses, leaving both neighbours that only touch the boundary alone', () => {
  const { g, log } = ground();
  Object.assign(g.cells, { ids: ['3,0,4', '4,0,4', '5,0,4'] });
  const covers = Array.from({ length: 128 }, (_, i) => ({
    min: { x: i / 2, y: 1, z: 1 }, max: { x: (i + 1) / 2, y: 2, z: 2 },
  }));
  const centres = vi.spyOn(space, 'cellMid');
  try {
    g.hides({ ...card('houses', 0), covers }, true);
    expect(log).toEqual(['ready', 'shown']);
    // Three cells for the change, then the one cell whose pieces are remade.
    expect(centres.mock.calls.length).toBeLessThanOrEqual(4);
  } finally { centres.mockRestore(); }
});

it('makes all ready, shows nothing of it until it is asked to, and then all of it', () => {
  const { g, log } = ground(), work = g.hiding(card('a', 1), true); let is = work.next(); while (!is.done) is = work.next(); const many = log.length; expect(many).toBeGreaterThan(1); expect(new Set(log)).toEqual(new Set(['ready']));
  (is.value as () => void)(); expect(log.slice(many)).toEqual(Array.from({ length: many }, () => 'shown'));
});
it('makes a cell anew in which something else has changed meanwhile, and leaves nothing unseen behind', () => {
  const { g, log } = ground(), work = g.hiding(card('a', 1), true); let is = work.next(); while (!is.done) is = work.next(); g.hides(card('b', 1), true); const from = log.length; (is.value as () => void)(); const rest = log.slice(from);
  expect(rest).toContain('again'); expect(rest.filter((x) => x === 'again').length).toBe(rest.filter((x) => x === 'dropped').length); expect(rest).not.toContain('shown');
});
