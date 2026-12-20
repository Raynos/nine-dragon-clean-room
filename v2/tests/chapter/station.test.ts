import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { G_WORLD } from '../../src/core/physics';
import { fromCar, toCar } from '../../src/core/rides';
import { read, write } from '../../src/game/save';
import { freshSave, testSave } from '../../src/game/state';
import { SQUARE_Y } from '../../src/ground/atlas';
import { PLATFORMS } from '../../src/ground/stack-rail';
import { M } from '../../src/metrics';
import { SERVICE_DOORS } from '../../src/places/stack/footbridge';
import { CHALLENGES } from '../../src/chapter/challenges';
import { walk } from './walk';

const stop = PLATFORMS.findIndex((p) => p.district === 'station');
const square = PLATFORMS.findIndex((p) => p.district === 'square');
const platform = PLATFORMS[stop], car = 2;
type Play = Awaited<ReturnType<typeof walk>>;
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const side = (s: Play, outward: number) => {
  s.look.yaw = 0;
  s.hand.move.x = platform.sideX * outward;
  s.hand.move.y = -platform.sideZ * outward;
};

async function start(seconds = 0) {
  await walk('load station plan');
  const save = freshSave();
  save.quests.done.push('dead-drop', 'price-on-your-arm');
  save.quests.flags.push('bounty', 'market-open');
  save.seconds = seconds;
  return walk('station play', save);
}
function until(s: Play, seconds: number, stop: () => boolean) {
  for (let i = 0; i < seconds / M.tick && !stop(); i++) s.tick();
  expect(stop(), JSON.stringify(s.hero.pos)).toBe(true);
}
function place(s: Play, at: Vec) {
  expect(s.nav.nearest(at, .65), JSON.stringify(at)).toBeTruthy();
  s.hero.teleport({ ...at, y: at.y + .12 });
  s.tick(18);
}
function use(s: Play, label: string, hold = 0) {
  s.tick(2);
  expect(s.game.prompt?.text).toContain(label);
  if (hold) { s.hand.press('interact'); s.tick(hold); s.hand.release('interact'); }
  else { s.hand.tap('interact'); s.tick(); }
}

it.each(['scanner', 'relay'] as const)('tracks the live rear car and frees the last passenger via the %s', async (route) => {
  const s = await start(), station = s.game.chapter!.station, rail = s.rides.get('monorail');
  const door = SERVICE_DOORS[0];
  const barrier = () => s.phys.cast(door.x, door.y + SQUARE_Y + 1.3, door.z - .4, 0, 0, 1, .8, G_WORLD);
  s.tick();
  expect(barrier()?.t).toBeDefined();
  expect(station.start()).toBe(true);
  place(s, station.objective!.at);
  expect(rail.send(platform.name)).toBe(true);
  until(s, 35, () => rail.at === stop && rail.doorOpen[car][platform.door]);
  for (let i = 1; i <= 3; i++) {
    place(s, station.objective!.at);
    use(s, `Inspect window ${i}`);
  }
  expect(station.phase).toBe('seat');
  const pose = rail.cars[car].pose;
  const entry = fromCar(pose, { x: platform.door === 0 ? 3.5 : -3.5, y: 0, z: 0 });
  place(s, entry);
  side(s, -.65);
  until(s, 4, () => rail.aboard === car && Math.abs(toCar(rail.cars[car].pose, s.hero.pos).x) < .5);
  s.hand.move.x = s.hand.move.y = 0;
  until(s, 4, () => {
    const p = station.objective!.at, h = s.hero.pos, d = Math.max(.15, gap(p, h));
    s.hand.move.x = .45 * (p.x - h.x) / d;
    s.hand.move.y = -.45 * (p.z - h.z) / d;
    return gap(p, h) < .6;
  });
  s.hand.move.x = s.hand.move.y = 0;
  use(s, 'Lift the false seat');
  expect(station.phase).toBe('choose');
  place(s, station.scanner);
  if (route === 'scanner') use(s, 'Disable the ticket scanner', 52);
  else {
    place(s, station.dispatchDesk);
    use(s, 'Pick up an inspector');
    expect(station.phase).toBe('relay');
    place(s, station.handoff);
    use(s, 'Hand over the parcel');
    place(s, station.inspector);
    use(s, 'Hand over the parcel');
  }
  expect(station.phase).toBe('meet');
  place(s, station.bridge);
  use(s, 'Meet the stowaway');
  expect(station.completed).toBe(true);
  s.tick();
  expect(barrier()).toBeNull();
  const save = read(write(s.game.kept()));
  expect(save && save !== 'newer' && save.save.quests.flags).toContain('station-footbridge');
}, 30000);

