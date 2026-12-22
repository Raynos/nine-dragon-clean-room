import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

test('a page that throws, misses a file, logs an error or draws nothing is broken, and a good one is not', () => {
  const site = mkdtempSync(join(tmpdir(), 'pages-'));
  const page = (name: string, body: string) => { mkdirSync(join(site, name)); writeFileSync(join(site, name, 'index.html'), `<!doctype html><title>${name}</title><body>${body}`); };
  page('good', '<h1>Hello</h1><p>There is something to read here.</p>');
  page('throws', '<h1>Hello</h1><script>null.solids</script>');
  page('misses', '<h1>Hello</h1><script src="./gone.js"></script>');
  page('logs', '<h1>Hello</h1><script>console.error("shader did not compile")</script>');
  const done = spawnSync(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), site], { encoding: 'utf8' });
  const list = (...more: string[]) => spawnSync(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), site, '--list', ...more], { encoding: 'utf8' }).stdout.trim();
  expect(JSON.parse(list('16'))).toEqual(['good', 'logs', 'misses', 'throws']);
  expect(JSON.parse(list('3'))).toEqual(['good throws', 'logs', 'misses']);
  page('blank', '<canvas></canvas>');
  const blank = spawnSync(process.execPath, [resolve(import.meta.dirname, '../../tools/open-pages.mjs'), site, 'blank'], { encoding: 'utf8', env: { ...process.env, PATIENCE: '4000' } });
  rmSync(site, { recursive: true });
  expect(done.stdout).toMatch(/opens {2}good/);
  expect(done.stdout).toMatch(/BROKEN throws[^\n]*\n +TypeError/);
  expect(done.stdout).toMatch(/BROKEN misses[^\n]*\n +404/);
  expect(done.stdout).toMatch(/BROKEN logs[^\n]*\n +shader/);
  expect(done.status).toBe(1);
  expect(blank.stdout).toContain('nothing to see');
}, 300_000);
