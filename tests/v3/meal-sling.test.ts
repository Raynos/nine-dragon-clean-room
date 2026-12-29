import { expect, test } from 'vitest';
import { Rides } from '../../src/core/rides';
import { grip, landings, Sling } from '../../src/districts/meal-rail/car';
import { web, WEB } from '../../src/districts/meal-rail/net';
import { shapes } from '../../src/districts/meal-rail/shapes';
import { STAIR } from '../../src/districts/meal-rail/site';
import { M } from '../../src/metrics';
import type { Zone } from '../../src/zone/open';
import { row } from '../../src/zone/open/sling';
import { Bot, box, rig } from '../bot';

test('a fall into the web has a continuous walking return, both flights without a jump or a hook', async () => {
  // The load-bearing girder belongs to the packed city, outside the district dressing.
  const truss = box(73.6, 208.7, -.7, 21.4, 2.3, 4);
  const place = await rig([truss, ...shapes({ phone: false }).ground.solids, web()]);
  const bot = new Bot(place, { x: 78, y: WEB + 8, z: 10.1 });
  bot.run(2);
  expect(bot.hero.grounded).toBe(true);
  expect(bot.hero.pos.y).toBeCloseTo(WEB, 1);
  for (const [x, z] of [[78, 6.85], [60.2, 6.85], [60.2, 4.67], [70.58, 4.67], [70.58, 1.7]]) {
    const p = bot.hero.pos;
    const walk = bot.run(9, () => {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < .13) return true;
      bot.stick((x - p.x) / d * .72, (z - p.z) / d * .72);
      return false;
    });
    expect(walk, JSON.stringify({ x, z, p })).toBe(true);
    bot.stick(0, 0); bot.run(.24);
  }
  expect(bot.hero.pos.y).toBeCloseTo(211, 1);
  bot.remove(); place.phys.world.free();
});

async function service(start: 0 | 1) {
  const place = await rig(shapes({ phone: false }).ground.solids);
  const { phys } = place, fleet = new Rides(phys, []);
  const before = phys.world.bodies.len();
  const car = new Sling(phys);
  fleet.rides.push(car);
  phys.step();
  const bot = new Bot(place, { ...landings[start], y: landings[start].y + .05, z: STAIR.far - .81 }, 0);
  const { hero, pad } = bot;
  bot.tick = () => {
    hero.tick(pad, bot.look);
    fleet.tick(hero);
    phys.step();
    pad.now += M.tick;
  };
  bot.run(.16);
  const enter = () => {
    car.setShut(false);
    expect(bot.run(12, () => car.gateOpen[start]), 'car arrives before gate opens').toBe(true);
    bot.stick(0, .61);
    expect(bot.run(1.8, () => hero.pos.z >= landings[start].z - .18), 'walk aboard').toBe(true);
    bot.stick(0, 0); bot.run(.45);
    expect(car.canSit(hero.pos), JSON.stringify(hero.pos)).toBe(true);
  };
  const leave = () => {
    bot.remove();
    car.retire(fleet);
    car.retire(fleet);
    expect(fleet.rides).toHaveLength(0);
    expect(phys.platforms.size).toBe(0);
    expect(phys.world.bodies.len()).toBe(before);
    phys.world.free();
  };
  return { car, fleet, bot, hero, enter, leave };
}

test.each([0, 1] as const)('the shutter holds, walking in and sitting are separate, and unloading takes both gates with it at %i', async (start) => {
  const { car, bot, hero, enter, leave } = await service(start);
  bot.stick(0, 1); bot.run(1); bot.stick(0, 0); bot.run(.2);
  expect(hero.pos.z).toBeLessThan(STAIR.far);
  expect(car.gateOpen).toEqual([false, false]);
  enter(); bot.run(9);
  expect(car.at).toBe(start);
  expect(car.gateOpen[1 - start]).toBe(false);
  leave();
});

async function ride(start: 0 | 1, y: number, steer: number): Promise<number> {
  const { car, bot, hero, fleet, enter, leave } = await service(start);
  const move = { x: 0, y };
  let released = 0, elapsed = 0, leaned = false, gripped = false, hit = false;
  const zone = { game: { hero, rides: fleet }, input: { move, letGo() { released++; } } } as unknown as Zone;
  enter();
  const seated = row(zone, car);
  expect(seated.lens).toBeUndefined();
  while (elapsed < 34) {
    bot.tick(); elapsed += M.tick;
    move.x = steer * car.switchSide;
    if (seated.tick(M.tick) === 'done') break;
    if (car.at !== null) continue;
    hit ||= car.gateOpen.some(Boolean) || car.doorOpen[0][0] || !hero.grounded || car.aboard === null;
    leaned ||= car.lean * move.x > .47;
    const body = seated.body!(M.tick)!, hand = body.contact!.right!, c = car.cars[0].pose;
    const h = grip(car.handle);
    if (Math.hypot(hand.x - c.x - h.x, hand.y - c.y - h.y, hand.z - c.z - h.z) > .001) throw Error('lost the pump handle');
    gripped = true;
  }
  expect(hit, 'both doors held and feet stayed on the moving floor').toBe(false);
  expect(gripped).toBe(true);
  expect(leaned).toBe(steer !== 0);
  seated.stop();
  expect(released).toBe(1);
  expect(car.at).toBe(1 - start);
  expect(car.seated).toBe(0);
  bot.stick(0, -.8); bot.run(.49); bot.stick(0, 0); bot.run(.4);
  expect(car.aboard).toBeNull();
  expect(hero.grounded).toBe(true);
  expect(hero.pos.y).toBeCloseTo(landings[1 - start].y, 1);
  expect(hero.pos.z).toBeLessThan(STAIR.far);
  leave();
  return elapsed;
}

test('pumping downhill and leaning through the switch saves time, with braking and recovery uphill', async () => {
  const coast = await ride(0, 0, 0);
  const fast = await ride(0, 1, 1);
  const wrongWay = await ride(0, 1, -1);
  const braking = await ride(1, -1, 1);
  expect(fast).toBeLessThan(wrongWay);
  expect(wrongWay).toBeLessThan(coast);
  expect(coast + 5).toBeLessThan(braking);
  expect(braking).toBeLessThan(32);
});
