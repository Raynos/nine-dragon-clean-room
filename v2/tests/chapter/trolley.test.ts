import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { DELIVERY_RINGS, TROLLEY, TROLLEY_HOOKS, TrolleyBody, trolleyPose } from '../../src/places/stack/trolley';
import { TROLLEY_DEN } from '../../src/chapter/trolley';
import { CHALLENGES } from '../../src/chapter/challenges';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const questId = 'eighteen-down';
const head = trolleyPose(TROLLEY.start, 'low');
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

async function start(shields = false) {
  const stage = await walk('load trolley fixtures'), save = freshSave();
  save.progress.level = 4;
  save.quests.flags.push('bounty', 'market-open', 'steps-open');
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole');
  if (shields) {
    const quest = stage.game.log.get(questId);
    save.quests.on[questId] = quest.steps.findIndex((s) => s.goal.do === 'fight' && s.goal.den === TROLLEY_DEN);
    expect(save.quests.on[questId]).toBeGreaterThanOrEqual(0);
  } else save.quests.done.push(questId);
  save.spot = { at: head, on: 'eighteen-steps:chase-1' };
  return walk('freight trolley', save);
}
function place(s: Play, p: Vec): void {
  s.hero.teleport({ x: p.x, y: p.y + .13, z: p.z });
  s.tick(12);
}
function use(s: Play, part: string): void {
  s.tick(2);
  expect(s.game.prompt?.text, JSON.stringify(s.hero.pos)).toContain(part);
  s.hand.tap('interact');
  s.tick();
}
function until(s: Play, secs: number, stop: () => boolean) {
  for (let i = 0; i < secs / M.tick && !stop(); i++) s.tick();
  expect(stop(), JSON.stringify(s.game.chapter?.trolley?.state)).toBe(true);
}

it.each(['low', 'high'] as const)('takes a full rider through the physical %s route and all the stair gates', async (branch) => {
  const s = await start(), cart = new TrolleyBody(s.phys);
  let at = trolleyPose(TROLLEY.start, branch);
  const obstructions: Vec[] = [];
  for (let x = TROLLEY.start + .21; x <= TROLLEY.finish; x += .21) {
    const next = trolleyPose(x, branch);
    if (cart.blocked(at, next, true)) obstructions.push(next);
    at = next;
  }
  expect(obstructions.slice(0, 3)).toEqual([]);
}, 30000);

it('rides, applies and releases the brake, steers at the switch and takes the repaired return', async () => {
  const s = await start(), trolley = s.game.chapter!.trolley;
  place(s, { ...head, z: head.z + .98 });
  use(s, 'Ride the freight trolley');
  expect(trolley.riding).toBe(true);
  until(s, 3, () => trolley.state.speed > 5);
  use(s, 'Apply the trolley brake');
  until(s, 3, () => trolley.state.speed < .03);
  const stopped = trolley.state.pose.x;
  s.tick(60);
  expect(trolley.state.pose.x).toBeCloseTo(stopped);
  use(s, 'Release the trolley brake');
  until(s, 12, () => trolley.state.pose.x > -27);
  s.hand.move.x = .67;
  until(s, 4, () => trolley.state.pose.x > -19);
  expect(trolley.state.branch).toBe('high');
  s.hand.move.x = 0;
  until(s, 18, () => !trolley.riding);
  expect(trolley.state.mode).toBe('stopped');
  expect(gap(s.hero.pos, TROLLEY.safeFoot)).toBeLessThan(2);
  expect(trolley.repair()).toBe(true);
  place(s, TROLLEY.brake);
  use(s, 'Ride the freight trolley back up');
  until(s, 30, () => !trolley.riding);
  expect(trolley.state.pose.x).toBeCloseTo(TROLLEY.start);
  expect(gap(s.hero.pos, TROLLEY.safeHead)).toBeLessThan(2);
}, 30000);

it('detaches the player on Jump and routes the loose cart without taking them along', async () => {
  const s = await start(), trolley = s.game.chapter!.trolley;
  place(s, head);
  use(s, 'Ride the freight trolley');
  until(s, 3, () => trolley.state.speed > 5);
  const deck = trolley.state.pose;
  s.hand.tap('jump');
  s.tick();
  expect(trolley.riding).toBe(false);
  expect(trolley.state.mode).toBe('loose');
  expect(s.hero.grounded).toBe(false);
  until(s, 20, () => trolley.state.mode === 'stopped');
  expect(gap(s.hero.pos, deck)).toBeLessThan(15);
}, 30000);

