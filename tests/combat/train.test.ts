import { expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { Rides, toCar } from '../../src/core/rides';
import { TrainNav } from '../../src/foes/train-nav';
import { PLATFORMS, stackRail } from '../../src/ground/stack-rail';
import { M } from '../../src/metrics';
import { box, rig } from '../bot';
import { Ring } from './ring';

const mission = { id: 'price-940', level: 2 };
async function board(roof = false, completed = 0, outside = false) {
  const spec = stackRail();
  const place = await rig(PLATFORMS.map((p) => {
    const [x, y, z] = p.towards(spec.car.hx + 3.12);
    return box(x, y - 0.2, z, p.sideX ? 3 : 13.8, 0.2, p.sideZ ? 3 : 13.8);
  }));
  const rides = new Rides(place.phys, [spec]), ride = rides.rides[0];
  ride.load({ reached: spec.stops.map((s) => s.id), shut: [], at: spec.stops[1].id });
  place.phys.step();
  const nav = new TrainNav(ride, roof), here = nav.point(1, 0);
  const [x, y, z] = PLATFORMS[1].wait;
  const hero = new Mover(place, outside ? { x, y: y + 0.06, z } : { ...here, y: here.y + 0.06 });
  const r: Ring = new Ring(new Fight({ level: 2, seed: 7, hero, place, nav, moved: () => {
    const turn = rides.tick(hero);
    r.look.yaw += turn;
    if (r.bot) r.bot.look.yaw += turn;
  } }));
  r.look.yaw = ride.cars[1].pose.yaw;
  const train = r.fight.train;
  train.arm(ride, { ...mission, completed });
  r.run(0.8);
  function cross(index: number, entering: boolean) {
    const p = PLATFORMS[index], sign = entering ? 1 : -1;
    r.look.yaw = Math.atan2(sign * p.sideX, sign * p.sideZ);
    r.hand.move.y = 0.65;
    expect(r.run(2, () => {
      const side = Math.abs(toCar(ride.cars[1].pose, hero.pos).x);
      return entering ? ride.aboard === 1 && side < 0.45 : ride.aboard === null && side > 2.6;
    })).toBe(true);
    r.hand.move.y = 0;
    r.run(0.25);
  }
  if (outside) {
    expect(ride.aboard).toBeNull();
    cross(1, true);
  }
  expect(ride.aboard).toBe(1);
  expect(ride.onTop).toBe(roof);
  expect(r.of('train_wave')).toHaveLength(0);
  expect(ride.send(spec.stops[2].id)).toBe(true);
  return { r, ride, nav, train, spec, cross };
}

it.each([false, true])('takes both waves through real carriage bends and arrivals, roof=%s', async (roof) => {
  const { r, ride, nav, train } = await board(roof);
  const bot = r.play(undefined, 4, { ranged: false, hook: false, heavy: true });
  bot.look.yaw = ride.cars[1].pose.yaw;
  let speed = 0, misses = 0, attacks = 0, farthest = 0;
  for (let i = 0; i < 45 / M.tick && train.state !== 'cleared' && r.fighter.alive; i++) {
    r.tick();
    if (train.state !== 'fighting') continue;
    speed = Math.max(speed, ride.v);
    for (const f of r.fight.foes) if (f.alive) {
      const car = ride.cars[nav.car(f.pos)], p = toCar(car.pose, f.pos);
      if (f.grounded) farthest = Math.max(farthest, Math.abs(p.y - nav.height));
      if (f.act && !f.act.tell.struck && ride.v > 5) {
        attacks++;
        const at = toCar(car.pose, f.act.tell.at);
        if (Math.hypot(at.x - p.x, at.z - p.z) > 1.5) misses++;
      }
    }
  }
  expect(ride.aboard).not.toBeNull();
  expect(speed).toBeGreaterThan(8);
  expect(farthest).toBeLessThan(0.2);
  expect(attacks).toBeGreaterThan(0);
  expect(misses).toBe(0);
  expect(train.completed).toBe(2);
  expect(r.of('train_wave').map((e) => [e.wave, e.done, e.roof])).toEqual([[1, false, roof], [1, true, roof], [2, false, roof], [2, true, roof]]);
});

it('walks on and off at station doors and resumes the surviving boarder on the return trip', async () => {
  const { r, ride, train, spec, cross } = await board(false, 1, true);
  train.arm(ride, mission);
  expect(r.run(6, () => train.state === 'fighting')).toBe(true);
  expect(r.of('train_wave').map((e) => e.wave)).toEqual([2]);
  const [first, second] = r.fight.foes;
  first.hit({ amount: 999, poise: 2, heavy: true, knock: 0, dx: 0, dz: 1 });
  second.hit({ amount: 8, poise: 0, heavy: false, knock: 0, dx: 0, dz: 1 });
  second.hold(60);
  const hp = second.hp;
  expect(hp).toBeLessThan(second.maxHp);
  expect(r.run(45, () => ride.at === 2 && ride.doorOpen[1][PLATFORMS[2].door])).toBe(true);
  cross(2, false);
  expect(train.state).toBe('waiting');
  expect(train.completed).toBe(1);
  expect(r.fight.foes).toHaveLength(0);
  cross(2, true);
  expect(ride.send(spec.stops[1].id)).toBe(true);
  expect(r.run(3, () => train.state === 'fighting')).toBe(true);
  expect(r.fight.foes.map((f) => f.hp)).toEqual([hp]);
  r.fight.foes[0].hold(60);
  expect(r.run(45, () => ride.at === 1)).toBe(true);
  expect(ride.aboard).toBe(1);
  train.disarm();
  expect(train.active).toBe(false);
  expect(r.fight.foes).toHaveLength(0);
});
