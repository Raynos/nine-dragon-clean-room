import { describe, expect, it } from 'vitest';
import { fresh, takesOf } from '../../src/talk/clips';
import { TALKS } from '../../src/talk/book';
import { voicesOf } from '../../src/talk/box';

const PATHS = { '../../story/voices/m1/roof.fit.2.m4a': 'two', '../../story/voices/m1/roof.fit.1.m4a': 'one', '../../story/voices/m1/roof.old.1.m4a': 'old', '../../story/voices/m1/roof.lost.1.m4a': 'lost' };
describe('the voices a talk may play', () => {
  it('has the takes in order, and none whose line has been written anew', () => {
    const now = new Map([['m1/roof.fit', 'It won’t fit.'], ['m1/roof.old', 'New words.'], ['m1/roof.lost', 'Lost.']]);
    expect([...fresh(PATHS, { 'm1/roof.fit': 'It won’t fit.', 'm1/roof.old': 'Old words.' }, now)]).toEqual([['m1/roof.fit', ['one', 'two']]]);
  });
  it('finds voices for the talks that are recorded, and at once when that quest has spoken before', async () => {
    const all = voicesOf(TALKS['m1/both-hands']);
    expect((await Promise.all(all.map(takesOf))).filter((t) => t.length).length).toBeGreaterThan(0);
    expect(takesOf(all[0]!)).toBeInstanceOf(Array);
  });
  it('has nothing, and no fault, for a quest that has no voices', async () => { expect(await takesOf('nobody/talk.line')).toEqual([]); });
  it('has a list for every folder of voices', () => {
    const names = (paths: Record<string, unknown>, at: RegExp): string[] => [...new Set(Object.keys(paths).flatMap((p) => at.exec(p)?.[1] ?? []))].sort();
    expect(names(import.meta.glob('../../src/talk/voices/*.ts'), /voices\/(.+)\.ts$/)).toEqual(names(import.meta.glob('../../story/voices/*/*.m4a', { query: '?url' }), /voices\/([^/]+)\//));
  });
});
