import { expect, it } from 'vitest';
import { Plates, yard as place } from '../../src/bow/plates';
import { MAGAZINE } from '../../src/zone/parts/bow';
import { box } from '../bot';
import { ring } from '../combat/ring';
import { aim, yard } from './bow-yard';

it('withholds a practice bow, the smith fitting and the binding on the original M2 approach', async () => {
  const { r, haul, visit, shop } = await yard('m1');
  expect(visit.quests.done('m1')).toBe(true);
  expect(visit.quests.done('m2')).toBe(false);
  expect(haul.harness).toBeNull();
  expect(shop.buy('fit/arc')).toBe(false);
  r.hand.tap('holster'); r.run(.4);
  expect(r.fighter.drawn).toBe('melee');
});

it('shows the first course without paying out, distinguishes misses, then takes a charged hit either way', async () => {
  const { r, shop, haul, demonstrate, saves } = await yard();
  const plates = demonstrate(), h = haul.harness!;
  expect(plates.shown).toBe(true);
  expect(r.of('arc')[0]).toMatchObject({ from: plates.feet[0], to: plates.feet[1] });
  expect(saves()).toBe(0);
  expect(shop.buy('fit/arc')).toBe(false);
  aim(r, plates.place.at); r.hand.press('fire'); r.run(1); r.hand.release('fire'); r.run(.7);
  expect(plates.hits).toBe(0);
  aim(r, plates.rings[0]); r.hand.tap('fire'); r.run(.8);
  expect([plates.hits, h.lesson, h.rounds, r.fighter.ammo]).toEqual([1, false, MAGAZINE, MAGAZINE - 2]);
  for (const i of [1, 0]) {
    aim(r, plates.rings[i]); r.hand.press('fire'); r.run(1); r.hand.release('fire'); r.run(.7);
    expect(r.of('arc').at(-1)).toMatchObject({ from: plates.feet[i], to: plates.feet[1 - i] });
  }
  expect([plates.hits, h.lesson, saves()]).toEqual([3, true, 1]);
  plates.close();
  expect([r.fighter.drawn, r.fighter.ammo, r.fighter.arc?.ready]).toEqual(['melee', MAGAZINE, false]);
  expect(shop.buy('fit/arc')).toBe(true);
  expect(r.fighter.arc?.ready).toBe(true);
});

it('does not grant credit for a charge still in flight when practice ends', async () => {
  const { r, demonstrate, saves } = await yard();
  const plates = demonstrate();
  aim(r, plates.rings[0]); r.hand.press('fire'); r.run(.9); r.hand.release('fire'); r.tick();
  expect(r.fight.shots.live.length).toBeGreaterThan(0);
  plates.close(); r.run(1);
  expect([plates.hits, plates.joined, saves()]).toEqual([0, false, 0]);
});

it('respects a real wall ahead of the target and rejects a broken circuit across its feet', async () => {
  const { haul } = await yard(), at = { x: 0, y: 50, z: -5 };
  for (const obstacle of [box(0, 51, -2, 2, 2, .05), box(0, 50, -5, .04, .25, .3)]) {
    const r = await ring({ boxes: [obstacle] });
    const plates = new Plates(r.fight, { at, yaw: 0 }, haul.harness!, () => { throw Error('screened'); });
    plates.demonstrate(r.fighter.eye); r.run(.5);
    expect(plates.shown).toBe(false);
    expect(r.of('arc')).toHaveLength(0);
  }
});

it('places the one stand on actual paving and avoids a counter blocking the first side', async () => {
  const r = await ring({ boxes: [box(3, 51.2, 0, 1.8, 1.5, 1.5)] });
  const by = { x: 0, y: 50, z: -2 }, yard = place(r.fight, by, 0)!;
  expect(yard.at.x).toBeLessThan(0);
  expect(yard.at.y).toBeCloseTo(50);
  expect(r.fight.clear(r.fighter.eye, { ...yard.at, y: 51.35 })).toBe(true);
});
