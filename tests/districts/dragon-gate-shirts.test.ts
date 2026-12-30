import { expect, it } from 'vitest';
import type { BufferAttribute } from 'three/webgpu';
import { Shape } from '../../src/look/parts/shape';
import { across } from '../../src/districts/dragon-gate/across';
import { Wash } from '../../src/districts/dragon-gate/wash';

it.each([20, 30, 60])('pegs hold, folds change and a dive lifts the drying clothes at %s Hz', hz => {
  const lines = across(new Shape());
  const { g } = lines;
  const p = g.attributes.position as BufferAttribute, n = g.attributes.normal!;
  expect(lines.parts.length).toBe(2);
  expect(p.count).toBeGreaterThan(900);
  expect(p.count).toBeLessThan(4200);
  const sweep = new Wash(g), still = new Wash(g.clone());
  const h = { pos: { x: 2, y: 249, z: 114 }, vel: { x: -1, y: -14, z: .6 }, open: 1 };
  const first = p.array.slice(), old = n.array.slice();
  let widest = 0, slip = 0, late = 0, heard = 0;
  for (let j = 0; j < 5 * hz; j++) {
    const t = j / hz;
    h.pos.y = Math.max(238, 249 - t * 14);
    if (h.pos.y <= 238) h.vel.y = 0;
    sweep.tick(1 / hz, h, () => heard++);
    still.tick(1 / hz);
    const rest = still.g.attributes.position!.array;
    for (let i = 0; i < first.length; i += 3) {
      const d = Math.hypot(p.array[i]! - rest[i]!, p.array[i+1]! - rest[i+1]!, p.array[i+2]! - rest[i+2]!);
      if (g.attributes.aWind!.getX(i/3) < .03) slip = Math.max(slip, Math.abs(first[i+2]! - p.array[i+2]!));
      if (t > 4.95) late = Math.max(late, d);
      widest = Math.max(widest, d);
    }
  }
  const label = JSON.stringify({ count: p.count, slip, late, widest, heard });
  expect(slip, label).toBeLessThan(.002);
  expect(widest, label).toBeGreaterThan(.24);
  expect(widest, label).toBeLessThan(1.5);
  expect(late, label).toBeLessThan(.087);
  expect(heard, label).toBeGreaterThan(0);
  expect(heard, label).toBeLessThanOrEqual(3);
  expect(n.array.some((v, j) => v !== old[j])).toBe(true);
  expect(n.array.every(Number.isFinite)).toBe(true);
  const before = p.version;
  sweep.tick(0, h);
  expect(p.version).toBe(before);
});

it.each([20, 30, 60])('a rising canopy pushes the whole wire aside at %s Hz, then the washing settles', hz => {
  const { g, parts } = across(), wash = new Wash(g, parts);
  const p = g.getAttribute('position'), kind = g.getAttribute('aWind');
  // The moving pegs and wire must fit inside the same budget as the washing on its own.
  expect(p.count).toBeLessThan(4200);
  const upper = parts[0]!, lower = parts[1]!;
  const wire: number[] = [], pegs: number[] = [], shoulders: number[] = [];
  const anchors: number[] = [], first = p.array.slice();
  for (let i = upper[3]; i < upper[4]; i++) {
    const x = p.getX(i), hardware = kind.getZ(i) > .99;
    if (hardware && (x < -7.55 || x > 9.55)) anchors.push(i);
    if (Math.abs(x - 1) > 1.5) continue;
    if (hardware) (kind.getW(i) > .5 ? wire : pegs).push(i);
    else if (kind.getX(i) < .03) shoulders.push(i);
  }
  expect(wire.length).toBeGreaterThan(4);
  expect(pegs.length).toBeGreaterThan(4);
  expect(shoulders.length).toBeGreaterThan(2);
  expect(anchors.length).toBeGreaterThan(4);
  const h = { pos: { x: 1, y: 238.5, z: 114 }, vel: { x: 0, y: 7.2, z: 0 }, open: 1 };
  const motion = (i: number) => p.getZ(i) - first[3*i+2]!;
  let peak = 0, late = 0, gap = 9, mismatch = 0, drift = 0;
  for (let j = 0; j < 3.5 * hz; j++) {
    const time = j / hz;
    h.pos.y = 238.5 + time * h.vel.y;
    wash.tick(1 / hz, h);
    const x = Math.max(...wire.map(motion));
    peak = Math.max(peak, x);
    if (Math.abs(h.pos.y + 2.42 - 242.84) < .32) {
      gap = Math.min(gap, ...wire.map(i => p.getZ(i) - h.pos.z));
      mismatch = Math.max(mismatch, x - Math.max(...pegs.map(motion)), x - Math.max(...shoulders.map(motion)));
    }
    for (const i of anchors) drift = Math.max(drift, Math.abs(motion(i)));
    for (let i = lower[3]; i < lower[4]; i++)
      if (kind.getZ(i) > .99) drift = Math.max(drift, Math.abs(motion(i)));
    if (time > 3) late = Math.max(late, ...wire.map(i => Math.abs(motion(i))));
  }
  const state = JSON.stringify({ peak, late, gap, mismatch, drift });
  expect(peak, state).toBeLessThan(1.65);
  expect(peak, state).toBeGreaterThan(.63);
  expect(gap, state).toBeGreaterThan(1.13);
  expect(mismatch, state).toBeLessThan(.11);
  expect(drift, state).toBeLessThan(.002);
  expect(late, state).toBeLessThan(.025);
  expect(p.array.every(Number.isFinite)).toBe(true);
});
