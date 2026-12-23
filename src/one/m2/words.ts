// Words of mission 2 that are said while there is nothing to be seen yet.
import type { Beat } from '../../../pages/one/types';
import { LINES } from '../../talk/book';
import { isSaid } from '../../talk/lines';

/** the words of a scene of the script, one after the other on black, each as long as one reads it */
export const words = (scene: string, only?: readonly string[]): Beat => () => {
  const all = LINES.m2.scenes.find((s) => s.id === scene)!.lines.filter(isSaid).filter((l) => !only || only.includes(l.id)), ends: number[] = []; let t = 0, left = false; for (const l of all) ends.push((ends.at(-1) ?? 0.6) + Math.max(2.4, 1.1 + l.text.length * 0.055));
  return { hands: 'none', get black() { const i = ends.findIndex((e) => t < e); return t < 0.6 || i < 0 ? true : all[i].text; }, tick: (dt) => ((t += dt) >= ends.at(-1)! || left ? 'done' : 'on'), skip() { left = true; }, stop() {} };
};
