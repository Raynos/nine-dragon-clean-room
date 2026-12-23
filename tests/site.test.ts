import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { atTheRoot } from '../tools/front-door';
import { findPages } from '../vite.pages.config';

const work = mkdtempSync(join(tmpdir(), 'site-'));
afterAll(() => rmSync(work, { recursive: true }));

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
