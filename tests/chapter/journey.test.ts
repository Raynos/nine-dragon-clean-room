import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MAIN } from '../../src/chapter/campaign';
import { ESCAPE_CAR } from '../../src/chapter/escape';
import type { Vec } from '../../src/core/hook';
import { G_WORLD } from '../../src/core/physics';
import { Keeper, read, settleIn, write } from '../../src/game/save';
import { Stranger } from '../../src/game/stranger';
import { M } from '../../src/metrics';
import { JourneyEconomy } from './journey-economy';
import { walk } from './walk';

const QUESTS = ['dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk', 'the-engineer', 'forty-thousand'];
const OPPOSITE = ['day-no', 'han-finished', 'hawk-finished', 'open-gates'];
const SEED = process.env.CHAPTER_SEED || 'quiet';
const SAVE_REPORT = process.env.CHAPTER_SAVE_REPORT;
type Play = Awaited<ReturnType<typeof walk>>;
type BossSave = { raw: string; den: string; part: number; hp: number };

function exportSaves(branch: string, steps: Map<string, string>, extra: Record<string, string>, bosses: BossSave[] = []) {
  if (SAVE_REPORT) writeFileSync(`${SAVE_REPORT}.${branch}.json`, JSON.stringify({
    branch, steps: Object.fromEntries(steps), extra, bosses,
  }));
}

function steer(driver: Stranger, from: Vec, target: Vec, ease = .8): void {
  const x = target.x - from.x, z = target.z - from.z, d = Math.hypot(x, z);
  const k = Math.min(ease, d * 1.2) / Math.max(.001, d), c = Math.cos(driver.look.yaw), s = Math.sin(driver.look.yaw);
  driver.hand.move.x = (x * c - z * s) * k;
  driver.hand.move.y = (-x * s - z * c) * k;
}

function pad(s: Play): Stranger {
  const driver = new Stranger(s.game, s.rides, SEED === 'city' ? 1 : SEED);
  driver.look.yaw = s.look.yaw;
  return driver;
}

