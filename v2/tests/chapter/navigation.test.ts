import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CONNECTION_FLAGS, districtAt } from '../../src/chapter/connections';
import type { Site } from '../../src/chapter/directions';
import { CACHES } from '../../src/chapter/finds';
import { OUTLOOKS } from '../../src/chapter/outlooks';
import { RECEIVERS } from '../../src/chapter/receiver';
import { ORDER, type District } from '../../src/ground/atlas';
import { BACKROOMS, local } from '../../src/places/stack/backrooms';
import { testSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function at(s: Play, p: Vec) {
  s.hero.teleport({ ...p, y: p.y + .05 });
  s.game.rescue.placed();
  s.tick(12);
}
function toward(s: Play, p: Vec) {
  const dx = p.x - s.hero.pos.x, dz = p.z - s.hero.pos.z, scale = 1 / Math.max(1, Math.hypot(dx, dz));
  s.look.yaw = 0;
  s.hand.move.x = dx * scale;
  s.hand.move.y = -dz * scale;
}
function approach(s: Play, p: Vec) {
  for (let i = 0; i < 250 && gap(s.hero.pos, p) > .28; i++) { toward(s, p); s.tick(); }
  s.hand.move.x = s.hand.move.y = 0;
  s.tick(6);
  expect(gap(s.hero.pos, p), JSON.stringify(s.hero.pos)).toBeLessThan(.4);
}
function unlock(s: Play) {
  for (const flag of CONNECTION_FLAGS) s.game.log.raise(flag);
  s.tick(2);
}

it('requires a fresh hold after walking to another physical prompt', async () => {
  const s = await walk('clock room');
  unlock(s);
  const room = BACKROOMS.find(r => r.id === 'minute')!;
  at(s, local(room, 0, .85));
  expect(s.game.prompt?.text ?? '').not.toContain('Wind');
  s.hand.press('interact');
  s.tick(60);
  const clock = local(room, 1.32, room.depth - 1.8);
  for (let i = 0; i < 240 && gap(s.hero.pos, clock) > .22; i++) { toward(s, clock); s.tick(); }
  s.hand.move.x = s.hand.move.y = 0;
  s.tick(12);
  expect(s.game.log.flag('room-minute')).toBe(false);
  expect(s.game.prompt?.text).toBe('Wind the small green clock');
  expect(s.game.prompt?.held).toBe(0);
  s.hand.release('interact'); s.tick(1);
  s.hand.press('interact'); s.tick(40);
  expect(s.game.log.flag('room-minute')).toBe(true);
}, 60_000);

it('can follow a plotted target to eight higher and lower stops', async () => {
  const s = await walk('signs and radios');
  unlock(s);
  const d = s.game.directions, start = (i: number) => s.game.chapter!.contracts.boardAt(RECEIVERS[i].district);
  const cases = RECEIVERS.map((r, i) => ({
    from: i === 2 ? s.nav.nearest({ x: -18, y: 248, z: 30 }, 2.5)! : start(i),
    site: { kind: 'radio', name: r.place, district: r.district, at: r.at } satisfies Site,
  }));
  const extra = [OUTLOOKS[0], OUTLOOKS[5]].map((v, i) => ({
    from: start(i ? 5 : 0),
    site: { kind: 'street', name: v.name, district: i ? 'vein' : 'square', at: v.at } satisfies Site,
  }));
  const failures: string[] = [];
  for (const { from, site } of [...cases, ...extra]) {
    at(s, from);
    expect(Math.abs(site.at.y - from.y), site.name).toBeGreaterThan(3);
    const plot = d.preview(site);
    expect(plot.reason, site.name).toBeUndefined();
    d.follow(plot.path!);
    const ticks = Math.ceil((plot.path!.target.left / 2 + 12) * 60), downs = s.game.downs, rescue = s.game.rescue.last;
    for (let i = 0; i < ticks && d.active && s.game.downs === downs; i++) {
      toward(s, d.target()!.go);
      s.tick();
    }
    s.hand.move.x = s.hand.move.y = 0;
    if (d.active || s.game.downs !== downs || s.game.rescue.last !== rescue) failures.push(`${site.name} position ${JSON.stringify(s.hero.pos)}, marker ${JSON.stringify(d.target()?.go)}, route left ${d.target()?.left.toFixed(1)}, fight ${s.game.fight.fighting}`);
    d.follow(null);
  }
  expect(failures).toEqual([]);
}, 60_000);

it('keeps the saved Gauge Yard objective walkable after leaving its route for the Station hall', async () => {
  const { city } = await walk('load the Stack');
  const save = testSave('the-engineer')!;
  save.spot = { at: city.geo.spawn, on: 'dragon-gate-square:way-in' };
  const s = await walk('continue the Engineer', save), { game, nav, hero } = s;
  const objective = game.at('dragon-vein:ma');
  s.tick(18);
  const first = game.target()!;
  expect(first.at).toEqual(objective);
  expect(game.route()?.walk.at(-1)).toEqual(nav.nearest(objective));

  at(s, game.at('through-tower-station:dispatch'));
  s.tick(18);
  const target = game.target()!, route = game.route()!.walk;
  expect(target.at).toEqual(objective);
  expect(target.go).not.toEqual(first.go);
  expect(target.up).toBeLessThan(-60);
  expect(target.left).toBeGreaterThan(gap(hero.pos, objective));
  expect(nav.lineClear(hero.pos, target.go)).toBe(true);
  expect(route[0]).toEqual(hero.pos);
  expect(route.at(-1)).toEqual(nav.nearest(objective));
}, 60_000);

it('puts every district cache and vista within reach of navigable ground', async () => {
  const s = await walk('field discoveries');
  unlock(s);
  const failures: string[] = [];
  const ascents: Record<string, { ring: string; foot: Vec }> = {
    'coach-lamp': { ring: 'coach-roof', foot: { x: 83.5, y: 255, z: 47.5 } },
    'sky-steps': { ring: 'trolley-landing-0', foot: { x: -62, y: 248.89, z: 77 } },
  };
  for (const item of [...CACHES, ...OUTLOOKS]) {
    const district = item.place.toLowerCase() as District;
    expect(ORDER.includes(district), item.place).toBe(true);
    const start = s.game.chapter!.contracts.boardAt(district), landing = s.nav.nearest(item.at, 1.2);
    if (!landing) { failures.push(item.id + ' has no nearby floor'); continue; }
    if (s.nav.joined(start, landing)) at(s, landing);
    else {
      const climb = ascents[item.id];
      expect(climb, item.id).toBeDefined();
      expect(s.nav.joined(start, climb.foot), item.id).toBe(true);
      at(s, climb.foot);
      const a = s.place.anchors.near(s.hero.eye, M.grappleRange).find(a => a.id === climb.ring)!;
      const eye = s.hero.eye, dx = a.x - eye.x, dz = a.z - eye.z;
      s.look.yaw = Math.atan2(-dx, -dz);
      s.look.pitch = Math.atan2(a.y - eye.y, Math.hypot(dx, dz));
      s.hero.facing = s.look.yaw + Math.PI;
      s.tick(2);
      expect(s.hero.hook?.id, item.id).toBe(climb.ring);
      s.hand.tap('grapple'); s.tick();
      expect(s.hero.st, item.id).toBe('zip');
      for (let i = 0; i < 150 && !s.hero.grounded; i++) s.tick();
      for (let i = 0; i < 100 && gap(s.hero.pos, landing) > .44; i++) { toward(s, landing); s.tick(); }
      s.hand.move.x = s.hand.move.y = 0;
    }
    if (!/^(Open ·|Look out ·)/.test(s.game.prompt?.text ?? '')) failures.push(`${item.id} prompt at ${JSON.stringify(s.hero.pos)}: ${s.game.prompt?.text}`);
    s.hand.tap('interact'); s.tick(2);
    if (!s.game.log.flag(item.id)) failures.push(item.id + ' stayed uncollected');
  }
  expect(failures).toEqual([]);
}, 60_000);

it('walks into the five hidden rooms and solves their fixtures by interacting', async () => {
  const s = await walk('secret thresholds');
  unlock(s);
  const paid = { coins: s.game.progress.save.coins, parts: s.game.save.gear.parts };
  for (const room of BACKROOMS) {
    at(s, local(room, 0, -.75));
    approach(s, local(room, 0, 1.45));
    expect(s.game.log.flag('heard-' + room.id), room.id).toBe(true);
    const use = (x: number, z: number, words: string) => {
      approach(s, local(room, x, z));
      s.tick(35);
      expect(s.game.prompt?.text, room.id).toBe(words);
      const hold = s.game.prompt!.hold;
      if (hold) {
        s.hand.press('interact'); s.tick(Math.ceil(hold / M.tick) + 2);
        s.hand.release('interact');
      } else { s.hand.tap('interact'); s.tick(); }
    };
    switch (room.id) {
      case 'minute': use(1.32, room.depth - 1.7, 'Wind the small green clock'); break;
      case 'print':
        use(1.35, 1.42, 'Switch on the darkroom light');
        use(-1, room.depth - 1.69, 'Hold the print under the developer');
        break;
      case 'wish': use(-1.11, room.depth * .56, 'Light a lantern for Shan'); break;
      case 'stars': use(-.07, 1.22, 'Draw the blackout curtain'); break;
      case 'mint':
        use(-1.07, 1.87, 'Draw warm water from the main');
        use(1.07, room.depth - 1.14, 'Open the garden drip line');
        break;
    }
    expect(s.game.log.flag('room-' + room.id), room.id).toBe(true);
  }
  expect(s.game.progress.save.coins - paid.coins).toBe(55);
  expect(s.game.save.gear.parts - paid.parts).toBe(10);
}, 60_000);

it('gives Seven’s active story prompt priority over her trade at the tea hatch', async () => {
  await walk('load the Square');
  const s = await walk('talk before trade', testSave('price-on-your-arm')!);
  const seven = s.game.folk.of('seven');
  at(s, s.nav.nearest(seven.pos, 1.15)!);
  const before = s.game.log.step('price-on-your-arm');
  expect(s.game.prompt?.text).toBe('Show Seven the case');
  s.hand.tap('interact'); s.tick(3);
  expect(s.game.log.step('price-on-your-arm')).not.toBe(before);
  expect(s.game.shop).toBeNull();
}, 60_000);

it('can reach the Square workshop and use the unlocked street exit on foot', async () => {
  const s = await walk('Square services');
  const shop = s.game.at('dragon-gate-square:square-shop');
  at(s, shop);
  expect(s.game.prompt?.text).toBe('Browse the workshop');
  s.game.earn(50);
  s.hand.tap('interact'); s.tick(4);
  expect(s.game.shop?.name).toBe('Square workshop');
  expect(s.game.buy('edge')).toBe(true);
  s.game.leave();
  const door = s.game.connections!.closed.find(d => d.from === 'square' && d.to === 'station' && d.id !== 'square:platform')!;
  const ends = [-1.55, 1.55].map(offset => ({ ...door.at, [door.axis]: door.at[door.axis] + offset }));
  const from = ends.find(e => districtAt(e) === 'square')!, to = ends.find(e => e !== from)!;
  s.look.yaw = Math.atan2(from.x - door.at.x, from.z - door.at.z);
  at(s, from);
  s.tick(36);
  expect(s.game.prompt?.text).toBe(door.destination + ' · Closed');
  s.game.log.raise('bounty');
  s.tick(4);
  approach(s, to);
  expect(districtAt(s.hero.pos)).toBe('station');
  expect(s.game.riding).toBe(false);
}, 60_000);
