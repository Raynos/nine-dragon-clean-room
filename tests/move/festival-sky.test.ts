import { expect, it } from 'vitest';
import { FireSky, fall, G, heatAt, split, type SkyCall } from '../../src/districts/dragon-gate/festival-sky';

it.each([false, true])('a shell keeps lighting the gorge as long as its stars are burning, phone %s', phone => {
  const sky = new FireSky(phone), b = sky.shells[1]!, eye = { x: 3, y: 266, z: 108 };
  sky.salute('rise');
  sky.advance(b.delay + .55, eye);
  expect(b.power).toBeGreaterThan(.2);
  const first = b.power;
  sky.advance(.83, eye);
  expect(b.power).toBeGreaterThan(.015);
  expect(b.power).toBeLessThan(first * .76);
  for (const a of b.stars) {
    expect(heatAt(a, 0)).toBe(0);
    expect(heatAt(a, a.life * .35)).toBeGreaterThan(0);
    expect(heatAt(a, a.life + .001)).toBe(0);
  }
  sky.advance(1.6, eye);
  expect(b.power).toBe(0);
});

it('dross starts on the star and falls behind while the same wind carries both', () => {
  const point = { x: 0, y: 0, z: 0 };
  for (const b of new FireSky(false).shells) {
    let separated = 0;
    for (const a of b.stars) {
      const age = .44 * a.life, dt = fall(age, a.drag), w = age - dt;
      const x = a.vx * dt + w * .81, y = a.vy * dt - w * G / a.drag, z = a.vz * dt;
      split(point, a, age, 0);
      expect(Math.hypot(point.x - x, point.y - y, point.z - z)).toBeLessThan(1e-6);
      const t = Math.min(.235, age);
      split(point, a, age - t, t);
      if (Math.hypot(point.x - x, point.y - y, point.z - z) > .13) separated++;
      expect(Math.hypot(point.x, point.y, point.z)).toBeLessThan(b.room);
    }
    expect(separated).toBeGreaterThan(b.stars.length * .48);
  }
});

it('the embers bend over with gravity and lose horizontal speed to the air', () => {
  const k = 1.61;
  const range = (t: number) => fall(t, k);
  const height = (t: number) => 23 * range(t) - G / k * (t - range(t));
  expect(range(0)).toBe(0);
  expect(range(.0001) * 1e4).toBeCloseTo(1, 3);
  expect(range(1) - range(.5)).toBeLessThan(range(.5) / 2);
  expect(height(1)).toBeGreaterThan(height(.25));
  expect(height(2.1)).toBeLessThan(height(1));
  expect(height(5)).toBeLessThan(0);
});

it.each([false, true])('bursts stay inside the surveyed voids and fade to dark (phone %s)', phone => {
  const s = new FireSky(phone);
  expect(s.live).toBe(false);
  s.salute('rise');
  expect(s.live).toBe(true);
  let shown = 0;
  for (const b of s.shells) {
    expect(b.stars.length).toBeGreaterThan(62);
    if (b.live) shown++;
    const starts = new Set<number>();
    let bend = 0;
    for (const a of b.stars) {
      starts.add(a.start);
      for (let i = 0; i <= 18; i++) {
        const t = a.life * i / 18, dt = fall(t, a.drag);
        const y = a.vy * dt - G / a.drag * (t - dt);
        const x = a.vx * dt + (t - dt) * .81;
        expect(Math.hypot(x, y, a.vz * dt)).toBeLessThanOrEqual(b.room);
        if (i === 18 && a.vy > 0 && Math.exp(-a.drag * t) * (a.vy + G / a.drag) - G / a.drag < 0) bend++;
      }
    }
    expect(bend).toBeGreaterThan(.16 * b.stars.length);
    expect(starts.size).toBeGreaterThan(43);
  }
  expect(shown).toBe(3);
  for (let i = 0; i < 8 * 30; i++) s.advance(1 / 30, { x: 3, y: 267, z: 113 });
  expect(s.live).toBe(false);
  expect(s.shells.some(b => b.power)).toBe(false);
});

it('sound follows the expanding wave, including a delayed frame and the second arc', () => {
  const s = new FireSky(false);
  const events: [SkyCall, number, number][] = [];
  const eye = { x: 5, y: 262, z: 114 };
  const go = (dt: number) => s.advance(dt, eye, (id, at) => {
    const b = s.shells.find(x => x.x === at.x)!;
    const travel = Math.hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z) / 343;
    events.push([id, b.age, travel]);
  });
  s.salute('rise');
  go(0);
  for (let i = 0; i < 140; i++) go(i === 50 ? .15 : 1 / 30);
  const reports = () => events.filter(a => a[0] === 'break');
  expect(reports()).toHaveLength(3);
  s.salute('return');
  for (let i = 0; i < 240; i++) go(1 / 30);
  expect(reports()).toHaveLength(6);
  expect(events.filter(a => a[0] === 'charge')).toHaveLength(6);
  expect(events.filter(a => a[0] === 'embers').length).toBeGreaterThan(1);
  for (const [, age, t] of reports()) {
    expect(age).toBeGreaterThanOrEqual(t);
    expect(age - t).toBeLessThan(.16);
  }
  s.salute('rise');
  go(1.5);
  expect(reports().length).toBeGreaterThan(6);
  s.clear();
  for (let i = 0; i < 30; i++) go(.12);
  expect(s.live).toBe(false);
});