async function play(s: Play, opposite = false, keeper?: Keeper, snapshots?: Map<string, string>, extra?: Record<string, string>, bosses?: Map<string, BossSave>): Promise<Play> {
  const audit = process.env.CHAPTER_ECONOMY;
  const economy = audit && !s.game.log.isDone('dead-drop') ? new JourneyEconomy() : null;
  economy?.attach(s.game);
  const combat = process.env.CHAPTER_COMBAT ? {
    attempts: new Map<string, number>(),
    defeats: [] as { quest: string | undefined; attacker: string; move: string }[],
  } : null;
  const seen = new WeakSet();
  const freshDefense = !s.game.log.isDone('the-engineer') && !opposite;
  const record = ({ game }: Play) => {
    if (snapshots) game.on(e => {
      if (e.type === 'step' && e.quest.main) snapshots.set(`${e.quest.id}/${e.step.text}`, write(game.kept()));
    });
    if (combat) game.fight.on(e => {
      if (e.type === 'hero_down' && e.tell) combat.defeats.push({
        quest: game.log.tracked()?.quest.id, attacker: e.tell.foe.kind.id, move: e.tell.attack.id,
      });
    });
  };
  record(s);
  let driver = pad(s), returned = false, returnedFromChoice = false, rang = false;
  const trail: { at: number; quest: string; step: string }[] = [];
  let last = '';
  for (let i = 0; i < 2400 / M.tick && !s.game.log.isDone('forty-thousand'); i++) {
    const { game, hero, rides } = s;
    const tracked = game.log.tracked(), key = tracked ? `${tracked.quest.id}/${tracked.step.text}` : '';
    if (key !== last && tracked) {
      last = key;
      trail.push({ at: Number((i * M.tick).toFixed(1)), quest: tracked.quest.id, step: tracked.step.text });
      if (keeper && tracked.step.goal.do === 'scene' && tracked.step.goal.id === 'the-wheel') {
        expect(keeper.markFinale(game.kept())).toBe(true);
      }
    }
    driver.think();
    const box = game.box;
    if (opposite && box?.choices?.some((choice, j) => j !== box.pick && !!choice.flag && OPPOSITE.includes(choice.flag))) {
      driver.hand.move.x = 1;
      driver.hand.consume('interact');
    }
    const goal = tracked?.step.goal;
    const aboard = rides.carrying;
    const { escape } = game.chapter!, escapePhase = tracked?.quest.id === 'forty-thousand' ? escape.state.phase : 'idle';
    if (goal?.do === 'activity' && goal.id === 'gauge-copy') {
      rang ||= game.chapter!.defense.state.defenses.some((d) => d.id === 'manual' && d.cooldown > 0);
    }
    if (!game.box && !game.framed && !game.fight.fighting && !game.fight.fighter.down) {
      if (goal?.do === 'carriage' || goal?.do === 'scene' && goal.id === 'carriage-three') {
        const at = game.chapter!.carriage.aim;
        const cab = goal.do === 'carriage' && goal.at === 'cab' && game.prompt?.text === 'Ask Pang to open West Market';
        if (cab) { driver.hand.move.x = driver.hand.move.y = 0; driver.hand.tap('interact'); }
        else if (at && (aboard || Math.hypot(at.x - hero.pos.x, at.y - hero.pos.y, at.z - hero.pos.z) < 7)) {
          steer(driver, hero.pos, at, .7);
        }
      } else if (escapePhase === 'platform' || escapePhase === 'broadcast' || escapePhase === 'finale') {
        const at = escape.objective?.at;
        if (game.prompt?.text === 'Broadcast the order') {
          driver.hand.move.x = driver.hand.move.y = 0;
          driver.hand.press('interact');
        } else if (at && (aboard || Math.hypot(at.x - hero.pos.x, at.y - hero.pos.y, at.z - hero.pos.z) < 7)) {
          steer(driver, hero.pos, at, .65);
        }
      }
    }
    game.tick(driver.hand, driver.look);
    economy?.tick(game);
    if (combat) {
      const foe = game.fight.boss.foe, den = foe?.boss?.den;
      if (foe && den && !seen.has(foe)) {
        seen.add(foe);
        combat.attempts.set(den, (combat.attempts.get(den) ?? 0) + 1);
      }
    }
    driver.look.yaw += game.turned;
    if (bosses && goal?.do === 'fight' && hero.grounded && !game.fight.fighter.down) {
      const { plan, foe, part, st } = game.fight.boss;
      if (plan?.den && foe?.alive && foe.awake && st === 'fight' && plan.den === goal.den) {
        const key = `${plan.den}/${part}`;
        if (!bosses.has(key)) bosses.set(key, {
          raw: write(game.kept()), den: plan.den, part, hp: Math.floor(plan.parts[part].at * foe.maxHp),
        });
      }
    }
    if (extra && !extra['shan-answer'] && !game.log.flag('day-off') &&
        (game.box?.now?.id === 'you.fishing' || game.box?.now?.id === 'you.nothing')) {
      extra['shan-answer'] = write(game.kept());
    }
    if (keeper && !returnedFromChoice && game.box?.now?.id === 'you.gates' && !game.log.flag('last-call')) {
      expect(keeper.keep(game.kept())).toBe(true);
      const pending = keeper.load()!;
      pending.save.spot.at = settleIn(pending, s.nav);
      expect(pending.save.quests.flags).toContain('open-gates');
      s = await walk(SEED, pending.save);
      economy?.attach(s.game);
      record(s);
      driver = pad(s);
      returnedFromChoice = true;
    }
    if (keeper && !returned && escapePhase === 'steps' && hero.grounded && !game.fight.fighting) {
      const spot = escape.checkpoint;
      expect(spot).toBeTruthy();
      expect(keeper.keep(game.kept())).toBe(true);
      const old = keeper.load()!;
      expect(old.save.spot).toMatchObject({ at: spot!.at, on: spot!.on });
      s = await walk(SEED, old.save);
      economy?.attach(s.game);
      record(s);
      driver = pad(s);
      returned = true;
    }
    const limit = goal?.do === 'activity' && goal.id === 'gauge-copy' ? 310 : goal?.do === 'activity' && goal.id === 'escape' ? 510 : 112;
    if (trail.length && i * M.tick - trail.at(-1)!.at > limit) break;
  }
  const { game, hero, rides } = s;
  if (audit) economy?.write(audit, opposite ? 'open-gates' : 'pursue-ma');
  if (combat) console.info('campaign combat', { branch: opposite ? 'open-gates' : 'pursue-ma',
    attempts: Object.fromEntries(combat.attempts), defeats: combat.defeats });
  expect(QUESTS.filter((id) => game.log.isDone(id)), JSON.stringify({ trail: trail.slice(-12), hero: hero.pos,
    downs: game.downs, target: game.target(), prompt: game.prompt?.text, lost: driver.lost.slice(-4),
    defense: game.chapter!.defense.state, escape: game.chapter!.escape.state, rail: { at: rides.get('monorail').at, to: rides.get('monorail').to },
    foes: game.fight.foes.filter((f) => f.awake && f.alive).map((f) => ({ id: f.kind.id, pos: f.pos, hp: f.hp })) })).toEqual(QUESTS);
  expect(game.progress.save.level).toBe(6);
  const book = game.bestiary!.entries;
  for (const id of ['boss:iron-han', 'boss:red-mask', 'boss:neon-hawk']) expect(book.find((e) => e.id === id)?.defeated, id).toBe(1);
  expect(game.log.flag('mask-cracked')).toBe(true);
  if (freshDefense) expect(rang).toBe(true);
  expect(game.log.flag(opposite ? 'escape-evacuated' : 'escape-seal')).toBe(true);
  expect(game.log.flag('order-broadcast')).toBe(true);
  expect(rides.get('monorail').aboard).toBe(ESCAPE_CAR);
  expect(rides.get('monorail').at).toBeNull();
  if (keeper) expect([returned, returnedFromChoice]).toEqual([true, true]);
  return s;
}

