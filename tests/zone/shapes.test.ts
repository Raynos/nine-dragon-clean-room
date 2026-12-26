// A district's shapes are the same whether a worker drew them or the page: for each district that is split (src/districts/<id>/shapes.ts).
import type * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { CARDS, laters, settle, settledBy } from '../../src/zone/city/district';
import { TILE, apart, asThere, buffers, cut, pack, smalls, unpack, type Shapes } from '../../src/zone/city/shapes';

const all = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes', eager: true });
test('there is one to look at', () => { expect(Object.keys(all).length).toBeGreaterThan(0); });
for (const [path, shapes] of Object.entries(all)) test(`${path.split('/').at(-2)}: what comes out of the worker is what the page would draw`, () => {
  const a = shapes({ phone: false }), sent = pack(shapes({ phone: false })), b = unpack(structuredClone(sent, { transfer: buffers(sent) })), json = (x: unknown): string => JSON.stringify(x);
  expect(json(b.lamps)).toBe(json(a.lamps)); expect(json(b.solids)).toBe(json(a.solids)); expect(json(b.ground)).toBe(json(a.ground)); expect(json(b.look.lens)).toBe(json(a.look.lens));
  expect(b.prints.map((p) => [p.name, ...p.at.elements])).toEqual(a.prints.map((p) => [p.name, ...p.at.elements]));
  const of = (l: typeof a.look): [string, { build(): THREE.BufferGeometry; triangles: number }, number][] => [...Object.entries(l.shapes).map(([k, s]) => [k, s, TILE.walls] as [string, typeof s, number]), ...(['green', 'cloth', 'awnings', 'sails', 'goods', 'near', 'rock', 'wet'] as const).flatMap((k) => (l[k] ? [[k, l[k], TILE.rest] as [string, NonNullable<typeof l[typeof k]>, number]] : [])).map(([k, q, size]) => [k, q, k === 'sails' ? TILE.whole : size] as [string, typeof q, number])];
  // (what is large among the open rooms' small goods goes over to the walls: every triangle of both is still there)
  const moved = apart(a.look); if (moved) { const many = (g: THREE.BufferGeometry): number => g.index!.count / 3, first = a.look.shapes[moved.name]!, near = a.look.near!; expect(many(moved.walls) + many(moved.small)).toBe(first.triangles + near.triangles); expect(many(moved.walls)).toBeGreaterThan(first.triangles); const as = (s: typeof first, g: THREE.BufferGeometry): typeof first => ({ build: () => g, triangles: many(g), panes: s.panes, boards: s.boards, bills: s.bills }) as unknown as typeof first; a.look.shapes[moved.name] = as(first, moved.walls); a.look.near = as(near, moved.small); }
  const one = of(a.look), two = of(b.look); expect(two.map(([k, s]) => [k, s.triangles])).toEqual(one.map(([k, s]) => [k, s.triangles]));
  for (const [i, [k, s, size]] of one.entries()) {
    if (!s.triangles) continue; const p = k === 'near' ? smalls(s.build(), a.floors) : cut(s, size), q = cut(two[i]![1], size); expect(q.length, k).toBe(p.length);
    for (const [j, g] of p.entries()) for (const name of [...Object.keys(g.attributes), 'index']) { const at = (x: THREE.BufferGeometry): THREE.BufferAttribute => (name === 'index' ? x.index! : x.attributes[name]) as THREE.BufferAttribute, m = at(g), n = at(q[j]!); if (m.itemSize !== n.itemSize || m.normalized !== n.normalized || !Buffer.from(m.array.buffer, m.array.byteOffset, m.array.byteLength).equals(Buffer.from(n.array.buffer, n.array.byteOffset, n.array.byteLength))) throw new Error(`${k}, tile ${j}: ${name} differs`); }
  }
  // (great sails, one mesh without a shadow, are for the canvas over these places alone: an awning keeps its own)
  if (a.look.sails) { expect(['drowned-market', 'the-well', 'the-well-west']).toContain(path.split('/').at(-2)); expect(cut(a.look.sails, TILE.whole).length).toBe(1); }
  for (const [k, s] of Object.entries(a.look.shapes)) for (const w of ['panes', 'boards', 'bills'] as const) expect(json(b.look.shapes[k]![w]), `${k} ${w}`).toBe(json(s[w]));
}, 60_000);
test('the worker has the same cards as the page, whatever he has finished', () => {
  const state = (): string => JSON.stringify(CARDS.map((c) => [c.id, !!c.open, c.walk, Object.keys(c.spots)])), all = [...new Set(CARDS.flatMap((c) => laters(c).map((l) => l.mission)))];
  try { for (const done of [[], all]) { settle((m) => done.includes(m)); const page = state(), sent = settledBy(); expect([...sent]).toEqual([...done].sort()); settle(() => done.length === 0); asThere({ done: sent, fence: true }); expect(state()).toBe(page); } } finally { settle(() => false); }
});
