import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { HEAT, PRESSURE } from '../../src/places/stack/heat';
import { STEAM_CLIMB } from '../../src/chapter/steam';
import { CHALLENGES } from '../../src/chapter/challenges';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const dist = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);

async function start(what: 'heat' | 'surge' | 'steam', route: 0 | 1 = 0, balanced = false, steamSurge = 126) {
  const fixture = await walk('Vein events'), save = freshSave();
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk', 'the-engineer', 'forty-thousand');
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open');
  save.progress.level = 6;
  save.seconds = 125;
  if (balanced) save.quests.flags.push('heat-balanced', 'heat-crawlway');
  if (what === 'heat') {
    const i = fixture.game.log.get('borrowed-heat').steps.findIndex((s) => s.goal.do === 'activity');
    expect(i).toBeGreaterThanOrEqual(0);
    save.quests.on['borrowed-heat'] = i;
    save.spot = { at: HEAT.trace, on: 'dragon-vein:return-line' };
  } else {
    save.spot = { at: PRESSURE.routes[route].at, on: 'dragon-vein/V5' };
    save.surge = { next: what === 'steam' ? steamSurge : 0, route };
  }
  const s = await walk(`Vein ${what}`, save);
  s.tick(12);
  return s;
}

function place(s: Play, p: Vec): void {
  expect(s.nav.nearest(p, .8), JSON.stringify(p)).toBeTruthy();
  s.hero.teleport({ ...p, y: p.y + .08 });
  s.tick(10);
}

function until(s: Play, secs: number, check: () => boolean): void {
  for (let i = 0; i < secs / M.tick && !check(); i++) s.tick();
  expect(check(), JSON.stringify({ hero: s.hero.pos, prompt: s.game.prompt?.text, heat: s.game.chapter!.heat.state,
    surge: s.game.chapter!.surge.state })).toBe(true);
}

function use(s: Play, text: string, hold = 0, settle = true): void {
  if (settle) s.tick(2);
  expect(s.game.prompt?.text).toBe(text);
  if (!hold) { s.hand.tap('interact'); s.tick(); return; }
  s.hand.press('interact'); s.tick(hold); s.hand.release('interact');
}

const tunnel = { x: -50.6, y: 206, z: 18.975 };

it('connects the family ledge and leaves both pressure columns clear in the walked terrain', async () => {
  const { nav, phys } = await walk('Vein service routes');
  expect(nav.path(HEAT.trace, HEAT.family, 15000)).toBeTruthy();
  for (const { at, landing, wheel } of PRESSURE.routes) {
    expect(nav.nearest(at, .8)).toBeTruthy();
    expect(phys.cast(at.x, at.y + .5, at.z, 0, 1, 0, 26)).toBeNull();
    expect(nav.path(landing, wheel, 2200)).toBeTruthy();
  }
});

