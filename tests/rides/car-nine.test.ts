// Car nine from inside (src/rides/car-nine.ts), with the real body and real men: in through the hatch, a fight between the racks while it rolls, and out by the ladder.
import { expect, it } from 'vitest';
import { Bot, Hand, ORDINARY } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides, toCar } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { MARKS, type NineMark, ROOM } from '../../src/rides/car-nine';
import { CityTrain, TRACK } from '../../src/rides/city-train';
import { CAR, NINE } from '../../src/rides/train';

async function on(x: number, car: number, z = 0) {
  const place = new Place(await Physics.create(), { solids: [{ tone: 'floor', x: 0, y: TRACK.y - 0.55, z: TRACK.z, hx: 260, hy: 0.5, hz: 4 }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: TRACK.y + 6, z: TRACK.z } }), rides = new Rides(place.phys, []);
  const hero = new Climber(place, { x: 0, y: TRACK.y + 8, z: TRACK.z }, 0); let train: CityTrain | null = null;
  // (the city's own ground knows of no floor up there)
  const fight: Fight = new Fight({ place, hero, level: 4, seed: 'city train', nav: { nearest: () => null, path: () => null, lineClear: () => false }, aboard: () => !!train?.aboard, moved: () => { rides.tick(hero); train?.moved(); } });
  train = new CityTrain(place.phys, rides, fight, x); const p = train.roofs.point(car, 0, z); hero.teleport({ ...p, y: p.y + 0.05 }, Math.PI / 2); train.ride.aboard = car; hero.catches.grips('car nine', [train.nine.rungs]);
  const hand = new Hand(), look = { yaw: 0, pitch: 0 }, run = (secs: number, each?: () => boolean | void): void => { for (let i = Math.round(secs / M.tick); i > 0; i--) { hand.now += M.tick; fight.tick(hand, look); if (each?.()) return; } };
  return { place, rides, hero, fight, train, run, hand, look };
}

/** (the lens stands behind him: its yaw is the way back) */ const AHEAD = -Math.PI / 2;
/** him, at one of its places, as SixTen.put would */
const at = (o: Awaited<ReturnType<typeof on>>, name: NineMark): void => { const m = o.train.nine.mark(name); o.hero.teleport(m.at, m.facing); o.train.ride.aboard = NINE; };
const within = (o: Awaited<ReturnType<typeof on>>): { x: number; y: number; z: number } => toCar(o.train.nine.pose, o.hero.pos);

it('is roof as before while its hatch is shut, and lets him in when it is open', async () => {
  const o = await on(0, NINE), { train, hero, hand, look, run } = o; at(o, 'over'); look.yaw = AHEAD; hand.move.y = 1; run(1.2); expect(within(o).y).toBeCloseTo(CAR.roof, 1); expect(within(o).z).toBeGreaterThan(7.5);
  train.nine.hatch(true); hand.move.y = 0; at(o, 'over'); hand.move.y = 1; run(1.8, () => { train.nine.lets(hero); }); expect(within(o).y).toBeCloseTo(0, 1); expect(hero.grounded).toBe(true); expect(train.ride.aboard).toBe(NINE);
});
it('takes him along while it rolls, and he climbs out by the ladder on the way', async () => {
  const o = await on(60, NINE), { train, hero, hand, look, run } = o; train.nine.hatch(true); at(o, 'start'); train.goes('west', 4); const was = within(o); run(8); const is = within(o); expect(Math.hypot(is.x - was.x, is.z - was.z)).toBeLessThan(0.15); expect(train.x).toBeLessThan(40);
  at(o, 'foot'); look.yaw = AHEAD; hand.move.y = 1; let climbed = false, off = 0; run(6, () => { train.nine.lets(hero); climbed ||= hero.st === 'climb'; if (climbed && Math.abs(within(o).x - 1.04) > 0.35) off++; if (hero.grounded && within(o).y > CAR.roof - 0.1) { hand.move.y = 0; return true; } });
  expect(climbed).toBe(true); expect(off).toBe(0); expect(within(o).y).toBeCloseTo(CAR.roof, 1); expect(train.ride.aboard).toBe(NINE); run(1); expect(within(o).y).toBeCloseTo(CAR.roof, 1);
});
it('has room to stand at every named place, and its door holds until a story opens it', async () => {
  const o = await on(0, NINE), { train, hero, hand, look, run } = o; train.nine.hatch(true); train.nine.door(true);
  for (const name of Object.keys(MARKS) as NineMark[]) { if (name === 'head') continue; at(o, name); const was = within(o); run(0.6); const is = within(o); expect(Math.hypot(is.x - was.x, is.y - was.y, is.z - was.z), name).toBeLessThan(name === 'king' || name === 'gone' ? 0.2 : 0.12); if (name !== 'gone' && name !== 'king' && is.y < 1) { const n = train.nine.nearest(hero.pos)!; expect(Math.hypot(n.x - hero.pos.x, n.z - hero.pos.z), name).toBeLessThan(0.1); } }
  at(o, 'talk'); look.yaw = AHEAD; hand.move.y = 1; run(3); expect(within(o).z).toBeGreaterThan(8.4); train.nine.door(false); at(o, 'talk'); run(3); expect(within(o).z).toBeLessThan(ROOM.front - 0.2);
});
it('is fought in while it goes: nobody leaves it, and it can be won', async () => {
  const o = await on(60, NINE), { train, fight } = o; at(o, 'start'); const men = (['first', 'second', 'third'] as const).map((n) => { const m = train.nine.mark(n), f = fight.spawn('cleaver_boy', 3, m.at, { nav: train.nine, facing: m.facing }); f.wake(); return f; });
  const bot = new Bot(fight, ORDINARY, 1); let off = 0, low = Infinity; train.goes('west', 3);
  for (let i = 0; i < 70 / M.tick && men.some((f) => f.alive); i++) { bot.think(); fight.tick(bot.hand, bot.look); for (const f of men) if (f.alive) { const l = toCar(train.nine.pose, f.pos); if (Math.abs(l.x) > ROOM.hx || l.z > ROOM.front || l.z < ROOM.back || Math.abs(l.y) > 1.2) off++; } low = Math.min(low, within(o).y); }
  expect(men.filter((f) => f.alive).length).toBe(0); expect(off).toBe(0); expect(low).toBeGreaterThan(-0.1); expect(fight.fighter.down).toBeFalsy(); expect(train.x).toBeLessThan(50);
});
