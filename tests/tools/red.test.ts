import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';

const TOOL = resolve(import.meta.dirname, '../../tools/ship/red.mjs');
let work: string;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'red-'));
  execFileSync('git', ['init', '-q'], { cwd: work });
  execFileSync('git', ['remote', 'add', 'origin', 'git@github.com:some/where.git'], { cwd: work });
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

/** A stand-in for GitHub's own tool: the newest run is still going, the one before it has ended. */
const github = (conclusion: string) => {
  writeFileSync(join(work, 'gh'), `#!/bin/sh
case "$2" in
  *workflows*) echo '{"workflow_runs":[{"id":2,"head_sha":"bbbbbbbbbbbb"},{"id":1,"head_sha":"aaaaaaaaaaaa"}]}';;
  *runs/2/jobs) echo '{"jobs":[{"id":20,"name":"air","conclusion":null}]}';;
  *runs/1/jobs) echo '{"jobs":[{"id":9,"name":"tests","conclusion":"failure"},{"id":10,"name":"air","conclusion":"${conclusion}"}]}';;
  *check-runs/10/*) echo '[{"title":"Hangs in the air: slopes","message":"drawn: 1 found\\\\nabc Hang a box (B6)"},{"title":"","message":"Process completed"}]';;
  *) exit 1;;
esac`);
  chmodSync(join(work, 'gh'), 0o755);
};
const said = () => spawnSync(process.execPath, ['--input-type=module', '-e', `import { sayRed } from ${JSON.stringify(TOOL)}; sayRed(console.log);`],
  { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${work}:${process.env.PATH}` } });

test('it shows the mark of the newest air check that has ended, and who touched the ground', () => {
  github('failure');
  const { stdout } = said();
  expect(stdout).toContain('RED on main since aaaaaaaa or before. Hangs in the air: slopes');
  expect(stdout).toContain('  abc Hang a box (B6)');
  expect(stdout).not.toContain('Process completed');
});

test('it says nothing when the check passed, or when GitHub does not answer', () => {
  github('success');
  expect(said()).toMatchObject({ status: 0, stdout: '' });
  writeFileSync(join(work, 'gh'), '#!/bin/sh\nexit 1');
  expect(said()).toMatchObject({ status: 0, stdout: '', stderr: '' });
});

test('it shows each red test with its commit, until a run of the tests has been green after it', () => {
  const found = (green: string): void => { writeFileSync(join(work, 'gh'), `#!/bin/sh
case "$2" in
  *whose-red*failure*) echo 'whose-red failure 2026-12-23T11:00:00Z 7';;
  *whose-red*success*) echo 'whose-red success null null';;
  *tests.yml*success*) echo 'tests success ${green} 8';;
  *workflows*) echo '{"workflow_runs":[]}';;
  *runs/7/jobs) echo '{"jobs":[{"id":70,"name":"find"}]}';;
  *check-runs/70/*) echo '[{"title":"Red test","message":"tests/a.test.ts SINCE abc row D4"},{"title":"","message":"Process completed"}]';;
  *) exit 1;;
esac`); chmodSync(join(work, 'gh'), 0o755); };
  found('2026-12-23T10:00:00Z'); expect(said().stdout).toBe('RED on main. Red test: tests/a.test.ts SINCE abc row D4\nIf that commit is yours, mend it before anything else.\n');
  found('2026-12-23T12:00:00Z'); expect(said().stdout).toBe('');
});
