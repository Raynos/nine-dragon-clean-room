import { expect, it } from 'vitest';
import { ESCAPE_CAR } from '../../src/chapter/escape';
import type { Vec } from '../../src/core/hook';
import { Stranger } from '../../src/game/stranger';
import { M } from '../../src/metrics';
import { walk } from './walk';

const QUESTS = ['dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk', 'the-engineer', 'forty-thousand'];

function steer(driver: Stranger, from: Vec, target: Vec, ease = .8): void {
  const x = target.x - from.x, z = target.z - from.z, d = Math.hypot(x, z);
  const k = Math.min(ease, d * 1.2) / Math.max(.001, d), c = Math.cos(driver.look.yaw), s = Math.sin(driver.look.yaw);
  driver.hand.move.x = (x * c - z * s) * k;
  driver.hand.move.y = (-x * s - z * c) * k;
}

it('walks the full main story from the Square to the last train with ordinary controls', async () => {
  const s = await walk('quiet'), { game, hero, rides } = s, driver = new Stranger(game, rides, 'quiet');
  driver.look.yaw = s.look.yaw;
  const trail: { at: number; quest: string; step: string }[] = [];
  let last = '';
  for (let i = 0; i < 2400 / M.tick && !game.log.isDone('forty-thousand'); i++) {
    const tracked = game.log.tracked(), key = tracked ? `${tracked.quest.id}/${tracked.step.text}` : '';
    if (key !== last && tracked) {
      last = key;
      trail.push({ at: Number(game.time.toFixed(1)), quest: tracked.quest.id, step: tracked.step.text });
    }
    driver.think();
    const goal = tracked?.step.goal;
    const aboard = rides.carrying;
    const { escape } = game.chapter!, escapePhase = tracked?.quest.id === 'forty-thousand' ? escape.state.phase : 'idle';
    if (goal?.do === 'activity' && goal.id === 'gauge-copy' && game.prompt?.text === 'Trip the yard’s relief gong') {
      driver.hand.tap('interact');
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
    const limit = goal?.do === 'activity' && goal.id === 'gauge-copy' ? 310 : goal?.do === 'activity' && goal.id === 'escape' ? 510 : 112;
    if (trail.length && game.time - trail.at(-1)!.at > limit) break;
  }
  expect(QUESTS.filter((id) => game.log.isDone(id)), JSON.stringify({ trail: trail.slice(-12), hero: hero.pos,
    downs: game.downs, target: game.target(), prompt: game.prompt?.text, lost: driver.lost.slice(-4),
    defense: game.chapter!.defense.state, escape: game.chapter!.escape.state, rail: { at: rides.get('monorail').at, to: rides.get('monorail').to },
    foes: game.fight.foes.filter((f) => f.awake && f.alive).map((f) => ({ id: f.kind.id, pos: f.pos, hp: f.hp })) })).toEqual(QUESTS);
  expect(game.progress.save.level).toBe(6);
  expect(game.log.flag('mask-cracked')).toBe(true);
  expect(game.log.flag('escape-seal')).toBe(true);
  expect(game.log.flag('order-broadcast')).toBe(true);
  expect(rides.get('monorail').aboard).toBe(ESCAPE_CAR);
  expect(rides.get('monorail').at).toBeNull();
  if (process.env.ND_JOURNEY_REPORT === '1') console.info({ simulatedSeconds: Math.round(game.time), downs: game.downs, missions: QUESTS.length });
}, 180000);
