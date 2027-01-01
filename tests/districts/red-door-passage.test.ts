import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { shapes } from '../../src/districts/red-door/shapes';
import { settle, settledBy } from '../../src/zone/city/district';
import { shuts } from '../../src/zone/city/edge';
import { all, gap } from '../zone/follows';

// From a campaign save at the end of the procession. The old barrier
// sent the arrow 772 m round the city, back through the same gate.
const gate = { x: 132.87, y: 192.05, z: 20.93 };
const sit = { x: 174.527406, y: 192.05, z: 63.996224 };

function terrace(from: Vec, to: Vec) {
  const path = all.path(all.nearest(from, 1)!, all.nearest(to, 1)!, 20000, true);
  expect(path?.length).toBeGreaterThan(0);
  const length = path!.reduce((d, p, i) => d + gap(i ? path![i - 1]! : from, p), 0);
  expect(length).toBeLessThan(90);
  for (const point of path!) expect(Math.abs(point.y - 192)).toBeLessThan(.4);
}

test('the arrow stays on the terrace in both directions after the theatre falls', () => {
  const old = [...settledBy()];
  try {
    settle(id => /^m[1-7]$/.test(id));
    for (const b of shapes({ phone: false }).ground.solids) {
      if (b.edge) continue;
      const { min, max, on, core } = shuts(b);
      if (max.y > min.y) all.close(min, max, 'terrace', on, core);
    }
    terrace(gate, sit);
    terrace(sit, gate);
  } finally {
    all.open('terrace');
    settle(id => old.includes(id));
  }
}, 30000);
