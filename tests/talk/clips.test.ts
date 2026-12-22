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
  it('finds voices for the talks that are recorded', () => {
    expect(voicesOf(TALKS['m1/both-hands']).filter((v) => takesOf(v).length).length).toBeGreaterThan(0);
  });
});
