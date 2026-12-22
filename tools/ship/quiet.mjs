// The timing lock. A timing holds it alone. Builds, tests and captures share it, so they wait for a
// timing to end, and a timing waits for them. Once a timing is waiting, no new job gets in before it.
import { withLock } from './repo.mjs';

/** Run something heavy that would spoil a timing. */
export async function quiet(work, say = console.log, what = '') {
  await withLock('timing-gate', () => {}, say, { what });
  return withLock('timing', work, say, { shared: true, what });
}

/** Run a timing with nothing heavy beside it. */
export const alone = (work, say = console.log, what = '') =>
  withLock('timing-gate', () => withLock('timing', work, say, { what }), say, { what });
