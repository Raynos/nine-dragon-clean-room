import { expect, it } from 'vitest';
import { MAIN } from '../../src/chapter/campaign';
import { HAWK_DEN } from '../../src/chapter/hawk';
import { HAN } from '../../src/chapter/market';
import { SURGERY_DEN } from '../../src/chapter/surgery';
import { G_WORLD } from '../../src/core/physics';
import { STACK_FALL_Y } from '../../src/ground/atlas';
import type { Foe } from '../../src/foes/foe';
import { Keeper, read, settleIn, write } from '../../src/game/save';
import { testSave } from '../../src/game/state';
import { groundOf } from '../../src/game/where';
import { HAWK_ARENA } from '../../src/places/stack/hawk';
import { walk } from './walk';

type Run = Awaited<ReturnType<typeof walk>>;

function shelf() {
  const disk = new Map<string, string>();
  return new Keeper({
    getItem: key => disk.get(key) ?? null,
    setItem: (key, data) => { disk.set(key, data); },
    removeItem: key => { disk.delete(key); },
  });
}

async function restore(from: Run, keeper: Keeper): Promise<Run> {
  expect(keeper.keep(from.game.kept())).toBe(true);
  const loaded = keeper.load()!;
  loaded.save.spot.at = settleIn(loaded, from.nav);
  return walk('recovered', loaded.save);
}

function talkToLing(run: Run): void {
  run.tick(12);
  expect(run.game.prompt?.text).toBe('Talk to Siu Ling');
  run.hand.tap('interact');
  run.tick();
  expect(run.game.box).toBeTruthy();
}

function loseFight(run: Run, foe: Foe): void {
  const { game, hero } = run, { x, y, z } = hero.pos;
  foe.begin(foe.kind.attacks[0], game.fight.time + 1);
  expect(game.fight.fighter.hurt(foe.act!.tell, 100, { x: -1, y: 0, z: 0 }, 0, true)).toBe(true);
  let ticks = 0;
  while ((!hero.grounded || game.fight.fighter.down) && ticks++ < 180) run.tick();
  expect(game.downs).toBe(1);
  expect(ticks).toBeLessThan(180);
  expect(game.fight.fighter.down).toBe(false);
  expect(hero.grounded).toBe(true);
  expect(Math.hypot(hero.pos.x - x, hero.pos.y - y, hero.pos.z - z)).toBeLessThan(60);
}

it.each([
  { pick: 0, flag: 'hawk-spared', reply: 'you.leave-hawk', response: 'hawk.witness' },
  { pick: 1, flag: 'hawk-finished', reply: 'you.end-hawk', response: 'ling.captured' },
])('keeps $flag through two interrupted replies and pays the last quest step once', async ({ pick, flag, reply, response }) => {
  const basis = await walk(), quest = MAIN.find(q => q.id === 'hawk')!;
  const save = testSave(quest.id)!;
  save.quests.on[quest.id] = quest.steps.length - 1;
  save.quests.flags.push('hawk-yielded');
  save.spot = { on: 'dragon-vein:wire', at: groundOf('dragon-vein:wire', basis.nav) };
  const file = read(write(save));
  if (!file || file === 'newer') throw Error('The verdict save could not be read');
  let run = await walk('a verdict on the wire', file.save);
  const keep = shelf();
  talkToLing(run);
  expect(run.game.box?.choices).toHaveLength(2);
  run.game.choose(pick);
  expect(run.game.box?.now?.id).toBe(reply);
  const coins = run.game.save.progress.coins;
  for (let restart = 0; restart < 2; restart++) {
    run = await restore(run, keep);
    talkToLing(run);
    expect(run.game.box?.choices).toBeNull();
    expect(run.game.box?.now?.id).toBe(reply);
    run.tick(25);
    run.game.press();
    expect(run.game.box?.now?.id).toBe(response);
    expect(run.game.save.progress.coins).toBe(coins);
    expect(run.game.log.isDone(quest.id)).toBe(false);
  }
  run.tick(25);
  run.game.press();
  expect(run.game.log.isDone(quest.id)).toBe(true);
  expect(run.game.log.flag('hawk-answered')).toBe(true);
  expect(run.game.save.progress.coins).toBe(coins + quest.coins);
  const back = await restore(run, keep);
  back.tick(15);
  expect(back.game.log.save.flags.filter(f => f === 'hawk-spared' || f === 'hawk-finished')).toEqual([flag]);
  expect(back.game.log.isDone(quest.id)).toBe(true);
  expect(back.game.save.progress.coins).toBe(coins + quest.coins);
});

it('recovers from an actual down in under three seconds and keeps the opening objective', async () => {
  const run = await walk();
  run.tick(20);
  const { hero, game, phys } = run, at = { ...hero.pos };
  const step = game.log.tracked()?.step;
  const foe = game.fight.spawn('cleaver_boy', 1, { ...at, x: at.x + 2 });
  loseFight(run, foe);
  expect(phys.cast(hero.pos.x, hero.pos.y + .1, hero.pos.z, 0, -1, 0, .5, G_WORLD)).toBeTruthy();
  expect(game.log.tracked()?.step).toBe(step);
});

