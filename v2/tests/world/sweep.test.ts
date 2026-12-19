// No traps: a sample, at every commit, of what run-sweep.mjs goes through in full.
import { describe, expect, it } from 'vitest';
import { KNOWN } from './known-bad';
import { hooks, landings, SLICE, STATES, streets, trapped, type Found } from './sweep';

const key = (b: string): string => b.split(': ')[0];
/** Nothing is wrong but what the list names, and all that it names still is. */
const only = (list: readonly string[], found: Found): void => {
  expect(found.ran).toBeGreaterThan(0);
  expect(found.bad.filter((b) => !list.includes(key(b))), 'new').toEqual([]);
  const bad = new Set(found.bad.map(key));
  expect(list.filter((k) => !bad.has(k)), 'mended: strike off known-bad.ts').toEqual([]);
};
const some = (n: number, every: number): boolean => n % every === 5 % every;

describe('no traps', () => {
  it('has a way to the square from all ground, in every state of the story', () => {
    for (const s of STATES) only(KNOWN.ground, trapped(s));
  }, 180_000);
  it('keeps who walks a street on it', async () => {
    const slice = new Set<string>(SLICE);
    only(KNOWN.streets, await streets('fallen', (id, n) => KNOWN.streets.includes(id) || some(n, slice.has(id.split('/')[0]) ? 6 : 24)));
  }, 180_000);
  it('lands every hook where it says', async () => {
    only(KNOWN.hooks, await hooks('fallen', 40, 5, undefined, KNOWN.hooks));
  }, 180_000);
  for (const s of ['netsUp', 'fallen'] as const) it(`puts who falls down a Well on ground with a way home: ${s}`, async () => {
    const f = await landings(s, 24, 4);
    expect(f.ran).toBeGreaterThan(20);
    expect(f.bad.filter((b) => !KNOWN.landings.includes(key(b)))).toEqual([]);
  }, 180_000);
});
