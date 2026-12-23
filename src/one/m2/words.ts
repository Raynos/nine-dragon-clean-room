// Words of mission 2 that are said while there is nothing to be seen yet.
import type { Beat, Playing } from '../../../pages/one/types';
import { LINES } from '../../talk/book';
import { isSaid } from '../../talk/lines';

/** the words of a scene of the script, one after the other on black, each as long as one reads it */
export const words = (scene: string, only?: readonly string[]): Beat => () => {
  const all = LINES.m2.scenes.find((s) => s.id === scene)!.lines.filter(isSaid).filter((l) => !only || only.includes(l.id)), ends: number[] = []; let t = 0, left = false; for (const l of all) ends.push((ends.at(-1) ?? 0.6) + Math.max(2.4, 1.1 + l.text.length * 0.055));
  return { hands: 'none', get black() { const i = ends.findIndex((e) => t < e); return t < 0.6 || i < 0 ? true : all[i].text; }, tick: (dt) => ((t += dt) >= ends.at(-1)! || left ? 'done' : 'on'), skip() { left = true; }, stop() {} };
};
/** Nobody sits in the dark for longer than so (s) while something is made: then he has his hands again, and can press once more */
export const DARK = 40;
/** what is made, or no more than so long waited for */
export const within = (made: Promise<void>, secs = DARK): Promise<void> => new Promise((ok, no) => { const late = setTimeout(() => { no(new Error(`it is not there after ${secs} s`)); }, secs * 1000); made.then(ok, no).finally(() => { clearTimeout(late); }); });
/** Those words while something is made behind the black: the last of them stays up until it is there. While it is black the page shows no Skip, so nothing here needs one: the words are over
 *  after a few seconds by themselves, and what does not come in time ends the beat as lost */
export function meanwhile(say: Playing, made: Promise<void>): Playing {
  let there = false, last: Playing['black'] = true, broke = false; void made.then(() => { there = true; }).catch((e: unknown) => { broke = true; console.warn('it does not go on behind the black:', e); });
  return { hands: 'none', get black() { const now = say.black ?? true; if (now !== true) last = now; return there ? now : last; }, tick(dt) { if (broke) return 'lost'; return say.tick(dt) !== 'on' && there ? 'done' : 'on'; }, skip: () => say.skip?.(), stop: () => say.stop() };
}
/** a beat that could not begin: he has his hands again at once */
export const lost = (e: unknown): Playing => { console.warn('this beat does not begin:', e); return { hands: 'all', tick: () => 'lost', stop() {} }; };
