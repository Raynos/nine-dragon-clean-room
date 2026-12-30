import { expect, it } from 'vitest';
import { FireSky } from '../../src/districts/dragon-gate/festival-sky';

it.each([false,true])('keeps the stars white without relighting the entire smoke bank, mobile %s', phone => {
  const sky = new FireSky(phone);
  const eye = { x:-10, y:273.66, z:114 };
  for (const finale of [true,false]) {
    sky.clear();
    if (finale) sky.both();
    else sky.salute('return');
    const silver = sky.shells[4]!;
    sky.advance(silver.delay + .23,eye);
    expect(silver.power).toBeLessThan(.17);
    expect(silver.power).toBeGreaterThan(.02);
    expect(silver.stars.filter(a => a.colour[2] > .8 && a.life > .6).length).toBeGreaterThan(38);
    sky.advance(.62,eye);
    expect(silver.power).toBeGreaterThan(.005);
    sky.advance(2,eye);
    expect(silver.power).toBe(0);
  }
});

it.each([false, true])('separates a warm inner flower from the fine, long silver tails, mobile %s', phone => {
  const sky = new FireSky(phone);
  sky.both();
  const silver = sky.shells[4]!;
  const hot = silver.stars.filter(a => a.colour[2] > .8);
  const warm = silver.stars.filter(a => a.colour[2] < .3);
  expect(warm.length).toBeGreaterThan(.29 * silver.stars.length);
  const speed = (a: typeof hot[number]) => Math.hypot(a.vx,a.vy,a.vz);
  expect(Math.max(...warm.map(speed))).toBeLessThan(Math.min(...hot.map(speed)));
  expect(hot.every(a => a.width < .077)).toBe(true);
  expect(hot.filter(a => a.trail > .55).length).toBeGreaterThan(.5 * hot.length);
});
