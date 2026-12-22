// The timing lock. A timing holds it alone. Builds, tests and captures share it, so they wait for a
// timing to end, and a timing waits for them. While a timing waits no new job gets in before it, but
// only for a minute. If a long job is still running then, every timing on the Mac rests for five
// minutes, so that the others get on with their work. Timings that wait go one straight after another.
import { statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Busy, Refused, own, sleep, withLock } from './repo.mjs';

const MINUTE = Number(process.env.TIMING_PATIENCE ?? 60), REST = 5 * MINUTE * 1000, tried = join(own, 'timing.tried');
/** how long all timings rest yet, since one of them waited in vain (ms) */
const rests = () => { try { return Math.max(0, statSync(tried).mtimeMs + REST - Date.now()); } catch { return 0; } };

/** Run something heavy that would spoil a timing. */
export async function quiet(work, say = console.log, what = '') {
  await withLock('timing-gate', () => {}, say, { what });
  return withLock('timing', work, say, { shared: true, what });
}

/** For a quiet window: it is first in line until it opens. Runs already going finish, new ones wait behind it, and it does
 *  not rest. After `giveUp` minutes it throws Busy and lets everybody in. */
export async function first(work, say = console.log, what = '', giveUp = 5) {
  const until = Date.now() + giveUp * 60_000, left = () => Math.max(1, (until - Date.now()) / 1000);
  try {
    return await withLock('timing-gate', () => withLock('timing', work, say, { what, patience: left() }), say, { what, patience: left() });
  } catch (error) { if (error instanceof Busy) writeFileSync(tried, ''); throw error; }
}

/** Run a timing with nothing heavy beside it. */
export async function alone(work, say = console.log, what = '', patience = MINUTE) {
  const once = () => { if (rests()) throw new Busy(); return withLock('timing', work, say, { what, patience }).catch((error) => { if (error instanceof Busy) writeFileSync(tried, ''); throw error; }); };
  for (const started = Date.now(); Date.now() - started < 60 * 60_000;) {
    if (!rests()) try { return await withLock('timing-gate', once, say, { what }); } catch (error) { if (!(error instanceof Busy)) throw error; }
    say(`A long job is still running. Letting the others in for ${Math.ceil(rests() / 60_000)} min, then trying again.`);
    sleep(rests() + Math.random() * 500);
  }
  throw new Refused('No quiet moment in an hour. Take a quiet window: tools/quiet-window.mjs.');
}
