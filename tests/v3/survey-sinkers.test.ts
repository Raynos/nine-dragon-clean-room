import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Scene } from 'three/webgpu';
import { describe, expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { DOORS, Lights, MOST } from '../../src/districts/black-streets/lamps';
import { shapes } from '../../src/districts/black-streets/shapes';
import { SumpView } from '../../src/districts/black-streets/sinker-view';
import { households, returnWall, sinkerRow } from '../../src/districts/black-streets/sinkers';
import { SUMP, bay, groove, onSill, reading, stations, sumpLamps } from '../../src/districts/black-streets/sump';
import { Shape } from '../../src/look/parts/shape';
import type { Mark, Task } from '../../src/mmo/state';
import { M } from '../../src/metrics';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import type { Offer, Zone } from '../../src/zone/open';
import { handle } from '../../src/zone/open/sinkers';
import { streetLife } from '../../src/zone/street-life';
import { film, loadCity } from '../../tools/v3/edges-city';
import { Bot } from '../bot';
import { step } from './survey-walk';
import { SaveShelf } from './saves/shelf';

function sill(y: number, out: number): Vec {
  const [x, , z] = onSill(y, 0, out);
  return { x, y, z };
}
function routes(): TileNav {
  const file = process.env.WAYS_FILE ?? 'src/zone/city/ways/' + now.city + '.ways';
  const graph = new Ways(new Uint8Array(gunzipSync(readFileSync(file))).buffer), nav = new TileNav();
  for (const id of graph.ids) {
    const tile = graph.tile(id);
    if (tile) nav.put(id, tile);
  }
  return nav;
}

test('the first street serves both ends of every landing including the crown', () => {
  const nav = routes();
  const nearest = (p: Vec) => {
    const q = nav.nearest(p, .5)!;
    expect(q, JSON.stringify(p)).toBeTruthy();
    expect(Math.abs(q.y - p.y)).toBeLessThan(.075);
    return q;
  };
  const first = nearest(sill(18, 4.1));
  const thereAndBack = (a: Vec, b: Vec, limit: number) => {
    for (const [from, to] of [[a, b], [b, a]] as const) {
      const route = nav.path(from, to, 40000, true);
      expect(route, JSON.stringify({ from, to })).toBeTruthy();
      expect(route!.length).toBeLessThanOrEqual(limit);
    }
  };
  for (const y of bay.rows) {
    const landing = nearest(sill(y, 4.1)), front = nearest(sill(y, 1.12));
    thereAndBack(landing, front, 2);
    thereAndBack(first, landing, 85);
  }
  thereAndBack(nearest(stations[0]!), nearest(stations[1]!), 40);
}, 30000);

test('twelve distinct household traces, two real hand stations and two low oil sources leave all watch slots alone', () => {
  expect(households.flat()).toHaveLength(12);
  expect(new Set(households.flat().map(home => home[3])).size).toBe(12);
  expect(bay.width).toBeCloseTo(4.4753, 4);
  expect(bay.turn).toBeCloseTo(-115.6923, 4);
  expect(bay.rows).toEqual([12.7, 18, 26, 32, 39, 45, 51]);
  const lights = new Lights(), before = lights.lamps.slice(), lamps = sumpLamps();
  lights.lamps.push(...lamps);
  expect(before).toHaveLength(MOST + DOORS);
  expect(lights.lamps).toHaveLength(MOST + DOORS + 2);
  expect(lights.lanterns).toHaveLength(MOST);
  for (const [k, light] of lamps.entries()) {
    const y = k ? 32 : 18;
    expect(light).toMatchObject({ at: onSill(y + .41, 0, .32), inside: true, reach: 5.3, kind: 'lamp' });
    expect(light.spare).toBeUndefined();
  }
  lights.light(1, true, false, 1);
  lights.light(DOORS, true, true, 1);
  lights.draw(.5);
  const levels = new Set<number>();
  lights.carries({ carry() {}, putDown() {}, level(i) { levels.add(i); } });
  expect(levels.has(MOST)).toBe(true);
  expect(levels.has(MOST + DOORS - 1)).toBe(true);
  expect(levels.has(MOST + DOORS)).toBe(false);
  expect(lights.lamps.slice(MOST + DOORS)).toEqual(sumpLamps());
  lights.dispose();
});

test.runIf(existsSync(film))('walk the four half-flights to the upper gauge and bring the same hero home', async () => {
  const nav = routes(), [start, end] = [stations[0]!, stations[1]!];
  const { place } = await (await loadCity())({ x: -69, y: 25, z: 168 }, 21);
  const bot = new Bot(place, { ...start }, bay.turn * Math.PI / 180);
  try {
    bot.run(.32);
    for (const to of [end, start]) {
      const path = nav.path(bot.hero.pos, to, 40000, true)!;
      expect(path).toBeTruthy();
      // nav samples a tread at its centre. Keep walking over each rise
      // and stop only on the level landing, as the live controls do.
      for (const p of path) {
        for (let k = 0; k < 3 / M.tick; k++) {
          const pos = bot.hero.pos, x = p.x - pos.x, z = p.z - pos.z, d = Math.hypot(x, z);
          if (d < .24) break;
          const gain = Math.min(.6 / d, 1.3);
          bot.stick(x * gain, z * gain);
          bot.tick();
        }
        const q = bot.hero.pos;
        if (Math.hypot(p.x - q.x, p.z - q.z) >= .24 || Math.abs(q.y - p.y) > .52)
          throw Error('Missed stair ' + JSON.stringify({ p, q }));
      }
      step(bot, to);
      const h = bot.hero.pos;
      expect(Math.hypot(h.x - to.x, h.z - to.z)).toBeLessThan(.22);
      expect(Math.abs(h.y - to.y)).toBeLessThan(.188);
      expect(bot.hero.grounded).toBe(true);
    }
  } finally { bot.remove(); place.phys.world.free(); }
}, 45000);
test.each([false, true])('every sill fits headroom and preserves the landing, phone %s', phone => {
  let cost = 0;
  for (const [j, y] of bay.rows.entries()) {
    const high = (bay.rows[j + 1] ?? 53.6) - .6 - y;
    const s = new Shape();
    sinkerRow(s, j, bay.width, high, phone);
    cost += s.triangles;
    const g = s.build();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(Math.max(Math.abs(min.x), max.x)).toBeLessThanOrEqual(bay.width / 2 + 1e-4);
    expect(min.y).toBeGreaterThanOrEqual(-.0001);
    expect(max.y).toBeLessThanOrEqual(high + .0001);
    expect(max.z).toBeLessThan(1);
    const v = g.getAttribute('position');
    let front = 0;
    for (let i = 0; i < v.count; i++) if (v.getY(i) < 2.22) front = Math.max(front, v.getZ(i));
    expect(front).toBeLessThan(.53);
    g.dispose();
  }
  const piers = new Shape();
  for (const e of [-1, 1]) returnWall(piers, e, phone);
  cost += piers.triangles;
  const built = shapes({ phone });
  const total = Object.values(built.look.shapes).reduce((n, s) => n + s.triangles, 0);
  if (process.env.SAYS) console.log({ phone, total, cost, piers: piers.triangles });
  expect(cost).toBeLessThan(phone ? 7300 : 9000);
  expect(total).toBeLessThan(900000);
});

function job(shelf: SaveShelf, makes?: () => Promise<void>) {
  const visit = shelf.visit(), life = streetLife(visit), scene = new Scene();
  const hero = { pos: { ...stations[0]! }, grounded: true };
  let offers: readonly Offer[] = [], tasks: readonly Task[] = [], marks: readonly Mark[] = [];
  const notices: unknown[] = [];
  let time = 0;
  const o = {
    visit, game: { hero, scene, sound() {}, view: { makes } }, calm: true, clock: { get now() { return time; } },
    near: (p: Vec, r: number) => Math.hypot(hero.pos.x - p.x, hero.pos.y - p.y, hero.pos.z - p.z) <= r,
    mmo: { note(n: unknown) { notices.push(n); } },
    offers: (q: Offer[]) => offers = q, marks: (q: Mark[]) => marks = q, tasks: (q: Task[]) => tasks = q,
    soon() {},
  };
  const z = o as unknown as Zone;
  const h = handle(z), view = new SumpView(z);
  return { visit, scene, view, hero, o, life, notices, h,
    now(t: number) { time = t; h.show(); view.draw(); },
    at(k: number) { hero.pos = { ...stations[k]! }; h.show(); },
    get offer() { return offers[0]; }, get task() { return tasks[0]; }, get mark() { return marks[0]; },
    close() { h.end(); view.stop(); expect(scene.children).toHaveLength(0); },
  };
}
describe('sump work beside the leaning arch', () => {
  test.each([1, 2, 3])('lock mark %i, leave, retry, return and drain exactly once', mark => {
    const shelf = new SaveShelf('after-mission-6');
    const first = job(shelf), paid = first.visit.earner.person.coins, dt = 1.95;
    const t = (mark - .75) * dt, up = t + dt * 3.25;
    first.now(t);
    expect(first.offer?.word).toContain('at ' + mark);
    expect(first.task).toBeUndefined();
    first.hero.grounded = false;
    first.offer!.press();
    expect(first.life.read(SUMP)).toBeUndefined();
    first.hero.grounded = true;
    first.o.calm = false;
    first.now(t);
    expect(first.offer).toBeUndefined();
    first.o.calm = true;
    first.now(t);
    const ticket = first.offer!;
    ticket.press();
    ticket.press();
    expect(first.mark?.at).toEqual(stations[1]);
    expect(first.life.read(SUMP)).toMatchObject({ step: 'pin', progress: mark });
    first.now(t + dt);
    expect(first.view.weights[0]!.position.y).toBeCloseTo(18 + groove(mark - 1));
    expect(first.visit.keep()).toBe('kept');
    first.close();

    const second = job(shelf);
    second.at(1);
    second.now(up + dt);
    const wrong = second.offer!;
    wrong.press();
    expect(second.life.read(SUMP)?.step).toBe('pin');
    second.now(up + 1.27);
    expect(second.offer?.word).toContain('Wait');
    second.offer!.press();
    expect(second.life.read(SUMP)?.step).toBe('pin');
    second.now(up);
    wrong.press();
    expect(second.life.read(SUMP)?.step).toBe('pin');
    second.offer!.press();
    expect(second.mark?.at).toEqual(stations[0]);
    expect(second.life.read(SUMP)).toMatchObject({ step: 'drain', progress: mark });
    expect(second.visit.keep()).toBe('kept');
    second.close();

    const third = job(shelf);
    third.now(t + dt);
    third.offer!.press();
    expect(third.life.read(SUMP)?.result).toBeUndefined();
    third.now(t);
    const finish = third.offer!;
    finish.press(); finish.press();
    third.now(t + dt);
    expect(third.view.dry.visible).toBe(true);
    expect(third.task).toBeUndefined();
    expect(third.offer).toBeUndefined();
    expect(third.mark).toBeUndefined();
    expect(third.life.read(SUMP)).toMatchObject({ result: 'won', choice: 'notch-' + mark, paid: [] });
    expect(third.visit.keep()).toBe('kept');
    third.close();

    const back = job(shelf);
    back.now(t);
    expect(back.offer).toBeUndefined();
    expect(back.view.dry.visible).toBe(true);
    expect(back.view.weights[1]!.position.y).toBeCloseTo(32 + groove(mark - 1));
    expect(back.visit.earner.person.coins).toBe(paid);
    expect(back.visit.quests.chose('m6', 'cart')).toBe('cut');
    back.close();
  });
  test('a late stage cannot reattach a departed gauge', async () => {
    let go!: () => void;
    const pending = new Promise<void>(resolve => { go = resolve; });
    const a = job(new SaveShelf(), () => pending);
    const p = a.view.ready();
    a.close();
    go(); await p;
    expect(a.scene.children).toHaveLength(0);
  });
  test('the rising and falling weights stop on each drawn notch', () => {
    for (const up of [false, true]) {
      const seen = new Set<number>();
      for (let k = 0; k < 780; k++) {
        const q = reading(k / 100, up);
        if (q.catch && q.level !== q.catch - 1) throw Error(JSON.stringify(q));
        seen.add(q.catch);
      }
      expect([...seen].sort()).toEqual([0, 1, 2, 3]);
    }
  });
});
