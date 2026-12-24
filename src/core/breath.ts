// Work that is too long for one picture, written as a generator that says `yield` wherever it may stop for a moment.
//   atOnce(work())        all of it now
//   between(work())       a few milliseconds a picture while the game is on the screen; at once while the page still loads, when nobody sees a jerk
//   turn()                ends in a picture that has nothing else to do: for a piece that can't be cut up, such as a body
// All of it has ONE purse. Each work once took its 4 ms for itself, and on the way down into the market ten of them did so in the same picture, beside
// two bodies and a new shader: pictures of 50 to 130 ms (24 December 2026).
/** ms of a picture that all such work together may take; and twice that once somebody has waited LONG (ms) */
const SHARE = 4, LONG = 1500;
/** he sees the game. Not while the page loads, nor on the way from one place to the next: the page says so (pages/one/page.ts) */
export const seen = (): boolean => typeof document !== 'undefined' && document.documentElement?.dataset?.shown === 'yes';
const picture = (): Promise<void> => new Promise((r) => { const go = (): void => { clearTimeout(bell); r(); }, bell = setTimeout(go, 100); requestAnimationFrame(go); });

/** `goes`: works until then (ms), and says whether it is done. `whole`: what comes after it can't be cut up */
interface Job { since: number; whole: boolean; goes(until: number): boolean }
const jobs: Job[] = []; let runs = false, taken = -Infinity;
/** The next picture has something large to do already, a new shader: nothing else goes into it (look/turns.ts) */
export const takes = (): void => { taken = performance.now(); };
/** does the next picture get a piece that can't be cut up? */
export const full = (): boolean => !!jobs[0]?.whole;

async function pump(): Promise<void> {
  runs = true;
  try {
    while (jobs.length) {
      await picture(); if (seen() && performance.now() - taken < 100) { taken = -Infinity; continue; }
      const now = performance.now(), until = !seen() ? Infinity : now + (now - Math.min(...jobs.map((j) => j.since)) > LONG ? 2 * SHARE : SHARE);
      // (whoever is done goes on with what he has got, a mesh to build as a rule, and that is for this picture too: so nobody comes after him. With nobody looking, all of them do)
      do { const job = jobs.shift()!; if (!job.goes(until)) { jobs.push(job); break; } } while (jobs.length && !seen());
    }
  } finally { runs = false; }
}
const joins = (job: Job): void => { jobs.push(job); if (!runs) void pump(); };

export function atOnce<T>(work: Generator<undefined, T>): T { for (let is = work.next(); ; is = work.next()) if (is.done) return is.value; }
export async function between<T>(work: Generator<undefined, T>): Promise<T> {
  // (whoever begins behind the cover goes on so until it is gone)
  while (!seen()) { const is = work.next(); if (is.done) return is.value; }
  return new Promise<T>((yes, no) => joins({ since: performance.now(), whole: false, goes(until) {
    try { do { const is = work.next(); if (is.done) { yes(is.value); return true; } } while (performance.now() < until); return false; } catch (e) { no(e); return true; }
  } }));
}
export const turn = (): Promise<void> => (seen() ? new Promise((yes) => joins({ since: performance.now(), whole: true, goes() { yes(); return true; } })) : Promise.resolve());