it('loads crates only into the moving car with both matching identifiers and keeps a timed record', async () => {
  const s = await start(), station = s.game.chapter!.station;
  const purse = s.game.progress.save.coins;
  place(s, station.dispatchDesk);
  expect(s.game.chapter!.challenges.start('station')).toMatchObject({ timed: station.dispatchDesk, practice: station.dispatchPractice });
  use(s, 'Start parcel dispatch');
  const first = station.dispatch!;
  expect(first.cars.filter((c) => c.code.color === first.crate.color)).toHaveLength(2);
  expect(first.cars.filter((c) => c.code.symbol === first.crate.symbol)).toHaveLength(2);
  const wrong = first.cars.find((c) => c.code !== first.crate)!;
  place(s, wrong.at);
  until(s, 9, () => !!station.dispatch?.cars[wrong.index].loading);
  use(s, `Car ${wrong.index + 1}`);
  expect(station.dispatch?.moved).toBe(0);
  for (let i = 0; i < 3; i++) {
    const move = station.dispatch!, car = move.cars.find((c) => c.code === move.crate)!;
    place(s, car.at);
    until(s, 9, () => !!station.dispatch?.cars[car.index].loading);
    use(s, `Car ${car.index + 1}`);
  }
  expect(station.dispatch).toBeNull();
  expect(s.game.save.station?.dispatchBest).toBe(3);
  expect(s.game.progress.save.coins).toBe(purse + CHALLENGES.station.coins);
  const record = s.game.chapter!.challenges.best('station');
  expect(record).toBeGreaterThan(0);
  expect(record).toBeLessThan(CHALLENGES.station.limit);
  const got = read(write(s.game.kept()));
  if (!got || got === 'newer') throw Error('Lost the dispatch record');
  const restored = await walk('Dispatch record on return', got.save);
  expect(restored.game.chapter!.challenges.best('station')).toBe(record);
  expect(restored.game.chapter!.challenges.cosmetics[0]?.id).toBe('luggage-cord');
}, 30000);

it('lets the loading cars run without the clock, a best or a purse in practice', async () => {
  const s = await start(), station = s.game.chapter!.station, coins = s.game.progress.save.coins;
  place(s, station.dispatchPractice);
  use(s, 'Practice parcel dispatch');
  s.game.save.seconds += CHALLENGES.station.limit + 8;
  s.tick(2);
  expect(station.dispatch?.mode).toBe('practice');
  // Back onto the scales and sidestep between loads. Teleporting to
  // each stamp hid a collision between the last bay and the coach.
  expect(station.sorting).toBe(true);
  s.look.yaw = Math.PI;
  const line = station.dispatch!.cars[0].at.z;
  expect(line).toBeLessThan(station.dispatchDesk.z - 2.5);
  s.hand.move.y = -1;
  until(s, 1.5, () => s.hero.pos.z < line + .33);
  s.hand.move.y = 0; s.tick(15);
  for (let i = 0; i < 3; i++) {
    const run = station.dispatch!, car = run.cars.find((c) => c.code === run.crate)!;
    const dx = car.at.x - s.hero.pos.x;
    s.hand.move.x = -Math.sign(dx);
    until(s, 2, () => Math.abs(s.hero.pos.x - car.at.x) < .37);
    s.hand.move.x = 0; s.tick(15);
    expect(s.hero.grounded).toBe(true);
    expect(gap(s.hero.pos,car.at)).toBeLessThan(.68);
    until(s, 9, () => !!station.dispatch?.cars[car.index].loading);
    use(s, `Car ${car.index + 1}`);
  }
  expect(station.dispatch).toBeNull();
  expect(station.sorting).toBe(false);
  expect(s.game.save.station?.dispatchBest).toBe(0);
  expect(s.game.chapter!.challenges.best('station')).toBeNull();
  expect(s.game.progress.save.coins).toBe(coins);
});

