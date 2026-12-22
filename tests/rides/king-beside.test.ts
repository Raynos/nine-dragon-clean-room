// Somebody who plays with the keys alone and stands beside the Rail King: the lens looks along the train, and from where he stands the King is at
// his side, not before him. The King swings all the same (src/rides/king.ts): he keeps time with the beams, and cannot wait until he is looked at.
import { describe, expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { angDiff } from '../../src/core/rng';
import { Rider, Run } from '../../src/rides/run';
import { CARS } from '../../src/rides/train';

/** the longest the King goes without a swing while the two are near enough for one (s) */
async function idle(seed: number, secs: number): Promise<number> {
  const run = await Run.open({ line: { crossings: 3, power: true }, against: 'blade', level: 2, seed: `beside ${seed}` }), rider = new Rider(run, ORDINARY, `beside ${seed}`), look = { yaw: 0, pitch: -0.16 }; rider.forgets = 0;
  run.fight.halfView = 0.77; run.onTurn = (by) => { rider.look.yaw += by; }; let still = 0, worst = 0;
  while (run.time < secs && !run.king!.yielded) {
    const king = run.king!, h = run.fight.hero.pos; run.fight.fighter.hp = run.fight.fighter.maxHp;
    // (what he wants to do is his own, how the lens stands is the train's: the page's keys go by the lens)
    rider.think(); look.yaw = run.ride.cars[CARS - 1].pose.yaw + Math.PI; const { move } = rider.hand, a = angDiff(look.yaw, rider.look.yaw), x = move.x, y = move.y;
    move.x = x * Math.cos(a) - y * Math.sin(a); move.y = x * Math.sin(a) + y * Math.cos(a); run.tick(rider.hand, look); move.x = x; move.y = y;
    still = king.act || Math.hypot(king.pos.x - h.x, king.pos.z - h.z) > 3.3 || king.hp < 2 ? 0 : still + 1 / 60; worst = Math.max(worst, still);
  }
  return worst;
}
describe('beside the Rail King', () => {
  it('he never stands there and lets himself be cut', { timeout: 100_000 }, async () => { const all = [await idle(1, 100), await idle(2, 100)]; for (const s of all) expect(s).toBeLessThan(9); });
});
