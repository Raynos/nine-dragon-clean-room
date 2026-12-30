import { expect, it } from 'vitest';
import { Suspension } from '../../src/hero/anim/suspension';

it('the boots trail a change in direction, swing past centre, then settle', () => {
  const s = new Suspension();
  const v = { x: 0, y: 3, z: 0 }, dt = 1 / 60;
  s.step(dt, v, 0, 1);
  v.z = 8;
  let behind = 0, rebound = 0;
  for (let i = 0; i < 300; i++) {
    s.step(dt, v, 0, 1);
    if (i < 35) behind = Math.min(behind, s.fore);
    else rebound = Math.max(rebound, s.fore);
    expect(s.side).toBe(0);
  }
  expect(behind).toBeLessThan(-.238);
  expect(rebound).toBeGreaterThan(.038);
  expect(Math.abs(s.fore)).toBeLessThan(.008);
});

it('carries momentum through a quarter turn without generating momentum from yaw', () => {
  const a = new Suspension(), v = { x: 0, y: 0, z: 0 };
  a.step(.02, v, 0, 1);
  v.x = 8;
  for (let i = 0; i < 12; i++) a.step(.02, v, 0, 1);
  const was = a.side;
  expect(was).toBeLessThan(-.2);
  expect(a.fore).toBe(0);
  a.step(.001, v, 1, 0);
  expect(a.fore).toBeCloseTo(was, 2);
  expect(Math.abs(a.side)).toBeLessThan(.001);
  a.reset();
  a.step(.02, v, 0, 1);
  expect(a.side).toBe(0);
  expect(a.fore).toBe(0);
});

it('suspends the weight on the runner as the descent slows, including at twenty pictures per second', () => {
  const run = (hz: number, v0: number) => {
    const s = new Suspension();
    const v = { x: 1, y: v0, z: 0 };
    s.step(1 / hz, v, 0, 1);
    let peak = 0, sway = 0;
    for (let i = 1; i <= hz * 3; i++) {
      v.y = Math.min(7, v0 + i / hz * 62);
      v.z = Math.min(5, i / hz * 12);
      s.step(1 / hz, v, 0, 1);
      peak = Math.max(peak, s.tension);
      sway = Math.min(sway, s.fore);
    }
    expect(s.tension).toBeLessThan(.01);
    return { peak, sway };
  };
  const a = run(20, -32), b = run(60, -32), c = run(144, -32);
  expect(a.peak).toBeGreaterThan(.85);
  expect(b.peak).toBeLessThanOrEqual(1);
  expect(Math.abs(a.peak - c.peak)).toBeLessThan(.052);
  expect(Math.abs(b.sway - c.sway)).toBeLessThan(.016);
  expect(Math.abs(a.sway - c.sway)).toBeLessThan(.026);
  expect(run(60, 4).peak).toBeLessThan(.42);
});
