import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { changedParts, fingerprint } from '../tools/dead-drop';
import { atTheRoot } from '../tools/front-door';
import { findPages } from '../vite.pages.config';

const work = mkdtempSync(join(tmpdir(), 'site-'));
afterAll(() => rmSync(work, { recursive: true }));

function site(name: string) {
  const at = join(work, name);
  mkdirSync(join(at, 'play/assets'), { recursive: true });
  writeFileSync(join(at, 'index.html'), '<b>Build 0256504, 21 December 2026, 09:30</b><i>guide</i>');
  writeFileSync(join(at, 'play/index.html'), 'game');
  writeFileSync(join(at, 'play/assets/a.js'), 'one');
  return at;
}

test('one changed, renamed or missing file in the old game is noticed, and a new build stamp is not', () => {
  const live = site('live');
  const parts = { play: fingerprint(live, 'play'), '.': fingerprint(live, '.') };
  expect(changedParts(live, parts)).toEqual([]);

  const stamped = site('stamped');
  writeFileSync(join(stamped, 'index.html'), '<b>Build 2b0fa1b, 22 December 2026, 02:10</b><i>guide</i>');
  expect(changedParts(stamped, parts)).toEqual([]);

  const edited = site('edited');
  writeFileSync(join(edited, 'play/assets/a.js'), 'two');
  expect(changedParts(edited, parts)).toEqual(['play']);

  const renamed = site('renamed');
  cpSync(join(renamed, 'play/assets/a.js'), join(renamed, 'play/assets/b.js'));
  rmSync(join(renamed, 'play/assets/a.js'));
  expect(changedParts(renamed, parts)).toEqual(['play']);

  const guide = site('guide');
  writeFileSync(join(guide, 'index.html'), '<b>Build 0256504, 21 December 2026, 09:30</b><i>changed</i>');
  expect(changedParts(guide, parts)).toEqual(['.']);
});

test('a page is any folder with an index.html, at its own path', () => {
  const pages = join(work, 'pages');
  mkdirSync(join(pages, 'looks/sword'), { recursive: true });
  mkdirSync(join(pages, 'parts'));
  for (const page of ['', 'looks', 'looks/sword']) writeFileSync(join(pages, page, 'index.html'), '');
  expect(Object.keys(findPages(pages)).sort()).toEqual(['game', 'looks', 'looks/sword']);
});

test('the front door is the game: the same page, with every address one level higher', () => {
  const { html, files } = atTheRoot(`<link href="../assets/one.css"><script type="module" src="../assets/one-1.js"></script><script>x = fetch('../assets/p.wasm')</script><a href="https://a.b/">x</a>`);
  expect(files).toEqual(['next/assets/one.css', 'next/assets/one-1.js', 'next/assets/p.wasm']);
  expect(html).toContain("fetch('./next/assets/p.wasm')"); expect(html).toContain('src="./next/assets/one-1.js"'); expect(html).toContain('href="https://a.b/"');
  expect(() => atTheRoot('<p>nothing</p>')).toThrow('names no script');
});
