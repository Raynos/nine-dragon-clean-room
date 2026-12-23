import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';
// @ts-expect-error a plain script
import { leansOn } from '../../tools/ship/leans.mjs';

it('names the tests that lean on what a commit changed, the few of a small file before the many of a large one, and those that read every file for a word', () => {
  const work = mkdtempSync(join(tmpdir(), 'leans-')), git = (...args: string[]): string => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@a', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: work, encoding: 'utf8' });
  const put = (all: Record<string, string>): string => { for (const [path, text] of Object.entries(all)) { mkdirSync(dirname(join(work, path)), { recursive: true }); writeFileSync(join(work, path), text); } git('add', '.'); git('commit', '-q', '-m', 'x'); return git('rev-parse', 'HEAD').trim(); };
  try {
    git('init', '-q'); const many = Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f'].map((n) => [`tests/${n}.test.ts`, "import { Big } from '../src/big'; Big;"]));
    put({ 'src/big.ts': 'export const Big = 1;', 'src/zone/small.ts': 'export const small = 1;', ...many, 'tests/zone/small.test.ts': "import { small } from '../../src/zone/small'; small;", 'tests/zone/other.test.ts': "import { x } from '../../src/zone/smaller';" });
    expect(leansOn(put({ 'src/big.ts': 'export const Big = 2;', 'src/zone/small.ts': 'export const small = 2;' }), work)).toEqual(['tests/zone/small.test.ts', 'tests/a.test.ts', 'tests/b.test.ts', 'tests/c.test.ts', 'tests/d.test.ts']);
    expect(leansOn(put({ 'src/zone/deed.ts': "export const deed = { hands: 'none' };" }), work)).toEqual(['tests/zone/way-out.test.ts']); expect(leansOn(put({ 'docs/x.md': 'x' }), work)).toEqual([]);
  } finally { rmSync(work, { recursive: true, force: true }); }
});
