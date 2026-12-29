// A loaded Last Roof, including the city kit on the storey underneath and both outside landings.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { card } from '../../src/districts/engine-watch/card';
import { candles } from '../../src/districts/engine-watch/look';
import { people } from '../../src/districts/engine-watch/people';
import { shapes } from '../../src/districts/engine-watch/shapes';
import { at, LOWER, ROOF, stops } from '../../src/districts/engine-watch/site';
import { ground } from '../../src/districts/last-roof/shapes';
import { KitPad } from '../../src/kit/pad';
import { Power } from '../../src/look/light/power';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Crowd, type World } from '../../src/town/crowd';
import { bakeColumn } from '../../src/ways/bake';
import { TileNav } from '../../src/ways/nav';
import { bodiesOf } from '../../src/zone/city/bodies';
import { EVERY, spread } from '../../src/zone/city/district';
import { roofSolids, standing, type RoofRow } from '../../src/zone/city/roofs';
import { streetsOf } from '../../src/zone/city/streets';
import { undress } from '../../src/zone/city/undress';
import { planOf } from '../../src/zone/people';

const city = process.env.CITY ?? `.vite/films/${now.file.split('/').pop()}`;
const here = (p: Vec) => [p.x, p.y, p.z].map(v => v.toFixed(2)).join(', ');

it('replaces the upper hut, shade and aerial without losing the fittings on the floor below', () => {
  const below: RoofRow[] = [[5, -210.9, 480, -128.1, 270, 622], [0, -203.9, 480, -127, 180, 974]];
  const upper: RoofRow[] = [[0, -195.5, 490, -127.8, 90, 233], [5, -204, 490, -125.6, 180, 347], [14, -213.8, 490, -128.3, 0, 293]];
  expect(standing([...upper, ...below], [card])).toEqual(below);
});

it('the bench, tea stop and foot of the stair have matches during the power cut', () => {
  const p = new Power(null, []), circuit = streetsOf(card, 1);
  const run = (n: number) => { for (let i = 0; i < n; i++) p.tick(.05); };
  p.joins(circuit);
  expect(card.fails).toBe(true);
  expect(shapes({ phone: true }).lamps.length).toBeGreaterThanOrEqual(9);
  expect(candles.map(([, y]) => Math.floor(y))).toEqual([ROOF, ROOF, LOWER]);
  expect(p.candles(card.id)).toBe(0);
  p.turn(card.id, false, 5);
  run(106);
  expect(p.of(card.id)).toBe(0);
  expect(p.candles(card.id)).toBe(0);
  run(48);
  expect(p.candles(card.id)).toBe(1);
  p.turn(card.id, true, 2);
  run(65);
  expect(p.of(card.id)).toBe(1);
  expect(p.candles(card.id)).toBe(0);
  p.leaves(card.id);
});

it.each([false, true])('all shift positions and approaches clear the fixtures, phone %s', phone => {
  const { ground, look } = shapes({ phone });
  const clear = (p: Vec) => {
    const hit = ground.solids.find(b => Math.abs(b.x - p.x) < b.hx + .32 && Math.abs(b.z - p.z) < b.hz + .32
      && b.y + b.hy > p.y + .16 && b.y - b.hy < p.y + 1.87);
    if (hit) throw new Error(JSON.stringify({ at: p, hit }));
  };
  for (const p of Object.values(stops)) clear(p);
  for (const p of people.stands) clear(p.at);
  for (const r of people.rounds) for (let k = 1; k < r.along.length; k++) {
    const a = r.along[k - 1], b = r.along[k];
    for (let n = 0; n <= 50; n++) clear({
      x: a.x + (b.x - a.x) * n / 50, y: a.y + (b.y - a.y) * n / 50, z: a.z + (b.z - a.z) * n / 50,
    });
  }
  expect(look.shapes[card.id].triangles).toBeGreaterThan(0);
  for (let hour = 0; hour < 24; hour += .25) {
    const who = [...people.stands, ...people.rounds].filter(p => {
      const [a, b] = p.hours!;
      return a < b ? hour >= a && hour < b : hour >= a || hour < b;
    }).map(p => p.is);
    expect(new Set(who).size).toBe(who.length);
    expect(who.length).toBeGreaterThan(0);
  }
});