function rememberedDoor(s: Play) {
  const got = read(write(s.game.kept()));
  if (!got || got === 'newer') throw Error('Lost the passenger');
  return got.save.station?.lastJam;
}

it.each([true, false])('pauses only the rear door for the live rescue, rescued=%s', async (rescue) => {
  const s = await start(100), station = s.game.chapter!.station, rail = s.rides.get('monorail');
  place(s, station.isolator);
  expect(rail.send(platform.name)).toBe(true);
  until(s, 35, () => !!station.jam);
  s.tick(50);
  expect(rail.isJammed(car, platform.door)).toBe(true);
  expect(rail.isJammed(1, platform.door)).toBe(false);
  expect(rail.doorAt[car][platform.door]).toBeCloseTo(.35);
  expect(rail.doorOpen[car][platform.door]).toBe(false);
  expect(rail.doorOpen[1][platform.door]).toBe(true);
  expect(rail.send(PLATFORMS[square].name)).toBe(false);
  if (rescue) {
    use(s, 'Isolate the door motor');
    place(s, station.jam!.target);
    use(s, 'Pull the emergency release', 42);
    expect(station.jam).toBeNull();
    expect(rememberedDoor(s)).toBe('rescued');
    until(s, 3, () => rail.doorOpen[car][platform.door]);
    expect(rail.isJammed(car, platform.door)).toBe(false);
    expect(station.passenger).toBeNull();
  } else {
    until(s, 25, () => !station.jam);
    expect(s.game.save.station?.followup).toBe('riding');
    expect(rememberedDoor(s)).toBe('missed');
    until(s, 40, () => rail.at === square && s.game.save.station?.followup === 'waiting');
    place(s, station.passenger!.at);
    use(s, 'Check on the passenger');
    expect(rememberedDoor(s)).toBe('checked');
    expect(station.passenger).toBeNull();
  }
}, 30000);

it('keeps the route to Pang for the ticket, then lets a returning visitor ask about the Night Porter', async () => {
  const {game} = await walk('load price mission');
  const id = 'price-on-your-arm', quest = game.log.get(id);
  const ticket = quest.steps.findIndex(s=>s.goal.do==='talk' && s.goal.to==='pang');
  expect(ticket).toBeGreaterThan(0);
  const save = testSave(id)!;
  save.quests.on[id] = ticket;
  save.quests.flags.push(...quest.steps.slice(0,ticket).flatMap(s=>s.flag ?? []));
  const s = await walk('Show the ticket',save);
  const onApproach = {x:48.33, y:261, z:12.74};
  s.look.yaw = .704;
  place(s,onApproach);
  expect(s.game.log.tracked()?.step.text).toContain('Show Pang the ticket');
  expect(s.game.prompt).toBeFalsy();
  // Keep walking into conversation range with no intervening interaction.
  s.hand.move.y=1;
  until(s,1.2,()=>!!s.game.prompt?.text.includes('Pang'));
  s.hand.move.y=0;
  use(s,'Talk to');
  expect(s.game.box?.who).toBe('pang');
  const free = await start();
  free.look.yaw = .704;
  place(free,onApproach);
  use(free,'Ask about Night Porter');
  expect(free.game.note).toContain('Night Porter');
});