it('reads the family’s taps, preserves correctly timed valves on reload, and opens both real crawlway gates', async () => {
  const s = await start('heat'), { game } = s, heat = game.chapter!.heat;
  expect(game.fight.phys.cast(tunnel.x, 207, tunnel.z, 1, 0, 0, 1.8)).toBeTruthy();
  use(s, 'Trace the vibration in the return line');
  expect(heat.state.phase).toBe('family');
  place(s, HEAT.family);
  use(s, 'Check on the family’s heat');
  expect(heat.state.phase).toBe('valves');
  const v = HEAT.valves[0];
  place(s, v.at);
  until(s, 3.8, () => s.game.prompt?.text === `Watch the ${v.name} valve`);
  use(s, `Watch the ${v.name} valve`, 0, false);
  expect(heat.state.valves[0].tuned).toBe(false);
  until(s, 3.8, () => s.game.prompt?.text === `Turn the ${v.name} valve` && heat.state.valves[0].ready);
  use(s, `Turn the ${v.name} valve`, 0, false);
  expect(heat.state.valves[0].tuned).toBe(true);

  const saved = read(write(game.kept()));
  if (!saved || saved === 'newer') throw Error('lost the timed valve');
  const next = await walk('Borrowed Heat resumed', saved.save), h = next.game.chapter!.heat;
  expect(h.state.valves[0].tuned).toBe(true);
  for (const [i, v] of HEAT.valves.entries()) {
    if (i === 0) continue;
    place(next, v.at);
    until(next, 3.8, () => next.game.prompt?.text === `Turn the ${v.name} valve` && h.state.valves[i].ready);
    use(next, `Turn the ${v.name} valve`, 0, false);
    expect(h.state.valves[i].tuned).toBe(true);
  }
  place(next, HEAT.latch);
  use(next, 'Secure the balanced return line', 45);
  expect(h.state.branch).toBe('balanced');
  expect(next.game.log.flag('heat-crawlway')).toBe(true);
  expect(next.game.fight.phys.cast(tunnel.x, 207, tunnel.z, 1, 0, 0, 18.4)).toBeNull();
  place(next, tunnel);
  next.look.yaw = 0;
  next.hand.move.x = .66;
  until(next, 7.5, () => next.hero.pos.x > -32.7);
  expect(next.hero.grounded).toBe(true);
}, 30000);

it('closes the branch immediately without borrowing the balanced route’s helper', async () => {
  const s = await start('heat'), heat = s.game.chapter!.heat;
  use(s, 'Trace the vibration in the return line');
  place(s, HEAT.close);
  use(s, 'Close the borrowed heat branch', 57);
  expect(heat.finished).toBe(true);
  expect(heat.state.branch).toBe('cut');
  expect(heat.state.valves.some((v) => v.tuned)).toBe(false);
  expect(s.game.log.flag('heat-crawlway')).toBe(true);
  place(s, PRESSURE.yard);
  expect(s.game.chapter!.surge.state.helpers.map((h) => h.who)).toEqual(['worker', 'worker']);
});

it.each([0, 1] as const)('climbs the pressure surge on route %s with the umbrella and physically reaches its relief wheel', async (route) => {
  const s = await start('surge', route, true), x = PRESSURE.routes[route], surge = s.game.chapter!.surge;
  expect(surge.state.phase).toBe('warning');
  expect(surge.state.helpers[0].who).toBe('family');
  expect(surge.state.seconds).toBeGreaterThan(59);
  use(s, 'Open the emergency steam vent', 35);
  expect(surge.state.phase).toBe('active');
  expect(s.hero.place.updraft(s.hero.pos)).toBeGreaterThan(0);
  const persisted = read(write(s.game.kept()));
  if (!persisted || persisted === 'newer') throw Error('lost the live relief vent');
  const next = await walk('Pressure surge resumed', persisted.save), resumed = next.game.chapter!.surge;
  next.tick(12);
  expect(resumed.state.vent).toEqual(x.at);
  expect(resumed.state.draft).toBe(true);
  next.look.yaw = route ? -Math.PI / 2 : 0;
  next.hand.press('jump');
  until(next, 1.65, () => next.hero.st === 'glide');
  next.hand.release('jump');
  until(next, 9, () => next.hero.pos.y > 215 && Math.hypot(next.hero.pos.x - x.landing.x, next.hero.pos.z - x.landing.z) < 1.4);
  next.hand.tap('jump');
  until(next, 1.65, () => next.hero.grounded);

  next.look.yaw = 0;
  until(next, 4, () => {
    const p = next.hero.pos, dx = x.wheel.x - p.x, dz = x.wheel.z - p.z;
    next.hand.move.x = Math.max(-.62, Math.min(.62, dx));
    next.hand.move.y = Math.max(-.62, Math.min(.62, -dz));
    return dist(next.hero.pos, x.wheel) < 1;
  });
  next.hand.move.x = next.hand.move.y = 0;
  use(next, 'Hold the relief wheel open', 80);
  expect(resumed.state.phase).toBe('saved');
  expect(next.game.log.flag('surge-saved')).toBe(true);
}, 30000);

