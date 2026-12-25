// A film whose line broke, or that came when the server was busy, is asked for again and goes on where it was. The browser itself gives up after one try, and the screen
// stays dark for as long as he plays.

/** ms before each new try. They begin anew once it has played */
const RESTS = [500, 2000, 5000, 15_000] as const;
export type Film = Pick<HTMLVideoElement, 'addEventListener' | 'load' | 'currentTime' | 'currentSrc'> & { play(): Promise<void> };
/** `plays`: should it be running now? */
export function comesAgain(v: Film, plays: () => boolean, rests: readonly number[] = RESTS): void {
  let tries = 0, at = 0;
  v.addEventListener('timeupdate', () => { if (v.currentTime > 0) { at = v.currentTime; tries = 0; } });
  v.addEventListener('error', () => {
    const ms = rests[tries++], of = v.currentSrc, from = v.currentTime || at; if (ms === undefined) return;
    /* (another film is on by then: that one has nothing to do with it) */ setTimeout(() => { if (v.currentSrc !== of) return; v.load(); v.currentTime = from; if (plays()) void v.play().catch(() => undefined); }, ms);
  });
}
