// Many ask how our runs stand, and GitHub is asked once (tools/gh-runs.mjs). `gh` is a false one here: it writes down each question and answers as the test wants.
import { execFile } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';

const TOOL = resolve(import.meta.dirname, '../../tools/gh-runs.mjs'); let at = '';
const RUNS = { workflow_runs: [{ id: 7, name: 'Walk', path: '.github/workflows/walk.yml', status: 'completed', conclusion: 'success', extra: 'x' }, { id: 8, name: 'Tests', path: '.github/workflows/tests.yml', status: 'queued' }] };
beforeEach(() => {
  at = mkdtempSync(join(tmpdir(), 'gh-runs-')); mkdirSync(join(at, 'bin')); mkdirSync(join(at, 'kept'));
  writeFileSync(join(at, 'bin/gh'), `#!${process.execPath}
const { appendFileSync, readFileSync } = require('node:fs'), args = process.argv.slice(2); appendFileSync(${JSON.stringify(join(at, 'asked'))}, JSON.stringify(args) + '\\n');
const a = JSON.parse(readFileSync(${JSON.stringify(join(at, 'answer.json'))}, 'utf8')), is = a[args.some((x) => /If-None-Match/.test(x)) && a.same ? 'same' : args.some((x) => /runs\\?/.test(x)) ? 'list' : 'other'];
setTimeout(() => { process.stdout.write(is.out ?? ''); process.stderr.write(is.err ?? ''); process.exitCode = is.code ?? 0; }, is.ms ?? 300);
`); chmodSync(join(at, 'bin/gh'), 0o755);
});
afterEach(() => { rmSync(at, { recursive: true, force: true }); });
const answers = (a: object): void => { writeFileSync(join(at, 'answer.json'), JSON.stringify(a)); }, asked = (): string[][] => { try { return readFileSync(join(at, 'asked'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as string[]); } catch { return []; } };
const head = (status: string, more: Record<string, string> = {}): string => `HTTP/2.0 ${status}\r\n${Object.entries(more).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`, list = { out: head('200 OK', { Etag: 'W/"one"' }) + JSON.stringify(RUNS) };
/** a process of its own, as all the walks are */
const caller = (code: string): Promise<string> => new Promise((done, no) => { execFile(process.execPath, ['--input-type=module', '-e', `import * as g from ${JSON.stringify(TOOL)}; ${code}`], { env: { ...process.env, PATH: `${join(at, 'bin')}${delimiter}${process.env.PATH}`, GH_RUNS_AT: join(at, 'kept') } }, (e, out, err) => { if (e) no(new Error(err || e.message)); else done(out.trim()); }); });
const kept = (file: string): string => join(at, 'kept', file), ages = (s: number): void => { const is = JSON.parse(readFileSync(kept('runs.json'), 'utf8')) as { at: number }; writeFileSync(kept('runs.json'), JSON.stringify({ ...is, at: Date.now() - s * 1000 })); };

it('twenty ask at once: one question, and the same answer for all', async () => {
  answers({ list: { ...list, ms: 1200 } }); const all = await Promise.all(Array.from({ length: 20 }, () => caller('console.log(JSON.stringify((await g.runs()).map((r) => [r.id, r.status])))')));
  expect(new Set(all)).toEqual(new Set(['[[7,"completed"],[8,"queued"]]'])); expect(asked()).toHaveLength(1);
}, 60_000);
it('asks again only when the list is old, and then with the mark of the last answer', async () => {
  answers({ list, same: { out: head('304 Not Modified'), err: 'gh: HTTP 304', code: 1 } }); const one = 'console.log((await g.runs()).length)';
  expect(await caller(one)).toBe('2'); expect(await caller(one)).toBe('2'); expect(asked()).toHaveLength(1);
  ages(30); expect(await caller(one)).toBe('2'); expect(asked()).toHaveLength(2); expect(asked()[1]).toContain('If-None-Match: W/"one"'); expect(await caller(one)).toBe('2'); expect(asked()).toHaveLength(2);
}, 60_000);
it('after a limit nobody asks, for as long as the answer says and a minute at least', async () => {
  const quick = "try { await g.runs({ waits: false }); console.log('came'); } catch (e) { console.log(e instanceof g.Shut); }", until = (): number => (JSON.parse(readFileSync(kept('shut.json'), 'utf8')) as { until: number }).until - Date.now();
  answers({ list: { out: head('403 Forbidden', { 'Retry-After': '5' }) + '{"message":"You have exceeded a secondary rate limit"}', err: 'gh: HTTP 403', code: 1 } });
  expect(await Promise.all(Array.from({ length: 8 }, () => caller(quick)))).toEqual(Array.from({ length: 8 }, () => 'true')); expect(asked()).toHaveLength(1); expect(until()).toBeGreaterThan(50_000);
  rmSync(kept('shut.json')); answers({ list: { out: head('403 Forbidden', { 'X-Ratelimit-Remaining': '0', 'X-Ratelimit-Reset': String(Math.round(Date.now() / 1000) + 900) }), err: 'gh: API rate limit exceeded for user ID 1. (HTTP 403)', code: 1 } });
  expect(await caller(quick)).toBe('true'); expect(asked()).toHaveLength(2); expect(until()).toBeGreaterThan(800_000);
}, 60_000);
it('goes on by itself once it is open again, and has said why it waited in one line', async () => {
  answers({ list }); writeFileSync(kept('shut.json'), JSON.stringify({ until: Date.now() + 2500, why: 'too many questions' })); const said = (await caller('console.log((await g.runs()).length)')).split('\n'); expect(said).toHaveLength(2); expect(said[0]).toContain('too many questions'); expect(said[1]).toBe('2'); expect(asked()).toHaveLength(1);
}, 60_000);
it('whoever died while he asked stops nobody', async () => {
  answers({ list }); writeFileSync(kept('lock'), `999999 ${Date.now()} x`); expect(await caller('console.log((await g.runs()).length)')).toBe('2'); expect(asked()).toHaveLength(1);
}, 60_000);
it('a run that has ended costs nothing more, and its log is asked for once', async () => {
  answers({ list, other: { out: JSON.stringify({ jobs: [{ id: 3, conclusion: 'success' }] }) } }); expect(await caller('const r = await g.ended(7), t = await g.told(7); console.log(r.conclusion, t.job.id, t.lines.length)')).toBe('success 3 1'); expect(asked()).toHaveLength(3);
}, 60_000);
