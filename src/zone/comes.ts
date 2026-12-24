// A file that did not come: the server was busy for a moment, or the line broke. (A district's look has its own way: city/again.ts.)
/** what Chrome, Firefox, Safari and the build's own loader say when a script or its style does not come; what they say of any other file on a broken line; and what our own loaders say of a busy server or a picture
 *  (look/plain.ts). Each file has been asked for four times by then (pages/one/index.html). One that is not there (404) is not among them: it won't come later either */
const GONE = /dynamically imported module|importing a module|unable to preload|failed to fetch|load failed|network ?error|picture did not come|(?:: |answered )(?:429|5\d\d)\b/i;
export const didNotCome = (e: unknown): boolean => GONE.test(e instanceof Error ? e.message : String(e));

/** What there is only one of in the city (its parts, a story, its irons) is asked for again at once, for nothing asks for it later: on 23 December 2026 one busy answer (503) left a whole
 *  visit without its signposts. `rest`: ms before each further try */
export async function comes<T>(get: () => Promise<T>, rest: readonly number[] = [700, 2500, 6000], sleep = (ms: number): Promise<unknown> => new Promise((r) => { setTimeout(r, ms); })): Promise<T> {
  for (const ms of rest) try { return await get(); } catch (e) { if (!didNotCome(e)) throw e; await sleep(ms); }
  return get();
}
