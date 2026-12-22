// Her point lifts before every blow: on her body, as it is seen, and not only in her mind (zhen.ts, look.tip).
import { Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { HeroActionName } from '../../src/hero/state';
import { M } from '../../src/metrics';
import { STROKES } from '../../src/moves/page/body';
import { CUTS } from '../../src/moves/zhen';
import { lifted, raise } from '../../src/moves/page/point';
import { Stand } from '../hero/clip-check';

/**
 * How long her blade stands on end before she strikes (s): within 32 degrees of straight up. Not how high its tip gets, which is
 * what this measured first: a sword laid back for a level cut goes up too, and nobody would call that a point that lifts.
 */
function upright(clip: HeroActionName, wind: number, tip: (t: number) => number): number {
  const s = new Stand().rest(0.8), hilt = new Vector3(), end = new Vector3();
  let secs = 0;
  for (let i = 1; i * M.tick < wind; i++) {
    const t = i * M.tick;
    s.st.action = { name: clip, t: t / wind };
    s.tick(); raise(s.hero, lifted(tip(t), wind - t));
    const { matrixWorld: w } = s.hero.sockets.gripR;
    if (end.set(0, 1, 0).applyMatrix4(w).sub(hilt.setFromMatrixPosition(w)).normalize().y > 0.85) secs += M.tick;
  }
  return secs;
}
const tip = (t: number) => Math.min(1, t / 0.16);
describe('Zhen', () => {
  it.each(Object.values(CUTS).map((c) => [c.id, c.wind] as const))('stands her blade on end before: %s', (id, wind) => {
    expect(upright(STROKES[id], wind, tip)).toBeGreaterThan(0.2);
  });
  it.each(['shove', 'sweep', 'thrust'] as const)('the clip alone does not do it, and is caught: %s', (clip) => {
    expect(upright(clip, 0.55, () => 0)).toBeLessThan(0.1);
  });
});
