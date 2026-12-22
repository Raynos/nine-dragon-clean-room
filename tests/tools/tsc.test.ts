// The type checker that remembers (tools/ship/tsc.mjs) must see every new fault, also in a file that did not change itself, and in another folder.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
// @ts-expect-error a tool in plain JavaScript
import { remembers } from '../../tools/ship/tsc.mjs';

const top = realpathSync(mkdtempSync(join(tmpdir(), 'nd-tsc-'))), TSC = join(createRequire(import.meta.url).resolve('typescript/package.json'), '../bin/tsc');
afterAll(() => rmSync(top, { recursive: true, force: true }));
const check = (name: string, a: string) => {
  const folder = join(top, name); mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'tsconfig.json'), '{ "compilerOptions": { "strict": true, "noEmit": true, "types": [] } }'); writeFileSync(join(folder, 'a.ts'), a); writeFileSync(join(folder, 'b.ts'), "import { a } from './a';\nexport const b: number = a;\n");
  const { words, keep } = remembers(folder, join(top, 'kept')), out = spawnSync(process.execPath, [TSC, ...words], { cwd: folder, encoding: 'utf8' }); keep(); return out.stdout.match(/^\S+\(\d+,\d+\): error TS\d+/gm) ?? [];
};

test('sees a fault in a file whose neighbour changed, keeps saying it, and forgets it when it is mended', () => {
  const good = 'export const a = 1;\n', bad = "export const a = 'x';\n", fault = ['b.ts(2,14): error TS2322'];
  expect([check('one', good), check('one', bad), check('one', bad), check('two', bad), check('two', good), check('three', good)]).toEqual([[], fault, fault, fault, [], []]);
});
