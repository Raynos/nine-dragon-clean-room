import { expect, it } from 'vitest';
import { Garlands } from '../../src/districts/dragon-gate/garlands';
import type { Vec } from '../../src/core/hook';

const gap = (a: Vec, b: Vec) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const rest = { x: 0, y: 0, z: 0 };

it('leaves both the descent and the climb clear between the upper swags', () => {
  // Eye to chest on the portrait pullout, then the desktop return.
  const glances = [
    [{ x: 5.24, y: 244.44, z: 119.12 }, { x: 3.42, y: 244, z: 112.33 }],
    [{ x: 3.62, y: 244.18, z: 118.79 }, { x: 1.47, y: 244.54, z: 113.59 }],
  ] as const;
  const lines = new Garlands();
  let margin = Infinity;
  for (let clock = 0; clock <= 330; clock++) {
    lines.step(1/30);
    for (const [a, b] of glances) {
      const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
      for (const { body: p, size } of lines.all) {
        const t = Math.max(0, Math.min(1, ((p.x-a.x)*x + (p.y-a.y)*y + (p.z-a.z)*z) / (x*x+y*y+z*z)));
        const d = Math.hypot(p.x-a.x-x*t, p.y-a.y-y*t, p.z-a.z-z*t);
        margin = Math.min(margin, d - .223*size);
      }
    }
  }
  expect(margin).toBeGreaterThan(.4);
});

it.each([20, 30, 60])('keeps the hooks where they were and both drops tight over a flying shoulder at %s Hz', hz => {
  const still = new Garlands(), over = new Garlands();
  const at = { x: 4.83, y: 247, z: 111.55 };
  let ring = 0, swing = 0, transferred = 0, stretch = 0, left = 0, crossed = false;
  const hands = { pos: at, vel: { x: 0, y: -19, z: 0 }, open: 0 };
  const hooks = over.strings.flatMap(row => [row.points[0], row.points.at(-1)]).map(p => ({ ...p! }));
  expect(over.all).toHaveLength(27);
  for (let j = 0; j < hz * 9; j++) {
    const t = j / hz;
    at.y = Math.max(235, 247 - 19 * t);
    hands.vel.y = at.y > 235 ? -19 : 0;
    hands.open = at.y > 240 ? 0 : 1;
    still.step(1 / hz);
    over.step(1 / hz, hands, p => {
      expect(gap(p, at)).toBeLessThan(4.7);
      ring++;
    });
    left = 0;
    for (const [i, p] of over.all.entries()) {
      const home = still.all[i]!;
      const drift = gap(p.body, home.body);
      expect(Number.isFinite(drift)).toBe(true);
      swing = Math.max(drift, swing);
      if (gap(home.body, at) > 5.6 && t < 2.8) transferred = Math.max(transferred, gap(p.hook, home.hook));
      left = Math.max(left, drift);
      stretch = Math.max(stretch, Math.abs(gap(p.body, p.hook) - p.drop), Math.abs(gap(p.tip, p.body) - p.fringe));
      if (drift > .13 && t > .64) crossed = true;
    }
  }
  for (const [i, row] of over.strings.entries()) {
    expect(gap(row.points[0]!, hooks[i * 2]!)).toBe(0);
    expect(gap(row.points.at(-1)!, hooks[i * 2 + 1]!)).toBe(0);
  }
  const why = JSON.stringify({ stretch, swing, transferred, left, ring });
  expect(stretch, why).toBeLessThan(.009);
  expect(swing, why).toBeGreaterThan(.23);
  expect(swing, why).toBeLessThan(1.62);
  expect(transferred, why).toBeGreaterThan(.014);
  expect(left, why).toBeLessThan(.06);
  expect(crossed).toBe(true);
  expect(ring, why).toBeGreaterThan(0);
  expect(ring, why).toBeLessThan(5);
});

it('does not spend a pause moving the lines or play a clack from the street above', () => {
  const a = new Garlands();
  const before = a.all.map(p => ({ ...p.body }));
  const street = { pos: { x: 1, y: 250, z: 114 }, vel: rest, open: 0 };
  for (let i = 0; i < 8; i++) a.step(0, street);
  expect(a.all.map(p => ({ ...p.body }))).toEqual(before);
  let hits = 0;
  for (let i = 0; i < 180; i++) a.step(1 / 30, street, () => hits++);
  expect(hits).toBe(0);
  expect(a.all.some((p, i) => gap(before[i]!, p.body) > .02)).toBe(true);
});