it('removes steam on timeout and puts the crew on the other vent for each retry', async () => {
  const s = await start('surge'), surge = s.game.chapter!.surge;
  use(s, 'Open the emergency steam vent', 35);
  const first = surge.state.helpers[0].at;
  s.game.save.seconds += 56;
  s.tick(2);
  expect(surge.state.phase).toBe('missed');
  expect(surge.state.helpers[0].at).not.toEqual(first);
  expect(s.hero.place.updraft(s.hero.pos)).toBe(0);
  expect(s.game.log.flag('surge-rerouted')).toBe(true);
  s.game.save.seconds += 151;
  s.tick(2);
  expect(surge.state.phase).toBe('warning');
  expect(surge.state.vent).toEqual(PRESSURE.routes[1].at);
});

it.each([0, 1] as const)('takes the real steam ascent through vent %s and records the upper wheel', async (route) => {
  const s = await start('steam', route), { challenges, vents, surge } = s.game.chapter!, x = PRESSURE.routes[route];
  const coins = s.game.progress.save.coins;
  place(s, STEAM_CLIMB.timed);
  expect(s.game.chapter!.challenges.start('vein')).toMatchObject({ timed: STEAM_CLIMB.timed, practice: STEAM_CLIMB.practice });
  use(s, 'Start the steam ascent');
  expect(vents.state.mode).toBe('timed');
  expect(vents.state.jets.every(j => j.on)).toBe(true);
  place(s, x.at);
  s.look.yaw = route ? -Math.PI / 2 : 0;
  s.hand.press('jump');
  until(s, 1.65, () => s.hero.st === 'glide');
  s.hand.release('jump');
  until(s, 10, () => s.hero.pos.y > 215 && Math.hypot(s.hero.pos.x - x.landing.x, s.hero.pos.z - x.landing.z) < 1.4);
  s.hand.tap('jump');
  until(s, 1.65, () => s.hero.grounded);
  expect(vents.state.route).toBe(route);
  expect(surge.state.phase).toBe('idle');
  expect(challenges.best('vein')).toBeNull();

  s.look.yaw = 0;
  until(s, 4, () => {
    const p = s.hero.pos, dx = x.wheel.x - p.x, dz = x.wheel.z - p.z;
    s.hand.move.x = Math.max(-.62, Math.min(.62, dx));
    s.hand.move.y = Math.max(-.62, Math.min(.62, -dz));
    return dist(s.hero.pos, x.wheel) < 1;
  });
  s.hand.move.x = s.hand.move.y = 0;
  use(s, 'Touch the upper pressure wheel', 24);
  expect(vents.state.mode).toBe('idle');
  expect(challenges.best('vein')).toBeGreaterThan(0);
  expect(challenges.cosmetics[0]?.id).toBe('steam-streamer');
  expect(s.game.progress.save.coins).toBe(coins + CHALLENGES.vein.coins);
}, 30000);

it('works as open practice and cannot award a time after the steam clock runs out', async () => {
  const s = await start('steam', 0, false, 130), { vents, challenges } = s.game.chapter!;
  const at = PRESSURE.routes[0].at;
  use(s, 'Open the north steam vent', 36);
  expect(vents.state.mode).toBe('free');
  expect(s.place.updraft(at)).toBeGreaterThan(0);
  use(s, 'Close the steam vent');
  expect(s.place.updraft(at)).toBe(0);
  place(s, STEAM_CLIMB.timed);
  use(s, 'Start the steam ascent');
  s.game.save.seconds += CHALLENGES.vein.limit + 2;
  s.tick(2);
  expect(vents.state.mode).toBe('practice');
  expect(s.place.updraft(at)).toBeGreaterThan(0);
  expect(challenges.best('vein')).toBeNull();
}, 30000);
