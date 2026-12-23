// The line for heavy runs (tools/ship/room.py), with sleeping stand-ins in a line of their own: 20 GB in all, 6 used by
// others, 4 always left over, so 10 to give away.
import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';

const it = test.runIf(process.platform === 'darwin');
const ROOM = join(import.meta.dirname, '../../tools/ship/room.py');
let folder = '', runs: ChildProcess[] = [], log: string[] = [];
const env = (more = {}) => { const e: NodeJS.ProcessEnv = { ...process.env, ROOM_DIR: folder, ROOM_TOTAL: '20', ROOM_OTHERS: '6', ROOM_DISK: '100', ROOM_CITY: '0', ROOM_SWAP: '0', ROOM_MOVED: '0', ROOM_SETTLED: '999', ROOM_PAGES: '99', ROOM_LATER: '0', ...more }; if (!('ROOM_PLACE' in more)) delete e.ROOM_PLACE; return e; };
beforeEach(() => { folder = mkdtempSync(join(tmpdir(), 'nd-room-')); runs = []; log = []; });
afterEach(() => { for (const run of runs) run.kill('SIGKILL'); rmSync(folder, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); });   // (its watch still writes the peak)

/** a stand-in that says its name once it is in, and then sleeps */
const start = (name: string, kind: string, gb: number, more = {}, small = false) => {
  const run = spawn('python3', ['-I', ROOM, 'run', ...(small ? ['--small'] : []), '--gb', String(gb), '--kind', kind, '--what', name, '--', '/bin/sh', '-c', `echo "in ${name}"; exec sleep 150`], { env: env(more), cwd: folder });   // (in a copy of the repository the place itself would name a helper, and nobody has more than two page runs waiting)
  for (const out of [run.stdout, run.stderr]) out.on('data', (some) => log.push(...String(some).trim().split('\n')));
  runs.push(run); return run;
};
const list = () => spawnSync('python3', ['-I', ROOM, 'list'], { env: env(), encoding: 'utf8' }).stdout;
const isIn = () => log.filter((line) => line.startsWith('in ')).map((line) => line.slice(3));
const until = async (what: () => boolean, s = 20) => { for (const end = Date.now() + s * 1000; Date.now() < end;) { if (what()) return true; await wait(.1); } return false; };
const wait = (s: number) => new Promise((done) => setTimeout(done, s * 1000));
const waits = (name: string) => until(() => new RegExp(`waits .*${name}`).test(list()));

it('lets in what fits, then goes by rank and not by arrival, and overtakes nobody', async () => {
  const a = start('a', 'strength', 4); expect(await until(() => isIn().length === 1)).toBe(true);
  const b = start('b', 'strength', 4); expect(await until(() => isIn().length === 2)).toBe(true);
  for (const [name, kind, gb] of [['types', 'types', 3], ['page', 'pages', 3], ['strong', 'strength', 4], ['city', 'whole', 8]] as const) { start(name, kind, gb); expect(await waits(name)).toBe(true); }
  await wait(3);
  expect(isIn()).toEqual(['a', 'b']);
  a.kill('SIGKILL'); await wait(4);
  expect(isIn()).toEqual(['a', 'b']);                       // 6 GB free: too little for the city, and the type check that would fit does not overtake it
  b.kill('SIGKILL');
  expect(await until(() => isIn().length === 3)).toBe(true);
  expect(isIn()[2]).toBe('city');
  runs[5].kill('SIGKILL');
  expect(await until(() => isIn().length === 6)).toBe(true);
  expect(isIn().slice(3)).toEqual(['types', 'strong', 'page']);              // three others went in before: the types' turn
}, 150_000);

it('lets nobody in under 60 GB of free disk, whatever the kind, and films like all others above it', async () => {
  start('film', 'pages', 1, { ROOM_DISK: '60.1' }); expect(await until(() => isIn().includes('film'))).toBe(true);
  for (const [name, kind] of [['stills', 'pages'], ['join', 'strength'], ['late', 'whole']] as const) start(name, kind, 1, { ROOM_DISK: '59.9' });
  expect(await until(() => log.filter((line) => /nobody new gets in: 59\.9 GB of disk free, under 60/.test(line)).length === 3)).toBe(true);
  expect(isIn()).toEqual(['film']);
}, 60_000);

it('forgets a waiter that is gone, and does not queue twice inside one run', async () => {
  const big = start('big', 'strength', 9); expect(await until(() => isIn().length === 1)).toBe(true);
  const gone = start('gone', 'strength', 9); expect(await waits('gone')).toBe(true);
  gone.kill('SIGKILL');
  start('part', 'strength', 9, { ROOM_PLACE: String(big.pid) });
  expect(await until(() => isIn().includes('part'))).toBe(true);
  expect(list()).not.toMatch(/gone/);
}, 60_000);

it('lets the first in though it does not fit after a while, but not beside the whole city when memory is short', async () => {
  const tight = { ROOM_OTHERS: '18', ROOM_ALONE: '3' };              // 2 GB free of 20
  start('patient', 'strength', 4, { ...tight, ROOM_CITY: '1' });
  await wait(9);
  expect(isIn()).toEqual([]);
  runs[0].kill('SIGKILL');
  start('alone', 'strength', 4, { ...tight, ROOM_CITY: '0' });
  expect(await until(() => isIn().length === 1)).toBe(true);
}, 40_000);

it('has a small door beside the whole city: two at a time, only small ones, only with 8 GB physically free', async () => {
  const city = { ROOM_OTHERS: '18', ROOM_CITY: '1', ROOM_FREE: '9' };
  const big = start('big', 'strength', 4, city); expect(await waits('big')).toBe(true);
  start('page', 'pages', 1, city, true); start('greedy', 'strength', 2, city, true);
  start('shut', 'types', 1, { ...city, ROOM_FREE: '7.5' }, true); expect(await waits('shut')).toBe(true);
  await wait(9); expect(isIn()).toEqual([]);
  runs[3].kill('SIGKILL'); await wait(2.5);
  start('one', 'strength', 1.5, city, true); await wait(.5); start('two', 'types', 1, city, true); await wait(.5); start('three', 'types', 1, city, true);
  expect(await until(() => isIn().length === 2)).toBe(true);
  await wait(8); expect(isIn().sort()).toEqual(['one', 'two']);
  runs[4].kill('SIGKILL');
  expect(await until(() => isIn().includes('three'))).toBe(true);
  expect(isIn()).not.toContain('big'); void big;
}, 150_000);

