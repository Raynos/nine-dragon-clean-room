import { expect, it } from 'vitest';
import { PASSENGER_SEATS, PRICE_TRAIN, PRICE_WAVES } from '../../src/chapter/carriage';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { fromCar } from '../../src/core/rides';
import { PITCH } from '../../src/course/car-plan';
import { read, write } from '../../src/game/save';
import { testSave } from '../../src/game/state';
import { PLATFORMS } from '../../src/ground/stack-rail';
import { M } from '../../src/metrics';
import { walk } from './walk';

const PRICE = 'price-on-your-arm', STATION = PLATFORMS.findIndex((p) => p.district === 'station');
const MARKET = PLATFORMS.findIndex((p) => p.district === 'market');
const rear = 2;
const platform = PLATFORMS[STATION];
const [x, y, z] = platform.wait;
const along = platform.door === 0 ? PITCH : -PITCH;
const wait = { x: x + platform.sideZ * along, y, z: z - platform.sideX * along };
type Play = Awaited<ReturnType<typeof walk>>;

async function start(free = false) {
  const { game, nav } = await walk('load carriage plan');
  const save = testSave(PRICE)!;
  save.spot = { at: nav.nearest(wait, 1)!, on: 'through-tower-station:platform' };
  save.progress.level = 2;
  const quest = game.log.get(PRICE);
  if (free) {
    save.quests.done.push(PRICE);
    save.quests.flags.push('market-open');
  } else {
    const board = quest.steps.findIndex((s) => s.goal.do === 'carriage' && s.goal.at === 'board');
    save.quests.on[PRICE] = board;
    save.quests.flags.push(...quest.steps.slice(0, board).flatMap((s) => s.flag ?? []));
  }
  return walk(free ? 'free train' : '9:40', save);
}

function until(s: Play, seconds: number, stop: () => boolean): void {
  for (let i = 0; i < seconds / M.tick && !stop(); i++) s.tick();
  expect(stop(), `after ${seconds}s at ${JSON.stringify(s.hero.pos)}`).toBe(true);
}
function steer(s: Play, to: Vec): void {
  const dx = to.x - s.hero.pos.x, dz = to.z - s.hero.pos.z, d = Math.hypot(dx, dz);
  s.look.yaw = 0;
  const scale = d > 0.06 ? Math.min(0.58, d * 0.9) / d : 0;
  s.hand.move.x = dx * scale;
  s.hand.move.y = -dz * scale;
}
function follow(s: Play, seconds: number, to: () => Vec, stop: () => boolean): void {
  until(s, seconds, () => {
    steer(s, to());
    return stop();
  });
  s.hand.move.x = s.hand.move.y = 0;
}
function aboard(s: Play): void {
  const rail = s.rides.get('monorail');
  until(s, 48, () => rail.at === STATION && rail.doorOpen[rear][platform.door]);
  follow(s, 5, () => fromCar(rail.cars[rear].pose, { x: 0, y: 0, z: 0 }), () => {
    const p = rail.cars[rear].pose, h = s.hero.pos;
    return rail.aboard === rear && Math.hypot(h.x - p.x, h.z - p.z) < 0.55;
  });
}

it('walks from Pang to the rear mark, waits for a real train and boards without steering assistance', async () => {
  const s = await start(), { game } = s, rail = s.rides.get('monorail'), car = game.chapter!.carriage;
  game.playScene = id => id === 'carriage-three';
  // This approach used to stop within earshot of the Night Porter prompt.
  s.hero.teleport({ x: wait.x + 1.02, z: wait.z + 2.2, y: wait.y + .11 });
  s.tick(27);
  const times: number[] = [];
  const prompts = new Set<string>(), words = new Set<string>();
  let arrival = 0;
  const run = s.run(45, () => {
    if (game.words) words.add(game.words);
    if (car.boarding?.onMark && game.prompt) prompts.add(game.prompt.text);
    if (rail.at === STATION) arrival ||= game.time;
    else if (game.trainIn !== null) times.push(game.time + game.trainIn);
    return car.readyForInspection;
  });
  expect(car.readyForInspection).toBe(true);
  expect(run.lost).toEqual([]);
  expect(prompts).toEqual(new Set());
  expect(words.has('Wait here for the 9:40')).toBe(true);
  expect(words.has('Walk into carriage three')).toBe(true);
  expect(times.length * M.tick).toBeGreaterThan(12);
  expect(Math.max(...times.map(t=>Math.abs(t-arrival)))).toBeLessThan(.3);
  expect(game.trainIn).toBeNull();
}, 30000);

