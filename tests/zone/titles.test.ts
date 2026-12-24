// What a contract is called, and how strong its gang is, said once and the same everywhere. ("The stair is free" stood on two boards; and Cloud Gardens promised "Gangs matched to your level"
// while the tea terraces in it kept theirs: at level 1 he stood there with 10 of 100 after one blow.)
import { expect, it } from 'vitest';
import { SHEETS } from '../../src/mmo/hud/city-map';
import { CARDS } from '../../src/zone/city/district';

const zones = Object.entries(import.meta.glob<string>('../../src/districts/*/zone.ts', { eager: true, query: '?raw', import: 'default' })).map(([path, text]) => ({ id: path.split('/').at(-2)!, text }));
it('no two contracts have one title', () => {
  const by = new Map<string, Set<string>>(), sees = (id: string, name: string): void => { by.set(name, (by.get(name) ?? new Set()).add(id)); };
  for (const { text } of zones) { for (const [, id, a, b] of text.matchAll(/\{ id: '([\w.-]+)', name: (?:'([^']+)'|"([^"]+)"), text/g)) sees(id!, a ?? b!); for (const [, id, a, b] of text.matchAll(/workOf\('([\w.-]+)', (?:'([^']+)'|"([^"]+)")/g)) sees(id!, a ?? b!);
    for (const [, id, a, b] of text.matchAll(/'([\w.-]+)': \(id\) => (?:\(\{ id, name: |workOf\(id, )(?:'([^']+)'|"([^"]+)")/g)) sees(id!, a ?? b!); }
  expect(by.size).toBeGreaterThan(200); expect([...by].filter(([, ids]) => ids.size > 1).map(([name, ids]) => `${name}: ${[...ids].join(', ')}`)).toEqual([]);
});
it('a part of a district has the same rule for its gangs as the map says of the whole; only behind a closed door may they keep their levels', () => {
  const wrong = zones.filter(({ id, text }) => { const whole = CARDS.find((c) => c.id === id)?.partOf; return whole && SHEETS[whole] && /\bfixed: true/.test(text) && !/\bclosed: true/.test(text) && !SHEETS[whole].fixed; });
  expect(wrong.map((z) => z.id)).toEqual([]);
  // (and the other way round: the west end of Goodnight Bridge said "Far above your level" in red, and its thieves were of level 1)
  const soft = zones.filter(({ id, text }) => { const whole = CARDS.find((c) => c.id === id)?.partOf; return whole && SHEETS[whole]?.fixed && /\bcamps: \[\s*[{.]/.test(text) && !/\bfixed: true/.test(text); });
  expect(soft.map((z) => z.id)).toEqual([]);
});