describe.skipIf(!existsSync(city))('the service roof in the packed city', () => {
  let place: Place;
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(city)).toString()) as Packed;
    undress(file, EVERY);
    const geo = builtCity(file, places).geo;
    const rows = JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[];
    const solids = [...(geo.solids as Solid[]), ...ground(), ...shapes({ phone: false }).ground.solids,
      ...await bodiesOf('last-roof'), ...roofSolids(rows.filter(([, x, y, z]) => x < -166 && y > 459 && z < -105), file.palette, EVERY)]
      .filter(s => {
        const v = spread(s);
        return v.y + v.hy > 476 && Math.abs(v.x + 200) < 26 + v.hx && Math.abs(v.z + 129) < 16 + v.hz;
      });
    place = new Place(await Physics.create(), { ...geo, solids, spawn: stops.sunrise });
    place.phys.step();
    place.phys.refreshQueries();
  }, 60_000);
  afterAll(() => place?.phys.world.free());

  it('the floors felt under the landing and drums lead to the room and down the outside stair', () => {
    const nav = new TileNav();
    for (const i of [0, 1]) for (const k of [1, 2])
      for (const [id, tile] of bakeColumn(place.phys, i, k, 7, 7)) nav.put(id, tile);
    for (const [name, p] of Object.entries(stops)) {
      expect(nav.path(stops.join, p), 'to ' + name).not.toBeNull();
      expect(nav.path(p, stops.join), 'from ' + name).not.toBeNull();
    }
  });

  const plates = (p: Vec) => [-.66, 0, .66].map(dx => ({ ...p, x: p.x + dx }));
  const crossing = [at(-186.5, -134.5), stops.join, ...plates(stops.east), stops.sunrise, stops.latch, stops.mat,
    stops.vent, stops.bench, stops.mat, stops.tea, stops.sunset, at(-212.8, -126.76), stops.top,
    ...plates(stops.west), stops.top, stops.foot, stops.clasp];
  it.each([false, true])('through both jambs, the two drums and the 59 steps, uphill %s', up => {
    const [start, ...path] = up ? [...crossing].reverse() : crossing;
    const pad = new KitPad(), look = { yaw: Math.PI, pitch: 0 };
    const hero = new Climber(place, { ...start }, 0);
    hero.roams = true;
    const step = () => { pad.now += M.tick; hero.tick(pad, look); place.phys.step(); };
    try {
      for (let i = 0; i < 30; i++) step();
      expect(hero.grounded).toBe(true);
      for (const p of path) {
        for (let i = 0; i < 600 && pad.to(hero.pos, p.x, p.z, look, .78) > .17; i++) step();
        pad.world(0, 0, look);
        for (let i = 0; i < 18; i++) step();
        const where = here(hero.pos) + ' going to ' + here(p);
        expect(Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z), where).toBeLessThan(.43);
        expect(Math.abs(hero.pos.y - p.y), where).toBeLessThan(.2);
        expect(hero.grounded, where).toBe(true);
      }
      expect(hero.jumps).toBe(0);
    } finally { place.phys.removeBody(hero.cap.body); }
  });

  it('looks over the stove through the open shutter to the highest stair light', () => {
    const x = -196.3, y = 491.6, z = -129.2;
    const dx = -210.4 - x, dy = 491.64 - y, dz = -131.19 - z, length = Math.hypot(dx, dy, dz);
    expect(place.phys.cast(x, y, z, dx / length, dy / length, dz / length, length)).toBeNull();
  });

  it.each(['kwai-first', 'tin-on'])('walks the actual round of %s with the town crowd', id => {
    const { plan } = planOf(people, card.id);
    const resident = plan.residents.find(r => r.id === card.id + '/' + id)!;
    const crowd = new Crowd();
    crowd.add({ ...plan, residents: [resident] });
    const w: World = {
      hero: at(-200, -120), vel: { x: 0, y: 0, z: 0 }, rain: 0, danger: [], keep: [], ready: () => true,
      feel(p, x, z) {
        const hit = place.phys.cast(x, p.y + .5, z, 0, -1, 0, 1);
        return hit ? p.y + .5 - hit.t : null;
      },
    };
    let far = -Infinity, close = Infinity, lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 125 * 30; i++) {
      crowd.tick(1 / 30, w);
      for (const { pos } of crowd.awake) {
        far = Math.max(pos.x, far); close = Math.min(pos.x, close);
        lo = Math.min(pos.y, lo); hi = Math.max(pos.y, hi);
      }
    }
    expect(close).toBeLessThan(-212.1);
    expect(far).toBeGreaterThan(id === 'tin-on' ? -196 : -186);
    expect(lo).toBeCloseTo(id === 'tin-on' ? ROOF : LOWER, 0);
    expect(hi).toBeCloseTo(ROOF, 0);
  });
});
