// The timing lock. A timing holds it alone. Builds, tests and captures share it, so they wait for a
// timing to end, and a timing waits for them. While a timing waits no new job gets in before it, but
// only for a minute: then it lets them in for a minute and tries again, so one long job cannot hold up
// everybody.
import { Busy, Refused, sleep, withLock } from './repo.mjs';

/** Run something heavy that would spoil a timing. */
export async function quiet(work, say = console.log, what = '') {
  await withLock('timing-gate', () => {}, say, { what });
  return withLock('timing', work, say, { shared: true, what });
}

/** Run a timing with nothing heavy beside it. */
export async function alone(work, say = console.log, what = '', minute = Number(process.env.TIMING_PATIENCE ?? 60)) {
  for (const started = Date.now(); Date.now() - started < 60 * 60_000;) {
    try {
      return await withLock('timing-gate', () => withLock('timing', work, say, { what, patience: minute }), say, { what });
    } catch (error) { if (!(error instanceof Busy)) throw error; }
    say('A long job is still running. Letting others in for a minute, then trying again.');
    sleep(minute * 1000);
  }
  throw new Refused('No quiet moment in an hour. Ask the lead for a quiet hour.');
}
