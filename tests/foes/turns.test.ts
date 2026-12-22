// Whose turn it is to strike (src/foes/director.ts): of two camps that are awake, each has its turn, also the one that asks less often.
import { expect, it } from 'vitest';
import type { Attack } from '../../src/foes/data';
import { Director } from '../../src/foes/director';
import type { Foe } from '../../src/foes/foe';

const CUT = { strike: 'arc', mul: 1 } as unknown as Attack;
/** Ten minutes of asking at level 3, one blow at a time: two men stand near and always want to strike; a third, of another camp, has to come closer again and again and asks for a tenth of a second in every two. Each one's blows. */
function blows(forget: boolean): number[] {
  const d = new Director(), foe = (id: number, den: string) => ({ id, den, open: true, gone: false }) as unknown as Foe;
  const near = [foe(1, 'a'), foe(2, 'a')], far = foe(3, 'b'), n = new Map<Foe, number>([[near[0], 0], [near[1], 0], [far, 0]]);
  for (let i = 0; i < 36000; i++) {
    const now = i / 60;
    for (const f of near) d.ask(f, CUT, 0.6, now);
    if (i % 120 < 6) d.ask(far, CUT, 0.6, now);
    if (forget) (d as unknown as { turns: Map<string, number> }).turns.clear();
    d.grant(now, 3, (f) => n.set(f, n.get(f)! + 1));
  }
  return [...n.values()];
}
it('each camp has its turn, and so has each man in it', () => {
  const [a, b, c] = blows(false);
  expect(c).toBeGreaterThan(30); expect(Math.min(a, b)).toBeGreaterThan(30); expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
});
it('and by the longest wait alone, as it was, the third man never had one', () => { expect(blows(true)[2]).toBe(0); });
