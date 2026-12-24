// The moment he can move. What only makes a picture finer is fetched after it, so that nobody waits for that.
// While the cover is up, `loading` is on the page's body (pages/one/page.ts); a page without a cover has no such moment, and everything comes at once.
const covered = (): boolean => typeof document !== 'undefined' && !!document.body?.classList.contains('loading');
/** ms after the cover is gone: the first moment is full of other things */ const AFTER = 1500;
let next: Promise<void> | null = null;
/** can he move already? */
export const canMove = (): boolean => !covered();
/** when he can, and the first moment is over */
export const onceHeMoves = (): Promise<void> => !covered() ? Promise.resolve() : next ??= new Promise((r) => {
  const { body } = document, eye = new MutationObserver(() => { if (covered()) return; eye.disconnect(); setTimeout(() => { next = null; r(); }, AFTER); });
  eye.observe(body, { attributes: true, attributeFilter: ['class'] });
});
const lanes: Promise<unknown>[] = [Promise.resolve(), Promise.resolve(), Promise.resolve(), Promise.resolve()]; let n = 0;
/** once he can move, four at a time, in the order they are given. One that fails holds up nobody */
export const inTurn = (work: () => Promise<unknown>): void => { const i = n++ % lanes.length; lanes[i] = lanes[i]!.then(onceHeMoves).then(work).catch((e: unknown) => { console.warn('something finer did not come:', e); }); };
let up: Promise<unknown> = Promise.resolve();
/** what costs the machine something while he plays, unpacking and sending to the graphics card: one thing after the other, with a rest of so many ms after each */
export const gently = <T>(work: () => Promise<T> | T, rest = 60): Promise<T> => { const mine = up.then(work); up = mine.catch(() => {}).then(() => new Promise((r) => setTimeout(r, rest))); return mine; };
