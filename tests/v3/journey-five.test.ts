import { expect, test } from 'vitest';
// @ts-expect-error Plain JavaScript used by the local campaign audit.
import { cohort } from '../../tools/v3/journey-five.mjs';

function sample(i: number) {
  return {
    reached: 6, through: 6, saved: ['m1','m2-king','m2','m3','m4','m5','m6-one-stair','m6'],
    frame: 145000 + i, left: null, counts: { KeyW: 1271, KeyE: 220 },
    falls: [{ how: 'scene' }, { how: 'scene' }],
    events: [{ cause: 'gave_up', story: 'm1/fight' }] as Record<string, unknown>[],
    peaks: { m2: { total: 1842 } },
  };
}
const five = () => [1, 2, 3, 4, 5].map(sample);

test('the route budget is one across all five approaches', () => {
  const runs = five();
  expect(cohort(runs)).toMatchObject({ falls: 0, withinLimit: true, losses: 0, lost: 0 });
  runs[0]!.falls.push({ how: 'fell' });
  expect(cohort(runs)).toMatchObject({ falls: 1, withinLimit: true, review: [1] });
  runs[3]!.falls.push({ how: 'fell' });
  expect(cohort(runs)).toMatchObject({ falls: 2, withinLimit: false, review: [1, 4] });
});

test('read combat defeats, opponents lost to a fallback and a catch independently of scene falls', () => {
  const runs = five();
  runs[2]!.events.push({ down: true, story: 'm3/kang' }, { cause: 'lost', story: 'm3/climb' });
  runs[1]!.falls.push({ how: 'caught' });
  expect(cohort(runs)).toMatchObject({ falls: 0, losses: 1, lost: 1, review: [2, 3] });
});

test('reject replaying the same record, starting after M1 and dropping a handoff', () => {
  expect(() => cohort(five().slice(1))).toThrow();
  expect(() => cohort([1, 1, 2, 3, 4].map(sample))).toThrow();
  expect(() => cohort([{ ...sample(1), after: 2 }, ...five().slice(1)])).toThrow();
  expect(() => cohort([{ ...sample(1), saved: ['m6'] }, ...five().slice(1)])).toThrow();
  expect(() => cohort([{ ...sample(1), left: { frame: 9 } }, ...five().slice(1)])).toThrow();
});