it('waits for the rear carriage again when loading during the inspection', async () => {
  const s = await start();
  s.game.playScene = (id) => id === 'carriage-three';
  aboard(s);
  expect(s.game.log.step(PRICE)?.goal.do).toBe('scene');
  const saved = read(write(s.game.kept()));
  if (!saved || saved === 'newer') throw Error('lost inspection save');
  const again = await walk('inspection retry', saved.save);
  let inspected = 0;
  again.game.playScene = (id) => {
    if (id !== 'carriage-three') return false;
    inspected++;
    return true;
  };
  again.tick(120);
  expect(inspected).toBe(0);
  expect(again.game.trainIn).toBeGreaterThan(0);
  aboard(again);
  expect(inspected).toBe(1);
  expect(again.game.trainIn).toBeNull();
}, 60000);

it('misses the 9:40, boards at the next arrival, and resumes the second moving wave after save and load', async () => {
  const s = await start(), rail = s.rides.get('monorail'), chapter = s.game.chapter!;
  const heard: string[] = [];
  s.game.on((e) => { if (e.type === 'line') heard.push(e.words.id); });
  until(s, 40, () => rail.at === STATION && rail.doorOpen[rear][platform.door]);
  expect(s.game.trainIn).toBe(0);
  until(s, 20, () => heard.includes('pang.left'));
  expect(s.game.trainIn).toBeGreaterThan(0);
  expect(heard).toContain('pang.board');
  expect(heard).toContain('pang.station');
  expect(s.game.log.step(PRICE)?.goal).toEqual({ do: 'carriage', at: 'board' });
  expect(chapter.carriage.readyForInspection).toBe(false);
  let inspections = 0;
  s.game.playScene = (id) => {
    if (id === 'carriage-three') {
      inspections++;
      expect(rail.aboard).toBe(rear);
      expect(chapter.carriage.readyForInspection).toBe(true);
    }
    return false;
  };
  aboard(s);
  expect(inspections).toBe(1);
  expect(s.game.log.step(PRICE)?.goal).toEqual({ do: 'carriage', at: 'fight' });
  expect(s.game.log.flag('market-open')).toBe(false);
  const first: number[] = [];
  s.game.fight.on((e) => {
    if (e.type === 'train_wave' && e.id === PRICE_TRAIN && !e.done) {
      first.push(e.wave);
      expect(rail.v).toBeGreaterThan(1);
      expect(rail.at).toBeNull();
    }
  });
  const bot = new Bot(s.game.fight, ORDINARY, 4, { ranged: false, hook: false, heavy: true });
  for (let i = 0; i < 45 / M.tick && !s.game.log.flag(PRICE_WAVES[0]); i++) {
    s.game.fight.fighter.hp = s.game.fight.fighter.maxHp;
    bot.think();
    s.game.tick(bot.hand, bot.look);
    bot.look.yaw += s.game.turned;
  }
  expect(first).toEqual([1]);
  expect(s.game.log.flag(PRICE_WAVES[0])).toBe(true);
  expect(s.game.log.flag(PRICE_WAVES[1])).toBe(false);
  const saved = read(write(s.game.kept()));
  if (!saved || saved === 'newer') throw Error('lost carriage save');
  const again = await walk('reboard 9:40', saved.save), r = again.rides.get('monorail'), story = again.game.chapter!.carriage;
  expect(r.aboard).toBeNull();
  expect(again.game.log.flag(PRICE_WAVES[0])).toBe(true);
  expect(again.game.log.flag('market-open')).toBe(false);
  aboard(again);
  const second: number[] = [];
  again.game.fight.on((e) => {
    if (e.type === 'train_wave' && e.id === PRICE_TRAIN && !e.done) second.push(e.wave);
  });
  const walkCab = () => story.aim!;
  follow(again, 12, walkCab, () => r.aboard === 1);
  const retry = new Bot(again.game.fight, ORDINARY, 4, { ranged: false, hook: false, heavy: true });
  for (let i = 0; i < 45 / M.tick && !again.game.log.flag(PRICE_WAVES[1]); i++) {
    again.game.fight.fighter.hp = again.game.fight.fighter.maxHp;
    retry.think();
    again.game.tick(retry.hand, retry.look);
    retry.look.yaw += again.game.turned;
  }
  expect(second).toEqual([2]);
  expect(again.game.log.flag(PRICE_WAVES[1])).toBe(true);
  expect(again.game.log.flag('market-open')).toBe(false);
  follow(again, 15, walkCab, () => again.game.prompt?.text === 'Ask Pang to open West Market');
  expect(r.aboard).toBe(0);
  again.hand.tap('interact');
  again.tick();
  expect(again.game.log.flag('market-open')).toBe(true);
  const lines: string[] = [];
  again.game.on((e) => { if (e.type === 'line') lines.push(e.words.id); });
  until(again, 65, () => r.at === MARKET && again.game.log.isDone(PRICE) && lines.includes('pang.whistle'));
  expect(r.aboard).toBe(0);
}, 60000);

