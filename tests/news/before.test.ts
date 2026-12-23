// What the street says before a mission that does not begin in a street (src/news/before.ts): the open city's people say it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { turnOf } from '../../src/news/before';
import type { LinesData } from '../../src/talk/lines';
import { before } from '../../story/news.json';

const ALL = Array.from({ length: 20 }, (_, i) => `m${i + 1}`), upTo = (n: number) => (id: string): boolean => Number(id.slice(1)) <= n;
it('from when the one before is done until it is done itself, and not before it can be played', () => {
  expect(turnOf(upTo(15), ALL)).toBe('m16/street-before'); expect(turnOf(upTo(16), ALL)).toBe('m17/street-before'); expect(turnOf(upTo(17), ALL), 'the next begins in a street').toBeNull();
  expect(turnOf(upTo(0), ALL)).toBeNull(); expect(turnOf(upTo(20), ALL)).toBeNull(); expect(turnOf(upTo(16), ALL.slice(0, 7)), 'nobody can play it yet').toBeNull();
});
it('every mission has its street heard: in its own beats or in the city, never in both', () => {
  const ROOT = resolve(import.meta.dirname, '../..'), code = new Map<string, string>(), reads = (dir: string): void => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) reads(p); else if (f.endsWith('.ts')) code.set(p, readFileSync(p, 'utf8')); } };
  reads(join(ROOT, 'src/one')); reads(join(ROOT, 'pages/one'));
  const own = [...code].filter(([, s]) => /streets: \{[^}]*'street-before'/.test(s)).map(([p]) => /\/(m\d+)(?=[-./])[^/]*(?:\/[^/]*)?$/.exec(p)![1]), books = import.meta.glob<LinesData>('../../story/lines/m*.json', { eager: true, import: 'default' });
  /* (one that plays in the city as a story does: the runner of the stories has its street, src/zone/stories/run.ts. A shut one nobody hears yet: until it opens its own level has the street, and has to go then) */ const inside = [...code].filter(([p, s]) => p.includes('/stories/city/') && !/\buntried: true\b/.test(s)).flatMap(([, s]) => /\bID = '(m\d+)'/.exec(s)?.[1] ?? []);
  expect([...own, ...inside, ...Object.keys(before)].sort()).toEqual(Object.values(books).filter((b) => b.scenes.some((s) => s.id === 'street-before')).map((b) => b.quest).sort());
});