it('opens the small door while the whole city waits for a larger run to end, and shuts it for the last stretch', async () => {
  const other = { ROOM_FREE: '9' }, a = start('large', 'strength', 6, other); expect(await until(() => isIn().length === 1)).toBe(true);
  const city = start('city', 'whole', 8, other); expect(await waits('city')).toBe(true);
  const small = start('small', 'types', 1, other, true); expect(await until(() => isIn().includes('small'))).toBe(true);
  start('not small', 'types', 1, other); await wait(6); expect(isIn()).toEqual(['large', 'small']);
  a.kill('SIGKILL'); await wait(1); small.kill('SIGKILL');
  expect(await until(() => isIn().includes('city'))).toBe(true); city.kill('SIGKILL');
}, 60_000);

it('counts half of what lies in the swap file, but not while the whole city runs', async () => {
  const tight = { ROOM_OTHERS: '15', ROOM_SWAP: '8' };               // 1 GB free of 20, and 4 more
  start('beside', 'strength', 4, { ...tight, ROOM_CITY: '1' });
  await wait(6); expect(isIn()).toEqual([]);
  runs[0].kill('SIGKILL');
  start('after', 'strength', 4, { ...tight, ROOM_CITY: '0' });
  expect(await until(() => isIn().length === 1)).toBe(true);
}, 40_000);

it('puts one run before everybody, when told to, and writes down why', async () => {
  start('big', 'strength', 9); expect(await until(() => isIn().length === 1)).toBe(true);
  start('city', 'whole', 8); expect(await waits('city')).toBe(true);
  const late = start('late', 'types', 2); expect(await waits('late')).toBe(true);
  const said = spawnSync('python3', ['-I', ROOM, 'first', '--pid', String(late.pid), '--what', 'a word from the lead'], { env: env(), encoding: 'utf8' });
  expect(said.stdout).toContain('late is first in line now');
  runs[0].kill('SIGKILL');
  expect(await until(() => isIn().length >= 2)).toBe(true);
  expect(isIn()[1]).toBe('late');
  expect(readFileSync(join(folder, 'room-first.txt'), 'utf8')).toMatch(/late: a word from the lead/);
}, 60_000);

it('lets others pass a run that has not fitted for a while, but not for ever, and never past the whole city', async () => {
  const soon = { ROOM_PASS: '30', ROOM_ALONE: '70' };
  start('long', 'strength', 6, soon); expect(await until(() => isIn().length === 1)).toBe(true);
  start('large', 'strength', 8, soon); expect(await waits('large')).toBe(true);
  start('also large', 'strength', 5, soon); expect(await waits('also large')).toBe(true);
  const small = start('small', 'types', 3, soon); expect(await waits('small')).toBe(true);
  expect(isIn()).toEqual(['long']);
  expect(await until(() => isIn().includes('small'), 40)).toBe(true);           // 4 GB free: it fits, the two before it do not
  expect(log.some((line) => /^In, past large, which does not fit yet/.test(line))).toBe(true);
  await wait(45); small.kill('SIGKILL');
  start('too late', 'types', 3, soon); await wait(6);
  expect(isIn()).toEqual(['long', 'small']);                                // the first has stood there long enough: nobody passes now
  runs[0].kill('SIGKILL');
  expect(await until(() => isIn().includes('large'))).toBe(true);
}, 150_000);

it('lets nobody pass the whole city', async () => {
  const soon = { ROOM_PASS: '2' };
  start('long', 'strength', 6, soon); expect(await until(() => isIn().length === 1)).toBe(true);
  start('city', 'whole', 8, soon); expect(await waits('city')).toBe(true);
  start('small', 'types', 1, soon); await wait(12);
  expect(isIn()).toEqual(['long']);
}, 50_000);

it('gives the smallest of the tests a turn after every two others', async () => {
  const a = start('a', 'strength', 5); expect(await until(() => isIn().length === 1)).toBe(true);
  start('large test', 'types', 7); expect(await waits('large test')).toBe(true);
  const small = start('small test', 'types', 6); expect(await waits('small test')).toBe(true);
  const b = start('b', 'strength', 4); expect(await until(() => isIn().length === 2)).toBe(true);
  const strong = start('strong', 'strength', 4); expect(await waits('its turn, after two others {2}small test')).toBe(true);
  expect(await waits('strong')).toBe(true);
  a.kill('SIGKILL');
  expect(await until(() => isIn().length === 3)).toBe(true);
  expect(isIn()[2]).toBe('small test');
  b.kill('SIGKILL');
  expect(await until(() => isIn().length === 4)).toBe(true);
  expect(isIn()[3]).toBe('strong'); await wait(5);
  expect(list()).not.toMatch(/waits .*its turn/);                            // only one other since
  small.kill('SIGKILL'); strong.kill('SIGKILL');
  expect(await until(() => isIn().includes('large test'))).toBe(true);
}, 110_000);

it('puts the join of the next city before all others but those put first by hand, also when the disk is nearly full', async () => {
  const full = { ROOM_DISK: '60.2' };
  start('a', 'strength', 5, full); expect(await until(() => isIn().length === 1)).toBe(true);
  const strong = start('strong', 'strength', 7, full); expect(await waits('strong, process')).toBe(true);
  start('stairs: join, walk', 'strength', 6, full); start('join', 'strength', 6, full); start('the checker, in a browser', 'types', 6, full); expect(await waits('the join of the next city {2}join')).toBe(true);
  spawnSync('python3', ['-I', ROOM, 'first', '--pid', String(strong.pid), '--what', 'the lead said so'], { env: env() }); runs[0].kill('SIGKILL'); expect(await until(() => isIn().includes('strong'))).toBe(true); await wait(3); expect(isIn()).toEqual(['a', 'strong']);
  strong.kill('SIGKILL'); expect(await until(() => isIn().length === 3)).toBe(true); expect(isIn()[2]).toBe('join');
}, 150_000);

it("puts the checker's oldest run before all others, one at a time", async () => {
  start('a', 'strength', 5); expect(await until(() => isIn().length === 1)).toBe(true);
  start('strong', 'strength', 6); expect(await waits('strong, process')).toBe(true);
  const one = start('the checker, in a browser', 'types', 3); expect(await until(() => isIn().length === 2)).toBe(true); expect(isIn()[1]).toBe('the checker, in a browser');
  start('the city', 'whole', 8); start('tests: other', 'types', 1); start('tests: checker-six', 'types', 2); expect(await waits('tests: checker-six')).toBe(true); await wait(4);
  expect(list()).not.toMatch(/waits .*one at a time/); expect(isIn().length).toBe(2);
  one.kill('SIGKILL'); expect(await until(() => isIn().includes('tests: checker-six'))).toBe(true); for (const name of ['tests: other', 'the city']) expect(isIn()).not.toContain(name);
}, 60_000);

