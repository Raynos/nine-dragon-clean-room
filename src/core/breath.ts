// Work that is too long for one picture, written as a generator that says `yield` wherever it may stop for a moment.
//   atOnce(work())        all of it now
//   between(work())       a few milliseconds a picture while the game is on the screen; at once while the page still loads, when nobody sees a jerk
/** ms of a picture that such work may take */
const SHARE = 4;
/** he sees the game. Not while the page loads, nor on the way from one place to the next: the page says so (pages/one/page.ts) */
export const seen = (): boolean => typeof document !== 'undefined' && document.documentElement?.dataset?.shown === 'yes';
const picture = (): Promise<void> => new Promise((r) => { const go = (): void => { clearTimeout(bell); r(); }, bell = setTimeout(go, 100); requestAnimationFrame(go); });

export function atOnce<T>(work: Generator<undefined, T>): T { for (let is = work.next(); ; is = work.next()) if (is.done) return is.value; }
export async function between<T>(work: Generator<undefined, T>): Promise<T> {
  if (seen()) await picture();
  for (let is = work.next(), since = performance.now(); ; is = work.next()) {
    if (is.done) return is.value;
    if (seen() && performance.now() - since > SHARE) { await picture(); since = performance.now(); }
  }
}
