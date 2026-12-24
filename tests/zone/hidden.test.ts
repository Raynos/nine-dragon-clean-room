// Whom nobody waits for before he is put to a spot (dress.ts, early.ts).
import { expect, it } from 'vitest';
import { away, awaited, CARDS, FIRST, hidden, settle } from '../../src/zone/city/district';
import { MARKS } from '../../src/zone/city/marks';

settle(() => false); const card = (id: string) => CARDS.find((c) => c.id === id)!, start = MARKS.start!.at;
it('where a new player starts he waits for the square, for the Well far under him, and for the hall under the square too: he stands 2.9 m short of where its card calls it unseen', () => { expect([hidden(card('night-market'), start), hidden(card('the-well'), start), hidden(card('dragon-gate'), start)]).toEqual([false, false, false]); });
it('ten metres further into the square the hall is not waited for', () => { expect(hidden(card('night-market'), { ...start, z: start.z + 10 })).toBe(true); });
it('in the hall itself it is waited for, and the square over it too', () => {
  const hall = MARKS['night-market/stop']!.at; expect(hidden(card('night-market'), hall)).toBe(false); expect(hidden(card('dragon-gate'), hall)).toBe(false);
});
it('whose looks begin at once: the district he stands in first, then the others he waits for, each once, and the same that dress.ts waits for', () => {
  const all = awaited(start), own = all[0]!; expect(own.id).toBe('dragon-gate'); expect(all.map((c) => c.id)).toEqual(expect.arrayContaining(['night-market', 'the-well'])); expect(new Set(all).size).toBe(all.length);
  expect(all.slice(1).map((c) => c.id).sort()).toEqual(CARDS.filter((c) => c.open && c !== own && away(start, c.box) < FIRST && !hidden(c, start)).map((c) => c.id).sort());
});