it('gives three tests their turn together while many wait and enough is really free', async () => {
  const many = { ROOM_CROWD: '4', ROOM_FREE: '9' };
  start('a', 'strength', 5, many); expect(await until(() => isIn().length === 1)).toBe(true);
  start('b', 'strength', 4, many); expect(await until(() => isIn().length === 2)).toBe(true);
  for (const name of ['one', 'two', 'three', 'four']) { start(name, 'types', 3, many); expect(await waits(`${name}, process`)).toBe(true); }
  const turns = () => list().split('\n').filter((line) => /its turn, after two others/.test(line)).length;
  expect(await until(() => turns() === 3)).toBe(true); await wait(4); expect(turns()).toBe(3);
}, 60_000);

it('goes by what the Mac itself has free while nothing is moved to the swap file, less what others were promised', async () => {
  const tight = { ROOM_OTHERS: '15' };                                        // 20 in all, 4 left over: by the sum 1 GB is free
  const no = start('no', 'strength', 3, tight); expect(await until(() => log.some((line) => /you are first; 3 GB do not fit yet/.test(line)))).toBe(true); no.kill('SIGKILL');
  start('yes', 'strength', 3, { ...tight, ROOM_REAL: '8' }); expect(await until(() => isIn().includes('yes'))).toBe(true);
  start('more', 'strength', 3, { ...tight, ROOM_REAL: '8' }); expect(await until(() => log.some((line) => /8 to be had now, 3 of it promised/.test(line)))).toBe(true);
  expect(isIn()).toEqual(['yes']);
}, 60_000);

it('lets a short test that has waited long go before every longer run, but not one known to be long', async () => {
  const soon = { ROOM_SHORT: '6' };
  writeFileSync(join(folder, 'peaks.log'), ['tests: slow', 'tests: quick'].map((what, i) => JSON.stringify({ at: '2026-12-22 10:00:00', s: i ? 40 : 300, peak: 1, gb: 5, kind: 'types', what }) + '\n').join(''));
  start('a', 'strength', 6, soon); expect(await until(() => isIn().length === 1)).toBe(true);
  start('strong', 'strength', 6, soon); expect(await waits('strong, process')).toBe(true);
  for (const name of ['tests: slow', 'pictures, 3 min', 'tests: quick']) { start(name, 'types', 6, soon); expect(await waits(`${name}, process`)).toBe(true); }
  expect(await waits('a short test that has waited long {2}tests: quick')).toBe(true); expect(list().match(/waited long {2}/g)).toHaveLength(1);
  runs[0].kill('SIGKILL'); expect(await until(() => isIn().length === 2)).toBe(true); expect(isIn()[1]).toBe('tests: quick');
}, 150_000);

it('lets mission 1 go first, then the join, then missions 2 to 6, then levels 1 to 6, then the checker and all others, whatever their kind', async () => {
  const a = start('a', 'strength', 8); expect(await until(() => isIn().length === 1)).toBe(true);
  for (const [name, kind, gb, more] of [['strong', 'strength', 6, {}], ['skins (L16i)', 'strength', 6, {}], ['the checker, films', 'types', 3, {}], ['test', 'types', 6, { L16: '1' }], ['L16 stills', 'pages', 6, {}], ['L16 M3 wall', 'strength', 6, {}], ['L16 M3 Kang\'s head', 'strength', 6, {}], ['L16 M2 Red Door', 'strength', 6, {}], ['fight', 'types', 6, { L16: 'L16 M6' }], ['L16 city page, 2 min', 'pages', 6, {}], ['join', 'strength', 6, {}], ['walk', 'pages', 6, { L16: 'L16 M1' }], ['film L16 M1', 'pages', 6, {}]] as const) {
    start(name, kind, gb, more); expect(await waits(`${name.replace(/[()]/g, '\\$&')}, process`)).toBe(true);
  }
  expect(await waits('mission 1 {2}film L16 M1')).toBe(true); expect(await waits('next city {2}join')).toBe(true);
  expect([...list().matchAll(/^ {2}waits .* {2}(.+), process/gm)].map((m) => m[1])).toEqual(['L16 M1: walk', 'film L16 M1', 'join', 'L16 M2 Red Door', 'L16 M6: fight', 'L16 city page, 2 min', 'L16 M3 Kang\'s head', 'L16 M3 wall', 'L16: test', 'L16 stills', 'the checker, films', 'strong', 'skins (L16i)']);
  spawnSync('python3', ['-I', ROOM, 'first', '--pid', String(runs[5].pid), '--what', 'the lead said so'], { env: env() });
  a.kill('SIGKILL'); expect(await until(() => isIn().length === 2, 60)).toBe(true); expect(isIn()[1]).toBe('L16 stills');
}, 150_000);

it('lets those far back in when their turn comes, also when all ahead of them are gone at once', async () => {
  start('a', 'strength', 8); expect(await until(() => isIn().length === 1)).toBe(true);
  for (const n of [1, 2, 3, 4, 5, 6, 7]) { start(`w${n}`, 'strength', 6); expect(await waits(`w${n}, process`)).toBe(true); }
  await wait(14);
  for (const n of [1, 2, 3, 4, 5]) runs[n].kill('SIGKILL');
  runs[0].kill('SIGKILL'); expect(await until(() => isIn().includes('w6'), 25)).toBe(true); await wait(3); expect(isIn()).toEqual(['a', 'w6']);
  runs[6].kill('SIGKILL'); expect(await until(() => isIn().includes('w7'), 25)).toBe(true);
}, 120_000);

it('takes pages of mission 1 and of missions 2 to 6 by turns, one per mission, and never more than two of mission 1 at once', async () => {
  start('a', 'strength', 9); expect(await until(() => isIn().length === 1)).toBe(true);
  for (const name of ['L16 M1 x', 'L16 M1 y', 'L16 M1 z', 'L16 M2 x', 'L16 M2 y', 'L16 M4 x']) { start(name, 'pages', 1.5, { ROOM_FREE: '9' }); expect(await waits(`${name}, process`)).toBe(true); }
  start('other', 'strength', .5); expect(await waits('other, process')).toBe(true);
  runs[0].kill('SIGKILL'); expect(await until(() => isIn().length === 7, 90)).toBe(true);
  expect(isIn().slice(1)).toEqual(['L16 M2 x', 'L16 M1 x', 'L16 M4 x', 'L16 M1 y', 'L16 M2 y', 'other']);   // the third of mission 1 waits, and all others go past it
  runs[1].kill('SIGKILL'); expect(await until(() => isIn().length > 7, 60)).toBe(true); expect(isIn()[7]).toBe('L16 M1 z');
}, 200_000);

