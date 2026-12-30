import { expect, it } from 'vitest';
import { turn } from '../../src/core/physics';
import type { Ride } from '../../src/core/rides';
import { OWN } from '../../src/foes/kinds';
import type { Hero } from '../../src/hero/hero';
import { M } from '../../src/metrics';
import { Deck } from '../../src/move/deck';
import { FoeBody, HeroBody } from '../../src/yard/bodies';
import { ring } from '../combat/ring';

it('keeps both fighters planted on the panel while the cable runs, with two or three physics ticks between pictures', async () => {
  const r = await ring(), pos = r.hero.pos;
  const at = (z: number) => ({ x: pos.x, y: pos.y - M.bodySkin - 2.9, z, yaw: 0, rot: turn('y', 0) });
  const car = { pose: at(pos.z), prev: at(pos.z) };
  const deck = new Deck({ cars: [car] } as unknown as Ride, 0, 2.9, 2.6, 7.5);
  const guard = r.fight.spawn('cleaver_boy', 1, deck.point(0, -2), { own: OWN.baton, nav: deck });
  guard.grounded = true;
  const hero = new HeroBody(r.fight, 'npcPhone'), other = new FoeBody(guard, 'npcPhone');
  const draw = (ticks: number, k: number) => {
    const step = 2.5 * M.tick;
    car.prev = at(car.pose.z + step * (ticks - 1));
    car.pose = at(car.prev.z + step);
    guard.pos.z = car.pose.z - 2;
    pos.z = car.pose.z;
    hero.draw(ticks * M.tick, { ...pos, z: car.prev.z + k * step }, deck, k);
    other.draw(ticks * M.tick, pos, '');
  };
  const toes = (body: Hero) => {
    body.group.updateMatrixWorld(true);
    return (['toeL', 'toeR'] as const).map(name => body.bones[body.rig.id[name]].matrixWorld.elements[14] - car.pose.z);
  };
  for (let i = 0; i < 45; i++) draw(2, .75);
  const actors = [hero.body, other.body], before = actors.map(toes);
  let lifts = 0, worst = 0;
  for (let i = 0; i < 60; i++) {
    draw(2 + i % 2, (i * .4) % 1);
    actors.forEach((body, j) => {
      const { L, R } = body.anim.feet;
      if (!L.planted || !R.planted) lifts++;
      toes(body).forEach((z, side) => { worst = Math.max(worst, Math.abs(z - before[j][side])); });
    });
  }
  expect(lifts).toBe(0);
  expect(worst).toBeLessThan(.01);
});

it('keeps the same toe-off and landing while running down a roof moving in the opposite direction', async () => {
  const crossing = async (speed: number) => {
    const r = await ring(), hero = new HeroBody(r.fight, 'npcPhone'), p = r.hero.pos;
    const at = (z: number) => ({ x: 0, y: p.y - M.bodySkin - 2.9, z, yaw: 0, rot: turn('y', 0) });
    const car = { pose: at(p.z + 4.5), prev: at(p.z + 4.5) };
    const deck = new Deck({ cars: [car] } as unknown as Ride, 0, 2.9, 2.6, 7.5);
    const times: number[] = [], boots: number[] = [];
    const { L, R } = hero.body.anim.feet;
    r.hero.facing = 0;
    for (let i = -20; i < 60; i++) {
      const dt = M.tick * 2;
      car.prev = car.pose;
      car.pose = at(car.prev.z + speed * dt);
      r.hero.vel.z = i < 0 ? 0 : 4;
      p.z += (speed + r.hero.vel.z) * dt;
      const mask = () => (L.planted ? 1 : 0) | (R.planted ? 2 : 0);
      const was = mask();
      hero.draw(dt, p, deck);
      if (i < 0) continue;
      if (was !== mask()) times.push(i * 10 + mask());
      hero.body.group.updateMatrixWorld(true);
      boots.push(hero.body.bones[hero.body.rig.id.toeL].matrixWorld.elements[14] - car.pose.z);
    }
    return { times, boots };
  };
  const still = await crossing(0), running = await crossing(-2.5);
  expect(still.times.length).toBeGreaterThan(6);
  expect(running.times).toEqual(still.times);
  expect(Math.max(...running.boots.map((z, i) => Math.abs(z - still.boots[i])))).toBeLessThan(.01);
});
