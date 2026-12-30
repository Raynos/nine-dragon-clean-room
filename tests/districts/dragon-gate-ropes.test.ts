import { expect, it } from 'vitest';
import { Garlands } from '../../src/districts/dragon-gate/garlands';
import type { Vec } from '../../src/core/hook';

const gap = (a: Vec, b: Vec) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const rest = { x: 0, y: 0, z: 0 };

it.each([
  // Low desktop reopening. Time in ms, feet, eye. The south strand
  // used to run almost straight down the lens for a quarter second.
  { view: 'desktop', pass: [
    [4168, 3.93, 243.69, 112.09, 6.23, 246.38, 117.65],
    [4375, 3.31, 240.23, 112.46, 5.47, 242.68, 118.14],
    [4584, 2.71, 238.59, 112.84, 4.85, 240.47, 118.4],
    [4758, 2.25, 238.11, 113.14, 4.39, 239.78, 118.61],
    [4938, 1.77, 238.29, 113.46, 3.92, 239.57, 118.76],
    [5140, 1.39, 239.03, 113.71, 3.52, 239.99, 118.85],
    [5385, 1.09, 240.24, 113.91, 3.21, 240.98, 118.92],
  ] },
  // With a late catch the climb comes up a metre further west. A
  // portrait lens passed through the gold tassel on its way back out.
  { view: 'portrait, low', pass: [
    [4543, 2.88, 237.64, 112.83, 4.71, 240, 119.67],
    [4762, 2.32, 236.78, 113.17, 4.15, 238.73, 119.88],
    [4970, 1.76, 236.88, 113.51, 3.61, 238.27, 119.99],
    [5296, 1.24, 238.11, 113.83, 3.06, 238.97, 120.05],
    [5488, 1, 239.46, 113.98, 2.8, 240.11, 120.07],
    [5793, .83, 241.57, 114.09, 2.61, 242.08, 120.09],
  ] },
  { view: 'desktop, low', pass: [
    [4756, 2.86, 234.75, 112.63, 5.03, 238.51, 118.32],
    [4953, 2.28, 233.92, 113.05, 4.41, 236.24, 118.51],
    [5256, 1.61, 234.19, 113.53, 3.77, 235.46, 118.84],
    [5463, 1.27, 235.03, 113.78, 3.41, 235.98, 118.92],
    [5739, .94, 236.89, 114.03, 3.06, 237.58, 119.01],
    [5956, .83, 238.38, 114.11, 2.94, 238.99, 119.04],
    [6158, .77, 239.99, 114.15, 2.88, 240.56, 119.05],
    [6450, .77, 242.56, 114.16, 2.87, 243.1, 119.02],
  ] },
] as const)('swings close without hiding his shoulders through the dive ($view)', ({ pass }) => {
  let margin = Infinity, near = Infinity;
  for (const wait of [2, 5, 9]) {
    const lines = new Garlands();
    for (let j = 0; j < 30 * wait; j++) lines.step(1 / 30);
    for (let i = 1; i < pass.length; i++) {
      const a = pass[i - 1]!, b = pass[i]!, dt = (b[0] - a[0]) / 1000;
      const vel = { x: (b[1] - a[1]) / dt, y: (b[2] - a[2]) / dt, z: (b[3] - a[3]) / dt };
      for (let j = 1; j <= 8; j++) {
        const at = (k: number) => a[k]! + (b[k]! - a[k]!) * j / 8;
        const pos = { x: at(1), y: at(2), z: at(3) };
        lines.step(dt / 8, { pos, vel, open: 1 });
        const x = pos.x - at(4), y = pos.y + 1.28 - at(5), z = pos.z - at(6);
        for (const { body: p, size } of lines.all) {
          const dx = p.x - at(4), dy = p.y - at(5), dz = p.z - at(6);
          const t = Math.max(0, Math.min(1, (dx*x + dy*y + dz*z) / (x*x + y*y + z*z)));
          const d = Math.hypot(dx - x*t, dy - y*t, dz - z*t) - size * .223;
          margin = Math.min(margin, d - t * .19);
          near = Math.min(near, Math.hypot(p.x-pos.x, p.y-pos.y-1.28, p.z-pos.z) - size * .223);
        }
      }
    }
  }
  expect(margin).toBeGreaterThan(.08);
  expect(near).toBeLessThan(1.4);
});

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