it('lets three page runs in at most, others past the fourth, and the stills for everybody beside them', async () => {
  const three = { ROOM_PAGES: '3' };
  for (const name of ['a', 'b', 'c', 'd']) { start(name, 'pages', 1, three); await wait(2); }   // (each in the line before the next: on a full Mac .4 s was too short)
  expect(await until(() => isIn().length === 3)).toBe(true); start('strong', 'strength', 1, three); start('stills for everybody, kept open', 'pages', 1, three);
  expect(await until(() => isIn().length === 5)).toBe(true); expect(isIn()).not.toContain('d'); expect(await until(() => log.some((line) => /3 page runs are in, and more would only crawl/.test(line)))).toBe(true);
  runs[0].kill('SIGKILL'); expect(await until(() => isIn().includes('d'))).toBe(true);
}, 60_000);

it('lets one page run more in while the Mac has little to do', async () => {
  const calm = { ROOM_PAGES: '2', ROOM_CALM: '9999' }; for (const name of ['a', 'b', 'c', 'd']) { start(name, 'pages', 1, calm); await wait(.4); }
  expect(await until(() => isIn().length === 3)).toBe(true); await wait(5); expect(isIn().length).toBe(3);
}, 60_000);

it('lets fewer page runs in for as long as the lead\'s note says, and as many as before when its time is over', async () => {
  const calm = { ROOM_PAGES: '3', ROOM_CALM: '9999' }; writeFileSync(join(folder, 'pages.txt'), JSON.stringify({ most: 1, until: Date.now() / 1000 + 30, why: 'the stills need the memory' }));
  for (const name of ['a', 'b', 'c']) { start(name, 'pages', 1, calm); await wait(.4); }
  expect(await until(() => isIn().length === 1)).toBe(true); await wait(4); expect(isIn().length).toBe(1); writeFileSync(join(folder, 'pages.txt'), JSON.stringify({ most: 1, until: Date.now() / 1000 - 1 })); expect(await until(() => isIn().length > 1)).toBe(true);
}, 60_000);

it('lets the walks come before the pictures while three of them wait, or until the hour the lead set, and turns back by itself', async () => {
  const more = { ROOM_PAGES: '4', ROOM_CALM: '0', ROOM_PASS: '1' }, browsers = () => { try { return JSON.parse(readFileSync(join(folder, 'browsers.txt'), 'utf8'))[1]; } catch { return 0; } };
  writeFileSync(join(folder, 'pages.txt'), JSON.stringify({ most: 1, until: Date.now() / 1000 + 300 }));
  start('a', 'pages', 1, more); expect(await until(() => isIn().length === 1)).toBe(true); start('b', 'pages', 1, more); expect(await until(() => browsers() === 4)).toBe(true); expect(isIn()).toEqual(['a']);
  for (const n of [1, 2]) start(`ZONE x, the opening walk, ${n}`, 'pages', 11, more); start('ZONE checker: y', 'pages', 11, more);   // (none of them ever fits)
  expect(await until(() => browsers() === 2, 40)).toBe(true); expect(await until(() => isIn().includes('b'), 40)).toBe(true); runs[4].kill('SIGKILL'); expect(await until(() => browsers() === 4, 40)).toBe(true);
  writeFileSync(join(folder, 'rush.txt'), JSON.stringify({ until: Date.now() / 1000 + 60 })); expect(await until(() => browsers() === 2, 40)).toBe(true);
}, 90_000);

it('keeps less memory free for as long as the lead\'s note says, and more again while the swap file grows', async () => {
  const more = { ROOM_LEVEL: '55', ROOM_OTHERS: '30' }, note = (until: number) => writeFileSync(join(folder, 'floor.txt'), JSON.stringify({ least: 40, left: 2, until: Date.now() / 1000 + until }));   // (20 GB: 55 % are 1 GB over 50, 2 over 45, 3 over 40)
  start('a', 'types', 2.5, more); expect(await waits('a')).toBe(true); await wait(4); expect(isIn()).toEqual([]); note(300); expect(await until(() => isIn().length === 1)).toBe(true); runs[0].kill('SIGKILL');
  writeFileSync(join(folder, 'swap.txt'), JSON.stringify([[[Date.now() / 1000 - 60, 0]], 0])); start('b', 'types', 2.5, { ...more, ROOM_SWAP: '1.2' }); expect(await waits('b')).toBe(true); await wait(4); expect(isIn()).toEqual(['a']);
  start('c', 'types', 1.5, { ...more, ROOM_SWAP: '1.2', ROOM_PASS: '1' }); expect(await until(() => isIn().includes('c'))).toBe(true); expect(isIn()).not.toContain('b');
}, 90_000);

it('asks the stills for a browser at once when no page run is in and the first has waited long', async () => {
  const more = { ROOM_STARVED: '6', ROOM_PASS: '1' }, says = () => { try { return JSON.parse(readFileSync(join(folder, 'browsers.txt'), 'utf8')).slice(1); } catch { return []; } };
  start('a', 'pages', 11, more); expect(await until(() => says()[0] === 4)).toBe(true); expect(says()).toEqual([4, 0]); expect(await until(() => says()[1] === 1)).toBe(true); expect(says()).toEqual([1, 1]);
  start('b', 'pages', 1, more); expect(await until(() => isIn().includes('b'))).toBe(true); expect(await until(() => says()[1] === 0)).toBe(true); expect(says()).toEqual([4, 0]);
}, 90_000);

it('lets one page run less in while under 45 % of the memory is free', async () => {
  const short = { ROOM_PAGES: '2', ROOM_CALM: '0', ROOM_LEVEL: '44' }; start('a', 'pages', 1, short); await wait(.4); start('b', 'pages', 1, short); expect(await until(() => isIn().length === 1)).toBe(true); await wait(5); expect(isIn().length).toBe(1);
}, 60_000);

it('puts the names the lead has written down before all others, also those put first by hand, and lets no extra page in beside them', async () => {
  const calm = { ROOM_PAGES: '2', ROOM_CALM: '9999' }; writeFileSync(join(folder, 'front.txt'), JSON.stringify({ until: Date.now() / 1000 + 300, names: ['the walk', 'the checker'], measured: ['the walk'] }));
  start('a', 'pages', 1, calm); await wait(.4); start('b', 'pages', 1, calm); expect(await until(() => isIn().length === 2)).toBe(true);
  const hand = start('by hand', 'pages', 12, calm); expect(await waits('by hand')).toBe(true); spawnSync('python3', ['-I', ROOM, 'first', '--pid', String(hand.pid), '--what', 'the lead said so'], { env: env() });
  start('the checker, 1', 'pages', 1, calm); expect(await until(() => isIn().includes('the checker, 1'))).toBe(true);   // (the extra place)
  start('the walk, 1', 'pages', 1, calm); expect(await waits('the walk, 1')).toBe(true); runs[0].kill('SIGKILL'); await wait(6); expect(isIn()).not.toContain('the walk, 1');
  runs[1].kill('SIGKILL'); expect(await until(() => isIn().includes('the walk, 1'))).toBe(true); expect(isIn()).not.toContain('by hand');
}, 60_000);

