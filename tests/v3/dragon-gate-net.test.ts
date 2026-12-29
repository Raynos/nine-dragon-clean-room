import { expect, test } from 'vitest';
import { LIES } from '../../src/kit/wreck-hall';
import { Block } from '../../src/look/kit/block';
import { MIDDLE } from '../../src/night/life';
import { X, Z } from '../../src/night/parts';
import { stages } from '../../src/night/stages';
import { TURN } from '../../src/districts/dragon-gate/market-net';

test('the round stage, all eight lantern ropes and the crown clear the loaded canvas from underneath', () => {
  const b = new Block(), x = X(MIDDLE.x), z = Z(MIDDLE.z);
  const feet = stages(b);
  const high = feet.filter(s => Math.hypot(s.x - x, s.z - z) < .01).map(s => s.y + s.hy);
  expect(Math.max(...high)).toBe(3);
  const lamps = b.walls.lamps.filter(l => Math.hypot(l.at[0] - x, l.at[2] - z) < .01);
  expect(lamps.map(l => l.power)).toEqual([120, 170, 170]);
  expect(lamps.every(l => l.reach === 13)).toBe(true);
  const mesh = b.walls.build(), p = mesh.getAttribute('position');
  let top = 0;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i) - x) < 7 && Math.abs(p.getZ(i) - z) < 6)
      top = Math.max(top, p.getY(i));
  }
  mesh.dispose();
  expect(top).toBeGreaterThan(4.9);
  // The frame hangs .12 m below the net. An impact takes up a further .065 m.
  expect(top + LIES.y).toBeLessThan(TURN - .22);
});
