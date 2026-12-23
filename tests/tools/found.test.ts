import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error a plain script without types
import { look } from '../../tools/ship/found.mjs';

test('every file that is found by its folder has what its loader asks for', () => { expect(look(resolve(import.meta.dirname, '../..'))).toEqual([]); });

test('a file of sums among the parts, a story without its name and a district without a look are found', () => {
  const work = mkdtempSync(join(tmpdir(), 'found-')), put = (path: string, text: string): void => { mkdirSync(dirname(join(work, path)), { recursive: true }); writeFileSync(join(work, path), text); };
  put('pages/page.ts', ''); put('src/zone/open.ts', "const files = import.meta.glob<{ default: Part | undefined }>('./open/*.ts');"); put('src/zone/open/part.ts', "const p = { id: 'a' }; export { p as default };"); put('src/zone/open/sums.ts', 'export const sum = 1;');
  put('src/zone/stories.ts', "const files = import.meta.glob<{ story: Story; more?: (n: number) => void }>(['../one/*/*.ts', '!../one/*/not.ts']);"); put('src/one/a/good.ts', 'export const other = 2, story = 1;'); put('src/one/a/not.ts', ''); put('src/one/a/bad.ts', 'export type story = 1;');
  put('src/zone/may.ts', "const files = import.meta.glob<Finds | undefined>('../one/*/*.ts', { import: 'finds' }), pictures = import.meta.glob('../one/*.webp', { query: '?url', import: 'default' });"); put('src/districts/a/card.ts', '');
  const all = look(work), one = look(work, new Set(['src/one/a/bad.ts'])); rmSync(work, { recursive: true });
  expect(all.map((line: string) => line.split(':')[0]).sort()).toEqual(['src/districts/a/card.ts', 'src/one/a/bad.ts', 'src/zone/open/sums.ts']); expect(one).toEqual(all.filter((line: string) => line.startsWith('src/one/a/bad.ts')));
});