it('keeps the room for a heavy run the lead put first: no page run passes it, a check does, and the order follows the newest list', async () => {
  const quick = { ROOM_PASS: '1' }, says = (names: string[]) => writeFileSync(join(folder, 'front.txt'), JSON.stringify({ until: Date.now() / 1000 + 300, names })); says(['a walk', 'the bake']);
  start('full', 'strength', 6, quick); expect(await until(() => isIn().length === 1)).toBe(true);
  start('a walk', 'pages', 8, quick); expect(await waits('a walk')).toBe(true); start('the bake', 'strength', 8, quick); expect(await waits('the bake')).toBe(true); const order = () => [...list().matchAll(/^ {2}waits .* {2}(.+), process/gm)].map((m) => m[1]);
  expect(order()).toEqual(['a walk', 'the bake']); says(['the bake', 'a walk']); expect(await until(() => order()[0] === 'the bake')).toBe(true);
  start('small page', 'pages', 1, quick); expect(await waits('small page')).toBe(true); await wait(9); expect(isIn()).toEqual(['full']); expect(existsSync(join(folder, 'wants.txt'))).toBe(true);
  runs[0].kill('SIGKILL'); expect(await until(() => isIn().includes('the bake'))).toBe(true);
}, 90_000);

it('lets nobody have more than two page runs waiting, and the checker three', async () => {
  start('full', 'pages', 9); expect(await until(() => isIn().length === 1)).toBe(true); const said: string[] = [];
  const his = (helper: string, name: string) => { const run = spawn('python3', ['-I', ROOM, 'run', '--gb', '11', '--kind', 'pages', '--what', name, '--', '/bin/sh', '-c', `: /scratchpad/${helper}/x; exec sleep 150`], { env: env() }); for (const out of [run.stdout, run.stderr]) out.on('data', (some) => { said.push(String(some)); log.push(...String(some).trim().split('\n')); }); runs.push(run); return run; };
  his('hud', 'hud 1'); his('hud', 'hud 2'); expect(await waits('hud 1')).toBe(true); expect(await waits('hud 2')).toBe(true); const third = his('hud', 'hud 3'); expect(await until(() => third.exitCode === 4)).toBe(true); expect(said.join('')).toMatch(/2 page runs of yours \(hud\) wait already/);
  for (const n of [1, 2, 3]) { his('checker', `checker ${n}`); expect(await waits(`checker ${n}`)).toBe(true); } const fourth = his('checker', 'checker 4'); expect(await until(() => fourth.exitCode === 4)).toBe(true);
}, 90_000);

it('takes whoever has waited longest before the open zone, but not before those put first by hand', async () => {
  const soon = { ROOM_LATE: '8', ROOM_LATER: '1' }; start('full', 'pages', 9, soon); expect(await until(() => isIn().length === 1)).toBe(true);
  start('a film', 'pages', 8, soon); start('heavy', 'strength', 8, soon); expect(await waits('a film')).toBe(true); expect(await waits('heavy')).toBe(true); await wait(6);
  start('ZONE walk', 'pages', 8, soon); const hand = start('by hand', 'strength', 8, soon); expect(await waits('ZONE walk')).toBe(true); expect(await waits('by hand')).toBe(true); spawnSync('python3', ['-I', ROOM, 'first', '--pid', String(hand.pid), '--what', 'the lead said so'], { env: env() });
  expect(await until(() => (list().match(/has waited longest/g) ?? []).length >= 2)).toBe(true); const order = list().split('\n').filter((line) => /^ +waits/.test(line)).map((line) => /(a film|heavy|ZONE walk|by hand)/.exec(line.split('  ').slice(3).join('  '))?.[1]);
  expect(order[0]).toBe('by hand'); expect(order.indexOf('a film')).toBeLessThan(order.indexOf('ZONE walk'));
  runs[0].kill('SIGKILL'); expect(await until(() => isIn().length === 2)).toBe(true); expect(isIn()[1]).toBe('by hand');
}, 90_000);

it('takes heavy work for the open zone one at a time, before the join as well', async () => {
  const day = { ROOM_LATER: '1' }; start('ZONE head a', 'strength', 2, day); expect(await until(() => isIn().length === 1)).toBe(true);
  start('ZONE head b', 'strength', 2, day); start('head c', 'strength', 2, day); expect(await waits('head c')).toBe(true); await wait(5); expect(isIn()).toEqual(['ZONE head a']);
  runs[0].kill('SIGKILL'); expect(await until(() => isIn().length === 2)).toBe(true); expect(isIn()[1]).toBe('ZONE head b'); expect(await waits('head c')).toBe(true);
}, 60_000);

it('keeps the cores for the draw of the join: two pages, and no heavy run but its own', async () => {
  const day = { ROOM_LATER: '1' }; start('join of 16:30: the city x', 'strength', 1, day); expect(await until(() => isIn().length === 1)).toBe(true);
  for (const n of ['a', 'b', 'c']) start(`ZONE page ${n}`, 'pages', 1, day); expect(await until(() => isIn().length === 3)).toBe(true);
  start('ZONE giver head', 'strength', 1, day); expect(await waits('ZONE giver head')).toBe(true); await wait(5); expect(isIn().length).toBe(3); expect(isIn()).not.toContain('ZONE giver head');
  runs[0].kill('SIGKILL'); expect(await until(() => isIn().length === 5)).toBe(true); expect(isIn()).toContain('ZONE giver head');
}, 60_000);

it('lets nobody new in while the lead wants it still, but small checks, until the file he waits for is there', async () => {
  const file = join(folder, 'city.bin'), now = Date.now() / 1000; writeFileSync(join(folder, 'still.txt'), JSON.stringify({ why: 'the city is drawn', since: now, until: now + 300, file }));
  start('ZONE page', 'pages', 1); start('ZONE heads', 'strength', 1); start('tests: x', 'types', 1); expect(await until(() => isIn().includes('tests: x'))).toBe(true); await wait(6); expect(isIn()).toEqual(['tests: x']);
  writeFileSync(file, 'x'); expect(await until(() => isIn().length === 3)).toBe(true);
}, 60_000);

