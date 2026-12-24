// What is always fetched together lies in one file (tools/join-code.ts).
import { expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JOINED, joinedCode, needs } from '../../tools/join-code';

const ROOT = resolve(import.meta.dirname, '../..').replaceAll('\\', '/'), at = (f: string): string => `${ROOT}/${f}`;
/** a small game: who imports whom */
const graph: Record<string, string[]> = {
  [at('pages/one/page.ts')]: ['hero', 'round-a'], hero: ['shared'], 'round-a': ['round-b'], 'round-b': ['round-a'], shared: [],
  [at('src/zone/city/early.ts')]: ['shared', 'cells'], [at('src/zone/city/open.ts')]: ['cells', 'hero'], cells: [],
  [at('src/zone/open/hooks.ts')]: ['cells', 'ropes'], ropes: ['shared'], mission: ['ropes', 'own'], own: [],
}, info = (id: string) => (graph[id] ? { importedIds: graph[id]! } : null);

it('finds everything a file needs, once, also where two import each other', () => { expect([...needs([at('pages/one/page.ts')], info)].sort()).toEqual([at('pages/one/page.ts'), 'hero', 'round-a', 'round-b', 'shared'].sort()); });
it('each file goes to the first that needs it, and what only a mission needs to none', () => {
  const groups = joinedCode(ROOT), of = (id: string) => groups.map((g) => g.name(id, { getModuleInfo: info })).filter((n) => n !== null);
  expect(['shared', 'round-b', 'cells', 'ropes', 'own', 'mission'].map(of)).toEqual([['start'], ['start'], ['city'], ['zone'], [], []]);
  expect(groups.map((g) => g.priority)).toEqual([3, 2, 1]);
});
it('the files it begins with are all there', () => { expect(JOINED.flatMap((j) => j.from).map((f) => f.split('*')[0]!).filter((f) => !existsSync(at(f)))).toEqual([]); });
