import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
// @ts-expect-error a plain script
import { keepOld } from '../../tools/keep-old.mjs';

const root = mkdtempSync(join(tmpdir(), 'keep-old-')), H = 3600e3; let live = '', server: Server, home = '';
/** a build: what its files are called, and what is in them */
const build = (name: string, files: Record<string, string>): string => { const out = join(root, name); mkdirSync(join(out, 'next/assets'), { recursive: true }); for (const [f, text] of Object.entries(files)) writeFileSync(join(out, 'next/assets', f), text); return out; };
beforeAll(async () => {
  server = createServer((ask, say) => { const file = join(live, new URL(ask.url!, 'http://x').pathname); if (live && existsSync(file)) say.end(readFileSync(file)); else say.writeHead(404).end(); });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r())); home = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => { server.close(); rmSync(root, { recursive: true, force: true }); });
const has = (out: string, file: string): boolean => existsSync(join(out, 'next/assets', file));

it('keeps the files of earlier builds beside the new ones, until they are too old', async () => {
  const one = build('one', { 'wreck-AAAAAAAA.js': 'first', 'same-SSSSSSSS.js': 'same' });
  expect((await keepOld(one, home, { now: 0 })).kept).toBe(0); live = one; // (nothing online yet: it goes out all the same)
  const two = build('two', { 'wreck-BBBBBBBB.js': 'second', 'same-SSSSSSSS.js': 'same' });
  expect(await keepOld(two, home, { now: H })).toMatchObject({ kept: 1, lost: 0 }); live = two;
  expect(readFileSync(join(two, 'next/assets/wreck-AAAAAAAA.js'), 'utf8')).toBe('first');
  const three = build('three', { 'wreck-CCCCCCCC.js': 'third' });
  await keepOld(three, home, { now: 24.5 * H });
  expect([has(three, 'wreck-AAAAAAAA.js'), has(three, 'wreck-BBBBBBBB.js'), has(three, 'same-SSSSSSSS.js')]).toEqual([false, true, true]);
});

it('stays below its limit, the youngest first, and goes on without a file that is gone', async () => {
  const old = build('old', { 'big-AAAAAAAA.js': 'x'.repeat(60) }); live = ''; await keepOld(old, home, { now: 0 }); live = old;
  const mid = build('mid', { 'big-BBBBBBBB.js': 'y'.repeat(60) }); await keepOld(mid, home, { now: 1 }); live = mid;
  const slim = build('slim', { 'big-CCCCCCCC.js': 'z' }); await keepOld(slim, home, { now: 2, most: 100 });
  expect([has(slim, 'big-AAAAAAAA.js'), has(slim, 'big-BBBBBBBB.js')]).toEqual([false, true]);
  rmSync(join(mid, 'next/assets/big-BBBBBBBB.js'));
  expect(await keepOld(build('gap', { 'big-DDDDDDDD.js': 'z' }), home, { now: 2 })).toMatchObject({ kept: 1, lost: 1 });
});

it('takes them out of the stored site too, as many as there are', async () => {
  const many = Object.fromEntries(Array.from({ length: 3200 }, (_, i) => [`part-${String(i).padStart(8, '0')}.js`, `${i}`])), last = build('last', many); live = ''; await keepOld(last, home, { now: 0 });
  const next = build('next', { 'part-NNNNNNNN.js': 'new' }); expect(await keepOld(next, last, { now: H })).toMatchObject({ kept: 3200, lost: 0, hours: 1 }); expect(readFileSync(join(next, 'next/assets/part-00003199.js'), 'utf8')).toBe('3199');
});

it('keeps the city of the build before, both files of it, and none of the films', async () => {
  const films = (out: string, names: string[]): string => { mkdirSync(join(out, 'next/films'), { recursive: true }); for (const f of names) writeFileSync(join(out, 'next/films', f), f); return out; }, was = ['878defec-a805d49a.city.gz', '878defec-a805d49a.city.v1.gz'], is = '878defec-b805d49a.city.v1.gz';
  const old = films(build('city-old', { 'one-AAAAAAAA.js': '1' }), [...was, 'walk-AAAAAAAA.mp4']); live = ''; await keepOld(old, home, { now: 0 }); live = old;
  const online = films(build('city-online', { 'one-BBBBBBBB.js': '2' }), [is]); expect(await keepOld(online, home, { now: H })).toMatchObject({ kept: 3, lost: 0 });
  const stored = build('city-stored', { 'one-BBBBBBBB.js': '2' }); expect(await keepOld(stored, old, { now: H })).toMatchObject({ kept: 3, lost: 0 });
  for (const [out, there] of [[online, [...was, is]], [stored, was]] as const) expect([...was, is, 'walk-AAAAAAAA.mp4'].filter((f) => existsSync(join(out, 'next/films', f)))).toEqual(there);
});