it('begins the stills run with the tool beside it, whichever copy asked, and asks for little', () => {
  const code = `import importlib.util,json; s=importlib.util.spec_from_file_location('room', ${JSON.stringify(ROOM)}); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); print(json.dumps([m.newest_stills(['node','/copy/tools/stills.mjs','--take'],4), m.newest_stills(['node','/copy/tools/other.mjs','--take'],4)]))`;
  const { STILLS_DIR: _, ...plain } = env() as NodeJS.ProcessEnv, [[stills, gb], other] = JSON.parse(spawnSync('/usr/bin/python3', ['-I', '-c', code], { env: plain, encoding: 'utf8' }).stdout);
  expect([stills[1], stills[2], gb]).toEqual([join(ROOM, '../../stills.mjs'), '--take', 4]); expect(other).toEqual([['node', '/copy/tools/other.mjs', '--take'], 4]);
});

it('hands over to the newest line tool, and lets nobody wait behind an older one', async () => {
  const text = readFileSync(ROOM, 'utf8'), now = Number(/^RULES = (\d+)/m.exec(text)![1]), newer = join(folder, 'newer.py');
  start('ZONE old', 'pages', 11); expect(await waits('ZONE old')).toBe(true); const at = join(folder, `${runs[0].pid}.json`);
  runs[0].kill('SIGSTOP'); writeFileSync(at, JSON.stringify({ ...JSON.parse(readFileSync(at, 'utf8')), rules: now - 1 }));
  start('plain', 'pages', 2); expect(await until(() => isIn().includes('plain'))).toBe(true); runs[0].kill('SIGCONT');
  writeFileSync(newer, text.replace(/^RULES = \d+/m, `RULES = ${now + 1}`).replace("p.add_argument('do'", "print('the newer one'); p.add_argument('do'"));
  expect(spawnSync('python3', ['-I', newer, 'list'], { env: env(), encoding: 'utf8' }).status).toBe(0); expect(list()).toMatch(/^the newer one/);
}, 60_000);

it('says who has held the lock too long, and that it stands still', async () => {
  const holder = spawn('python3', ['-I', '-c', `import fcntl,os,time; f=open(${JSON.stringify(join(folder, 'lock'))},'a+'); fcntl.flock(f,fcntl.LOCK_EX); f.truncate(0); f.write(str(os.getpid())); f.flush(); print('has it',flush=True); time.sleep(60)`]);
  await new Promise((done) => holder.stdout.once('data', done)); holder.kill('SIGSTOP');
  const look = spawnSync('python3', ['-I', ROOM, 'list'], { env: env({ ROOM_LOCK: '1' }), encoding: 'utf8', timeout: 15_000 }); holder.kill('SIGKILL');
  expect(look.status).toBe(75); expect(look.stderr).toContain(`Process ${holder.pid} holds it, AND STANDS STILL`);
  expect(list()).toContain('free for new runs');
}, 30_000);

it('lets the open zone go before the missions, and until the evening only strength runs for the join', async () => {
  const day = { ROOM_LATER: '1' }, big = start('big', 'types', 9, day); expect(await until(() => isIn().length === 1)).toBe(true);
  start('L16 M1 page', 'pages', 3, day); start('head', 'strength', 3, day); start('ZONE market', 'pages', 3, day); start('legs for the join', 'strength', 3, day); expect(await waits('legs for the join')).toBe(true); await wait(4);
  big.kill('SIGKILL'); expect(await until(() => isIn().length === 4)).toBe(true); expect(isIn().slice(1)).toEqual(['ZONE market', 'legs for the join', 'L16 M1 page']); expect(await waits('head')).toBe(true);
}, 60_000);

it('ends a page run after its time and says why, but not the stills for everybody', async () => {
  const short = { ROOM_LIMIT: '5' }; start('stills for everybody, kept open', 'pages', 1, short); start('long page', 'pages', 1, short); start('strong', 'strength', 1, short);
  expect(await until(() => isIn().length === 3)).toBe(true); expect(await until(() => log.some((line) => /ENDED BY THE LINE: a page run has/.test(line)), 30)).toBe(true);
  expect(await until(() => !/long page/.test(list()))).toBe(true); expect(list()).toMatch(/in .*kept open/); expect(list()).toMatch(/in .*strong/);
}, 60_000);

it('lets two small checks at a time in past the page runs, mission 1 first, and none beside or before a whole city', async () => {
  start('a', 'strength', 6); expect(await until(() => isIn().length === 1)).toBe(true);
  start('L16 M1 page', 'pages', 5); expect(await waits('L16 M1 page')).toBe(true);
  const b = start('tests: b', 'types', 1); expect(await until(() => isIn().includes('tests: b'))).toBe(true);
  start('types, 1 min', 'types', 1); expect(await until(() => isIn().includes('types, 1 min'))).toBe(true);
  start('tests: c', 'types', 1); start('L16 M3 tests', 'types', 1); start('L16 M1 tests', 'types', 1); start('tests, 9 min', 'types', 1);
  expect(await waits('tests, 9 min, process')).toBe(true); await wait(5); expect(isIn()).toHaveLength(3);
  b.kill('SIGKILL'); expect(await until(() => isIn().length === 4)).toBe(true); expect(isIn()[3]).toBe('L16 M1 tests');
  start('city', 'whole', 9); expect(await waits('city, process')).toBe(true); runs[3].kill('SIGKILL'); await wait(6); expect(isIn()).toHaveLength(4);
}, 150_000);

it('lets one type check of the whole project answer for all who wait for the same, also when it finds a fault', async () => {
  const tsc = join(folder, 'tsc'), out: string[] = []; writeFileSync(tsc, '#!/bin/sh\necho x >> "$0.runs"; sleep 5; echo "a.ts(1,1): error"; exit 2\n', { mode: 0o755 });
  const check = (name: string) => new Promise<number | null>((done) => { const run = spawn('python3', ['-I', ROOM, 'run', '--gb', '9', '--kind', 'types', '--what', name, '--', tsc, '--noEmit'], { env: env() }); run.stdout.on('data', (some) => out.push(String(some))); runs.push(run); run.on('exit', done); });
  const a = start('a', 'strength', 9); expect(await until(() => isIn().length === 1)).toBe(true);
  const codes = ['t1', 't2', 't3'].map(check); for (const t of ['t1', 't2', 't3']) expect(await waits(t)).toBe(true);
  a.kill('SIGKILL'); expect(await Promise.all(codes)).toEqual([2, 2, 2]);
  expect(readFileSync(`${tsc}.runs`, 'utf8')).toBe('x\n'); expect(out.join('').match(/a\.ts\(1,1\): error/g)).toHaveLength(3);
}, 150_000);

