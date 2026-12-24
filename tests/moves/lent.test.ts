// A move lent for one beat lies on top of what he knows, goes again, and is no reason for the school to stay away.
import { expect, it } from 'vitest';
import type { Fight } from '../../src/combat/fight';
import { lends, sets } from '../../src/moves/lent';
import { Moves } from '../../src/moves/moves';
import { ring } from '../combat/ring';

const knows = (f: Fight, id: string): boolean => (f.moves as Moves | null)?.knows.does(id) ?? false;
it('is lent beside what he knows, and taken back', async () => {
  const { fight } = await ring({ level: 3 }), school = new Moves(fight, { does: (id) => id === 'drop' }); expect(sets(fight, () => school)).toBe(true); const back = lends(fight, 'stop');
  expect([knows(fight, 'stop'), knows(fight, 'drop'), knows(fight, 'wrap')]).toEqual([true, true, false]); back(); expect(fight.moves).toBe(school); expect(knows(fight, 'stop')).toBe(false);
});
it('nothing is laid on top of what he can do by himself', async () => { const { fight } = await ring({ level: 3 }), own = new Moves(fight, { does: () => true }); fight.moves = own; const back = lends(fight, 'stop'); expect(fight.moves).toBe(own); back(); expect(fight.moves).toBe(own); });
it('the school comes in under it, when the page opened in the middle of a beat', async () => {
  const { fight } = await ring({ level: 3 }), back = lends(fight, 'stop'), school = new Moves(fight, { does: (id) => id === 'drop' }); expect(sets(fight, () => school)).toBe(true); expect([knows(fight, 'stop'), knows(fight, 'drop')]).toEqual([true, true]);
  expect(sets(fight, () => new Moves(fight, { does: () => false }))).toBe(false); back(); expect(fight.moves).toBe(school);
});
it('nobody sets his moves only where none are set: in the city that does nothing', () => {
  const all = import.meta.glob<string>(['../../src/**/*.ts', '../../pages/**/*.ts'], { query: '?raw', import: 'default', eager: true }); expect(Object.keys(all).length).toBeGreaterThan(100);
  expect(Object.entries(all).filter(([, s]) => /fight\.moves\s*(\?\?|\|\|)=/.test(s)).map(([p]) => p)).toEqual([]);
});
