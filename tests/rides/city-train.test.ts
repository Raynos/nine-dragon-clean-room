// The city's own train as a floor to fight on (src/rides/city-train.ts): with the real body and real men on it, at a slow pace, at a signal, and before the rock.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Bot, Hand, ORDINARY } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { G_WORLD, Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { AHEAD, CityTrain, standing, TRACK } from '../../src/rides/city-train';
import { CAR, carAt } from '../../src/rides/train';
import { undress } from '../../src/zone/city/undress';

async function on(x: number, car: number, z = 0) {
  const place = new Place(await Physics.create(), { solids: [{ tone: 'floor', x: 0, y: TRACK.y - 0.55, z: TRACK.z, hx: 260, hy: 0.5, hz: 4 }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: TRACK.y + 6, z: TRACK.z } }), rides = new Rides(place.phys, []);
  const hero = new Climber(place, { x: 0, y: TRACK.y + 8, z: TRACK.z }, 0); let train: CityTrain | null = null;
  // (the city's own ground knows of no floor up there)
  const fight: Fight = new Fight({ place, hero, level: 4, seed: 'city train', nav: { nearest: () => null, path: () => null, lineClear: () => false }, aboard: () => !!train?.aboard, moved: () => { rides.tick(hero); train?.moved(); } });
  train = new CityTrain(place.phys, rides, fight, x); const p = train.roofs.point(car, 0, z); hero.teleport({ ...p, y: p.y + 0.05 }, Math.PI / 2); train.ride.aboard = car;
  const hand = new Hand(), look = { yaw: 0, pitch: 0 }, run = (secs: number, each?: () => boolean | void): void => { for (let i = Math.round(secs / M.tick); i > 0; i--) { hand.now += M.tick; fight.tick(hand, look); if (each?.()) return; } };
  return { place, rides, hero, fight, train, run };
}

it('carries whoever stands on its roof, and stops where the signal says', async () => {
  const { train, run, hero } = await on(-60, 4), was = carAt(train.ride, hero.pos).l; let fast = 0, low = Infinity; train.goes('east', 5, 20);
  run(40, () => { fast = Math.max(fast, train.v); low = Math.min(low, hero.pos.y); });
  expect(train.x).toBeCloseTo(20, 1); expect(train.v).toBe(0); expect(fast).toBeCloseTo(5, 1);
  // (80 m on, and he has not slid a hand's width on it)
  const is = carAt(train.ride, hero.pos); expect(is.i).toBe(4); expect(Math.hypot(is.l.x - was.x, is.l.z - was.z)).toBeLessThan(0.1); expect(hero.pos.x).toBeCloseTo(20, 0); expect(low).toBeGreaterThan(TRACK.y + 4); expect(hero.grounded).toBe(true);
  train.goes('east', 5); run(4); expect(train.v).toBeGreaterThan(4); train.halts(); expect(train.goes('west', 5)).toBe(false); run(4); expect(train.v).toBe(0);
  // (and back again, with him on it)
  const x = train.x; expect(train.goes('west', 5, x - 30)).toBe(true); run(15); expect(train.x).toBeCloseTo(x - 30, 1); expect(train.ride.aboard).toBe(4);
});
it('takes nobody into the rock: it stops before it, and goes on once he is off', async () => {
  const { train, run, hero, place } = await on(80, 0); train.goes('east', 17); run(30);
  const front = hero.pos.x + CAR.hz; expect(train.v).toBe(0); expect(front).toBeLessThan(TRACK.to - 5); expect(front).toBeGreaterThan(TRACK.to - 10);
  // (the same at the other end, for his car: the cars before it are in the rock by then)
  train.stands(-60); const p = train.roofs.point(4, 0, 0); hero.teleport({ ...p, y: p.y + 0.05 }, 0); train.ride.aboard = 4; train.goes('west', 17); run(30); const end = hero.pos.x - CAR.hz; expect(train.v).toBe(0); expect(end).toBeGreaterThan(TRACK.from + 5); expect(end).toBeLessThan(TRACK.from + 10);
  hero.teleport({ x: 200, y: TRACK.y + 0.1, z: TRACK.z }, 0); run(25); expect(train.x + AHEAD).toBeLessThan(TRACK.from); void place;
});
it('is fought on while it goes: his men stay on their feet and on the train, and it can be won', async () => {
  const { train, fight, run, hero } = await on(-60, 4, -4), men = [2, 5].map((z, i) => { const f = fight.spawn('cleaver_boy', 3, train.roofs.point(4, i ? 0.8 : -0.8, z), { nav: train.roofs, facing: -Math.PI / 2 }); f.wake(); return f; });
  const bot = new Bot(fight, ORDINARY, 1); let off = 0; train.goes('east', 3);
  for (let i = 0; i < 60 / M.tick && men.some((f) => f.alive); i++) { bot.think(); fight.tick(bot.hand, bot.look); for (const f of men) if (f.alive && f.pos.y < TRACK.y + 3) off++; }
  expect(men.filter((f) => f.alive).length).toBe(0); expect(off).toBe(0); expect(fight.fighter.down).toBeFalsy(); expect(hero.pos.y).toBeGreaterThan(TRACK.y + 3.9); expect(train.x).toBeGreaterThan(-50); void run;
});
it('is gone when it ends: nothing solid of it stays', async () => {
  const { train, rides, place, hero, run } = await on(0, 4); train.end(); expect(rides.rides.length).toBe(0); expect(place.phys.platforms.size).toBe(0); run(2); expect(hero.pos.y).toBeLessThan(TRACK.y + 0.3);
});
const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('has a clear way through the city, and a clear 2.3 m over its roofs', () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); const TOP = TRACK.y + CAR.rails + CAR.roof;
  // (what lies turned is measured by the circle round it, but for what is longer than that says anything)
  const inWay = (builtCity(file, places as never).geo.solids as Solid[]).filter((b) => b.x + b.hx > TRACK.from + 8 && b.x - b.hx < TRACK.to - 8 && b.y + b.hy > TRACK.y + 0.9 && b.y - b.hy < TOP + 2.3 && Math.abs(b.z - TRACK.z) < b.hz + CAR.hx && !(b.rot && b.hx > 20));
  expect(inWay.map((b) => `x ${(b.x - b.hx).toFixed(1)} to ${(b.x + b.hx).toFixed(1)}, y ${(b.y - b.hy).toFixed(1)} to ${(b.y + b.hy).toFixed(1)}`)).toEqual([]);
}, 60_000);
it('is the one that stands at the platform: those cars are not solid while it is here, and are again when it is gone', async () => {
  const { train, place: { phys } } = await on(-60, 4), meets = (): number => { phys.refreshQueries(); return standing.filter((x) => phys.cast(x, TRACK.y + 4.4, TRACK.z, 0, -1, 0, 0.8, G_WORLD)).length; };
  phys.addStatic(standing.map((x) => ({ x, y: TRACK.y + 2, z: TRACK.z, hx: CAR.hz, hy: 2.03, hz: CAR.hx }))); phys.world.step(); expect(meets()).toBe(9);
  train.clears(); phys.world.step(); expect(meets()).toBe(0); train.end(); phys.world.step(); expect(meets()).toBe(9);
});
