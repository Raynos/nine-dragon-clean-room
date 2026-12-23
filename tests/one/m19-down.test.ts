// The dark train of mission 19 (src/one/m19/down.ts), as strong as he is by then: that it can be ridden to the gate, and that he meets somebody on it.
import { expect, it } from 'vitest';
import { expectedTier } from '../../src/combat/balance';
import { DOWN } from '../../src/one/m19/down';
import { LEVEL } from '../../src/one/m19/hall';
import { Rider, Run } from '../../src/rides/run';

it('rolls to the gate with ten men on it, whom one sees only by the sparks', { timeout: 170_000 }, async () => {
  const told: string[] = []; for (const seed of ['a', 'b', 'c']) {
    const run = await Run.open({ ...DOWN.ride, line: { ...DOWN.ride.line } }), rider = new Rider(run, undefined, seed); run.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); let downed = 0, dark = 0; run.onTurn = (by) => { rider.look.yaw += by; }; run.fight.on((e) => { if (e.type === 'kill') { downed++; if (run.dark && run.brake.glow === 0) dark++; } });
    while (!run.arrived && run.time < 260) { rider.think(); run.tick(rider.hand, rider.look); } told.push(`${run.time.toFixed(0)} s, ${downed} down (${dark} of them after the sparks), fell ${run.falls}, brake ${run.brake.pulls}`);
    expect(run.arrived, told.at(-1)).toBe(true); expect(downed, told.at(-1)).toBeGreaterThan(3);
  } console.log(`DOWN ${told.join(' | ')}`);
});
