// The dressed steps need a floor of their own. The city's old, narrower lookout
// is deliberately absent here. A hand should reach the same car from either rail.
import { expect, test } from 'vitest';
import { boardingStops } from '../../src/districts/dragon-gate/boarding';
import { CABLE_CAR } from '../../src/move/cars';
import { STOPS } from '../../src/one/m1/line';
import { guards } from '../../src/districts/dragon-gate/rim';
import { stops } from '../../src/districts/dragon-gate/square';
import { box, Hands, yard } from '../move/hands';

const landing = { x: -8.9, y: 249.05, z: 74.7 };
const gate = () => yard([box(1, 249.5, 114, 31.2, .5, 31.2), ...stops(), ...guards()]);
test('the car can dock without swallowing the sill or either handrail', () => {
  const nose = Math.min(...boardingStops().map((q) => {
    const angle = 2 * Math.atan2(q.rot?.y ?? 0, q.rot?.w ?? 1);
    return q.z - Math.abs(q.hx * Math.sin(angle)) - Math.abs(q.hz * Math.cos(angle));
  }));
  expect(nose).toBeGreaterThan(STOPS.home + CABLE_CAR.hz + .05);
});

test('the regular spawn line and a thumb bearing into either rail get within Get in reach, and can walk back', async () => {
  const place = await gate();
  for (const [x, lean] of [[-10.15, 0], [-8.9, 0], [-11, -.03], [-6.9, .03], [-10.15, -.12], [-7, .12]] as const) {
    const hand = new Hands(place, { x, z: 85, y: 250.05 });
    const p = hand.hero.pos;
    hand.stick(lean, -1);
    hand.run(3, () => p.y < 248.9);
    const range = Math.hypot(p.x - landing.x, p.y - landing.y, p.z - landing.z);
    expect([p.y >= 248.9, hand.hero.grounded, range <= 3.2], JSON.stringify({ x, lean, p })).toEqual([true, true, true]);
    hand.stick(0, 1);
    expect(hand.run(3, () => p.z > 84 && p.y >= 250), JSON.stringify({ x, lean, p })).toBe(true);
    hand.remove();
  }
});

test('the last tread catches a sidestep, a dash and a double jump, even over the nose', async () => {
  const place = await gate();
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1]] as const) for (const move of ['walk', 'dodge', 'jump']) {
    const hand = new Hands(place, landing);
    hand.stick(dx, dz);
    if (move === 'dodge') hand.pad.tap('dodge');
    if (move === 'jump') { hand.pad.tap('jump'); hand.run(.24); hand.pad.tap('jump'); }
    hand.run(2);
    const p = hand.hero.pos;
    expect([hand.hero.grounded, p.y >= 248.9, p.z > STOPS.home + CABLE_CAR.hz, Math.abs(p.x + 8.9) < 2.5], JSON.stringify({ move, dx, dz, p })).toEqual([true, true, true, true]);
    hand.remove();
  }
});
