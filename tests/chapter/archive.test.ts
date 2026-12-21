import { expect, it } from 'vitest';
import type { ArchiveSave } from '../../src/chapter/archive';
import { CHALLENGES } from '../../src/chapter/challenges';
import { Bot } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM } from '../../src/core/physics';
import { read, settleIn, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { ARCHIVE } from '../../src/places/stack/archive';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

async function start(archive?: ArchiveSave, at: Vec = ARCHIVE.wai) {
  await walk('archive ground');
  const save = freshSave();
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down');
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open');
  save.progress.level = 5;
  save.archive = archive;
  if (archive?.phase === 'complete') save.quests.flags.push('archive-files-returned');
  save.spot = { at, on: 'taiping-ward:flood-archive' };
  save.gear.bag = Array.from({ length: 20 }, (_, i) => ({ id: save.gear.next++, base: 'rail-jian', grade: 0, level: 1 }));
  return walk('flood archive', save);
}
function place(s: Play, at: Vec) { s.hero.teleport({ ...at, y: at.y + .13 }); s.tick(15); }
function use(s: Play, text: string, hold = 0) {
  s.tick(2);
  expect(s.game.prompt?.text, JSON.stringify(s.hero.pos)).toContain(text);
  if (hold) { s.hand.press('interact'); s.tick(hold); s.hand.release('interact'); }
  else { s.hand.tap('interact'); s.tick(); }
}
function until(s: Play, seconds: number, ok: () => boolean) {
  for (let i = 0; i < seconds / M.tick && !ok(); i++) s.tick();
  expect(ok(), JSON.stringify({ hero: s.hero.pos, objective: s.game.chapter!.archive.objective })).toBe(true);
}
function go(s: Play, at: Vec, seconds = 7) {
  s.look.yaw = 0;
  until(s, seconds, () => {
    const dx = at.x - s.hero.pos.x, dz = at.z - s.hero.pos.z, d = Math.hypot(dx, dz);
    const slow = Math.min(.65, d * .8) / Math.max(.001, d);
    s.hand.move.x = dx * slow;
    s.hand.move.y = -dz * slow;
    return d < .55 && Math.abs(at.y - s.hero.pos.y) < .65;
  });
  s.hand.move.x = s.hand.move.y = 0;
  s.tick(8);
}
async function resume(s: Play) {
  const stored = read(write(s.game.kept()));
  if (!stored || stored === 'newer') throw Error('lost archive save');
  stored.save.spot.at = settleIn(stored, s.nav);
  return walk('archive resumed', stored.save);
}

const upperDoor = { x: 4.8, y: ARCHIVE.wai.y, z: -73 };
const lowerStair = { x: -11.75, y: ARCHIVE.entry.y, z: -73 };
const lowerTurn = { x: -12, y: ARCHIVE.entry.y, z: -66 };
const westStair = { x: 7.62, y: ARCHIVE.entry.y, z: -68.65 };
const eastStair = { x: 17.8, y: ARCHIVE.entry.y, z: -68.65 };
const eastLanding = { ...ARCHIVE.east, x: eastStair.x };

function downStair(s: Play) {
  go(s, upperDoor);
  go(s, lowerStair, 13);
  go(s, lowerTurn);
  go(s, ARCHIVE.entry, 13);
}

function upStair(s: Play) {
  go(s, lowerTurn, 13);
  go(s, lowerStair);
  go(s, upperDoor, 13);
}

function advance(s: Play) {
  for (let i = 0; i < 12 && s.game.box && !s.game.box.choices; i++) {
    s.tick(18);
    s.game.press();
  }
  expect(!s.game.box || s.game.box.choices !== null).toBe(true);
  s.tick(30);
}

it('takes the call from Wai, pairs both attributes, walks the filing bridge and delivers the records to the families', async () => {
  let s = await start(undefined, { x: 26, y: ARCHIVE.wai.y, z: -71 }), a = s.game.chapter!.archive;
  go(s, ARCHIVE.wai);
  use(s, 'Talk to Wai');
  advance(s);
  expect(a.phase).toBe('pair');
  go(s, ARCHIVE.listener);
  use(s, 'Listen to the archive fragment');
  expect(a.objective).toMatchObject({ at: ARCHIVE.playback, text: 'Match Floor 4 · Two short taps' });
  go(s, ARCHIVE.fragments[0]);
  use(s, 'Pair Floor 2');
  expect(a.state.pairs).toBe(0);
  go(s, ARCHIVE.fragments[3]);
  use(s, 'Pair Floor 4');
  expect(a.state.pairs).toBe(0);
  for (const [i, index] of [2, 1, 3].entries()) {
    if (i > 0) {
      go(s, ARCHIVE.listener);
      use(s, 'Listen to the archive fragment');
    }
    go(s, ARCHIVE.fragments[index]);
    use(s, 'Pair Floor');
  }
  expect(a.phase).toBe('pump');
  go(s, { x: 7.35, y: 220, z: -73 });
  downStair(s);
  go(s, ARCHIVE.valve);
  use(s, 'Transfer water', 43);
  expect(a.state.water).toBe('flooded');
  place(s, { x: 11.6, y: ARCHIVE.entry.y, z: -74.2 });
  until(s, 3, () => gap(s.hero.pos, ARCHIVE.entry) < 1);
  place(s, ARCHIVE.crank);
  use(s, 'Set the dry return crank');
  expect(a.state.crank).toBe(true);
  place(s, ARCHIVE.valve);
  expect(s.phys.cast(12, ARCHIVE.west.y + 1, -74, 0, -1, 0, 1.25, G_PLATFORM)).toBeNull();
  use(s, 'Transfer water', 43);
  expect(a.state.progress).toBeLessThan(1);
  s = await resume(s);
  a = s.game.chapter!.archive;
  expect(a.phase).toBe('open');
  expect(a.state.progress).toBe(1);
  expect(s.hero.pos.y).toBeCloseTo(ARCHIVE.entry.y, 0);
  place(s, ARCHIVE.entry);
  expect(s.phys.cast(12, ARCHIVE.west.y + 1, -74, 0, -1, 0, 1.25, G_PLATFORM)?.t).toBeCloseTo(1);
  go(s, westStair);
  go(s, ARCHIVE.west);
  go(s, ARCHIVE.east);
  go(s, ARCHIVE.quiet);
  use(s, 'Isolate the drone');
  go(s, ARCHIVE.ledger);
  use(s, 'Copy the recovered housing list');
  expect(a.phase).toBe('return');
  for (const p of [ARCHIVE.east, ARCHIVE.west, westStair, ARCHIVE.entry]) go(s, p);
  upStair(s);
  go(s, ARCHIVE.wai, 10);
  use(s, 'Bring the housing list');
  expect(a.completed).toBe(true);
  expect(s.game.save.gear.claimBox.some((i) => i.base === 'sonar-module')).toBe(true);
  use(s, 'Talk to Wai');
  advance(s);
  expect(s.game.box?.choices?.map(c => c.flag)).toEqual(['archive-ward', 'archive-family']);
  s.game.choose(1);
  advance(s);
  expect(s.game.log.isDone('voices-below')).toBe(true);
  expect(s.game.log.flag('archive-family')).toBe(true);
  expect(s.game.log.flag('archive-ward')).toBe(false);
  const lift = s.rides.get(ARCHIVE.lift);
  expect(lift.isOpen(0) && lift.isOpen(1)).toBe(true);
  place(s, { x: 20.7, y: ARCHIVE.entry.y, z: -66.2 });
  until(s, 5, () => lift.at === 0 && lift.doorOpen[0][0]);
  s.look.yaw = 0;
  s.hand.move.x = .7;
  until(s, 4, () => lift.aboard === 0 && s.hero.pos.x > 22.92);
  s.hand.move.x = 0;
  until(s, 10, () => lift.at === 1 && lift.doorOpen[0][0]);
  s.hand.move.x = -.7;
  until(s, 4, () => lift.aboard === null && s.hero.pos.x < 21.5);
  expect(s.hero.pos.y).toBeCloseTo(ARCHIVE.wai.y, 0);
  s = await resume(s);
  expect(s.game.log.isDone('voices-below')).toBe(true);
  expect(s.game.log.flag('archive-family')).toBe(true);
  expect(s.game.save.gear.claimBox.filter(i => i.base === 'sonar-module')).toHaveLength(1);
}, 30000);

it('walks the dry replay to the submerged tape and keeps a drone victory even when saved before the next tick', async () => {
  const s = await start({ phase: 'complete', pairs: 3, crank: true, listening: false, replay: false, water: 'channel', choice: 'quiet' });
  const a = s.game.chapter!.archive;
  go(s, ARCHIVE.listener);
  use(s, 'Run the dry recording trial');
  expect(a.phase).toBe('pump');
  go(s, { ...ARCHIVE.playback, z: -73 });
  downStair(s);
  go(s, ARCHIVE.valve);
  use(s, 'Drain the east bay', 43);
  until(s, 4, () => a.state.progress === 1);
  expect(a.state.east - ARCHIVE.entry.y).toBeLessThan(.2);
  const dryTurn = { x: 21.15, y: ARCHIVE.entry.y, z: -67.8 };
  const dryLane = { ...dryTurn, z: -71.3 };
  const dryBackWall = { ...dryTurn, z: -78.3 };
  go(s, dryTurn);
  s.hand.press('jump');
  go(s, dryLane);
  s.hand.release('jump');
  for (const p of [dryBackWall, ARCHIVE.echo]) go(s, p);
  use(s, 'Recover the submerged recording');
  expect(s.game.log.flag('archive-echo')).toBe(true);
  for (const p of [dryBackWall, dryLane]) go(s, p);
  s.hand.press('jump');
  go(s, dryTurn);
  s.hand.release('jump');
  for (const p of [eastStair, eastLanding, ARCHIVE.awaken]) go(s, p);
  use(s, 'Wake the archive survey drone');
  place(s, { x: 21.1, y: ARCHIVE.entry.y, z: -76.7 });
  const tells: string[] = [];
  s.game.fight.on((e) => { if (e.type === 'tell' && e.tell.foe.variant === 'archive_drone') tells.push(e.tell.attack.id); });
  const drone = s.game.fight.dens.of('flood-archive-drone')[0];
  expect(drone.rank).toBe('elite');
  for (let i = 0; i < 10 / M.tick && !tells.includes('dive'); i++) {
    s.game.fight.fighter.hp = s.game.fight.fighter.maxHp;
    s.tick();
  }
  expect(tells).toContain('scan');
  expect(tells).toContain('dive');
  drone.hit({ amount: 9000, poise: 3, knock: 0, heavy: true, dx: 0, dz: -1 });
  expect(a.phase).toBe('records');
  const restored = await resume(s);
  expect(restored.game.chapter!.archive.phase).toBe('records');
  expect(restored.game.log.flag('archive-echo')).toBe(true);
  expect(restored.game.fight.dens.has('flood-archive-drone')).toBe(false);
}, 30000);

it('lets the Courier withdraw from the drone, wake in the dry passage after defeat, and retry through normal controls', async () => {
  const s = await start({ phase: 'fight', pairs: 3, crank: true, listening: false, replay: false, water: 'dry', choice: 'fight' }, ARCHIVE.entry);
  const { game } = s, { fighter, dens } = game.fight, a = game.chapter!.archive;
  const drone = () => dens.of('flood-archive-drone')[0];
  const dryDoor = { ...ARCHIVE.entry, x: 3 };
  for (const p of [eastStair, eastLanding]) go(s, p);
  expect(drone()?.awake).toBe(true);
  for (const p of [eastStair, ARCHIVE.entry, dryDoor]) go(s, p);
  expect(a.phase).toBe('fight');
  expect(dens.has('flood-archive-drone')).toBe(false);
  expect(game.fight.fighting).toBe(false);

  for (const p of [eastStair, eastLanding]) go(s, p);
  const attempt = drone()!;
  attempt.begin(attempt.kind.attacks[0], game.fight.time + 1);
  expect(fighter.hurt(attempt.act!.tell, 100, { x: 0, y: 0, z: 1 }, 0, true)).toBe(true);
  expect(fighter.down).toBe(true);
  until(s, 3, () => !fighter.down);
  expect(game.downs).toBe(1);
  expect(gap(s.hero.pos, ARCHIVE.entry)).toBeLessThan(7);
  expect(a.phase).toBe('fight');
  for (const p of [eastStair, eastLanding]) go(s, p);
  expect(drone()).not.toBe(attempt);
  expect(drone()?.hp).toBe(drone()?.maxHp);
  const bot = new Bot(game.fight, undefined, 'archive-dive');
  for (let i = 0; i < 35 / M.tick && a.phase === 'fight'; i++) {
    bot.think();
    game.tick(bot.hand, bot.look);
  }
  expect(a.phase, JSON.stringify({ hero: s.hero.pos, foe: drone()?.pos, hp: drone()?.hp, downs: game.downs })).toBe('records');
}, 30000);

it('keeps the clinic decision if Continue interrupts Wai’s response', async () => {
  let s = await start({ phase: 'complete', pairs: 3, crank: true, listening: false, replay: false, water: 'channel', choice: 'quiet' });
  s.game.save.quests.on['voices-below'] = 2;
  s.tick(16);
  use(s, 'Talk to Wai');
  advance(s);
  s.game.choose(0);
  expect(s.game.log.flag('archive-ward')).toBe(true);
  expect(s.game.log.isDone('voices-below')).toBe(false);
  s = await resume(s);
  s.tick(16);
  use(s, 'Talk to Wai');
  advance(s);
  expect(s.game.log.flag('archive-ward')).toBe(true);
  expect(s.game.log.flag('archive-family')).toBe(false);
  expect(s.game.log.isDone('voices-below')).toBe(true);
}, 30000);

it('runs the floodgate route out and back against the clock, with independent gate controls and practice', async () => {
  const s = await start({ phase: 'complete', pairs: 3, crank: true, listening: false, replay: false, water: 'channel', choice: 'quiet' });
  const { archive: a, challenges } = s.game.chapter!, coins = s.game.progress.save.coins;
  place(s, ARCHIVE.valve);
  use(s, 'Drain the east bay', 43);
  until(s, 4, () => a.state.water === 'dry' && a.state.progress === 1);
  expect(a.lap).toBeNull();
  go(s, ARCHIVE.entry);
  expect(s.game.chapter!.challenges.start('ward')).toMatchObject({ timed: ARCHIVE.entry, practice: ARCHIVE.practice });
  use(s, 'Start the floodgate lap');
  expect(a.lap?.mode).toBe('timed');
  go(s, ARCHIVE.valve);
  use(s, 'Transfer water', 43);
  until(s, 4, () => a.state.progress === 1);
  for (const p of [westStair, ARCHIVE.west, ARCHIVE.east, ARCHIVE.quiet]) go(s, p);
  use(s, 'Isolate the drone');
  go(s, ARCHIVE.ledger);
  use(s, 'Copy the recovered housing list');
  expect(challenges.best('ward')).toBeNull();
  for (const p of [ARCHIVE.east, ARCHIVE.west, westStair, ARCHIVE.entry]) go(s, p);
  use(s, 'Return the copy to the dry passage');
  expect(a.phase).toBe('complete');
  expect(challenges.best('ward')).toBeGreaterThan(0);
  expect(challenges.cosmetics[0]?.id).toBe('float-charm');
  expect(s.game.progress.save.coins).toBe(coins + CHALLENGES.ward.coins);

  go(s, ARCHIVE.practice);
  use(s, 'Practice the floodgate lap');
  expect(a.lap?.mode).toBe('practice');
  const restored = await resume(s);
  expect(restored.game.chapter!.archive.lap?.mode).toBe('practice');
  expect(restored.game.chapter!.challenges.best('ward')).toBe(challenges.best('ward'));
}, 30000);

it('allows an immediate restart and awards no time for touching the bridge without crossing', async () => {
  const s = await start({ phase: 'complete', pairs: 3, crank: true, listening: false, replay: false, water: 'dry' });
  const { archive: a, challenges } = s.game.chapter!;
  place(s, ARCHIVE.entry);
  use(s, 'Start the floodgate lap');
  go(s, ARCHIVE.practice);
  use(s, 'End the floodgate lap');
  expect(a.completed && a.phase === 'complete').toBe(true);
  expect(a.lap).toBeNull();
  expect(challenges.best('ward')).toBeNull();
  go(s, ARCHIVE.entry);
  use(s, 'Start the floodgate lap');
  go(s, ARCHIVE.valve);
  use(s, 'Transfer water', 43);
  until(s, 4, () => a.state.progress === 1);
  for (const p of [eastStair, eastLanding, ARCHIVE.east, ARCHIVE.bridge, ARCHIVE.east, ARCHIVE.quiet]) go(s, p);
  use(s, 'Isolate the drone');
  go(s, ARCHIVE.ledger);
  use(s, 'Copy the recovered housing list');
  for (const p of [ARCHIVE.east, ARCHIVE.bridge, ARCHIVE.east, eastLanding, eastStair, ARCHIVE.entry]) go(s, p);
  expect(a.lap?.mode).toBe('timed');
  use(s, 'Return the copy to the dry passage');
  expect(challenges.best('ward')).toBeNull();
  expect(a.phase).toBe('complete');
}, 30000);
