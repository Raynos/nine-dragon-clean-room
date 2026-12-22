import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error a plain script without types
import { faultsInLooks, faultsInOwnerPage } from '../../tools/ship/checks/looks.mjs';

const file = (path: string) => readFileSync(resolve(import.meta.dirname, '../..', path), 'utf8');
const good = { id: 'p2-sword', on: '2026-12-22 04:10', row: 'P2', title: 'The sword', state: 'waiting', question: 'Does it feel right?', commit: 'abc1234', link: '../sword/' };

test('a proper look passes, and each broken one is refused with its reason', () => {
  expect(faultsInLooks([good], () => true)).toEqual([]);
  const refused: [object, string][] = [
    [{ id: 'sword' }, 'starts with its row'], [{ on: 'today' }, 'needs "on"'], [{ question: 'It is good' }, 'one question'], [{ commit: '' }, 'the commit'],
    [{ state: 'done' }, 'its state'], [{ state: 'try', link: undefined, film: 'x' }, 'to try needs a link'], [{ state: 'yes' }, 'what was answered'], [{ link: undefined }, 'a link, a film or a picture'],
    [{ film: 'https://example.com/a.mp4' }, 'tools/film.mjs'], [{ pictures: Array(7).fill({ file: 'a.jpg' }) }, 'six pictures'],
  ];
  for (const [change, why] of refused) expect(faultsInLooks([{ ...good, ...change }], () => true).join('\n')).toContain(why);
  expect(faultsInLooks([{ ...good, pictures: [{ file: 'gone.jpg' }] }], () => false).join()).toContain('missing');
  expect(faultsInLooks([1, 2, 3, 4].map((n) => ({ ...good, id: `p${n}-sword` })), () => true).join()).toContain('at most three');
});

test('the owner\'s page is short, has every part and one link', () => {
  const page = file('project/OWNER.md').replace(/^\w+/, 'go');
  expect(faultsInOwnerPage(page)).toEqual([]);
  const looks = readdirSync(resolve(import.meta.dirname, '../../project/looks')).filter((name) => name.endsWith('.json'))
    .map((name) => ({ ...JSON.parse(file(`project/looks/${name}`)), id: name.replace('.json', '') }));
  expect(looks.length).toBeGreaterThan(0);
  expect(faultsInOwnerPage(page, looks)).toEqual([]);
  expect(faultsInLooks(looks, (path: string) => existsSync(resolve(import.meta.dirname, '../..', path)))).toEqual([]);
  expect(faultsInOwnerPage(page, [{ state: 'try', title: 'word '.repeat(150) }]).join()).toContain('under 150');
  expect(faultsInOwnerPage(page.replace(/^go/, 'maybe')).join()).toContain('go, pause or stop');
  expect(faultsInOwnerPage(page.replace('## What went wrong', '## Fine')).join()).toContain('What went wrong');
  expect(faultsInOwnerPage(page.replace('## What is next\n', `## What is next\n${'word '.repeat(150)}`)).join()).toContain('under 150');
  expect(faultsInOwnerPage(page.replace('## Open this\n', '## Open this\n[a](https://example.com/)\n')).join()).toContain('one link');
});