it('takes nobody for gone only because ps did not name it', () => {
  const said = spawnSync('python3', ['-I', '-c', `import importlib.util as u, os, subprocess
s = u.spec_from_file_location('room', ${JSON.stringify(ROOM)}); m = u.module_from_spec(s); s.loader.exec_module(m)
me = os.getpid(); ps = m.programs(); gone = subprocess.Popen(['/usr/bin/true']); gone.wait()
print(m.there({}, me, 'x'), m.there(ps, me, ps[me][1]), m.there(ps, me, 'another time'), m.there({}, gone.pid, 'x'))`], { env: env(), encoding: 'utf8' });
  expect(said.stdout.trim()).toBe('True True False False');
});

it('promises a run no more than a third above the most it held, once it has settled', async () => {
  const more = { ROOM_HOLDS: '1.5', ROOM_SETTLED: '25' };                      // 10 to give away; a asks for 8 of them and holds 1.5
  start('a', 'strength', 8, more); expect(await until(() => isIn().includes('a'))).toBe(true);
  start('b', 'strength', 6, more); expect(await waits('b, process')).toBe(true); await wait(3); expect(isIn()).toEqual(['a']);
  expect(await until(() => isIn().includes('b'), 60)).toBe(true);
  start('city', 'whole', 6, { ...more, ROOM_HOLDS: '1' }); expect(await until(() => isIn().includes('city'), 70)).toBe(true); await wait(12);
  start('c', 'strength', 3, more); expect(await waits('c, process')).toBe(true); await wait(6); expect(isIn()).not.toContain('c');   // the city keeps its 6
}, 120_000);

it('ends one program by its number with all below it, and only if the word is in its command', async () => {
  const run = (word: string) => spawnSync('python3', ['-I', ROOM, 'end', '--pid', String(mine.pid), '--what', word], { env: env(), encoding: 'utf8' });
  const mine = spawn('/bin/sh', ['-c', ': my own shake; sleep 71 & sleep 72']), other = spawn('/bin/sh', ['-c', ': my own shake; sleep 73']); runs.push(mine, other); await wait(1);
  const wrong = run('somebody else'); expect(wrong.status).not.toBe(0); expect(wrong.stderr).toMatch(/Nothing ended/); expect(mine.exitCode ?? mine.signalCode).toBe(null);
  expect(run('my own shake').stdout).toMatch(/3 of 3 programs ended/);
  expect(spawnSync('/bin/ps', ['-axo', 'command='], { encoding: 'utf8' }).stdout).not.toMatch(/^sleep 7[12]$/m); expect(other.exitCode ?? other.signalCode).toBe(null);
}, 60_000);

it('gives no turn while somebody has waited very long', async () => {
  const soon = { ROOM_LONG: '3' };
  start('a', 'strength', 4, soon); expect(await until(() => isIn().length === 1)).toBe(true);
  start('b', 'strength', 4, soon); expect(await until(() => isIn().length === 2)).toBe(true);
  start('strong', 'strength', 4, soon); expect(await waits('strong')).toBe(true); await wait(4);
  start('test', 'types', 3, soon); await wait(7);
  expect(list()).not.toMatch(/its turn/);
}, 60_000);

it('lets tests in beside a whole city that asked for less than 15 GB', async () => {
  const more = { ROOM_CITY: '1' };
  start('city', 'whole', 7, more); expect(await until(() => isIn().includes('city'))).toBe(true);
  start('test', 'types', 2, more); expect(await until(() => isIn().includes('test'))).toBe(true);
}, 60_000);

it('lets no test in beside the whole city, and the test holds up nobody', async () => {
  const city = { ROOM_CITY: '1' };
  start('test', 'types', 2, city); expect(await until(() => log.some((line) => /no test or type check goes in beside it/.test(line)))).toBe(true);
  start('strong', 'strength', 3, city); expect(await until(() => isIn().includes('strong'))).toBe(true);
  expect(isIn()).toEqual(['strong']);
}, 60_000);

it('tells a run that holds more than twice what it asked for, and stops it above three times, with its reason', async () => {
  const much = start('much', 'strength', 2, { ROOM_HOLDS: '5' }), far = start('far too much', 'strength', 2, { ROOM_HOLDS: '6.5' }), fine = start('fine', 'strength', 2, { ROOM_HOLDS: '3.9' });
  let ended = 0; far.on('close', () => { ended = Date.now(); });
  expect(await until(() => ended > 0)).toBe(true);                             // (closed: the watcher let go of its output too)
  expect(log.some((line) => /^STOPPED BY THE LINE FOR MEMORY: this run held 6\.5 GB and had asked for 2; above 6 it is ended/.test(line))).toBe(true);
  expect(await until(() => log.some((line) => /^MEMORY: this run holds 5\.0 GB and had asked for 2\. Above 6/.test(line)))).toBe(true);
  expect(log.filter((line) => /^MEMORY/.test(line) && !/holds (5\.0|6\.5) GB/.test(line))).toEqual([]);
  expect([much.exitCode, much.signalCode, fine.exitCode, fine.signalCode]).toEqual([null, null, null, null]);
}, 60_000);

it('keeps the time already waited for a run that is ended while it waits and started again under the same name', async () => {
  start('a', 'strength', 7); expect(await until(() => isIn().length === 1)).toBe(true);
  const b = start('b', 'strength', 6); expect(await waits('b, process')).toBe(true); const came = (run: ChildProcess) => JSON.parse(readFileSync(join(folder, `${run.pid}.json`), 'utf8')).came, was = came(b);
  start('c', 'strength', 6); expect(await waits('c, process')).toBe(true); b.kill('SIGKILL'); await wait(3);
  const again = start('b', 'strength', 6), other = start('d', 'strength', 6); expect(await waits('b, process')).toBe(true); expect(await waits('d, process')).toBe(true);
  expect(came(again)).toBe(was); expect(came(other)).toBeGreaterThan(was + 3);
}, 60_000);

