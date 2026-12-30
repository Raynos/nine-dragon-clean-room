// The next district's files are fetched while he is still well away (src/zone/city/files-ahead.ts).
import { existsSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import list from '../../src/zone/city/ahead.json';
import { EVERY } from '../../src/zone/city/district';
import { EARLY, FilesAhead, filesOf } from '../../src/zone/city/files-ahead';
import { BESIDE } from '../../src/zone/city/held-back';

const FILES = list as Readonly<Record<string, readonly string[]>>, turn = (): Promise<void> => new Promise((r) => { setTimeout(r); });
test('bare platforms keep the West Market atlas and geometry off the prefetch queue', () => {
  for (const id of ['lantern-hoist', 'casting-floor', 'last-roof']) {
    expect((FILES[id] ?? []).filter((f) => f.startsWith('west-market.')), id).toEqual([]);
  }
  expect(FILES['bird-market']).toContain('west-market.ktx2');
});
test('every file it names is there, for a district that is', () => {
  const ids = EVERY.map((c) => c.id); expect(Object.keys(FILES).length).toBeGreaterThan(20); expect(FILES['night-market']?.length).toBeGreaterThan(0);
  for (const [id, files] of Object.entries(FILES)) { expect(ids).toContain(id); for (const f of files) expect(existsSync(`src/look/catalogue/${f}`), `${id}: ${f}`).toBe(true); expect(files.reduce((n, f) => n + statSync(`src/look/catalogue/${f}`).size, 0), id).toBeLessThan(16e6); /* (as they lie here: a phone takes the smaller half of a picture's file) */ expect(filesOf(id)).toHaveLength(files.length); }
});
test('one file at a time, the nearest district first, each once, and none of what is in or far off', async () => {
  const got: string[] = [], done: (() => void)[] = [], a = new FilesAhead((url) => { got.push(url); return new Promise((r) => { done.push(r); }); });
  const [one, two, far] = Object.keys(FILES).filter((id) => FILES[id]!.length > 1 && FILES[id]!.every((f) => !FILES['night-market']!.includes(f))), near = [{ id: two!, d: 50, t: 0, in: false }, { id: 'night-market', d: 40, t: 0, in: false }, { id: one!, d: 0, t: 0, in: true }, { id: far!, d: EARLY + 1, t: 0, in: false }];
  a.tick(near); a.tick(near); expect(got).toHaveLength(1);
  for (let i = 0; i < 60; i++) { done.shift()?.(); await turn(); a.tick(near); }
  const want = [...new Set([...filesOf('night-market'), ...filesOf(two!)])]; expect(got).toEqual(want);
});
test('a file that did not come holds nobody up', async () => {
  let n = 0; const a = new FilesAhead(() => { n++; return Promise.reject(new Error('no line')); }), near = [{ id: 'night-market', d: 40, t: 0, in: false }];
  for (let i = 0; i < 40; i++) { a.tick(near); await turn(); } expect(n).toBe(filesOf('night-market').length);
});
test('they are asked for well before the district is', () => { expect(EARLY).toBeGreaterThan(2 * BESIDE); });
