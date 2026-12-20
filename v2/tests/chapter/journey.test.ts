import { expect, it } from 'vitest';
import { ESCAPE_CAR } from '../../src/chapter/escape';
import type { Vec } from '../../src/core/hook';
import { Keeper } from '../../src/game/save';
import { Stranger } from '../../src/game/stranger';
import { M } from '../../src/metrics';
import { walk } from './walk';

const QUESTS = ['dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk', 'the-engineer', 'forty-thousand'];
const OPPOSITE = ['han-finished', 'hawk-finished', 'open-gates'];
type Play = Awaited<ReturnType<typeof walk>>;

function steer(driver: Stranger, from: Vec, target: Vec, ease = .8): void {
  const x = target.x - from.x, z = target.z - from.z, d = Math.hypot(x, z);
  const k = Math.min(ease, d * 1.2) / Math.max(.001, d), c = Math.cos(driver.look.yaw), s = Math.sin(driver.look.yaw);
  driver.hand.move.x = (x * c - z * s) * k;
  driver.hand.move.y = (-x * s - z * c) * k;
}

function pad(s: Play): Stranger {
  const driver = new Stranger(s.game, s.rides, 'quiet');
  driver.look.yaw = s.look.yaw;
  return driver;
}

async function play(s: Play, opposite = false, keeper?: Keeper): Promise<Play> {
  const freshDefense = !s.game.log.isDone('the-engineer') && !opposite;
  let driver = pad(s), returned = false, rang = false;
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
    driver.look.yaw += game.turned;
    if (keeper && !returned && escapePhase === 'steps' && hero.grounded && !game.fight.fighting) {
      const spot = escape.checkpoint;
      expect(spot).toBeTruthy();
      expect(keeper.keep(game.kept())).toBe(true);
      const old = keeper.load()!;
      expect(old.save.spot).toMatchObject({ at: spot!.at, on: spot!.on });
      s = await walk('quiet', old.save);
      driver = pad(s);
      returned = true;
    }
    const limit = goal?.do === 'activity' && goal.id === 'gauge-copy' ? 310 : goal?.do === 'activity' && goal.id === 'escape' ? 510 : 112;
    if (trail.length && i * M.tick - trail.at(-1)!.at > limit) break;
  }
  const { game, hero, rides } = s;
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
  if (keeper) expect(returned).toBe(true);
  return s;
}

it('walks the full main story from the Square to the last train with ordinary controls', async () => {
  const finished = await play(await walk('quiet'));
  expect(finished.game.log.save.flags).toEqual(expect.arrayContaining(['han-spared', 'hawk-spared', 'pursue-ma']));
}, 180000);

it('plays the opposite choices, returns from a live escape save and keeps an independent finale replay', async () => {
  const disk = new Map<string, string>();
  const keeper = new Keeper({
    getItem: (key) => disk.get(key) ?? null,
    setItem: (key, value) => { disk.set(key, value); },
    removeItem: (key) => { disk.delete(key); },
  }, 'journey');
  const finished = await play(await walk('quiet'), true, keeper);
  expect(finished.game.log.save.flags).toEqual(expect.arrayContaining(OPPOSITE));
  expect(keeper.keep(finished.game.kept())).toBe(true);
  const original = disk.get('journey'), fork = disk.get('journey.before-finale');
  const revisited = await walk('quiet', keeper.load()!.save);
  revisited.tick(12);
  expect(revisited.game.over).toBe(true);
  expect(revisited.game.log.flag('escape-evacuated')).toBe(true);

  const trial = await walk('quiet', keeper.beforeFinale()!.save);
  expect(trial.game.log.step('forty-thousand')?.goal).toMatchObject({ do: 'scene', id: 'the-wheel' });
  expect(trial.game.log.flag('last-call')).toBe(false);
  const replayed = await play(trial);
  expect(replayed.game.log.flag('escape-seal')).toBe(true);
  expect(replayed.game.log.flag('han-finished')).toBe(true);
  expect(disk.get('journey')).toBe(original);
  expect(disk.get('journey.before-finale')).toBe(fork);
}, 180000);