it('goes before a waiting test of the oldest rules, which would stand first and keep everybody out beside the whole city', async () => {
  const more = { ROOM_CITY: '1' };
  start('w', 'whole', 4, more); expect(await until(() => isIn().includes('w'))).toBe(true);
  start('a', 'strength', 5, more); expect(await until(() => isIn().includes('a'))).toBe(true);
  const old = spawn('/bin/sleep', ['60']); runs.push(old); const b = start('b', 'types', 2, more); expect(await waits('b, process')).toBe(true);
  const like = JSON.parse(readFileSync(join(folder, `${b.pid}.json`), 'utf8')), born = JSON.parse(spawnSync('python3', ['-I', '-c', `import sys, json; sys.path.insert(0, ${JSON.stringify(join(ROOM, '..'))}); import room; print(json.dumps(room.programs()[${old.pid}][1]))`]).stdout.toString()); delete like.renews;
  writeFileSync(join(folder, `${old.pid}.json`), JSON.stringify({ ...like, pid: old.pid, by: old.pid, born, what: 'the old one', came: like.came - 3000 }));
  expect(await waits('the old one, process')).toBe(true); runs[1].kill('SIGKILL'); expect(await until(() => isIn().includes('b'))).toBe(true); expect(list()).toMatch(/waits .*the old one/);
}, 60_000);

it('begins again with a newer room.py while it waits, and keeps its place', async () => {
  const own = join(folder, 'room.py'), text = readFileSync(ROOM, 'utf8'); writeFileSync(own, text);
  const a = start('a', 'strength', 7); expect(await until(() => isIn().length === 1)).toBe(true);
  const b = spawn('python3', ['-I', own, 'run', '--gb', '6', '--kind', 'strength', '--what', 'b', '--', '/bin/sh', '-c', 'echo "in b"; exec sleep 60'], { env: env() }); runs.push(b);
  for (const out of [b.stdout, b.stderr]) out.on('data', (some) => log.push(...String(some).trim().split('\n')));
  expect(await waits('b, process')).toBe(true); const entry = () => JSON.parse(readFileSync(join(folder, `${b.pid}.json`), 'utf8')), came = entry().came;
  writeFileSync(own, 'this is ( no program'); await wait(4); expect(list()).toMatch(/waits .*b, process/);
  writeFileSync(own, text.replace("print(f'{how}, after", "print(f'newer: {how}, after")); await wait(4); expect(entry().came).toBe(came);
  a.kill('SIGKILL'); expect(await until(() => isIn().includes('b'))).toBe(true);
  expect(log.some((line) => line.startsWith('newer: In'))).toBe(true); expect(entry().state).toBe('in');
}, 60_000);

it('lets a waiting run ask for less and keep its place', async () => {
  start('a', 'strength', 7); expect(await until(() => isIn().length === 1)).toBe(true);
  const b = start('b', 'strength', 6); expect(await waits('b, process')).toBe(true);
  const less = (gb: string) => spawnSync('python3', ['-I', ROOM, 'less', '--pid', String(b.pid), '--gb', gb], { env: env() }).status;
  await wait(3); expect(isIn()).toEqual(['a']);
  expect(less('8')).toBe(1); expect(less('2')).toBe(0);
  expect(await until(() => isIn().includes('b'))).toBe(true);
}, 40_000);

it('writes down the most that a run held, and says what to ask for next time', async () => {
  const run = start('piece', 'strength', 4, { ROOM_HOLDS: '1.3' }); expect(await until(() => isIn().length === 1)).toBe(true);
  await wait(5); run.kill('SIGKILL');
  const peaks = () => spawnSync('python3', ['-I', ROOM, 'peaks'], { env: env(), encoding: 'utf8' }).stdout;
  expect(await until(() => /held +1\.3 GB at most, asked 4: ask for 2 .*piece/.test(peaks()))).toBe(true);
}, 40_000);

it('lets a run that asked for 24 GB hold them, and stops one that asked for 8 above 20', async () => {
  const wide = { ROOM_TOTAL: '80' };
  const whole = start('whole', 'whole', 24, { ...wide, ROOM_HOLDS: '23' }), other = start('other', 'strength', 8, { ...wide, ROOM_HOLDS: '21' });
  expect(await until(() => other.signalCode === 'SIGTERM')).toBe(true); await wait(4);
  expect([whole.exitCode, whole.signalCode]).toEqual([null, null]);
}, 60_000);

it('lets nobody in while memory is moved to the swap file, and counts nothing of a full one as free', async () => {
  start('before', 'strength', 2); expect(await until(() => isIn().length === 1)).toBe(true);
  start('meanwhile', 'strength', 2, { ROOM_MOVED: '900' });                      // 900 more pages there than a moment ago
  expect(await until(() => log.some((line) => /memory is being moved to the swap file/.test(line)))).toBe(true);
  expect(isIn()).toEqual(['before']);
  expect(await until(() => isIn().includes('meanwhile'), 45)).toBe(true);        // and nothing more since
  const free = (swap: string) => spawnSync('python3', ['-I', ROOM, 'list'], { env: env({ ROOM_SWAP: swap }), encoding: 'utf8' }).stdout.split(' GB')[0];
  expect([free('0'), free('7'), free('9')]).toEqual(['6', '10', '6']);          // 7 / 2 = 3.5 more, and above 8 none
}, 150_000);

it('asks the browsers of a run that is in for their address, so that they do not close themselves, and nobody else\'s', async () => {
  const home = mkdtempSync('/tmp/nd-'), at = join(home, '.agent-browser'), fake = join(home, 'agent-browser.cjs'); mkdirSync(at); try {      // (a socket's path is 104 letters at most)
    writeFileSync(fake, `const [, , at, name] = process.argv, fs = require('node:fs');
      require('node:net').createServer((s) => s.on('data', (d) => { fs.appendFileSync(at + '/' + name + '.asked', d); s.end('{}\\n'); })).listen(at + '/' + name + '.sock', () => fs.writeFileSync(at + '/' + name + '.pid', String(process.pid)));`);
    const browser = `"${process.execPath}" "${fake}" "${at}"`, more = { HOME: home, ROOM_KEEP: '1', ROOM_HOLDS: '1' };
    const run = spawn('python3', ['-I', ROOM, 'run', '--gb', '2', '--kind', 'pages', '--what', 'film', '--', '/bin/sh', '-c', `${browser} own & ROOM_PLACE=1 ${browser} other & wait`], { env: env(more), detached: true });
    try {
      expect(await until(() => existsSync(join(at, 'own.asked')), 40)).toBe(true);
      expect(readFileSync(join(at, 'own.asked'), 'utf8')).toBe('{"id":"line","action":"url"}\n'.repeat(readFileSync(join(at, 'own.asked'), 'utf8').split('\n').length - 1));
      expect(existsSync(join(at, 'other.pid'))).toBe(true); expect(existsSync(join(at, 'other.asked'))).toBe(false);
    } finally { process.kill(-run.pid!, 'SIGKILL'); }
  } finally { rmSync(home, { recursive: true, force: true }); }
}, 60_000);
