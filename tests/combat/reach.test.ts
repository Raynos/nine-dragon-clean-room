import { expect, it } from 'vitest';
import { ring } from './ring';

it.each([2.56, 2.75, 2.94])('closes the gap between a chop and a running chop from %d m', async (gap) => {
  const r = await ring();
  r.face(['cleaver_boy'], gap);
  expect(r.run(3, () => r.of('hurt').length > 0)).toBe(true);
  const [hit] = r.of('hurt');
  expect(hit.tell.attack.id).toBe('chop');
  expect(hit.t - hit.tell.t0).toBeGreaterThanOrEqual(.6 - 1e-6);
});

it('keeps the longer attack when there is room for a run', async () => {
  const r = await ring();
  r.face(['cleaver_boy'], 4.8);
  expect(r.run(3, () => r.of('hurt').length > 0)).toBe(true);
  expect(r.of('hurt')[0].tell.attack.id).toBe('run_chop');
});

it.each([-1, 1])('moves in from the edge of the screen on side %d', async side => {
  const r = await ring();
  const [f] = r.face(['cleaver_boy'], 2);
  r.look.yaw = 1.09 * side;
  r.tick();
  expect(r.fight.inView(f)).toBe(false);
  expect(r.run(.85, () => r.fight.inView(f))).toBe(true);
  expect(r.of('hurt')).toHaveLength(0);
});
