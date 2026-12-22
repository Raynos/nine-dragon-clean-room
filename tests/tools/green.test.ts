import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterAll, expect, test } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../..');
const home = mkdtempSync(join(tmpdir(), 'green-')), here = join(home, 'here');
afterAll(() => rmSync(home, { recursive: true, force: true }));
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, stdio: 'pipe' });
const put = (path: string, text: string) => { mkdirSync(dirname(join(here, path)), { recursive: true }); writeFileSync(join(here, path), text); };
const push = (what: string) => { git(here, 'add', '.'); git(here, 'commit', '-qm', what); git(here, 'push', '-q', 'origin', 'HEAD:main'); };
// (in a test line of its own: in the real one this test, which has a slot there, would wait for a second one)
const green = () => { const done = spawnSync(process.execPath, [join(ROOT, 'tools/green.mjs')], { cwd: here, env: { ...process.env, SLOTS_DIR: home }, encoding: 'utf8' }); return { ok: done.status === 0, said: done.stdout + done.stderr }; };

test('main turns red when a type or a test breaks, and says which commits came since it was green', () => {
  git(home, 'init', '-q', '--bare', '-b', 'main', 'server.git');
  git(home, 'clone', '-q', 'server.git', 'here');
  git(here, 'config', 'user.name', 'Pat Quillfeather');
  git(here, 'config', 'user.email', 'pat@example.com');
  symlinkSync(join(ROOT, 'node_modules'), join(here, 'node_modules'));
  put('.gitignore', 'node_modules\n.vite\n');
  put('tsconfig.json', JSON.stringify({ compilerOptions: { strict: true, module: 'ESNext', moduleResolution: 'bundler', noEmit: true, types: [], skipLibCheck: true }, include: ['src'] }));
  const sum = (is: number) => `import { expect, test } from 'vitest'; import { two } from '../src/two'; test('two', () => expect(two).toBe(${is}));\n`;
  put('src/two.ts', 'export const two: number = 2;\n');
  put('src/city/old.ts', 'export const old = 1;\n');
  put('src/between.ts', "export { old } from './city/old';\n");
  put('tests/two.test.ts', sum(2));
  // Broken, but it needs the old city, so it does not count.
  put('tests/old.test.ts', "import { expect, test } from 'vitest'; import { old } from '../src/between'; test('old', () => expect(old).toBe(9));\n");
  push('Start');
  expect(green()).toMatchObject({ ok: true, said: expect.stringContaining('GREEN') });

  put('tests/two.test.ts', sum(3));
  push('Break a test');
  put('src/two.ts', 'export const two: number = 2; // still\n');
  push('Carry on');
  const red = green();
  expect(red.ok).toBe(false);
  expect(red.said).toMatch(/RED \w+: Tests\./);
  expect(red.said).toContain('Break a test');
  expect(red.said).toContain('Carry on');

  put('tests/two.test.ts', sum(2));
  put('src/two.ts', 'export const two: number = "two";\n');
  push('Break a type');
  expect(green()).toMatchObject({ ok: false, said: expect.stringMatching(/RED \w+: Types, Tests\./) });
}, 120_000);
