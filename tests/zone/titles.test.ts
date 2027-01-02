// What a contract is called, said once. ("The stair is free" stood on two boards.)
import { expect, it } from 'vitest';

const zones = Object.entries(import.meta.glob<string>('../../src/districts/*/zone.ts', { eager: true, query: '?raw', import: 'default' })).map(([path, text]) => ({ id: path.split('/').at(-2)!, text }));
it('no two contracts have one title', () => {
  const by = new Map<string, Set<string>>(), sees = (id: string, name: string): void => { by.set(name, (by.get(name) ?? new Set()).add(id)); };
  for (const { text } of zones) { for (const [, id, a, b] of text.matchAll(/\{ id: '([\w.-]+)', name: (?:'([^']+)'|"([^"]+)"), text/g)) sees(id!, a ?? b!); for (const [, id, a, b] of text.matchAll(/workOf\('([\w.-]+)', (?:'([^']+)'|"([^"]+)")/g)) sees(id!, a ?? b!);
    for (const [, id, a, b] of text.matchAll(/'([\w.-]+)': \(id\) => (?:\(\{ id, name: |workOf\(id, )(?:'([^']+)'|"([^"]+)")/g)) sees(id!, a ?? b!); }
  expect(by.size).toBeGreaterThan(200); expect([...by].filter(([, ids]) => ids.size > 1).map(([name, ids]) => `${name}: ${[...ids].join(', ')}`)).toEqual([]);
});