it('holds the 9:40 when the courier steps back out during the fight, then departs on reboarding', async () => {
  const s = await start(), { game } = s, rail = s.rides.get('monorail');
  game.playScene = () => false;
  aboard(s);
  expect(game.log.step(PRICE)?.goal).toEqual({ do: 'carriage', at: 'fight' });
  follow(s, 5, () => wait, () => rail.aboard === null && Math.hypot(s.hero.pos.x-wait.x,s.hero.pos.z-wait.z) < .42);
  s.tick(Math.ceil((M.railDwell + 3) / M.tick));
  expect(rail.at).toBe(STATION);
  expect(rail.doorOpen[rear][platform.door]).toBe(true);
  expect(game.words).toMatch(/carriage three/i);
  expect(game.log.flag(PRICE_WAVES[0])).toBe(false);
  expect(game.log.flag('market-open')).toBe(false);
  aboard(s);
  until(s, 15, () => rail.v > 1 && game.fight.foes.some(f => f.den === PRICE_TRAIN && f.alive));
  expect(rail.aboard).toBe(rear);
}, 60000);

it('sits, stands, and walks away from a bench while the free-play train keeps moving', async () => {
  const s = await start(true), rail = s.rides.get('monorail'), carriage = s.game.chapter!.carriage;
  expect(rail.send(platform.name)).toBe(true);
  aboard(s);
  const bench = () => fromCar(rail.cars[rear].pose, { x: 0.33, y: 0, z: 2.15 });
  follow(s, 5, bench, () => s.game.prompt?.text === 'Sit down');
  s.tick(20);
  s.hand.tap('interact');
  s.tick();
  expect(carriage.seat?.car).toBe(rear);
  const seat = carriage.seat;
  expect(PASSENGER_SEATS.map((reserved) => new Set(reserved.map((p) => p.bench)).size)).toEqual([2, 2, 2]);
  expect(PASSENGER_SEATS[rear]).not.toContain(seat);
  expect(PASSENGER_SEATS[rear]).toHaveLength(2);
  expect(PASSENGER_SEATS[rear].every(s => s.at.z > 2.6)).toBe(true);
  until(s, 18, () => rail.v > 3);
  expect(carriage.seat).toBe(seat);
  expect(s.game.prompt?.text).toBe('Stand up');
  s.hand.tap('interact');
  s.tick();
  expect(carriage.seat).toBeNull();
  s.tick();
  expect(s.game.prompt?.text).toBe('Sit down');
  s.hand.tap('interact');
  s.tick();
  expect(carriage.seat?.car).toBe(rear);
  steer(s, fromCar(rail.cars[rear].pose, { x: -0.15, y: 0, z: 1.65 }));
  s.tick(8);
  expect(carriage.seat).toBeNull();
  expect(rail.aboard).toBe(rear);
}, 60000);
