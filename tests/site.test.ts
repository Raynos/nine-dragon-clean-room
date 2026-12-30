import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { afterAll, expect, test } from 'vitest';
import { atTheRoot, publishGame } from '../tools/front-door';
import { cityAsset } from '../tools/city-asset';
import { findPages } from '../vite.pages.config';

const work = mkdtempSync(join(tmpdir(), 'site-'));
afterAll(() => rmSync(work, { recursive: true }));

test('a playable package reuses exactly the current city and replaces a bad cache before packing', async () => {
  const cache = join(work, 'cache'), blob = Buffer.from('city contents');
  const hash = createHash('sha256').update(blob).digest('hex').slice(0, 8);
  const name = `0011aabb-${hash}.city.gz`, release = { city: '0011aabb', bytes: blob.length, file: 'https://example.org/' + name };
  let reads = 0;
  const get = async (url: string) => { expect(url).toBe(release.file); reads++; return blob; };
  expect(await cityAsset(release, cache, get)).toEqual(blob);
  expect(await cityAsset(release, cache, get)).toEqual(blob);
  expect(reads).toBe(1);
  writeFileSync(join(cache, name), Buffer.alloc(blob.length));
  expect(await cityAsset(release, cache, get)).toEqual(blob);
  expect(reads).toBe(2);
  expect(readFileSync(join(cache, name))).toEqual(blob);
  writeFileSync(join(cache, name), 'short');
  await expect(cityAsset(release, cache, async () => Buffer.alloc(blob.length))).rejects.toThrow(name);
  expect(readFileSync(join(cache, name), 'utf8')).toBe('short');
});

test('a page is any folder with an index.html, at its own path', () => {
  const pages = join(work, 'pages');
  mkdirSync(join(pages, 'looks/sword'), { recursive: true });
  mkdirSync(join(pages, 'parts'));
  for (const page of ['', 'looks', 'looks/sword']) writeFileSync(join(pages, page, 'index.html'), '');
  expect(Object.keys(findPages(pages)).sort()).toEqual(['game', 'looks', 'looks/sword']);
});

test('the root page resolves scripts, styles and physics in their asset folder', () => {
  const { html, files } = atTheRoot(`<link href="../assets/one.css"><script type="module" src="../assets/one-1.js"></script><script>x = fetch('../assets/p.wasm')</script><a href="https://a.b/">x</a>`);
  expect(files).toEqual(['next/assets/one.css', 'next/assets/one-1.js', 'next/assets/p.wasm']);
  expect(html).toContain("fetch('./next/assets/p.wasm')"); expect(html).toContain('src="./next/assets/one-1.js"'); expect(html).toContain('href="https://a.b/"');
  expect(() => atTheRoot('<p>nothing</p>')).toThrow('names no script');
});

test('release has one root URL, retaining query and fragment, with no nested game or test pages', () => {
  const out = join(work, 'release');
  mkdirSync(join(out, 'next/one'), { recursive: true });
  mkdirSync(join(out, 'next/assets'));
  writeFileSync(join(out, 'next/one/index.html'), '<head></head><script src="../assets/game.js"></script>');
  expect(() => publishGame(out)).toThrow('game.js');
  writeFileSync(join(out, 'next/assets/game.js'), '');
  writeFileSync(join(out, 'test.html'), '');
  expect(() => publishGame(out)).toThrow('test.html');
  rmSync(join(out, 'test.html'));
  publishGame(out);
  expect(existsSync(join(out, 'next/one'))).toBe(false);
  expect(existsSync(join(out, 'next/assets/game.js'))).toBe(true);
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  expect(html).toContain('src="./next/assets/game.js"');
  expect(html).toContain('rel="canonical" href="./"');
  expect(html).toContain("history.replaceState(history.state, '', './' + location.search + location.hash)");
});
