import { expect, it } from 'vitest';
import { Crowd, type World } from '../../src/town/crowd';
import { planOf } from '../../src/zone/people';
import { canWait } from '../../src/zone/shops/queue';

const point = (x: number, z: number, y = 0) => ({ x, y, z });
const mark = (x: number, z: number) => ({ at: point(x, z), facing: 0 });
const shop = {
  'square/tea': mark(0, 0), 'square/tea-keeper': mark(0, 1.51),
  'square/tea-end': mark(-4, 0), 'square/roof': mark(4, 0),
};
const room = canWait(shop);

it('leaves a queue clear at each end of the counter on its own floor only', () => {
  expect(room(point(0, 0))).toBe(false);
  expect(room(point(-4, 0))).toBe(false);
  expect(room(point(-2, .1))).toBe(true);
  expect(room(point(4, 0))).toBe(true);
  expect(room(point(0, .3, 3.25))).toBe(true);
});

function refuge(hz: number, wait?: World['canWait']): number {
  const people = new Crowd();
  people.add(planOf({ stands: [{ id: 'porter', at: point(0,-2), facing: 0 }], rounds: [] }, 'square').plan);
  const w: World = {
    hero: point(7, -4), vel: point(0, 0), danger: [], keep: [], rain: 1,
    dry: p => Math.abs(p.z) < .65 && p.x > -5 && p.x < 5, ready: () => true, canWait: wait,
    feel: (_, x, z) => z > .6 ? null : 0,
  };
  for (let i = 0; i < hz * 6; i++) people.tick(1/hz, w);
  const [a] = people.awake;
  expect(w.dry!(a.pos)).toBe(true);
  expect(Math.hypot(a.vel.x,a.vel.z)).toBeLessThan(.05);
  return Math.hypot(a.pos.x,a.pos.z);
}

it.each([20,60])('the porter still finds shelter beside the tea shop at %i Hz', hz => {
  // The same dry strip without a working counter lets this walker
  // stop exactly where he would crowd the customer buying tea.
  expect(refuge(hz)).toBeLessThan(1);
  expect(refuge(hz,room)).toBeGreaterThan(1.65);
});
