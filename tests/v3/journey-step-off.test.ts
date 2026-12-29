import { expect, test } from 'vitest';
// @ts-expect-error The production browser walk is a plain JS tool.
import { stepOff } from '../../tools/v3/journey-street.mjs';

// J5's first earned M8 return to Temple Street. The next arrow is below him
// but already inside the pilot's horizontal stopping circle.
const stood = { x: 174.346146203973, y: 193.48291885272522, z: 58.715072582022835, grounded: true, goal: { long: 1194 } };
const arrow = { x: 174.5, y: 192, z: 59 };

test('a grounded pilot steps past a lower arrow after a sustained stop without changing the destination', () => {
  const dx = arrow.x - stood.x, dz = arrow.z - stood.z;
  expect(Math.hypot(dx, dz)).toBeLessThan(.35);
  const to = stepOff(stood, arrow, 1300);
  expect(Math.hypot(to.x - stood.x, to.z - stood.z)).toBeCloseTo(1);
  expect((to.x - stood.x) * dz - (to.z - stood.z) * dx).toBeCloseTo(0);
  expect(to.x).toBeGreaterThan(arrow.x); expect(to.z).toBeGreaterThan(arrow.z);
});

test('normal corners, drops, current objectives and interactions take precedence', () => {
  expect(stepOff(stood, arrow, 1199)).toBeNull();
  for (const change of [
    { y: 192.01 }, { y: 189.8 }, { y: 194.42 }, { grounded: false }, { goal: { long: 2 } },
    { use: 'Open' }, { prompt: { press: 'jump' } }, { x: 171 }, { x: arrow.x, z: arrow.z },
  ]) expect(stepOff({ ...stood, ...change }, arrow, 1600)).toBeNull();
});
