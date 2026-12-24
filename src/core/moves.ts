// The moment he can move. What only makes a picture finer is fetched after it, so that nobody waits for that.
// While the cover is up, `loading` is on the page's body (pages/one/page.ts); a page without a cover has no such moment, and everything comes at once.
const covered = (): boolean => typeof document !== 'undefined' && !!document.body?.classList.contains('loading');
/** ms after the cover is gone: the first moment is full of other things */ const AFTER = 1500;
let next: Promise<void> | null = null, moved = false;
/** can he move, or could he before? From then on a cover is the one of a scene or a journey */
export const hasMoved = (): boolean => (moved ||= !covered());
/** when he can, and the first moment is over */
export const onceHeMoves = (): Promise<void> => !covered() ? Promise.resolve() : next ??= new Promise((r) => {
  const { body } = document, eye = new MutationObserver(() => { if (covered()) return; eye.disconnect(); moved = true; setTimeout(() => { next = null; r(); }, AFTER); });
  eye.observe(body, { attributes: true, attributeFilter: ['class'] });
});
