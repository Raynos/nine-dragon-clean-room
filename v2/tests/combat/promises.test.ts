import { expect, it } from 'vitest';
import { KINDS } from '../../src/foes/data';
import { ring } from './ring';

it('lengthens even a normally fast attack when levels or a rare make it dangerous', async () => {
  for (const [level, rare] of [[6, false], [3, true]] as const) {
    const r = await ring({ level: 1 });
    const f = r.fight.spawn('cleaver_boy', level, { x: 0, y: 50, z: -1.8 }, { rare });
    f.wake();
    expect(r.run(5, () => r.of('hurt').length > 0)).toBe(true);
    const { amount, tell, t } = r.of('hurt')[0];
    expect(amount).toBeGreaterThan(r.fighter.maxHp / 4);
    expect(amount).toBe(f.damageOf(tell.attack));
    expect(tell.strikeAt - tell.t0).toBeGreaterThanOrEqual(1.2 - 1e-6);
    expect(t - tell.t0).toBeGreaterThanOrEqual(1.2 - 1e-6);
  }
});

it('keeps the first attacker alone when two blows would kill, including a bullet in flight', async () => {
  const r = await ring({ level: 4 }), [gun, blade] = r.face(['toll_shooter', 'cleaver_boy'], 5);
  const shot = KINDS.toll_shooter.attacks[0], cut = KINDS.cleaver_boy.attacks[0];
  gun.begin(shot, r.fight.time + 1);
  const tell = gun.act!.tell;
  r.fighter.hp = gun.damageOf(shot) + blade.damageOf(cut);
  expect(r.fight.director.lethalPair(blade, cut)).toBe(true);
  r.fighter.hp++;
  expect(r.fight.director.lethalPair(blade, cut)).toBe(false);
  r.fighter.hp--;
  tell.struck = tell.done = true; tell.flying = 1;
  expect(r.fight.director.lethalPair(blade, cut)).toBe(true);
  tell.flying = 0;
  expect(r.fight.director.lethalPair(blade, cut)).toBe(false);
});

it('does not schedule the tail of a burst on top of an existing swing', async () => {
  const r = await ring({ level: 6 }), [gun, blade] = r.face(['visor_gunner', 'cleaver_boy'], 5);
  const burst = KINDS.visor_gunner.attacks[0];
  blade.begin(KINDS.cleaver_boy.attacks[0], r.fight.time + 1.2);
  expect(r.fight.director.clearOf(gun, burst.wind, r.fight.time, burst)).toBeGreaterThan(r.fight.time + 1.5);
});
