import { expect, it } from 'vitest';
// @ts-expect-error a plain script without types
import { importsOf, touch } from '../../tools/ship/related.mjs';

const files = (all: Record<string, string | null>) => new Map(Object.entries(all));

it('sees that one side imports a file of the other, whichever side it is', () => {
  const door = files({ 'src/zone/door.ts': "import { wall } from '../look/wall';" }), wall = files({ 'src/look/wall.ts': 'export const wall = 1;' });
  expect([touch(door, wall), touch(wall, door)]).toEqual([true, true]); expect(touch(door, files({ 'src/look/roof.ts': 'export const roof = 1;' }))).toBe(false);
});
it('knows the import by any of its shapes', () => {
  const { near } = importsOf('src/a/b.ts', "import type { X } from './x';\nexport {\n  y,\n} from \"../y/index\";\nconst z = await import('./z.ts?raw'); type W = import('./w').W; import './side'; import * as T from 'three';");
  expect([...near].sort()).toEqual(['src/a/side', 'src/a/w', 'src/a/x', 'src/a/z', 'src/y/index']);
  expect(touch(files({ 'src/a/b.ts': "import { q } from '../y';" }), files({ 'src/y/index.ts': '' }))).toBe(true);
});
it('counts a file that is gone, one that both changed, and one that all code hangs on', () => {
  expect(touch(files({ 'src/a.ts': "import { b } from './b';" }), files({ 'src/b.ts': null }))).toBe(true); expect(touch(files({ 'src/a.ts': '' }), files({ 'src/a.ts': 'x' }))).toBe(true);
  expect(touch(files({ 'src/a.ts': '' }), files({ 'tsconfig.json': '{}' }))).toBe(true); expect(touch(files({ 'src/a.ts': '' }), files({ 'src/three.d.ts': '' }))).toBe(true);
});
it('takes a loader of whole folders for related to all code, and to no list of words', () => {
  const loader = files({ 'src/open.ts': "const all = import.meta.glob('./districts/*/card.ts');" }); expect(touch(loader, files({ 'src/x.ts': '' }))).toBe(true); expect(touch(loader, files({ 'story/a.json': '{}' }))).toBe(false);
});
