import { expect, it } from 'vitest';
import { SKILLS, Techniques } from '../../src/combat/skills';
import { USUAL, readKeys } from '../../src/core/keys';
import { box } from '../bot';
import { ring } from './ring';

it('preserves a previous binding even if its key now has a default technique', () => {
  const { rise: _rise, reversal: _rev, sweep: _sw, ultimate: _ul, ...old } = USUAL;
  const keys = readKeys({ ...old, grapple: 'Digit2', jump: 'KeyZ' });
  expect(keys.grapple).toBe('Digit2'); expect(keys.jump).toBe('KeyZ');
  expect(keys.rise).not.toBe(keys.grapple); expect(keys.ultimate).not.toBe(keys.jump);
  expect(new Set(Object.values(keys)).size).toBe(Object.keys(USUAL).length);
});

it('unlocks by level and draws from ranged straight into a rising cut', async () => {
  const r = await ring(), f = r.fighter;
  expect(f.skills).toHaveLength(0); expect(f.useSkill('rise')).toBe(false);
  f.grow(2, 1);
  expect(f.skills.map((s) => s.id)).toEqual(['rise']);
  const [target] = r.face(['cleaver_boy'], 2);
  r.hand.tap('holster'); r.run(0.3);
  expect(f.drawn).toBe('ranged');
  r.hand.tap('rise'); r.tick();
  expect(f.drawn).toBe('melee'); expect(f.act?.move).toBe(SKILLS.rise.move);
  expect(f.cooldowns.rise).toBe(6);
  expect(f.useSkill('rise')).toBe(false);
  expect(r.run(0.5, () => f.airTarget === target)).toBe(true);
  const left = f.cooldowns.rise;
  while (r.fight.frozen) r.tick();
  expect(f.cooldowns.rise).toBe(left);
  r.run(0.8);
  expect(f.cooldowns.rise).toBeLessThan(left);
  f.grow(4, 1.3);
  expect(f.skills.map((s) => s.id)).toEqual(['rise', 'reversal', 'sweep']);
  expect(f.ultimate).toBeNull();
});

it('turns behind a shield and refuses to spend the reversal against a wall', async () => {
  for (const wall of [false, true]) {
    const r = await ring({ level: 3, boxes: wall ? [box(0, 52, -3.25, 4, 2, 0.2)] : [] });
    const f = r.fight.spawn('visor_blade', 3, { x: 0, y: 50, z: -2.45 }, { facing: 0 });
    f.hold(2); r.run(0.05);
    r.hand.tap('reversal'); r.run(0.55);
    if (wall) {
      expect(r.fighter.cooldowns.reversal).toBe(0);
      expect(r.of('hit')).toHaveLength(0);
      expect(r.hero.pos.z).toBeGreaterThan(-1);
    } else {
      expect(r.hero.pos.z).toBeLessThan(f.pos.z);
      expect(r.of('hit')[0]?.hit).toMatchObject({ move: 'hook reversal', behind: true, blocked: false });
    }
  }
});

it('charges only once for a wide strike, and repeated cuts cannot fill Nine Dragons', async () => {
  const r = await ring({ level: 5 });
  r.face(['cleaver_boy', 'cleaver_boy', 'cleaver_boy'], 2.5);
  r.hand.tap('sweep'); r.run(0.6);
  expect(r.of('hit')).toHaveLength(3);
  expect(r.fighter.ultimate?.charge).toBeCloseTo(0.13);
  expect(r.fighter.useSkill('ultimate')).toBe(false);
  const arts = new Techniques();
  for (let i = 0; i < 50; i++) arts.credit('cut', 5);
  expect(arts.ready('ultimate', 5)).toBe(false);
  for (const id of ['parry', 'counter', 'cut', 'shot', 'dodge', 'sweep', 'throw', 'slam']) arts.credit(id, 5);
  expect(arts.ready('ultimate', 5)).toBe(true);
  arts.spend('ultimate');
  expect(arts.charge).toBe(0);
});
