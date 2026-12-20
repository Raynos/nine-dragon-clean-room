import { expect, it } from 'vitest';
import { Build } from '../../src/places/build';
import { goodsYard } from '../../src/places/stack/rack';
import { plumage } from '../../src/town/animals/plumage';
import { Birds } from '../../src/town/birds';
import { stackLives } from '../../src/town/stack-lives';

const loft = stackLives()
  .flatMap(d => d.birds ?? [])
  .find(f => f.id === 'pigeon-loft')!;
const flock = () => new Birds([loft]);
const away = { x: -65, y: 264, z: -38 },
  walk = { x: 1, y: 0, z: 0 },
  still = { x: 0, y: 0, z: 0 },
  sprint = { x: 5, y: 0, z: 0 };
const edge = { x: -74.5, y: 264, z: -30 };

it('pecks and steps on the roof, keeping toes on the four wood sills until a close approach', () => {
  const birds = flock();
  for (let i = 0; i < 300; i++) birds.tick(1 / 60, edge, walk, []);
  expect(birds.flying).toBe(0);
  expect(birds.all.some(b => b.stride > 6)).toBe(true);
  const roof = birds.all.filter(b => b.perched);
  expect(roof).toHaveLength(4);
  for (const b of roof) {
    expect(b.pos).toEqual(b.home);
    expect(b.pos.z - 0.03).toBeGreaterThan(-23.56);
    expect(b.pos.z + 0.03).toBeLessThan(-23.3);
    expect(b.walk).toBe(0);
  }
  const before = birds.all.map(b => ({ ...b.pos }));
  birds.tick(0, edge, sprint, [edge]);
  expect(birds.all.map(b => b.pos)).toEqual(before);
  expect(birds.rose).toHaveLength(0);
  for (let i = 0; i < 48; i++) birds.tick(1 / 60, edge, sprint, []);
  expect(birds.flying).toBe(17);
  expect(birds.rose).toHaveLength(1);
});

it.each([20, 30, 60])('clears the real loft, climbs, banks and returns to the same shelves at %i Hz', rate => {
  const birds = flock(),
    yard = new Build();
  goodsYard(yard);
  const solids = yard.parts.filter(p => !p.soft && p.y + p.hy > 264);
  expect(solids.length).toBeGreaterThan(0);
  let clash = 0,
    peak = 0,
    roll = 0,
    maxStep = 0;
  for (let i = 0; i < rate * 18; i++) {
    birds.tick(1 / rate, i < rate * 3 ? edge : away, sprint, []);
    for (const b of birds.all) {
      if (!b.up) continue;
      const { x, y, z } = b.pos;
      peak = Math.max(peak, y);
      roll = Math.max(roll, Math.abs(b.bank));
      maxStep = Math.max(maxStep, b.open);
      for (const p of solids) {
        const dx = Math.max(0, Math.abs(x - p.x) - p.hx),
          dy = Math.max(0, Math.abs(y + 0.14 - p.y) - p.hy),
          dz = Math.max(0, Math.abs(z - p.z) - p.hz);
        if (dx * dx + dy * dy + dz * dz < 0.105 ** 2) clash++;
      }
    }
  }
  expect(peak).toBeGreaterThan(268);
  expect(roll).toBeGreaterThan(0.3);
  expect(maxStep).toBeGreaterThan(0.9);
  expect(clash).toBe(0);
  expect(birds.flying).toBe(0);
  for (const b of birds.all.filter(b => b.perched)) expect(b.pos).toEqual(b.home);
});

it('sends the first arrivals back up on a second approach before the rest have landed', () => {
  const birds = flock();
  for (let i = 0; i < 60; i++) birds.tick(1 / 60, away, still, [edge]);
  expect(birds.flying).toBe(17);
  for (let i = 0; i < 60 * 18 && birds.flying === 17; i++) birds.tick(1 / 60, away, still, []);
  const landed = birds.all.find(b => !b.up)!;
  expect(birds.flying).toBeGreaterThan(0);
  const close = { ...landed.pos };
  for (let i = 0; i < 60; i++) birds.tick(1 / 60, close, still, []);
  expect(birds.rose).toHaveLength(2);
  expect(birds.flying).toBe(17);
  for (let i = 0; i < 60 * 18; i++) birds.tick(1 / 60, away, still, []);
  expect(birds.flying).toBe(0);
});

it.each([false, true])('keeps feather poses in one indexed draw with a bounded cost (phone %s)', small => {
  const mesh = plumage(small);
  expect(mesh.isInstancedBufferGeometry).toBe(true);
  const vertices = mesh.getAttribute('position');
  for (const key of ['aFlight', 'aPose', 'normal', 'aFlightNormal', 'aPigment']) {
    const a = mesh.getAttribute(key);
    expect(a.count).toBe(vertices.count);
    expect(a.array.every(Number.isFinite)).toBe(true);
  }
  expect((mesh.index!.count / 3) * 17).toBeLessThan(small ? 10500 : 16000);
  mesh.dispose();
});
