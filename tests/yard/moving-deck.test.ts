import { expect, it } from 'vitest';
import { turn } from '../../src/core/physics';
import { toCar, type Pose } from '../../src/core/rides';
import { Bits } from '../../src/yard/effects';

const pose = (x: number, yaw: number): Pose => ({ x, y: 248, z: x / 2, rot: turn('y', yaw), yaw });
const deck = () => ({ pose: pose(0, 0), hx: 2.6, hz: 7.5, y: 2.9 });
const point = { x: 0, y: 252, z: 0 };
const positions = (bits: Bits) => {
  const m = bits.mesh.instanceMatrix.array;
  return Array.from({ length: bits.mesh.count }, (_, i) => ({ x: m[i * 16 + 12], y: m[i * 16 + 13], z: m[i * 16 + 14] }));
};

it('a spray follows the moving roof, and stays where it struck as the car turns', () => {
  const bits = new Bits(), car = deck();
  bits.blood(point, 0, 1, 10, 250.9, car);
  for (let i = 0; i < 60; i++) {
    car.pose = pose(i * .08, i * .004);
    bits.update(1 / 60);
  }
  const here = positions(bits).map(p => toCar(car.pose, p));
  expect(here).toHaveLength(10);
  for (const p of here) {
    expect(p.y).toBeCloseTo(car.y + .008, 4);
    expect(Math.abs(p.x)).toBeLessThan(1);
    expect(p.z).toBeGreaterThan(.4);
  }
  car.pose = pose(15, 1.4);
  bits.update(1 / 30);
  positions(bits).forEach((p, i) => {
    const local = toCar(car.pose, p);
    expect(local.x).toBeCloseTo(here[i].x, 4);
    expect(local.z).toBeCloseTo(here[i].z, 4);
  });
});

it('a spray thrown over the edge does not hang in the air beside the car', () => {
  const bits = new Bits(), car = deck();
  bits.blood({ ...point, x: car.hx - .05 }, 1, 0, 8, 250.9, car);
  for (let i = 0; i < 90; i++) bits.update(1 / 60);
  expect(bits.mesh.count).toBe(0);
});

it('the two boots throw wet fans outwards from the same moving panels at 30 and 120 Hz', () => {
  function landing(fps: number) {
    const car = deck(), bits = new Bits();
    bits.splash({ ...point, y: 250.9 }, 0, 1, car);
    for (let i = 0; i < fps / 5; i++) {
      car.pose = pose(i * 7 / fps, i / fps);
      bits.update(1 / fps);
    }
    const drops = positions(bits).map(p => toCar(car.pose, p));
    expect(drops.filter(p => p.x > .23).length).toBeGreaterThan(3);
    expect(drops.filter(p => p.x < -.23).length).toBeGreaterThan(3);
    expect(drops.every(p => p.y > car.y && p.y < car.y + .32)).toBe(true);
    expect(drops.some(p => p.y > car.y + .1)).toBe(true);
    bits.update(.65);
    expect(bits.mesh.count).toBe(0);
    return drops;
  }
  const a = landing(30), b = landing(120);
  expect(a).toHaveLength(b.length);
  a.forEach((p, i) => {
    expect(p.x).toBeCloseTo(b[i].x, 4);
    expect(p.y).toBeCloseTo(b[i].y, 4);
    expect(p.z).toBeCloseTo(b[i].z, 4);
  });
});

it('the same droplets strike the same places at 30, 60 and 120 Hz', () => {
  const landed = (fps: number) => {
    const bits = new Bits();
    bits.blood(point, 0, 1, 12, 250.9);
    for (let i = 0; i < fps; i++) bits.update(1 / fps);
    return positions(bits);
  };
  const slow = landed(30);
  for (const hz of [60, 120]) landed(hz).forEach((p, i) => {
    expect(p.x).toBeCloseTo(slow[i].x, 4);
    expect(p.z).toBeCloseTo(slow[i].z, 4);
  });
});
