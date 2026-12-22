// Somebody who was a person before he was a foe goes on being drawn as that person; and in water a body strides as far as it gets.
import { expect, it } from 'vitest';
import { GANG } from '../../src/hero/gang';
import { FoeBody, HeroBody } from '../../src/yard/bodies';
import { yard } from './yard';

const at = { x: 0, y: 0, z: 0 };
it('he keeps his own figure and clothes, and has his kind\'s weapon', async () => {
  const y = await yard({ level: 6 }), foe = y.add('cleaver', 0, -6), { params, seed, outfit } = GANG.red_pole[0];
  let worn: unknown = null;
  const plain = new FoeBody(foe, 'npcPhone'), own = new FoeBody(foe, 'npcPhone', { params, seed, outfit, fittings: (w) => { worn = w.out; } });
  expect(own.body.rig.m.H).not.toBeCloseTo(plain.body.rig.m.H, 2);
  expect(own.body.rig.m.H).toBeCloseTo(new FoeBody(foe, 'npcPhone', GANG.red_pole[0]).body.rig.m.H, 6);
  expect(worn).toEqual({ ...outfit, held: 'chopper' });
});
it('in water to the hips he strides half as far, and in the air it is nothing to him', async () => {
  const y = await yard({ level: 6 }), foe = y.add('cleaver', 0, -6), { hero } = y.fight, his = new FoeBody(foe, 'npcPhone'), hers = new HeroBody(y.fight, 'npcPhone');
  for (const [wade, grounded, vel] of [[1, true, 4], [0.5, true, 2], [0.5, false, 4]] as const) {
    Object.assign(foe, { wade, grounded }); foe.vel.z = 4; his.draw(1 / 60, at, ''); expect(his.st.vel.z).toBe(vel);
    Object.assign(hero, { wade, grounded }); hero.vel.z = 4; hers.draw(1 / 60, at); expect(hers.st.vel.z).toBe(vel);
  }
  expect(hero.vel.z).toBe(4);
});
