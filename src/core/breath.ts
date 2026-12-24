// Work that is too long for one picture, written as a generator that says `yield` wherever it may stop for a moment.
//   atOnce(work())        all of it now
//   between(work())       a few milliseconds a picture while the game is on the screen; at once while the page still loads, when nobody sees a jerk
//   each(all, does)       the same for a list: does(it) for each of them
//   turn()                ends at the beginning of a picture's share: for a piece that can't be cut up, such as a kit. If it was a small one, the next comes in the same picture
// All of it has ONE purse. Each work once took its 4 ms for itself, and on the way down into the market ten of them did so in the same picture, beside
// two bodies and a new shader: pictures of 50 to 130 ms (24 December 2026).
/** ms of a picture that all such work together may take, or a quarter of the picture where pictures take longer, at most MOST; and twice that once somebody has waited LONG (ms): with 1.5 s for LONG the market stood up to 2 s later than before */
const SHARE = 4, MOST = 10, LONG = 400;
/** as long as pictures take just now (ms) */ let long = 16;
const share = (waited: number): number => Math.min(MOST, Math.max(SHARE, long / 4) * (waited > LONG ? 2 : 1));
/** he sees the game. Not while the page loads, nor on the way from one place to the next: the page says so (pages/one/page.ts) */
export const seen = (): boolean => typeof document !== 'undefined' && document.documentElement?.dataset?.shown === 'yes';
const picture = (): Promise<void> => new Promise((r) => { const go = (): void => { clearTimeout(bell); r(); }, bell = setTimeout(go, 100); requestAnimationFrame(go); });

/** `goes`: works until then (ms), and says whether it is done. `whole`: what comes after it can't be cut up */
interface Job { since: number; whole: boolean; goes(until: number): boolean }
/** whoever is done has gone on with what he has got by then, a mesh to lay as a rule: that is for this picture's share too */
const after = (): Promise<void> => new Promise((r) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); r(); }; port2.postMessage(0); });
const jobs: Job[] = []; let runs = false, taken = -Infinity;
/** The next picture has something large to do already, a new shader: nothing else goes into it (look/turns.ts) */
export const takes = (): void => { taken = performance.now(); };
/** does the next picture get a piece that can't be cut up? */
export const full = (): boolean => !!jobs[0]?.whole;

async function pump(): Promise<void> {
  runs = true;
  try {
    while (jobs.length) {
      const was = performance.now(); await picture(); long += (Math.min(100, performance.now() - was) - long) / 8; if (seen() && performance.now() - taken < 100) { taken = -Infinity; continue; }
      const now = performance.now(), until = !seen() ? Infinity : now + share(now - Math.min(...jobs.map((j) => j.since)));
      do { const job = jobs.shift()!; if (!job.goes(until)) { jobs.push(job); break; } if (seen()) await after(); } while (jobs.length && (!seen() || performance.now() < until));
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
/** One thing after the other: what a kit is laid out of. Only a long list is cut, after every WHOLE ms: with a turn for each single thing the kits held up the rest, and a district stood later */
export const each = <T>(all: Iterable<T>, does: (it: T) => void): Promise<void> => between(some(all, does));
const WHOLE = 12;
export function* some<T>(all: Iterable<T>, does: (it: T) => void): Generator<undefined, void> { let t = performance.now(); for (const it of all) { if (performance.now() - t > WHOLE) { yield; t = performance.now(); } does(it); } }
export const turn = (): Promise<void> => (seen() ? new Promise((yes) => joins({ since: performance.now(), whole: true, goes() { yes(); return true; } })) : Promise.resolve());
/** Work that goes on piece by piece, and that somebody may need at once before it is done: now() does what is left of it there and then */
export class Slowly<T> {
  /** once it is done */ is?: T;
  constructor(private readonly work: Generator<undefined, T>) {}
  private step(): boolean { if (this.is === undefined) { const is = this.work.next(); if (is.done) this.is = is.value; } return this.is !== undefined; }
  now(): T { while (!this.step()) { /* on */ } return this.is!; }
  /** in the pictures to come */ soon(): Promise<T> { const { is, step } = { is: () => this.is!, step: () => this.step() }; return between((function* () { while (!step()) yield; return is(); })()); }
}
