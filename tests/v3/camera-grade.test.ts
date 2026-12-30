import { expect, test } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { M } from '../../src/metrics';
import { box, Hands, yard } from '../move/hands';

const flight = Array.from({ length: 17 }, (_, i) => box((i + .5) * .24, 3 - (i + 1) / 6 - .25, 0, .12, .25, 1.4));
const floor = [box(-3, 2.75, 0, 3, .25, 1.4), box(10.08, -.25, 0, 6, .25, 1.4)];

test.each([[1, 16 / 9], [2, 402 / 874]])('a slow stick sees the next landing, ticks %i and aspect %f', async (ticks, aspect) => {
  const h = new Hands(await yard([...flight, ...floor]), { x: -1.5, y: 3 + M.bodySkin, z: 0 }, undefined, Math.PI / 2);
  const c = new SpringCamera(h.place.phys);
  c.yaw = -Math.PI / 2;
  c.pitch = -.13;
  const dt = ticks * M.tick;
  try {
    let half = NaN, maxRate = 0;
    for (let i = -120; i < 282; i += ticks) {
      if (i >= 0) h.stick(.35, 0);
      for (let j = 0; j < ticks; j++) h.tick();
      const { vel, pos, grounded, facing } = h.hero;
      const follow = { speed: Math.hypot(vel.x, vel.z), facing, onFoot: grounded };
      const before = c.pitch;
      c.update(dt, pos, aspect, follow, { x: 0, y: i >= 0 ? .35 : 0 });
      if (pos.x > 2 && Number.isNaN(half)) half = c.pitch;
      maxRate = Math.max(maxRate, Math.abs(c.pitch - before) / dt);
    }
    expect(half).toBeLessThan(-.3);
    expect(c.pitch).toBeCloseTo(-.13, 1);
    expect(maxRate).toBeLessThan(1.3);
    expect(c.yaw).toBeCloseTo(-Math.PI / 2, 6);
  } finally { h.place.phys.world.free(); }
});

test('a vertical change in the air, a sideways crossing or a manual look stays under player control', async () => {
  const { phys } = await yard([]);
  try {
    for (const [inAir, side, manual] of [[true, false, false], [false, true, false], [false, false, true]]) {
      const c = new SpringCamera(phys);
      c.pitch = -.13;
      const pos = { x: 0, y: 10, z: 0 }, move = { x: side ? 1 : 0, y: side ? 0 : 1 };
      const follow = { speed: 2.3, facing: Math.PI, onFoot: !inAir };
      for (let i = -60; i < 36; i++) {
        if (i === 0 && manual) c.turn(.02, -.14);
        if (i >= 0) { pos.y -= .055; pos.z -= .08; }
        c.update(1 / 30, pos, 1, follow, move);
      }
      expect(c.pitch).toBeCloseTo(manual ? .01 : -.13, 5);
    }
  } finally { phys.world.free(); }
});