it('stops at an obstruction and allows a fresh run within the same visit', async () => {
  const s = await start(), trolley = s.game.chapter!.trolley;
  const obstruction = s.phys.addStatic([{ x: -73.6, y: 250.9, z: 79, hx: .15, hy: .9, hz: 1.7 }]);
  s.phys.step();
  place(s, { ...head, z: head.z + .98 });
  use(s, 'Ride the freight trolley');
  until(s, 5, () => trolley.state.mode === 'crashed');
  expect(trolley.riding).toBe(false);
  expect(s.hero.grounded).toBe(true);
  s.phys.world.removeRigidBody(obstruction);
  place(s, { ...head, z: head.z + .98 });
  use(s, 'Ride the freight trolley');
  until(s, 8, () => trolley.state.pose.x > -68);
  expect(trolley.riding).toBe(true);
}, 30000);

it('grapples onto the upper landing while the trolley rolls on', async () => {
  const s = await start(), trolley = s.game.chapter!.trolley, hook = TROLLEY_HOOKS[0];
  place(s, head);
  use(s, 'Ride the freight trolley');
  until(s, 7, () => {
    const p = s.hero.eye, dx = hook.x - p.x, dy = hook.y - p.y, dz = hook.z - p.z;
    s.look.yaw = Math.atan2(-dx, -dz);
    s.look.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    return s.hero.hook?.id === hook.id && trolley.state.pose.x > -59;
  });
  s.hand.tap('grapple');
  s.tick();
  expect(trolley.riding).toBe(false);
  expect(s.hero.zip?.a.id).toBe(hook.id);
  until(s, 4, () => s.hero.grounded && gap(s.hero.pos, hook.land) < 2);
}, 30000);

it('steers through every delivery ring and persists a repeatable best time', async () => {
  const s = await start(), trolley = s.game.chapter!.trolley;
  const coins = s.game.save.progress.coins;
  place(s, TROLLEY.trial);
  expect(s.game.chapter!.challenges.start('steps')).toMatchObject({ timed: TROLLEY.trial, practice: TROLLEY.practice });
  use(s, 'Start the delivery-ring trial');
  for (let i = 0; i < 22 * 60 && trolley.riding; i++) {
    const t = trolley.state;
    const ring = t.trial && DELIVERY_RINGS[t.trial.next];
    s.hand.move.x = ring ? ring.offset / 1.15 : 0;
    s.tick();
  }
  expect(trolley.state.result?.rings).toBe(DELIVERY_RINGS.length);
  expect(trolley.state.best).not.toBeNull();
  expect(s.game.save.progress.coins).toBe(coins + CHALLENGES.steps.coins);
  const saved = read(write(s.game.kept()));
  if (!saved || saved === 'newer') throw Error('lost trolley save');
  const next = await walk('trolley best', saved.save);
  expect(next.game.chapter!.trolley.state.best).toBe(trolley.state.best);
  expect(next.game.chapter!.challenges.cosmetics[0]?.id).toBe('cart-tassel');
}, 30000);

it('offers ring practice and lets an expired timed run continue as a normal ride', async () => {
  const s = await start(), t = s.game.chapter!.trolley, coins = s.game.save.progress.coins;
  place(s, TROLLEY.practice);
  use(s, 'Practice the delivery rings');
  expect(t.state.trial?.mode).toBe('practice');
  for (let i = 0; i < 22 * 60 && t.riding; i++) {
    const ring = t.state.trial && DELIVERY_RINGS[t.state.trial.next];
    s.hand.move.x = ring ? ring.offset / 1.15 : 0;
    s.tick();
  }
  expect(t.state.result?.rings).toBe(DELIVERY_RINGS.length);
  expect(t.state.best).toBeNull();
  expect(s.game.save.progress.coins).toBe(coins);

  place(s, TROLLEY.trial);
  use(s, 'Start the delivery-ring trial');
  use(s, 'Apply the trolley brake');
  s.tick(60 * (CHALLENGES.steps.limit + 1));
  expect(t.riding).toBe(true);
  expect(t.state.trial).toBeNull();
  expect(t.state.best).toBeNull();
  use(s, 'Release the trolley brake');
  until(s, 19, () => !t.riding);
  expect(t.state.mode).toBe('stopped');
});

it('launches an empty trolley into the shield wall while the player remains at the head', async () => {
  const s = await start(true), trolley = s.game.chapter!.trolley;
  place(s, TROLLEY.release);
  use(s, 'Turn the trolley loose');
  expect(trolley.riding).toBe(false);
  until(s, 25, () => trolley.breached);
  expect(gap(s.hero.pos, TROLLEY.release)).toBeLessThan(1);
  const target = trolleyPose(TROLLEY.shield - 6, 'low');
  place(s, { ...target, z: target.z + 2.5 });
  const shield = s.game.fight.dens.of(TROLLEY_DEN);
  expect(shield.length).toBeGreaterThan(0);
  expect(shield.some((f) => f.hp < f.maxHp && f.broken)).toBe(true);
  expect(s.game.fight.dens.cleared(TROLLEY_DEN)).toBe(false);
}, 30000);
