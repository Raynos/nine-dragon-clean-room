import { expect, it } from 'vitest';
import wire, { HANDLES, partner } from '../../src/zone/parts/wire';
import { causes, incidents } from '../../src/zone/public/sites';
import { SaveShelf } from './saves/shelf';

it('each incident has exactly its own local hand', () => {
  expect(new Set(HANDLES).size).toBe(12);
  expect(Object.keys(partner).sort()).toEqual([...causes].sort());
  for (const id of causes) {
    expect(partner[id]).toBe(incidents[id].handle);
    expect(HANDLES).toContain(partner[id]);
  }
});

it('a fresh or old save has no invitations or inferred refusals', () => {
  for (const file of [new SaveShelf(), new SaveShelf('new-player'), new SaveShelf('old-stair')]) {
    const visit = file.visit();
    expect(visit.file.mine.get(wire)).toEqual({ v: 1, on: false, quiet: false, met: {} });
  }
});

it('climbers on one clock remember different meetings and at most one request across reloads', () => {
  const file = new SaveShelf('new-player'), first = file.visit(), a = first.file.mine.get(wire);
  a.on = true; a.quiet = true;
  a.met['tin-cup'] = { meetings: 2, at: 88, result: 'late', apart: true };
  a.met['paper-bird'] = { meetings: 3, at: 23, result: 'together', best: 7.25 };
  a.end = { kind: 'round', id: 'offcut', place: 'foundry', step: 1, elapsed: 23 };
  expect(first.keep()).toBe('kept');
  const reopened = file.copy(), next = reopened.visit(), b = next.file.mine.get(wire);
  expect(b).toEqual(a);
  expect(file.visit('2').file.mine.get(wire)).toEqual(wire.fresh());
  b.end = { kind: 'public', id: 'long-step', cause: 'on-the-cart', occurrence: 4 };
  expect(next.keep()).toBe('kept');
  expect(reopened.visit().file.mine.get(wire)).toEqual(b);
  expect(file.visit().file.mine.get(wire)).toEqual(a);
});

it('rejects forged partners, impossible memories, extra permissions and stale positions', () => {
  const valid = { kind: 'public', cause: 'on-the-cart', id: 'long-step', occurrence: 1 };
  for (const bad of [{ cause: 'toString' }, { cause: 'blackout' }, { id: 'hem' }, { occurrence: NaN }, { occurrence: -1 }]) {
    expect(wire.read({ v: 1, end: { ...valid, ...bad } }).end).toBeUndefined();
  }
  const file = wire.read({ v: 1, on: 'yes', quiet: 1, met: { nobody: {}, wax: { at: 11, meetings: 9 } },
    end: { ...valid, arrival: true, at: { x: 10, y: 0, z: 20 } } });
  expect(file).toEqual({ ...wire.fresh(), end: valid });
  expect(wire.read({ v: 3, on: true })).toEqual(wire.fresh());
});
