import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place } from '../../src/core/place';
import { bridges, card, makers, pastry, rooms, wings, work } from '../../src/districts/moon-yard/site';
import { shapes } from '../../src/districts/moon-yard/shapes';
import { zone } from '../../src/districts/moon-yard/zone';
import { shapes as road } from '../../src/districts/station-road-end/shapes';
import { MOONS } from '../../src/districts/station-road-end/where';
import type { Packed } from '../../src/page/city-file';
import { columns, standing } from '../../src/zone/city/bake';
import { whose } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import type { Address } from '../../src/zone/rooms/street/actions';
import { on } from '../../src/zone/rooms/street/courts';
import { gallery } from '../../src/zone/rooms/street/gallery';
import { Bot } from '../bot';
import { railway, streets } from './survey-doors';
import { step } from './survey-walk';

test('Station Road has forty working addresses, including ten two-ended passages', async () => {
  const all = [...rooms, ...(await streets(railway)).flatMap(g => g.rooms)];
  expect(new Set(all.map(q => q.id)).size).toBe(40);
  const counts: Record<string, number> = {};
  for (const q of all) {
    counts[q.purpose] = (counts[q.purpose] ?? 0) + 1;
    expect(!!q.rear).toBe(q.purpose === 'route');
  }
  expect(counts).toEqual({ route: 10, trade: 8, home: 9, secret: 6, fight: 7 });
  const a = shapes({ phone: false }), b = shapes({ phone: true });
  expect(b.ground).toEqual(a.ground);
  expect(b.lamps).toEqual(a.lamps);
  expect(a.look.shapes[card.id]!.triangles).toBeLessThan(60000);
  expect(b.look.shapes[card.id]!.triangles).toBeLessThan(45000);
  expect(zone.inside).toHaveLength(9);
  for (const w of work) {
    for (const p of [w.door, w.at, ...(w.back ? [w.back] : [])]) expect(whose(p, null)?.id, w.id).toBe(card.id);
    const use: Address | undefined = zone.inside!.find(q => q.id === w.id);
    if (w.purpose === 'secret') {
      expect(use?.card?.does[0].coins).toBe(1);
      expect(use?.delivered?.key).toBe(card.id + '/' + w.id + '.' + use?.card?.does[0].id);
    }
    if (use) expect(whose(use.at, null)?.id, w.id).toBe(card.id);
  }
  for (const { arrival, road, target } of bridges) {
    expect(whose(arrival, null)?.id).toBe(card.id);
    expect(whose(road, null)?.id).toBe(target ?? card.id);
    if (target) for (const z of MOONS) expect(Math.abs(road.z - z)).toBeGreaterThan(1.5);
  }
  expect(whose(pastry.approach, null)?.id).toBe(card.id);
  expect(whose({ x: 192.5, y: 250.2, z: 151.48 }, null)?.id).not.toBe(card.id);
});

test.each([true, false])('both sides of the paper-moon bench meet the tray, phone %s', phone => {
  const { centre: c, approach: p } = pastry;
  const { ground } = shapes({ phone });
  const tray = ground.solids.filter(b => Math.hypot(b.x - c.x, b.z - c.z, b.y - c.y - .44) < .008);
  expect(tray).toHaveLength(1);
  const [body] = tray;
  expect(body.tone).toBe('wall');
  expect(body.hx * 2).toBeCloseTo(.54);
  expect(body.hz * 2).toBeCloseTo(1.85);
  expect(body.y + body.hy).toBeCloseTo(257.84);
  expect(p.z - c.z - body.hx).toBeGreaterThan(.65);
});

const film = process.env.CITY ?? '.vite/films/' + now.file.split('/').pop()!;
test.runIf(existsSync(film))('walk both road landings, the service crossings, the bakehouse and every return', async () => {
  const city = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  const physics = await standing(city, columns(card.walk!)), place = new Place(physics), failures: string[] = [];
  try {
    physics.addStatic(await edgesOf(now.city));
    for (const make of [road, shapes]) {
      const { ground, at } = make({ phone: true });
      physics.addStatic(ground.solids.filter(b => b.edge).map(b => at ?
        { ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z } : b));
    }
    physics.refreshQueries();
    const walk = (name: string, path: Vec[], use?: Vec) => {
      const a = new Bot(place, { ...path[0]! });
      try {
        a.run(.24);
        if (!a.hero.grounded || Math.abs(a.hero.pos.y - path[0]!.y) > .28) throw Error('No approach');
        step(a, path[1]!);
        if (use) { step(a, use, .595); step(a, path[1]!); }
        for (const p of [...path.slice(2), ...path.slice(0, -1).reverse()]) step(a, p);
      } catch (e) { failures.push(name + ' ' + String(e)); }
      finally { a.remove(); }
    };
    for (const w of work) walk(w.id, [w.door, w.at, ...(w.back ? [w.back] : [])],
      zone.inside!.find(q => q.id === w.id)?.at);
    const foot = ({ from, turn, span }: typeof bridges[number]) =>
      on({ ...from, turn }, (span.ends[0]!.x + span.ends[1]!.x) / 2, .05, span.start + span.run + .41);
    for (const b of bridges) walk('bridge ' + b.road.z, [b.road, ...b.span.steps ? [foot(b)] : [], b.arrival]);
    let last: Vec[] = [];
    for (const w of wings) {
      const { flights } = gallery(w);
      for (let i = 0; i < flights.length; i += 2) {
        const a = flights[i]!, b = flights[i + 1]!, sign = Math.sign(a.high[2] - a.low[2]);
        const p = ([x, y, z]: readonly number[], by: number) => on(w, x!, y! + .05, z! + sign * by);
        last = [p(a.low, -.91), p(a.high, .84), p(b.low, .84), p(b.high, -.91)];
        walk(w.wing + ' stair ' + i, last);
      }
    }
    const entrance = bridges[1]!, passage = work[3]!, crossing = bridges[3]!;
    walk('from the long road to the cake mould', [entrance.road, foot(entrance), entrance.arrival,
      passage.door, passage.at, passage.back!, crossing.road, crossing.arrival, ...last,
      on(makers, -11.76, 6.85, -7.4), pastry.approach]);
    expect(failures).toEqual([]);
  } finally { physics.world.free(); }
}, 90000);
