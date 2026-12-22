import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, expect, test } from 'vitest';
// @ts-expect-error a plain script without types
import check from '../../tools/ship/checks/epic.mjs';
// @ts-expect-error a plain script without types
import { madeFromEpic, prints, whole } from '../../tools/ship/epic.mjs';

const root = mkdtempSync(join(tmpdir(), 'epic-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
/** Bytes that look like a mesh and are the same on every run. */
const noise = (name: string, size: number) => Buffer.concat(Array.from({ length: Math.ceil(size / 32) }, (_, i) => createHash('sha256').update(`${name} ${i}`).digest())).subarray(0, size);
const secret = noise('secret', 300_000), known = { files: new Set([whole(secret)]), pieces: prints(secret) };
// Put together here, so that this file can itself be shipped.
const notice = ['For assets from', 'Epic Games, retain the applicable notices'].join(' ');

test('a planted file is known by its bytes, by a part of them inside another file, and by its notice', () => {
  expect(madeFromEpic(secret, known)).toContain('one of the private files');
  expect(madeFromEpic(Buffer.concat([noise('head', 7_777), secret.subarray(50_001, 200_000), noise('tail', 9_000)]), known)).toContain('pieces');
  expect(madeFromEpic(Buffer.from(`glTF {"asset":{"copyright":"${notice}"}}`), known)).toContain('notice');
  expect(madeFromEpic(Buffer.from('{"version":3,"engine": "epic","head":{}}'), known)).toContain('Epic\'s base');
  for (const other of [noise('ours', 2_000_000), Buffer.alloc(400_000), Buffer.from(Uint32Array.from({ length: 100_000 }, (_, i) => i).buffer)]) expect(madeFromEpic(other, known)).toBe(null);
});

test('ship refuses a planted model whatever its name, and asks where every new model comes from', () => {
  const said = (path: string, bytes: Buffer, sources: Record<string, string> = {}, from: object | null = null) => check(
    [{ path, from, to: { sha: 'new' }, text: bytes.includes(0) ? null : bytes.toString(), bytes: () => bytes }],
    { root, tree: 'tree', git: ([what, ...rest]: string[]) => (what === 'show' ? sources[rest[0].slice(5)] : Object.keys(sources).join('\n')) }).join('\n');
  const ours = noise('ours', 50_000), free = { 'src/people/SOURCE.txt': 'Made from: MPFB\'s person, public domain\n' };
  expect(said('src/tree.webp', Buffer.concat([Buffer.from(notice), ours]))).toContain('Epic\'s own notice');
  expect(said('src/people/zhen/head.bin', ours)).toContain('say what this model is made from');
  expect(said('src/people/zhen/head.bin', ours, free)).toBe('');
  expect(said('src/people/zhen/head.bin', ours, { 'src/people/SOURCE.txt': 'Made from: a MetaHuman\n' })).toContain('made from Epic\'s person');
  expect(said('src/people/zhen/head.bin', ours, {}, { sha: 'old' })).toBe('');
  expect(said('project/TERMS.md', Buffer.from(`A note about ${notice}`))).toBe('');
});

test.runIf(process.platform === 'darwin')('ship refuses a file that was downloaded from Epic', () => {
  writeFileSync(join(root, 'skin.webp'), noise('ours', 5_000));
  execFileSync('xattr', ['-w', 'com.apple.metadata:kMDItemWhereFroms', 'https://www.metahuman.com/x', join(root, 'skin.webp')]);
  expect(check([{ path: 'skin.webp', from: null, to: { sha: 'new' }, text: null, bytes: () => noise('ours', 5_000) }], { root, tree: 'tree', git: () => '' }).join()).toContain('downloaded from Epic');
});
