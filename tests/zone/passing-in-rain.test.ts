import { describe, expect, it } from 'vitest';
import { Crowd, type World } from '../../src/town/crowd';
import { planOf } from '../../src/zone/people';

const p = (x: number, z: number, y = 0) => ({ x, y, z });

/** Rush along the shop wall under the same awning as a waiting customer.
 * The camera follows his right shoulder, 4.3 m behind and .62 m across. */
function pass(hz: number, rain: boolean, high = false, rail = false, parade = false, cover = Infinity) {
  const crowd = new Crowd();
  crowd.add(planOf({ stands: [{ id: 'reader', at: p(0, 0), facing: 0, role: 'customer' }], rounds: [] }, 'street').plan);
  const w: World = {
    hero: p(0, 12), vel: p(0, 0), rain: rain ? 1 : 0, danger: [], keep: [], ready: () => true,
    feel: (from, x) => rail && Math.abs(x - from.x) > .02 ? null : 0,
    dry: at => Math.abs(at.z) > 2,
  };
  const tick = () => { crowd.tick(1 / hz, w); return [...crowd.awake][0]; };
  if (parade) {
    w.runs = { pos: p(7, -3), vel: p(0, 2.5) };
    crowd.notice(w.runs.pos, 35);
  }
  for (let i = 0; i < 7 * hz; i++) tick();
  const home = { ...tick().pos }, x = home.x - .48;
  if (rain) expect(w.dry!(home)).toBe(true);
  if (Number.isFinite(cover)) {
    const dry = w.dry!;
    w.dry = spot => dry(spot) && Math.abs(spot.x - x) <= cover;
  }
  w.hero = p(x, home.z + 8, high ? 4 : 0);
  w.vel.z = -6.3;
  let before = 0, near = Infinity, clear = Infinity, sprint = 0, dry = true, turned = false;
  for (let i = 0; i < hz * 2.6; i++) {
    w.hero.z += w.vel.z / hz;
    const a = tick(), dz = a.pos.z - w.hero.z;
    if (dz < -1.2) before = Math.max(before, Math.abs(a.pos.x - home.x));
    if (Math.abs(dz) < .5) turned ||= !!a.look && Math.abs(a.facing) > .1;
    near = Math.min(near, Math.hypot(a.pos.x - x, dz));
    if (dz > 0 && dz < 4.3) clear = Math.min(clear, Math.abs(a.pos.x - x - .62 * dz / 4.3));
    sprint = Math.max(sprint, Math.hypot(a.vel.x, a.vel.z));
    if (rain) dry &&= w.dry!(a.pos);
  }
  w.vel.z = 0;
  for (let i = 0; i < 2 * hz; i++) tick();
  return { before, near, clear, sprint, turned, dry, settle: Math.abs(home.x - tick().pos.x) };
}

describe('passing room at the rain refuge', () => {
  it.each([30, 60, 90])('leaves a lane under cover and lets the back of his coat clear at %i Hz', hz => {
    const result = pass(hz, true);
    expect(result.before).toBeGreaterThan(.3);
    expect(result.near).toBeGreaterThan(.95);
    expect(result.clear).toBeGreaterThan(.34);
    expect(result.sprint).toBeLessThan(2.4);
    expect(result.turned).toBe(true);
    expect(result.dry).toBe(true);
    expect(result.settle).toBeLessThan(.02);
  });
  it.each([30, 60, 90])('uses the last dry half step in a narrow lane at %i Hz', hz => {
    const result = pass(hz, true, false, false, false, .84);
    const narrower = pass(hz, true, false, false, false, .72);
    expect(narrower.near).toBeGreaterThan(.65);
    expect(narrower.dry).toBe(true);
    expect(narrower.settle).toBeLessThan(.02);
    expect(result.near).toBeGreaterThan(.72);
    expect(result.sprint).toBeLessThan(2.4);
    expect(result.turned).toBe(true);
    expect(result.dry).toBe(true);
    expect(result.settle).toBeLessThan(.02);
  });
  it('the customer at the stall waits before stepping back into the lane on a dry day', () => {
    const result = pass(60, false);
    expect(result.clear).toBeGreaterThan(.34);
    expect(result.sprint).toBeLessThan(2.4);
    expect(result.settle).toBeLessThan(.02);
  });
  it('keeps the customer on the near side of a railing and ignores a runner upstairs', () => {
    expect(pass(60, true, true).before).toBeLessThan(.01);
    expect(pass(60, false, false, true).before).toBeLessThan(.01);
    expect(pass(60, true, false, false, false, .56).before).toBeLessThan(.01);
  });
  it('still steps aside while watching the dragon go by on the far side of the square', () => {
    const result = pass(30, true, false, false, true);
    expect(result.before).toBeGreaterThan(.3);
    expect(result.clear).toBeGreaterThan(.34);
    expect(result.dry).toBe(true);
  });
});
