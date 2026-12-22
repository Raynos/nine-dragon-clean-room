import { expect, it } from 'vitest';
import { FINISHER, RULES } from '../../src/combat/data';
import { M } from '../../src/metrics';
import { ring } from './ring';

it('steps into or backs out to the shared mark, then holds both actors until release', async () => {
  for (const gap of [0.85, 1.25, 2.85]) {
    const r = await ring({ level: 3 }), [f] = r.face(['cleaver_boy'], gap);
    r.run(0.1);
    f.turnedAside(true); f.turnedAside(true);
    r.run(0.05);
    expect(r.fighter.finish).toBe(f);
    r.hand.tap('attack'); r.tick();
    const start = r.fight.time - M.tick;
    expect(r.fighter.act?.move).toBe(FINISHER);
    r.hand.move.y = 1;
    r.run(1, () => r.fight.time - start > 0.3);
    const at = { ...f.pos };
    for (let i = 0; i < 130 && r.fighter.act?.kill; i++) {
      if (i === 25) { r.hand.tap('jump'); r.hand.tap('holster'); r.hand.tap('parry'); }
      r.tick();
      const h = r.hero.pos;
      expect(Math.hypot(h.x - f.pos.x, h.z - f.pos.z)).toBeCloseTo(RULES.pairDistance, 2);
      expect(Math.hypot(at.x - f.pos.x, at.z - f.pos.z)).toBeLessThan(0.01);
      expect(Math.cos(f.facing - r.hero.facing)).toBeCloseTo(-1, 2);
      expect(r.hero.grounded).toBe(true);
      expect(r.fighter.drawn).toBe('melee');
    }
    expect(r.fight.time - start).toBeCloseTo(1.4 + RULES.finishStop * M.tick, 3); // (the clock runs on through the hold)
    expect(r.of('finish')).toHaveLength(1);
    expect(r.of('kill')).toHaveLength(1);
  }
});

it('gives a wide strike one shared impact hold even if it hits three targets', async () => {
  const r = await ring();
  r.face(['cleaver_boy', 'cleaver_boy', 'cleaver_boy'], 2.1);
  r.hand.tap('heavy'); r.run(0.7);
  const stops = r.of('hit').map((e) => e.hit.stop).filter((n) => n > 0);
  expect(r.of('hit')).toHaveLength(3);
  expect(stops).toHaveLength(1);
  expect(stops[0] * M.tick).toBeLessThanOrEqual(0.15);
});
