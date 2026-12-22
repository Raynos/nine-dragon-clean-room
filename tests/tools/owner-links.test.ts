// The owner's page leads to pages that are there. Whether they open on the public site: tools/owner-links.mjs.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import links from '../../project/owner-links.json';
import { findPages } from '../../vite.pages.config';
// @ts-expect-error a plain script without types
import { ownerLinks } from '../../tools/owner-links.mjs';

const root = resolve(import.meta.dirname, '../..');
/** the links that lead nowhere */
const dead = (all: string[]): string[] => all.filter((link) => {
  const [, page, , id] = link.match(/^([^?#]*?)\/?(\?[^#]*)?(?:#(.*))?$/)!;
  return !(page in findPages()) || (page === 'looks' && !!id && !existsSync(resolve(root, `project/looks/${id}.json`)));
});

it('has no dead link, and a dead one is noticed', () => {
  const all: string[] = ownerLinks();
  expect(all.length).toBeGreaterThan(links.try.length + links.ask.length);
  expect(dead(all)).toEqual([]);
  expect(dead(['walk/', 'nowhere/', 'nowhere/?bot=1', 'looks/#no-such-look', 'foes/?bot=1'])).toEqual(['nowhere/', 'nowhere/?bot=1', 'looks/#no-such-look']);
});

it('asks at most four things, and says each in one short line', () => {
  expect(links.ask.length).toBeLessThanOrEqual(4);
  for (const { question } of links.ask) expect(question).toContain('?');
  for (const line of [...links.try.map(({ title, does }) => `${title} ${does}`), ...links.ask.map(({ title, question }) => `${title} ${question}`)]) expect(line.split(' ').length, line).toBeLessThanOrEqual(15);
  expect(readFileSync(resolve(root, 'project/OWNER.md'), 'utf8')).toMatch(/^(go|pause|stop)\b/i);
});
