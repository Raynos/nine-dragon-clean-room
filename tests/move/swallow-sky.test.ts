import { expect, it } from 'vitest';
import { FireSky, fall, G, heatAt, type Flower } from '../../src/districts/dragon-gate/festival-sky';
import { SkyLights } from '../../src/districts/dragon-gate/sky-lights';

function spread(shell: Flower, eye: { x: number; y: number; z: number }) {
  let width = 0, depth = 0;
  for (const p of shell.stars) {
    for (let i = 0; i <= 24; i++) {
      const t = p.life * i/24, d = fall(t,p.drag), gap = t-d;
      const reach = Math.hypot(p.vx*d + .81*gap,p.vy*d - G*gap/p.drag,p.vz*d);
      if (reach > shell.room) throw Error('light leaves the surveyed gap');
    }
    const a = eye.x-shell.x, b = eye.y-shell.y, c = eye.z-shell.z;
    width = Math.max(width, Math.abs(p.vx*c-p.vz*a)/Math.hypot(a,c));
    depth = Math.max(depth, Math.abs(p.vx*a+p.vy*b+p.vz*c)/Math.hypot(a,b,c));
  }
  return depth/width;
}

it.each([true,false])('a caught line changes only the unlit flower in this flight, phone %s', phone => {
  const sky = new FireSky(phone), next = sky.shells[1]!;
  const eye = { x: 4, y: 264, z: 112 };
  const usual = next.stars;
  sky.salute('rise');
  sky.advance(.75, eye);
  const at = next.age;
  sky.caught('jade');
  expect(next.tint[1]).toBe(1);
  expect(next.age).toBe(at);
  expect(spread(next,eye)).toBeLessThan(.16);
  sky.advance(1.52,eye);
  sky.caught('red');
  expect(next.tint[1]).toBe(1);
  sky.clear();
  sky.salute('rise');
  expect(next.stars).toBe(usual);
  sky.caught('red');
  expect(next.tint[0]).toBe(1);
  expect(spread(next,eye)).toBeLessThan(.16);
});

it.each([true,false])('keeps both forked outlines alight for a photograph, phone %s', phone => {
  const sky = new FireSky(phone);
  sky.both();
  const pair = [sky.shells[2]!, sky.shells[5]!];
  for (const shell of pair) {
    const lit = (time: number, stars = shell.stars) => stars.filter(star => heatAt(star, time + shell.age - star.start) > .32*star.power).length / stars.length;
    // Total radiance alone can pass after the falling tail has gone out.
    const tail = shell.stars.filter(star => star.vy < -4);
    for (let i = 0; i <= 42; i++) {
      const time = 4.26 + i/60;
      expect(lit(time)).toBeGreaterThan(.88);
      expect(lit(time,tail)).toBeGreaterThan(.77);
    }
    expect(lit(5.76)).toBeLessThan(.06);
  }
});

it.each([true,false])('spends at most five quads per short point while both outlines are burning, phone %s', phone => {
  const sky = new SkyLights(phone), eye = {x:-10,y:273,z:114};
  sky.flow.both();
  sky.advance(4.67,eye);
  const points = sky.flow.shells[2]!.stars.length + sky.flow.shells[5]!.stars.length;
  const quads = sky.mesh.geometry.drawRange.count / 6;
  expect(quads).toBeLessThanOrEqual(points*5 + 32);
  expect(quads).toBeGreaterThan(points*3);
  sky.dispose();
});

it.each([true,false])('sends two answering swallows across the west roofs without raising the particle limit, phone %s', phone => {
  const sky = new SkyLights(phone), eye = {x:-10,y:273,z:114};
  const g = sky.mesh.geometry, red = sky.flow.shells[2]!, jade = sky.flow.shells[5]!;
  sky.flow.both();
  expect(spread(red,eye)).toBeLessThan(.16);
  expect(spread(jade,eye)).toBeLessThan(.16);
  expect(red.age).toBeCloseTo(-3.24,1);
  expect(jade.age).toBeCloseTo(-3.89,1);
  expect(red.tint[1]).toBeLessThan(.1);
  expect(jade.tint[1]).toBe(1);
  const reports: number[] = [];
  for (let i = 0; i < 260; i++) {
    sky.advance(1/24,eye,(call,p) => { if (call==='break') reports.push(p.x); });
    if (g.drawRange.count>g.index!.count) throw Error('particle overflow');
  }
  expect(reports).toEqual([-38,-50,-48]);
  expect(sky.flow.live).toBe(false);
  const silver = sky.flow.shells[4]!;
  expect(sky.flow.sites).toContain(silver);
  expect(silver).toMatchObject({ x: -48, y: 281, z: 106 });
  sky.flow.both();
  sky.flow.advance(4.9, eye);
  expect(silver.power, 'clear of the second wing').toBe(0);
  expect(jade.power).toBeGreaterThan(0);
  sky.flow.advance(.36, eye);
  expect(silver.power).toBeGreaterThan(0);
  sky.flow.salute('return');
  expect(silver.power).toBe(0);
  expect(sky.flow.shells[4]!.x).toBe(-32);
  expect(sky.flow.shells).toHaveLength(6);
  sky.dispose();
});
