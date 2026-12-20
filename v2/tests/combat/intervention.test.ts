// A peaceful trip to the noodles stays peaceful. A chosen fight still runs through the common director.
import { describe, expect, it } from 'vitest';
import type { Den } from '../../src/foes/dens';
import { ring } from './ring';

const camp = (): Den => ({
  id: 'mei', name: 'Shutter', passive: true, level: 1,
  box: { min: { x: -5, y: 49, z: -8 }, max: { x: 5, y: 55, z: 2 } },
  foes: [-2, 0, 2].map((x) => ({ kind: 'cleaver_boy', rare: false, at: { x, y: 50, z: -3 } })),
  callAt: { x: 0, y: 50, z: -10 },
});

describe('the shutter', () => {
  it('waits for intervention and wakes the group just once', async () => {
    const r = await ring({ dens: [camp()] });
    r.run(4);
    expect(r.fight.foes).toHaveLength(3);
    expect(r.of('tell')).toHaveLength(0);
    expect(r.fight.fighting).toBe(false);
    r.fight.dens.engage('mei');
    r.fight.dens.engage('mei');
    expect(r.of('wake')).toHaveLength(1);
    expect(r.fight.foes.every((x) => x.awake)).toBe(true);
    r.run(2);
    expect(r.of('tell').length).toBeGreaterThan(0);
  });
  it('can be called on the same tick the camp is added, or provoked by a cut', async () => {
    const r = await ring();
    r.fight.dens.add(camp());
    r.fight.dens.engage('mei');
    r.tick();
    expect(r.fight.fighting).toBe(true);
    const cut = await ring({ dens: [camp()] });
    cut.hand.tap('attack'); cut.run(0.3);
    expect(cut.of('wake')).toHaveLength(1);
  });
  it('waits for the refill clock and an empty footprint, then returns from the gate on foot', async () => {
    const den = { ...camp(), respawn: 60 };
    const r = await ring({ dens: [den] });
    for (const f of r.fight.foes) f.hit({ amount: 999, poise: 0, knock: 0, heavy: false, dx: 0, dz: -1 });
    r.tick();
    expect(r.fight.dens.cleared(den.id)).toBe(true);
    r.hero.teleport({ x: 15, y: 50, z: 0 });
    r.run(59.9);
    expect(r.fight.foes).toHaveLength(0);
    r.hero.teleport({ x: 0, y: 50, z: 0 });
    r.run(5);
    expect(r.fight.foes).toHaveLength(0);
    r.hero.teleport({ x: 15, y: 50, z: 0 });
    r.tick();
    expect(r.fight.foes).toHaveLength(3);
    expect(r.fight.foes.every((f) => f.race && f.pos.z < -8)).toBe(true);
    expect(new Set(r.fight.foes.map((f) => f.pos.x)).size).toBe(3);
    r.run(6);
    expect(r.fight.foes.every((f) => !f.awake && !f.race && f.pos.z > -5)).toBe(true);
  });
});