it('walks the full main story from the Square to the last train with ordinary controls', async () => {
  const snapshots = new Map<string, string>(), extra: Record<string, string> = {};
  const bosses = SAVE_REPORT ? new Map<string, BossSave>() : undefined;
  const finished = await play(await walk(SEED), false, undefined, snapshots, SAVE_REPORT ? extra : undefined, bosses);
  expect(finished.game.log.save.flags).toEqual(expect.arrayContaining(['day-fishing', 'day-off', 'han-spared', 'hawk-spared', 'pursue-ma']));
  expect(finished.game.log.flag('day-no')).toBe(false);
  expect([...snapshots.keys()]).toEqual(MAIN.flatMap(q => q.steps.map(step => `${q.id}/${step.text}`)));
  if (bosses) {
    expect([...bosses.keys()]).toEqual(['west-market:han/0', 'west-market:han/1', 'taiping-ward:mask/0',
      'taiping-ward:mask/1', 'dragon-vein:hawk/0', 'dragon-vein:hawk/1', 'dragon-vein:hawk/2']);
    exportSaves('pursue-ma', snapshots, { ...extra, ending: write(finished.game.kept()) }, [...bosses.values()]);
  }
  for (const quest of MAIN) for (const step of quest.steps) {
    const key = `${quest.id}/${step.text}`, raw = snapshots.get(key)!;
    const loaded = read(raw);
    if (!loaded || loaded === 'newer') throw Error(`Could not read ${key}`);
    const original = JSON.parse(raw).state;
    const { on, done, carry, tracked } = original.quests;
    expect(loaded.save.quests, key).toMatchObject({ on, done, carry, tracked });
    expect(new Set(loaded.save.quests.flags), key).toEqual(new Set(original.quests.flags));
    for (const field of ['progress', 'gear', 'weapons', 'lifts'] as const) {
      expect(loaded.save[field], `${key}/${field}`).toEqual(original[field]);
    }
    loaded.save.spot.at = settleIn(loaded, finished.nav);
    const resumed = await walk('checkpoint review', loaded.save);
    try {
      expect(resumed.game.log.step(quest.id), key).toBe(step);
      resumed.tick(18);
      const { x, y, z } = resumed.hero.pos;
      expect(resumed.hero.grounded, JSON.stringify({ key, x, y, z, spot: loaded.save.spot })).toBe(true);
      expect(resumed.phys.cast(x, y + .15, z, 0, -1, 0, .5, G_WORLD), key).toBeTruthy();
    } finally {
      resumed.phys.world.free();
    }
  }
}, 180000);

