import { expect, it } from 'vitest';
import { PUMP_CREW } from '../../src/chapter/fish-pump';
import { PUMPS } from '../../src/chapter/market';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { FISH_PUMP } from '../../src/places/stack/fish-pump';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
type Mission = 'red-pole' | 'forty-thousand';

async function start(assisted = false, mission?: Mission) {
  const plan = await walk('Goldfish Steps'), save = freshSave();
  save.quests.done.push(...['dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk', 'the-engineer', 'forty-thousand']
    .filter((q) => q !== mission));
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open');
  if (assisted) save.quests.flags.push('market-quiet');
  if (mission) {
    save.quests.on[mission] = plan.game.log.get(mission).steps.findIndex((s) => s.goal.do === 'activity');
    expect(save.quests.on[mission]).toBeGreaterThanOrEqual(0);
    if (mission === 'forty-thousand') save.quests.flags.push('open-gates', 'last-call');
    save.fishPump = { next: 0, cycle: 0, run: { until: 131, window: 66, read: true, first: 'intake', stage: 1, fighting: false } };
  }
  save.spot = { at: FISH_PUMP.gauge, on: 'west-market/K4' };
  save.seconds = 125;
  save.progress.level = 3;
  const s = await walk('The pump alarm', save);
  s.tick(12);
  return s;
}
function until(s: Play, seconds: number, check: () => boolean): void {
  for (let i = 0; i < seconds / M.tick && !check(); i++) s.tick();
  expect(check(), JSON.stringify({ hero: s.hero.pos, prompt: s.game.prompt?.text, pump: s.game.chapter!.fishPump.state })).toBe(true);
}
function go(s: Play, p: Vec): void {
  const path = s.nav.path(s.hero.pos, p, 3300);
  expect(path).toBeTruthy();
  s.look.yaw = 0;
  for (const q of [...path!, p]) {
    until(s, 9, () => {
      const dx = q.x - s.hero.pos.x, dz = q.z - s.hero.pos.z, d = Math.hypot(dx, dz), k = Math.min(.65, d) / Math.max(d, .001);
      s.hand.move.x = dx * k;
      s.hand.move.y = -dz * k;
      return d < .4;
    });
  }
  s.hand.move.x = s.hand.move.y = 0;
  s.tick(8);
}
function use(s: Play, label: string, hold = 0): void {
  s.tick(2);
  expect(s.game.prompt?.text).toBe(label);
  if (hold) { s.hand.press('interact'); s.tick(hold); s.hand.release('interact'); }
  else { s.hand.tap('interact'); s.tick(); }
}

it('diagnoses the pump, handles the wrong order and carries partially opened valves across reload', async () => {
  const s = await start(true), p = s.game.chapter!.fishPump;
  expect(p.state.phase).toBe('warning');
  expect(p.state.helpers).toBe(true);
  expect(p.state.seconds).toBeGreaterThan(76);
  use(s, 'Check the failed pump gauge');
  expect(p.state.order).toEqual(['intake', 'outlet', 'prime']);
  go(s, FISH_PUMP.valves.outlet.at);
  const before = p.state.seconds;
  use(s, FISH_PUMP.valves.outlet.text, 32);
  expect(p.state.steps).toBe(0);
  expect(before - p.state.seconds).toBeGreaterThan(3);
  go(s, FISH_PUMP.valves.intake.at);
  use(s, FISH_PUMP.valves.intake.text, 32);
  expect(p.state.valves[0].set).toBe(true);
  const save = read(write(s.game.kept()));
  if (!save || save === 'newer') throw Error('lost the fish pump checkpoint');
  const next = await walk('Fish pipe sequence resumed', save.save), resumed = next.game.chapter!.fishPump;
  next.tick(12);
  expect(resumed.state.steps).toBe(1);
  go(next, FISH_PUMP.valves.outlet.at);
  use(next, FISH_PUMP.valves.outlet.text, 32);
  go(next, FISH_PUMP.valves.prime.at);
  use(next, FISH_PUMP.valves.prime.text, 49);
  expect(resumed.state.phase).toBe('saved');
  expect(resumed.state.outcome).toBe('valves');
  expect(resumed.state.oxygen).toBe(1);
  expect(next.game.log.flag('fish-valves')).toBe(true);
  expect(PUMPS.every((valve) => !next.game.log.flag(valve.flag))).toBe(true);
}, 30000);

it('lets the owners restore the pumps when the player clears their attackers', async () => {
  const s = await start(), p = s.game.chapter!.fishPump;
  go(s, FISH_PUMP.gang);
  expect(s.game.fight.foes.some((f) => f.den === PUMP_CREW)).toBe(false);
  use(s, 'Confront the Carp leaning on the fishmongers');
  expect(p.state.phase).toBe('crew');
  const crew = s.game.fight.foes.filter((f) => f.alive && f.den === PUMP_CREW);
  expect(crew).toHaveLength(3);
  const blow = { amount: 9000, poise: 4, knock: 0, heavy: true, dx: 0, dz: -1 };
  for (const f of crew.slice(1)) f.hit(blow);
  s.tick(4);
  expect(p.state.phase).toBe('crew');
  crew[0].hit(blow);
  s.tick(4);
  expect(p.state.outcome).toBe('crew');
  expect(s.game.log.flag('fish-crew')).toBe(true);
  expect(s.game.log.flag('fish-valves')).toBe(false);
});

it('cleans up a missed pump run and restarts with a different valve sequence', async () => {
  const s = await start(), p = s.game.chapter!.fishPump;
  s.game.save.seconds += 67;
  s.tick(3);
  expect(p.state.phase).toBe('missed');
  expect(p.state.oxygen).toBeLessThan(.2);
  s.game.save.seconds += 172;
  s.tick(3);
  use(s, 'Check the failed pump gauge');
  expect(p.state.order).toEqual(['outlet', 'intake', 'prime']);
});

it.each(['red-pole', 'forty-thousand'] as const)('does not change the story tanks during %s', async (mission) => {
  const s = await start(false, mission), pump = s.game.chapter!.fishPump;
  const before = s.game.save.fishPump!.run!.until - s.game.save.seconds;
  s.tick(132);
  expect(pump.objective).toBeNull();
  expect(pump.state.phase).toBe('idle');
  expect(pump.state.valves).toHaveLength(0);
  expect(pump.state.oxygen).toBe(1);
  expect(s.game.save.fishPump!.run!.until - s.game.save.seconds).toBeCloseTo(before);
  if (mission === 'red-pole') {
    go(s, PUMPS[0].pos);
    expect(s.game.prompt?.text).toBe('Open the spray valve');
  }
});
