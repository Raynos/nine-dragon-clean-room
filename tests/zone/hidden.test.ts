// Whom nobody waits for before he is put to a spot (dress.ts, early.ts).
import { expect, it } from 'vitest';
import { away, awaited, CARDS, FIRST, hidden, settle } from '../../src/zone/city/district';
import { MARKS } from '../../src/zone/city/marks';

settle(() => false); const card = (id: string) => CARDS.find((c) => c.id === id)!, start = MARKS.start!.at, /** where one stood before he began behind the title: the marks of the walks */ early = MARKS['dragon-gate/start']!.at;
it('where a new player starts he waits for the square alone: of the hall under it and the Well far below nothing is in his first view', () => { for (const at of [start, early]) expect([hidden(card('night-market'), at), hidden(card('dragon-gate'), at)]).toEqual([true, false]); expect(hidden(card('the-well'), early)).toBe(true); /* (from the first place one may see down to it, 34 m off: it comes after him and is not waited for) */ expect(awaited(start).map((c) => c.id)).toEqual(['dragon-gate']); });
it('a few steps off that spot he waits for them as before: there he may look straight at them', () => { const beside = { ...early, x: early.x + 6 }; expect([hidden(card('night-market'), beside), hidden(card('the-well'), beside)]).toEqual([false, false]); });
it('ten metres further into the square the hall is not waited for', () => { expect(hidden(card('night-market'), { ...early, z: early.z + 10 })).toBe(true); });
it('in the hall itself it is waited for, and the square over it too', () => {
  const hall = MARKS['night-market/stop']!.at; expect(hidden(card('night-market'), hall)).toBe(false); expect(hidden(card('dragon-gate'), hall)).toBe(false);
});
it('whose looks begin at once: the district he stands in first, then the others he waits for, each once, and the same that dress.ts waits for', () => {
  const beside = { ...early, x: early.x + 6 }, all = awaited(beside), own = all[0]!; expect(own.id).toBe('dragon-gate'); expect(all.map((c) => c.id)).toEqual(expect.arrayContaining(['night-market', 'the-well'])); expect(new Set(all).size).toBe(all.length);
  expect(all.slice(1).map((c) => c.id).sort()).toEqual(CARDS.filter((c) => c.open && c !== own && away(beside, c.box) < FIRST && !hidden(c, beside)).map((c) => c.id).sort());
});
