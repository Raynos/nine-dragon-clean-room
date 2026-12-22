import { expect, test } from 'vitest';
// @ts-expect-error: a plain script, without types
import { held } from '../../tools/ship/held.mjs';

// A made-up list of processes, never a real one: 10 is the session all helpers belong to, 20 the window's shell, 21 the window.
const TEMP = '/scratch/T', CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const row = (pid: number, up: number, what: string, cpu = 50) => ({ pid, up, uid: 501, cpu, what });
type Row = ReturnType<typeof row>;
const SHELL = '/bin/bash -c source /home/me/.claude/shell-snapshots/a.sh && node ';
const machine = (...more: Row[]) => [row(1, 0, 'launchd'), row(10, 1, 'claude --resume'), row(20, 10, `${SHELL}tools/quiet-window.mjs`), row(21, 20, 'node tools/quiet-window.mjs'), ...more];
const pick = (list: Row[], more = {}) => {
  const { hold, loose }: { hold: Row[]; loose: Row[] } = held(list, { me: 21, uid: 501, home: '/repo', temp: TEMP, ...more });
  return { hold: hold.map((one) => one.pid).sort((a, b) => a - b), loose: loose.map((one) => one.pid) };
};

test("a browser that a helper's script started is held, with its script, wherever its profile lies", () => {
  const bench = `--user-data-dir=${TEMP}/nd-bench-1`;
  expect(pick(machine(row(30, 10, `${SHELL}shot.mjs`), row(31, 30, 'node shot.mjs'), row(32, 31, `${CHROME} --headless=new ${bench} about:blank`), row(33, 32, `${CHROME} Helper --type=gpu-process ${bench}`))).hold).toEqual([31, 32, 33]);
  // (a helper's scratch folder has the name "claude" in it)
  expect(pick(machine(row(40, 10, `${CHROME} --user-data-dir=/tmp/claude-501/s/shots`))).hold).toEqual([40]);
  expect(pick(machine(row(50, 10, '/home/me/Library/Caches/ms-playwright/webkit-1/Playwright.app/Contents/MacOS/Playwright --inspector-pipe --headless'))).hold).toEqual([50]);
});

test("a script's browser that is nobody's here is only named, and an ordinary browser is on neither list", () => {
  expect(pick(machine(row(60, 1, `${CHROME} --headless=new --user-data-dir=${TEMP}/other`), row(61, 60, `${CHROME} Helper --type=renderer --headless=new`)))).toEqual({ hold: [], loose: [60] });
  expect(pick(machine(row(70, 1, CHROME), row(71, 70, `${CHROME} Helper --type=renderer`), row(72, 1, `${CHROME} --user-data-dir=/home/me/Library/Profile`), row(73, 10, CHROME)))).toEqual({ hold: [], loose: [] });
});

test("a helper's busy Python is held; idle Python, another project's, a commit and the window's own work are not", () => {
  const python = '/opt/Python.framework/Versions/3.14/bin/python3.14 truth.py';
  expect(pick(machine(row(80, 10, python, 190), row(81, 10, `${python} serve`, 0.1), row(82, 1, python, 190))).hold).toEqual([80]);
  expect(pick(machine(row(90, 10, 'node tools/ship.mjs -m x'), row(91, 90, 'node /repo/node_modules/typescript/bin/tsc'), row(92, 21, `${CHROME} --headless=new`), row(93, 21, python, 99)))).toEqual({ hold: [], loose: [] });
});

test('what is to be kept is kept, by its session or by a word in its command', () => {
  const list = machine(row(30, 10, 'node look.mjs'), row(31, 30, `${CHROME} --headless=new --user-data-dir=${TEMP}/look`), row(40, 1, 'agent-browser daemon'), row(41, 40, `${CHROME} --headless=new`));
  const own = new Map([[40, 'nine-dragon-look']]);
  expect(pick(list, { own })).toEqual({ hold: [30, 31, 41], loose: [] });
  expect(pick(list, { own, keep: ['nine-dragon-look'] }).hold).toEqual([30, 31]);
  expect(pick(list, { own, keep: ['look.mjs'] }).hold).toEqual([41]);
});
