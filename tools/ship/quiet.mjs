// The timing lock. A timing holds it alone. Builds, tests and captures share it, so they wait for a
// timing to end, and a timing waits for them. While a timing waits no new job gets in before it, but
// only for a minute. If a long job is still running then, every timing on the Mac rests for five
// minutes, so that the others get on with their work. Timings that wait go one straight after another.
import { spawn, spawnSync } from 'node:child_process';
import { statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Busy, Refused, own, sleep, withLock } from './repo.mjs';

const MINUTE = Number(process.env.TIMING_PATIENCE ?? 60), REST = 5 * MINUTE * 1000, tried = join(own, 'timing.tried');
/** how long all timings rest yet, since one of them waited in vain (ms) */
const rests = () => { try { return Math.max(0, statSync(tried).mtimeMs + REST - Date.now()); } catch { return 0; } };

/**
 * A place in the line for heavy runs (room.py): only as many at once as fit into this Mac's memory. It is taken before the
 * timing lock and never while holding it, or the two lines would wait for each other. What runs inside a place does not queue.
 */
export async function withRoom(work, what, { gb, kind, small = false }) {
  if (process.platform !== 'darwin' || process.env.ROOM_PLACE) return work();
  const tool = ['-I', join(import.meta.dirname, 'room.py')], me = ['--pid', String(process.pid)];
  const code = await new Promise((done) => spawn('/usr/bin/python3', [...tool, 'take', ...me, '--gb', String(gb), '--kind', kind, '--what', what || 'a run', ...(small ? ['--small'] : [])], { stdio: ['ignore', 'inherit', 'inherit'] }).on('error', () => done(1)).on('close', done));
  if (code) console.error('The line for memory did not answer. Going on without it.');
  process.env.ROOM_PLACE = String(process.pid);
  // (a browser that a tool leaves open closes itself after a minute without a command; a long command counts as one)
  process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS = '60000';
  try { return await work(); } finally { delete process.env.ROOM_PLACE; spawnSync('/usr/bin/python3', [...tool, 'drop', ...me]); }
}
/** What a page with its browser takes, and what tests or a type check take (measured: up to 4.3, mostly under 3; tests 0.5 in the middle and 1.3 at most, 49 runs; types 1.2). */
export const PAGE = { gb: 3, kind: 'pages' }, CHECK = { gb: 1.5, kind: 'types' };
/** Up to three test files, without a type check: these may use the small door (room.py). */
export const FEW = { gb: 1.2, kind: 'types', small: true };

/** Run something heavy that would spoil a timing. */
export async function quiet(work, say = console.log, what = '', room = CHECK) {
  return withRoom(async () => {
    await withLock('timing-gate', () => {}, say, { what });
    return withLock('timing', work, say, { shared: true, what });
  }, what, room);
}

/** The types of the whole project and nothing else: 3 seconds and 1.2 GB (measured). For so little nobody waits in the line
 *  for memory; they go beside it, one at a time, and one more
 *  under a lock of its own: the check for everybody (tools/types.mjs). */
export async function typesOnly(work, say = console.log, what = '', run = quiet, lock = 'types') {
  const had = process.env.ROOM_PLACE; process.env.ROOM_PLACE ||= '-1';
  try { return await withLock(lock, () => run(work, say, what), say, { what }); } finally { if (had === undefined) delete process.env.ROOM_PLACE; }
}

/** For a quiet window: it is first in line until it opens. Runs already going finish, new ones wait behind it, and it does
 *  not rest. After `giveUp` minutes it throws Busy and lets everybody in. */
export async function first(work, say = console.log, what = '', giveUp = 5) {
  const until = Date.now() + giveUp * 60_000, left = () => Math.max(1, (until - Date.now()) / 1000);
  // (those it holds keep their places in the line for memory: what it runs must not wait behind them)
  const free = () => { process.env.ROOM_PLACE ||= '-1'; return work(); };
  try {
    return await withLock('timing-gate', () => withLock('timing', free, say, { what, patience: left() }), say, { what, patience: left() });
  } catch (error) { if (error instanceof Busy) writeFileSync(tried, ''); throw error; }
}

/** Run a timing with nothing heavy beside it. */
export async function alone(work, say = console.log, what = '', patience = MINUTE) {
  const once = () => { if (rests()) throw new Busy(); return withLock('timing', work, say, { what, patience }).catch((error) => { if (error instanceof Busy) writeFileSync(tried, ''); throw error; }); };
  for (const started = Date.now(); Date.now() - started < 60 * 60_000;) {
    if (!rests()) try { return await withRoom(() => withLock('timing-gate', once, say, { what }), what, PAGE); } catch (error) { if (!(error instanceof Busy)) throw error; }
    say(`A long job is still running. Letting the others in for ${Math.ceil(rests() / 60_000)} min, then trying again.`);
    sleep(rests() + Math.random() * 500);
  }
  throw new Refused('No quiet moment in an hour. Take a quiet window: tools/quiet-window.mjs.');
}
