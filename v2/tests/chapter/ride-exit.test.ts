import { expect, it } from 'vitest';
import { fromCar } from '../../src/core/rides';
import { testSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { walk } from './walk';

async function roof(next: number, before: number) {
  await walk('load rail plan');
  const save = testSave('price-on-your-arm')!;
  save.quests.done.push('price-on-your-arm');
  save.quests.flags.push('market-open', 'steps-open');
  const s = await walk('ride exit', save), train = s.rides.get('monorail');
  expect(train.bring(next, before, s.hero.pos, 0)).toBe(true);
  const top = train.spec.car.lid!;
  s.hero.teleport(fromCar(train.cars[1].pose, { x: 0, y: top.y + top.hy + .13, z: 0 }));
  s.game.rescue.placed();
  for (let i = 0; i < 30 && !train.onTop; i++) s.tick();
  expect(train.onTop, JSON.stringify(s.hero.pos)).toBe(true);
  expect(train.v).toBeGreaterThan(2);
  s.look.yaw = 0;
  return { ...s, train };
}

it('glides from a moving train roof down to the Square without a platform rescue', async () => {
  const s = await roof(0, 35), start = { ...s.hero.pos };
  s.hand.press('jump');
  let left = false, glided = false, biggestStep = 0, last = start;
  for (let i = 0; i < 14 / M.tick; i++) {
    const dx = 10 - s.hero.pos.x, dz = -16 - s.hero.pos.z, d = Math.max(.25, Math.hypot(dx, dz));
    s.hand.move.x = dx / d;
    s.hand.move.y = -dz / d;
    s.tick();
    const h = s.hero, p = h.pos;
    biggestStep = Math.max(biggestStep, Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z));
    last = { ...p };
    if (s.train.aboard === null) left = true;
    if (h.st === 'glide') { glided = true; s.hand.release('jump'); }
    if (left && h.grounded && p.y < start.y - 9) break;
  }
  expect(left).toBe(true);
  expect(glided).toBe(true);
  expect(biggestStep, JSON.stringify(s.hero.pos)).toBeLessThan(.75);
  expect(s.hero.grounded, JSON.stringify(s.hero.pos)).toBe(true);
  expect(s.hero.pos.y).toBeLessThan(start.y - 9);
}, 60_000);

it('restores a roof rider at a platform after an open drop beyond the city', async () => {
  const s = await roof(3, 42);
  s.hand.press('jump');
  s.hand.move.x = -1;
  let last = { ...s.hero.pos }, returned = false;
  for (let i = 0; i < 14 / M.tick && !returned; i++) {
    s.tick();
    if (s.hero.st === 'glide') s.hand.release('jump');
    const p = s.hero.pos;
    returned = Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) > 5;
    last = { ...p };
  }
  expect(returned, JSON.stringify(s.hero.pos)).toBe(true);
  expect(s.game.note).toBe('Back on the platform');
}, 60_000);
