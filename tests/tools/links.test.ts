import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

const TOOL = resolve(import.meta.dirname, '../../tools/links.mjs');
const check = (cwd: string, ...pages: string[]) => {
  const done = spawnSync(process.execPath, [TOOL, ...pages], { cwd, encoding: 'utf8' });
  return { ok: done.status === 0, said: done.stdout };
};

test('every link in the plan, its chapters and the pages it sends people to opens', () => {
  expect(check(resolve(import.meta.dirname, '../..'))).toMatchObject({ ok: true });
});

test('a missing file, a missing heading and a label nobody defined are found', () => {
  const work = realpathSync(mkdtempSync(join(tmpdir(), 'links-')));
  const page = join(work, 'page.md');
  writeFileSync(page, ['# One heading, twice', '[gone](gone.md)', '[good](#one-heading-twice)', '[bad](#no-such-heading)',
    '[build][nowhere]', '[fine][here]', '`[code](not-a-link.md)`', '', '[here]: page.md'].join('\n'));
  const { ok, said } = check(work, page);
  rmSync(work, { recursive: true });
  expect(ok).toBe(false);
  expect(said).toContain('3 lead nowhere');
  for (const link of ['gone.md', '#no-such-heading', '[nowhere]']) expect(said).toContain(link);
});
