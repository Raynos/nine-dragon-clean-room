import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { fallen, ground } from '../../src/districts/red-door/fallen';
import { Mmo } from '../../src/mmo/state';
import { BESIDE } from '../../src/one/m8/where';
import { Wide, WIDE } from '../../src/ways/wide';
import part from '../../src/zone/open/road';
import { Bot } from '../bot';
import { all, nav, ways } from '../zone/follows';

const debris = { x: 174.346146203973, y: 193.48291885272522, z: 58.715072582022835 };
const flat = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);

async function route(pos: Vec, goal: Vec, mode: 'walk' | 'follow' | 'deck' | 'wall' | 'ledge' | 'goal') {
  const phys = await Physics.create();
  phys.addStatic([{ x: debris.x, y: 191.5, z: debris.z, hx: 60, hy: .5, hz: 60 }]);
  if (mode === 'deck' || mode === 'ledge') {
    const r = mode === 'ledge' ? .6 : 3;
    phys.addStatic([{ x: pos.x, y: pos.y - .1, z: pos.z, hx: r, hy: .1, hz: r }]);
  } else phys.addStatic(fallen().solids, ground());
  if (mode === 'wall') phys.addStatic([{ x: pos.x, y: pos.y, z: pos.z + 1.4, hx: 2, hy: 2, hz: .1 }]);
  phys.step();
  for (const id of ways.ids) all.gates(id, ways.gates(id));
  for (const id of nav.loaded) nav.drop(id);
  const place = () => new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: pos });
  const live = mode === 'follow' ? new Bot(place(), pos) : null;
  const hero = live?.hero ?? { pos: { ...pos }, grounded: true }, mmo = new Mmo();
  mmo.log('test', [{ id: 'm8', name: 'The Burying', kind: 'main', state: 'running', lines: [], at: goal }]);
  const round = new Wide(nav, ways, WIDE.reach);
  while (!round.tick(hero.pos)) { /* initial neighbourhood */ }
  const done = (id: string) => /^m[1-7]$/.test(id);
  const run = (await part.begin({ game: { hero }, mmo, fight: { phys, nav: { far: nav, trips: all.trips } }, visit: { quests: { done } } } as never))!;
  const turns: { frame: number; at: Vec }[] = [];
  for (let i = 0; i < 8 * 60; i++) {
    round.tick(hero.pos);
    run.tick!(1 / 60);
    const at = mmo.roads[0]?.at;
    if (at && (!turns.length || flat(at, turns.at(-1)!.at) > .01)) turns.push({ frame: i, at: { ...at } });
    if (live) {
      const d = at && flat(at, hero.pos);
      if (at && d && d > .35) live.stick((at.x - hero.pos.x) / d, (at.z - hero.pos.z) / d);
      else live.stick(0, 0);
      live.tick();
      if (flat(hero.pos, pos) > 5) break;
    }
  }
  if (live) {
    expect(flat(hero.pos, pos), JSON.stringify({ at: hero.pos, turns: turns.slice(-5) })).toBeGreaterThan(5);
    live.remove();
  }
  if (mode === 'walk') {
    const bot = new Bot(place(), pos), out = turns.at(-1)!.at;
    const walk = (to: Vec) => bot.run(2, () => {
      const p = bot.hero.pos, d = flat(p, to);
      if (d < .35 && Math.abs(p.y - to.y) < .35) return true;
      bot.stick((to.x - p.x) / d, (to.z - p.z) / d);
      return false;
    });
    expect(walk(out), 'down to the paving').toBe(true);
    expect(walk(pos), 'back up the same path').toBe(true);
    bot.remove();
  }
  phys.world.free();
  return turns;
}

test('Hats gives a horizontal direction from the top of the Red Door rubble', async () => {
  const turns = await route(debris, BESIDE.at, 'walk');
  expect(turns.length).toBeGreaterThan(0);
  expect(flat(debris, turns.at(-1)!.at)).toBeGreaterThan(1);
  expect(turns.at(-1)!.at.y).toBeCloseTo(192, 0);
}, 60000);

test('walking by each successive arrow leaves the heap without extra controls', async () => {
  await route(debris, BESIDE.at, 'follow');
});

test.each(['ledge', 'wall', 'deck'] as const)('no projected way off a %s to the lower floor', async mode => {
  const turns = await route(debris, BESIDE.at, mode);
  expect(flat(debris, turns.at(-1)!.at), JSON.stringify(turns)).toBeLessThan(.4);
});

test('an explicit place underfoot keeps its own height and position', async () => {
  const goal = { x: 174.5, y: 192.01, z: 59, sees: true };
  const turns = await route(debris, goal, 'goal');
  expect(turns.at(-1)?.at).toMatchObject(goal);
});
