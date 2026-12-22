// What ship refuses because the repository is public, one line at a time. Whole commits: ship.test.ts.
import { expect, it } from 'vitest';
// @ts-expect-error a plain script without types
import privacy from '../../tools/ship/checks/private.mjs';

const says = (text: string): string[] => privacy([{ path: 'notes.md', to: {}, text, before: () => '', bytes: () => Buffer.from(text) }]);
// Put together here, so that this file can itself be shipped.
const home = ['', 'home', ''].join('/'), users = ['', 'Users', ''].join('/');

it.each([
  `pages${home}page.ts`, `see pages${home}draw.ts and pages${home}`, `../../pages${home}page`, `next${home}`,
])('lets %s pass', (line) => expect(says(line)).toEqual([]));

it.each([
  `${home}somebody/notes.txt`, `${users}somebody/notes.txt`, `${home}page/notes.txt`, `${users}somebody/pages${home}page.ts`,
  `mypages${home}somebody`, `my-pages${home}somebody`, `pages ${home}somebody`, `pages${home}page.ts and ${home}somebody/x`, `app${home}somebody`,
])('refuses %s', (line) => expect(says(line).join()).toContain('a machine path'));
