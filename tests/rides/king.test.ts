// The Rail King after a fall (src/rides/king.ts): the first try is as hard as it ever was; then his blade takes less, and he is spent for longer. Who wins on which try is in tests/one/bosses.test.ts.
import { expect, it } from 'vitest';
import { foeHit, heroHp } from '../../src/combat/balance';
import { blows, KING } from '../../src/rides/king';
import { Rider, Run } from '../../src/rides/run';

/** what is left of Tao's health by one clean swing */
const takes = (mul: number): number => (foeHit(4, 4, 1) * mul) / heroHp(4);
it('the first try is what it was, and each one after it is easier', () => {
  const [a, b] = blows(4); expect(takes(a!.mul)).toBeCloseTo(0.5, 5); expect(takes(b!.mul)).toBeCloseTo(0.4, 5); expect(a!.cd).toBe(1.9); expect(KING.eases.waits[0]).toBe(1);
  for (const n of [1, 2]) { expect(blows(4, n)[0]!.mul).toBeLessThan(blows(4, n - 1)[0]!.mul * 0.8); expect(blows(4, n)[0]!.cd).toBeGreaterThan(blows(4, n - 1)[0]!.cd); expect(blows(4, n)[0]!.wind, 'he is seen coming for as long as ever').toBe(KING.wind); }
});
it('he learns of it on the way: the ride goes on, and his next swing is the lighter one', async () => {
  const run = await Run.open({ against: 'blade', level: 4, seed: 'eases' }), rider = new Rider(run, undefined, 'eases'), has = (): number => (run.king as unknown as { attacks: { mul: number }[] }).attacks[0]!.mul, go = (secs: number): void => { for (let i = 0; i < secs * 60; i++) { rider.think(); run.tick(rider.hand, rider.look); } };
  run.fight.shield = true; go(3); expect(run.falls).toBe(0); expect(has()).toBeCloseTo(blows(4)[0]!.mul, 6);
  run.falls = 1; go(6); expect(has()).toBeCloseTo(blows(4, 1)[0]!.mul, 6);
  run.falls = 7; go(6); expect(has()).toBeCloseTo(blows(4, 2)[0]!.mul, 6); expect(run.king!.hp).toBeGreaterThan(0);
}, 60_000);
it('goes on where the page was closed: as far along the line, the two of them on the last roof, and what was cut stays cut', async () => {
  const first = await Run.open({ against: 'blade', level: 2, seed: 'closed' }), rider = new Rider(first, undefined, 'closed'), go = (run: Run, by: Rider, secs: number): void => { for (let i = 0; i < secs * 60; i++) { by.think(); run.tick(by.hand, by.look); } };
  first.fight.shield = true; go(first, rider, 45); const kept = { share: first.kingLeft, at: first.ride.s }; expect(kept.share).toBeLessThan(0.95);
  const next = await Run.open({ against: 'blade', level: 2, seed: 'closed-2' }), other = new Rider(next, undefined, 'closed-2'), full = next.king!.maxHp; expect(next.kingLeft).toBe(1); expect(next.resumes(kept)).toBe(true);
  expect(next.kingLeft).toBeCloseTo(kept.share, 2); expect(Math.abs(next.ride.s - kept.at)).toBeLessThan(1); expect(next.stretch.id).toBe(first.stretch.id); expect(Math.hypot(next.hero.pos.x - next.king!.pos.x, next.hero.pos.z - next.king!.pos.z)).toBeLessThan(8);
  next.fight.shield = true; go(next, other, 20); expect(next.falls).toBe(0); expect(next.king!.hp).toBeLessThanOrEqual(kept.share * full + 1); expect(next.ride.s).toBeGreaterThan(kept.at + 100);
}, 60_000);