it('keeps the last floor when leaving during a fall and recovers the running game too', async () => {
  const run = await walk();
  run.hand.move.y = 1;
  run.tick(65);
  run.hand.move.y = 0;
  const { game, hero } = run, from = { ...hero.pos };
  expect(hero.grounded).toBe(true);
  expect(game.rescue.lastSafe).toBeTruthy();
  game.earn(17);
  // Start the fall just above the void so the real controller reaches its rescue trigger.
  expect(STACK_FALL_Y).toBeGreaterThan(187);
  expect(STACK_FALL_Y).toBeLessThan(190);
  hero.teleport({ ...from, y: STACK_FALL_Y + .25 });
  const back = await restore(run, shelf());
  back.tick(18);
  expect(back.hero.grounded).toBe(true);
  expect(back.hero.pos.y).toBeCloseTo(from.y, 0);
  expect(back.game.save.progress.coins).toBe(17);
  expect(back.game.log.tracked()?.step).toBe(game.log.tracked()?.step);
  for (let i = 0; i < 30 && !game.rescue.last; i++) run.tick();
  expect(game.rescue.last).toMatchObject({ kind: 'fallen', via: 'safe' });
  run.tick(12);
  expect(hero.grounded).toBe(true);
  expect(Math.hypot(hero.pos.x - from.x, hero.pos.y - from.y, hero.pos.z - from.z)).toBeLessThan(6);
  expect(game.save.progress.coins).toBe(17);
  expect(game.downs).toBe(0);
});

it('opens an early Stack save with its recorded objective and a safe spot after the district moves', async () => {
  const { nav } = await walk();
  const price = MAIN.find(q => q.id === 'price-on-your-arm')!, at = 'through-tower-station:platform';
  const next = price.steps.findIndex(s => s.goal.do === 'ride' && s.goal.to === at);
  // An older v1 envelope predates weapons, gear, ride and activity state.
  const old = read(JSON.stringify({
    v: 1, at: 0, shape: 'a previous Station layout', steps: { [price.id]: price.steps[next].text },
    state: {
      progress: { level: 2, xp: 48, coins: 63, lining: 1 },
      quests: { done: ['dead-drop'], on: { [price.id]: next - 1 }, flags: [], tracked: price.id },
      spot: { on: at, at: { x: 2, y: 480, z: 12 } },
      seconds: 200,
    },
  }));
  if (!old || old === 'newer') throw Error('The early chapter save was discarded');
  expect(old.sure).toBe(false);
  old.save.spot.at = settleIn(old, nav);
  const resumed = await walk('older Station save', old.save);
  expect(resumed.game.log.tracked()).toMatchObject({ quest: price, step: price.steps[next] });
  expect(resumed.game.log.save.flags).toEqual(expect.arrayContaining(['shot', 'bounty', 'seven-debt']));
  expect(resumed.game.save.progress).toMatchObject({ level: 2, xp: 48, coins: 63, lining: 1 });
  expect(resumed.hero.pos.y).toBeCloseTo(groundOf(at, nav).y, 0);
  resumed.tick(18);
  expect(resumed.hero.grounded).toBe(true);
  expect(read(write(resumed.game.kept()))).toMatchObject({ sure: true });
});

it.each([
  { quest: 'red-pole', den: HAN, phase: 0, flags: [] },
  { quest: 'red-pole', den: HAN, phase: 1, flags: [] },
  { quest: 'the-surgeon', den: SURGERY_DEN, phase: 0, flags: [] },
  { quest: 'the-surgeon', den: SURGERY_DEN, phase: 1, flags: ['mask-cracked'] },
  { quest: 'hawk', den: HAWK_DEN, phase: 0, flags: [] },
  { quest: 'hawk', den: HAWK_DEN, phase: 1, flags: ['hawk-duel'] },
  { quest: 'hawk', den: HAWK_DEN, phase: 2, flags: ['hawk-duel', 'hawk-pipe'] },
])('restores matching HP and phase after losing to $den in phase $phase', async ({ quest, den, phase, flags }) => {
  const { nav } = await walk();
  const save = testSave(quest)!;
  const step = MAIN.find(q => q.id === quest)!.steps.findIndex(s => s.goal.do === 'fight' && s.goal.den === den);
  save.quests.on[quest] = step;
  save.quests.flags.push(...flags);
  save.spot = den === HAWK_DEN ? HAWK_ARENA.checkpoints[phase] : { on: den, at: groundOf(den, nav) };
  save.progress.level = 6;
  const file = read(write(save));
  if (!file || file === 'newer') throw Error('The boss save could not be read');
  const run = await walk('boss retry', file.save);
  run.tick(18);
  const boss = run.game.fight.boss, foe = boss.foe!;
  expect(foe.den).toBe(den);
  if (den === HAN && phase === 1) {
    foe.hit({ amount: foe.maxHp, poise: 1, heavy: false, knock: 0, dx: 0, dz: 1 });
    run.tick(15);
  }
  expect(boss.part).toBe(phase);
  const checkpoint = boss.plan!.parts[phase].at;
  const saved = await restore(run, shelf());
  saved.tick(18);
  expect(saved.game.fight.boss.part).toBe(phase);
  expect(saved.game.fight.boss.foe?.hp).toBe(Math.floor(foe.maxHp * checkpoint));
  loseFight(run, foe);
  if (den !== HAWK_DEN) run.put(den);
  run.tick(18);
  expect(boss.part).toBe(phase);
  expect(boss.foe?.hp).toBe(Math.floor(foe.maxHp * checkpoint));
});
