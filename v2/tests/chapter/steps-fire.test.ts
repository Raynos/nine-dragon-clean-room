import { expect, it } from 'vitest';
import { STEPS_FIRE } from '../../src/chapter/steps-fire';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
async function start(at: Vec) {
  await walk('fire ground');
  const save = freshSave();
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down');
  save.quests.flags.push('bounty', 'market-open', 'steps-open');
  save.spot = { at, on: 'eighteen-steps:chase-4' };
  save.seconds = 125;
  const s = await walk('stairwell fire', save);
  s.tick(12);
  return s;
}
function place(s: Play, at: Vec): void { s.hero.teleport({ ...at, y: at.y + .12 }); s.tick(12); }
function use(s: Play, text: string, held = false): void {
  s.tick(2);
  expect(s.game.prompt?.text, JSON.stringify(s.hero.pos)).toContain(text);
  if (held) { s.hand.press('interact'); s.tick(40); s.hand.release('interact'); }
  else { s.hand.tap('interact'); s.tick(); }
}
function until(s: Play, secs: number, stop: () => boolean) {
  for (let i = 0; i < secs / M.tick && !stop(); i++) s.tick();
  expect(stop(), JSON.stringify(s.hero.pos)).toBe(true);
}

it('douses both landings with separate buckets and keeps the first after reload', async () => {
  const s = await start(STEPS_FIRE.bucket), fire = s.game.chapter!.stepsFire;
  expect(fire.state.phase).toBe('warning');
  use(s, 'Join the bucket line');
  expect(fire.state.carrying).toBe(true);
  place(s, STEPS_FIRE.sites[0]);
  use(s, 'Douse the landing', true);
  expect(fire.state.helped).toBe(1);
  const persisted = read(write(s.game.kept()));
  if (!persisted || persisted === 'newer') throw Error('lost the fire save');
  const next = await walk('return to the bucket line', persisted.save), resumed = next.game.chapter!.stepsFire;
  expect(resumed.state.helped).toBe(1);
  expect(resumed.state.fires).toHaveLength(1);
  place(next, STEPS_FIRE.refill);
  use(next, 'Refill the bucket');
  place(next, STEPS_FIRE.sites[1]);
  use(next, 'Douse the landing', true);
  expect(resumed.state.last).toBe('bucket');
  expect(next.game.log.flag('steps-fire-bucket')).toBe(true);
}, 30000);

it('requires an actual umbrella crossing before the trapped tenant can leave', async () => {
  const s = await start(STEPS_FIRE.launch), fire = s.game.chapter!.stepsFire;
  use(s, 'Take the umbrella rescue route');
  expect(fire.state.helped).toBe(0);
  s.look.yaw = -Math.PI / 2;
  s.hand.move.y = .55;
  s.hand.press('jump');
  until(s, 4, () => fire.state.helped === 1);
  expect(s.hero.st).toBe('glide');
  s.hand.move.y = 0;
  s.hand.release('jump');
  place(s, STEPS_FIRE.refuge);
  use(s, 'Guide the tenant to safety');
  expect(fire.state.last).toBe('glide');
  expect(s.game.log.flag('steps-fire-glide')).toBe(true);
}, 30000);

it('closes a missed emergency and allows another one to occur', async () => {
  const s = await start(STEPS_FIRE.refill), fire = s.game.chapter!.stepsFire;
  expect(fire.state.phase).toBe('warning');
  until(s, 50, () => fire.state.last === 'missed');
  expect(fire.state.phase).toBe('idle');
  expect(fire.resident).toBeNull();
  until(s, 195, () => fire.state.phase === 'warning');
  expect(s.game.log.flag('steps-fire-bucket')).toBe(false);
}, 30000);
