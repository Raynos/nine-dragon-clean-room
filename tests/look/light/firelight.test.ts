import { expect, test } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { Firelight, fromSky, RANGE } from '../../../src/look/light/firelight';

const shell = (x: number) => ({ x, y: 70, z: 20, tint: [1, .04, .1] as const, power: 0 });

test('the extra silver shell over the awning gets its own occlusion field', () => {
  const light = new Firelight(), sites = Array.from({ length: 7 }, (_, i) => shell(i));
  sites[6]!.power = .41;
  const show = light.listen(sites, { cast: () => null });
  for (let i = 0; i < 112; i++) show.draw();
  expect(light.at.toArray()).toEqual([6, 70, 20, .41]);
  show.end(); light.dispose();
});

test('the previous bank still lights the air as the next shell takes over', () => {
  const lamp = new Firelight(), a = shell(-10), b = shell(12), c = shell(30);
  const display = lamp.listen([a, b, c], { cast: () => null });
  a.power = .15; b.power = .32; c.power = .12;
  for (let i = 0; i < 48; i++) display.draw();
  expect(lamp.at.x).toBe(12);
  expect(lamp.other.toArray()).toEqual([-10, 70, 20, .15]);
  c.power = .92;
  display.draw();
  expect(lamp.at.x).toBe(30);
  expect(lamp.other.toArray()).toEqual([12, 70, 20, .32]);
  display.hide();
  expect(lamp.at.w + lamp.other.w).toBe(0);
  display.draw();
  expect(lamp.other.w).toBe(.32);
  a.power = b.power = 0;
  display.draw();
  expect(lamp.other.w).toBe(0);
  b.power = .25;
  display.draw();
  display.end();
  expect(lamp.at.w + lamp.other.w).toBe(0);
  lamp.dispose();
});

test('lamps light the actual side of a parapet and spare its shadow', () => {
  const a = shell(12);
  const scene = {}, lamp = new Firelight();
  lamp.mount(scene);
  const fires = [a, shell(27)];
  let count = 0;
  const live = fromSky(scene, fires, { cast(x, y, z, dx, dy, dz, far) {
    expect(dx*dx + dy*dy + dz*dz).toBeCloseTo(1);
    count++;
    return dx > 0 && (15-x)/dx > 0 && (15-x)/dx < far ? { t: (15-x)/dx } : null;
  } })!;
  for (let i = 0; i < 72; i++) {
    const was = count;
    live.draw();
    expect(count - was).toBeLessThanOrEqual(64);
  }
  const idle = count;
  expect(idle).toBeGreaterThan(500);
  live.draw();
  expect(count).toBe(idle);
  expect(lamp.at.w).toBe(0);
  a.power = .8;
  live.draw();
  expect(lamp.at.x).toBe(12);
  expect(lamp.at.w).toBeGreaterThan(.5);
  expect(lamp.range(new Vector3(22, 70, 20))).toBeCloseTo(3, 0);
  expect(lamp.range(new Vector3(-12, 70, 20))).toBe(RANGE);
  expect(lamp.range(new Vector3(12, 70, -12))).toBe(RANGE);
  fires[1].power = 1;
  live.draw();
  expect(lamp.at.x).toBe(27);
  expect(lamp.range(new Vector3(34, 70, 20))).toBe(RANGE);
  live.hide();
  expect(lamp.at.w).toBe(0);
  live.draw();
  expect(lamp.at.w).toBeGreaterThan(0);
  live.end();
  expect(lamp.at.w).toBe(0);
  lamp.dispose();
  expect(fromSky(scene, fires, { cast: () => null })).toBeUndefined();
});

test('a delayed close of the previous district cannot cancel a new display', () => {
  const lamp = new Firelight(), scene = {}, a = shell(7), b = shell(22);
  lamp.mount(scene);
  const old = fromSky(scene, [a], { cast: () => null })!;
  const next = fromSky(scene, [b], { cast: () => null })!;
  a.power = b.power = 1;
  for (let i = 0; i < 39; i++) next.draw();
  old.draw();
  old.end();
  expect(lamp.at.x).toBe(22);
  expect(lamp.at.w).toBeGreaterThan(.25);
  lamp.dispose();
  next.draw();
  expect(lamp.at.w).toBe(0);
});

test('reaches the bridge behind the red shell without losing the near parapet', () => {
  const a = { ...shell(-17), y: 275, z: 73, power: 1 };
  const lamp = new Firelight();
  const bank = lamp.listen([a], { cast(x, y, z, dx, dy, dz, far) {
    const t = dx > .72 ? 4.25 / dx : dz < -.75 ? (z + 53.4) / -dz : Infinity;
    return t <= far ? { t } : null;
  } });
  for (let i = 0; i < 46; i++) bank.draw();
  const bridge = new Vector3(-17, 322, -53.4);
  const distance = bridge.distanceTo(new Vector3(a.x, a.y, a.z));
  expect(lamp.range(bridge)).toBeCloseTo(distance, -1);
  expect(lamp.range(new Vector3(-12, 275, 73))).toBeCloseTo(4.25, 0);
  expect(RANGE - distance).toBeGreaterThan(20);
  bank.end();
  lamp.dispose();
});
