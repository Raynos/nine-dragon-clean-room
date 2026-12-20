import { expect, it } from 'vitest';
import type { ArchiveSave } from '../../src/chapter/archive';
import { CHALLENGES } from '../../src/chapter/challenges';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM } from '../../src/core/physics';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { ARCHIVE } from '../../src/places/stack/archive';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

async function start(archive?: ArchiveSave) {
  await walk('archive ground');
  const save = freshSave();
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down');
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open');
  save.progress.level = 5;
  save.archive = archive;
  save.spot = { at: ARCHIVE.wai, on: 'taiping-ward:flood-archive' };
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
  return walk('archive resumed', stored.save);
}

it('pairs both attributes, transfers water, crosses the physical filing bridge and opens a working return lift', async () => {
  let s = await start(), a = s.game.chapter!.archive;
  expect(a.start()).toBe(true);
  place(s, ARCHIVE.listener);
  use(s, 'Listen to the archive fragment');
  place(s, ARCHIVE.fragments[0]);
  use(s, 'Pair Floor 2');
  expect(a.state.pairs).toBe(0);
  for (const [i, index] of [2, 1, 3].entries()) {
    if (i > 0) {
      place(s, ARCHIVE.listener);
      use(s, 'Listen to the archive fragment');
    }
    place(s, ARCHIVE.fragments[index]);
    use(s, 'Pair Floor');
  }
  expect(a.phase).toBe('pump');
  go(s, { x: 7.35, y: 220, z: -73 });
  go(s, { x: 4.8, y: 220, z: -73 });
  go(s, { x: -11.75, y: 212, z: -73 }, 13);
  go(s, { x: -12, y: 212, z: -66 });
  go(s, ARCHIVE.valve, 13);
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
  place(s, ARCHIVE.entry);
  expect(s.phys.cast(12, ARCHIVE.west.y + 1, -74, 0, -1, 0, 1.25, G_PLATFORM)?.t).toBeCloseTo(1);
  go(s, { x: 7.62, y: ARCHIVE.entry.y, z: -68.65 });
  go(s, ARCHIVE.west);
  go(s, ARCHIVE.east);
  go(s, ARCHIVE.quiet);
  use(s, 'Isolate the drone');
  go(s, ARCHIVE.ledger);
  use(s, 'Copy the recovered housing list');
  expect(a.phase).toBe('return');
  place(s, ARCHIVE.wai);
  use(s, 'Bring the housing list');
  expect(a.completed).toBe(true);
  expect(s.game.save.gear.claimBox.some((i) => i.base === 'sonar-module')).toBe(true);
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
}, 30000);

it('replays the second water route for a hidden recording and fights a real diving drone', async () => {
  const s = await start({ phase: 'complete', pairs: 3, crank: true, listening: false, replay: false, water: 'channel', choice: 'quiet' });
  const a = s.game.chapter!.archive;
  s.game.log.raise('archive-files-returned');
  place(s, ARCHIVE.listener);
  use(s, 'Run the dry recording trial');
  expect(a.phase).toBe('pump');
  place(s, ARCHIVE.valve);
  use(s, 'Drain the east bay', 43);
  until(s, 4, () => a.state.progress === 1);
  expect(a.state.east - ARCHIVE.entry.y).toBeLessThan(.2);
  place(s, ARCHIVE.echo);
  use(s, 'Recover the submerged recording');
  expect(s.game.log.flag('archive-echo')).toBe(true);
  place(s, ARCHIVE.awaken);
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
  s.tick(10);
  expect(a.phase).toBe('records');
}, 30000);

it('runs the floodgate route out and back against the clock, with independent gate controls and practice', async () => {
  const s = await start({ phase: 'complete', pairs: 3, crank: true, listening: false, replay: false, water: 'channel', choice: 'quiet' });
  const { archive: a, challenges } = s.game.chapter!, coins = s.game.progress.save.coins;
  s.game.log.raise('archive-files-returned');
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
  const foot = { x: 7.62, y: ARCHIVE.entry.y, z: -68.65 };
  for (const p of [foot, ARCHIVE.west, ARCHIVE.east, ARCHIVE.quiet]) go(s, p);
  use(s, 'Isolate the drone');
  go(s, ARCHIVE.ledger);
  use(s, 'Copy the recovered housing list');
  expect(challenges.best('ward')).toBeNull();
  for (const p of [ARCHIVE.east, ARCHIVE.west, foot, ARCHIVE.entry]) go(s, p);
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
