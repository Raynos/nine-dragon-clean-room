// What Zhen forgives him on the step (M6): one blow he does not stop, two from the third try on. It costs him health, and her clock runs on; one more, and he
// begins again. (The rest of the step: stand.test.ts.)
import { describe, expect, it } from 'vitest';
import { open, type Bout } from '../../src/kit/bout';
import { bouts, Keeper, Step } from '../../src/kit/bouts/stands';
import { EXCHANGE } from '../../src/kit/exchange';
import { M } from '../../src/metrics';

describe('one step, and Zhen (M6)', () => {
  it('forgives one blow, and two from the third try on; the next one begins it again, and nobody dies in it', { timeout: 120_000 }, async () => {
    // (which blows he does not stop, in each of his tries; the mission's own hero, whom one of her cuts costs nearly half)
    for (const [misses, lost] of [[[[1]], 0], [[[2]], 0], [[[5]], 0], [[[0, 1], [3, 4], [0, 2]], 2], [[[0, 1], [3, 4], [0, 2, 4], []], 3]] as [number[][], number][]) {
      const s = await open({ ...bouts.find((b) => b.id === 'step')!, level: 1 } as unknown as Bout, 1), g = new Step(s), k = new Keeper(g, s, 'well'), hand = k as unknown as { how: string };
      let t = 0, n = -1, tries = 0, seen: unknown = null, least = 1, forgiven = 0, was = 0;
      for (; !g.ended && t < 240; t += M.tick) {
        if (g.lostTries > tries) { tries = g.lostTries; n = -1; was = 0; }
        const act = g.her.foe.act; if (act && act !== seen) { seen = act; n++; }
        hand.how = misses[tries]?.includes(n) ? 'mashes' : 'well';
        k.think(); s.fight.tick(k.hand, k.look); g.tick();
        if (g.missed > was) { was = g.missed; forgiven++; expect(g.lostTries, 'a forgiven one begins nothing again').toBe(tries); }
        least = Math.min(least, s.fight.fighter.hp / s.fight.fighter.maxHp); expect(s.fight.fighter.alive).toBe(true);
      }
      console.log('FORGIVES', JSON.stringify(misses), g.ended, t.toFixed(1), 'lost', g.lostTries, 'forgiven', forgiven, 'least', least.toFixed(2), 'threads', g.threads, 'off his spot', Math.hypot(s.hero.pos.x, s.hero.pos.z).toFixed(2));
      expect(g.ended, `${JSON.stringify(misses)}`).toBe('done'); expect(g.lostTries, `${JSON.stringify(misses)}`).toBe(lost); expect(least).toBeGreaterThan(0.2);
      if (!lost) { expect(forgiven).toBe(1); expect(t).toBeGreaterThan(EXCHANGE.lasts); expect(t).toBeLessThan(EXCHANGE.lasts + 8); }
    }
  });
});