it('plays the opposite choices, returns from a live escape save and keeps an independent finale replay', async () => {
  const disk = new Map<string, string>();
  const keeper = new Keeper({
    getItem: (key) => disk.get(key) ?? null,
    setItem: (key, value) => { disk.set(key, value); },
    removeItem: (key) => { disk.delete(key); },
  }, 'journey');
  const snapshots = new Map<string, string>(), extra: Record<string, string> = {};
  const finished = await play(await walk(SEED), true, keeper, SAVE_REPORT ? snapshots : undefined, SAVE_REPORT ? extra : undefined);
  expect(finished.game.log.save.flags).toEqual(expect.arrayContaining([...OPPOSITE, 'day-off']));
  expect(finished.game.log.flag('day-fishing')).toBe(false);
  expect(finished.game.log.flag('pursue-ma')).toBe(false);
  expect(keeper.keep(finished.game.kept())).toBe(true);
  const original = disk.get('journey'), fork = disk.get('journey.before-finale');
  if (SAVE_REPORT) {
    expect([...snapshots.keys()]).toEqual(MAIN.flatMap(q => q.steps.map(step => `${q.id}/${step.text}`)));
    exportSaves('open-gates', snapshots, { ...extra, ending: original!, fork: fork! });
  }
  const savedEnding = keeper.load()!;
  savedEnding.save.spot.at = settleIn(savedEnding, finished.nav);
  const revisited = await walk(SEED, savedEnding.save);
  revisited.tick(12);
  expect(revisited.game.over).toBe(true);
  expect(revisited.game.log.flag('escape-evacuated')).toBe(true);
  const from = { ...revisited.hero.pos }, driver = pad(revisited);
  const to = [[3, 0], [-3, 0], [0, 3], [0, -3]]
    .map(([dx, dz]) => ({ ...from, x: from.x + dx, z: from.z + dz }))
    .find(p => revisited.nav.lineClear(from, p));
  expect(to).toBeTruthy();
  for (let i = 0; i < 50; i++) {
    steer(driver, revisited.hero.pos, to!);
    revisited.game.tick(driver.hand, driver.look);
  }
  expect(Math.hypot(revisited.hero.pos.x - from.x, revisited.hero.pos.z - from.z)).toBeGreaterThan(1);
  expect(revisited.game.over).toBe(true);

  const trial = await walk(SEED, keeper.beforeFinale()!.save);
  expect(trial.game.log.step('forty-thousand')?.goal).toMatchObject({ do: 'scene', id: 'the-wheel' });
  expect(trial.game.log.flag('last-call')).toBe(false);
  const replayed = await play(trial);
  expect(replayed.game.log.flag('escape-seal')).toBe(true);
  expect(replayed.game.log.flag('han-finished')).toBe(true);
  expect(disk.get('journey')).toBe(original);
  expect(disk.get('journey.before-finale')).toBe(fork);
}, 180000);
