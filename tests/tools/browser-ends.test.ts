import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
// @ts-expect-error a plain script without types
import { leftOver } from '../../tools/browser-ends.mjs';

const lives = (pid: number): boolean => { try { process.kill(pid, 0); return true; } catch { return false; } };

it('ends the browser of a tool that was killed hard, and takes its folder away', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'nd-bench-')), code = `import { spawn } from 'node:child_process'; import { endsWithMe } from ${JSON.stringify(join(process.cwd(), 'tools/browser-ends.mjs'))};
    const b = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '--', '--user-data-dir=' + ${JSON.stringify(dir)}], { stdio: 'ignore' }); endsWithMe(b, ${JSON.stringify(dir)}, { away: true }); console.log(b.pid); setInterval(() => {}, 1000);`;
  const tool = spawn(process.execPath, ['--input-type=module', '-e', code]), browser = Number(await new Promise((yes) => { tool.stdout.once('data', (d) => yes(String(d))); }));
  expect(lives(browser)).toBe(true); tool.kill('SIGKILL');
  for (let i = 0; i < 100 && (lives(browser) || existsSync(dir)); i++) await new Promise((r) => { setTimeout(r, 200); });
  expect(lives(browser)).toBe(false); expect(existsSync(dir)).toBe(false);
}, 30_000);

it('takes for left over only our own thrown-away browsers whose tool is dead', () => {
  const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless=new';
  expect(leftOver([
    `  10     1 ${chrome} --user-data-dir=/t/nd-bench-aB3 --mute-audio`, `  11   500 ${chrome} --user-data-dir=/t/nd-bench-cD4 --mute-audio`, `  12     1 ${chrome} --user-data-dir=/t/open-saves-x --mute-audio`,
    `  13     1 ${chrome}`, `  14     1 ${chrome} --type=gpu-process --user-data-dir=/t/nd-bench-aB3`, '  15     1 /bin/sh -c browser-ends 1 2 --user-data-dir=/t/nd-crowd-1',
  ].join('\n'))).toEqual([{ pid: 10, dir: '/t/nd-bench-aB3' }]);
});
