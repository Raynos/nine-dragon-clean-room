// Follow the actual public stair, through the fittings on the turns. A nav
// match alone cannot tell whether a shoulder will catch the pipe at 440 m.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Game } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { cellMid } from '../../src/core/space';
import { card } from '../../src/districts/engine-row/card';
import chart from '../../src/districts/engine-row/chart.json';
import { bolted } from '../../src/districts/engine-row/edge';
import { moving } from '../../src/districts/engine-row/moving';
import { shapes as row } from '../../src/districts/engine-row/shapes';
import { shapes as street } from '../../src/districts/engine-row-last/shapes';
import { shapes as watch } from '../../src/districts/engine-watch/shapes';
import { stops as roof } from '../../src/districts/engine-watch/site';
import { ground as tower } from '../../src/districts/last-roof/shapes';
import { FLOORS } from '../../src/districts/last-roof/where';
import { shapes as stair } from '../../src/districts/last-stair/shapes';
import { ground as cable } from '../../src/districts/sky-cable/shapes';
import { ground as shop } from '../../src/districts/wheel-makers/shapes';
import { KitPad } from '../../src/kit/pad';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf } from '../../src/zone/city/bodies';
import { EVERY, spread } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { besideOf, postAt } from '../../src/zone/city/stop-post';
import { undress } from '../../src/zone/city/undress';
import { foot, stops } from '../../src/zone/neighbourhood/engine-row/places';

const city = process.env.CITY ?? `.vite/films/${now.file.split('/').pop()}`;
const near = ({ x, y, z, hx, hy, hz }: { x: number; y: number; z: number; hx: number; hy: number; hz: number }) =>
  x - hx < -178 && x + hx > -242 && y + hy > 395 && z - hz < -86 && z + hz > -170;
const label = (p: Vec) => [p.x, p.y, p.z].map(n => n.toFixed(2)).join(', ');

describe.skipIf(!existsSync(city))('Engine Row shifts on foot in the packed city', () => {
  let place: Place;
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(city)).toString()) as Packed;
    undress(file, EVERY);
    const geo = builtCity(file, places).geo;
    const rows = JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[];
    const solids = (geo.solids as Solid[]).filter(s => near(spread(s)));
    solids.push(...roofSolids(rows.filter(([, x, y, z]) => x < -163 && y > 380 && z < -80), file.palette, EVERY));
    for (const make of [row, street, stair, watch]) solids.push(...make({ phone: false }).ground.solids);
    solids.push(...shop(), ...tower(), ...bolted(), ...cable());
    for (const id of ['engine-row', 'engine-row-last', 'last-stair', 'wheel-makers', 'last-roof', 'engine-watch'])
      solids.push(...await bodiesOf(id));
    place = new Place(await Physics.create(), { ...geo, solids, spawn: stops.tea });
    // city-chart installs these posts after loading the district solids.
    place.phys.addStatic(Object.keys(card.stops!).map(id => {
      const [x, y, z] = postAt(card.spots[id]!, besideOf(chart.post, id));
      return { x, y: y + 1.3, z, hx: .06, hy: 1.3, hz: .06 };
    }));
    const half = M.cellSize / 2;
    for (const [id, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer))
      if (near({ ...cellMid(id), hx: half, hy: half, hz: half })) place.phys.addStatic([], tris);
    place.phys.step();
    place.phys.refreshQueries();
  }, 60_000);
  afterAll(() => place?.phys.world.free());

  function thereAndBack([start, ...path]: Vec[], engines = false) {
    const pad = new KitPad(), look = { yaw: 0, pitch: 0 }, rides = new Rides(place.phys, []);
    const hero = new Climber(place, { ...start }, 0);
    hero.roams = true;
    const wheels = engines ? moving() : null;
    const motion = wheels?.begin({ hero, rides, fight: { phys: place.phys }, sound() {} } as unknown as Game);
    const health = hero.vital.hp, crossings = new Set<number>();
    const step = () => {
      pad.now += M.tick;
      hero.tick(pad, look);
      rides.tick(hero);
      for (const wheel of wheels?.wheels ?? []) wheel.tick(M.tick);
      motion?.tick?.(M.tick);
      if (engines && hero.pos.z > -108 && hero.pos.z < -97 && Math.abs(hero.vel.z) > 1 &&
          (hero.catches.beltAt(hero.pos)?.z ?? 0) > .05) crossings.add(Math.sign(hero.vel.z));
      place.phys.step();
    };
    try {
      for (let i = 0; i < 30; i++) step();
      expect(hero.grounded, label(start)).toBe(true);
      for (const p of [...path, ...path.slice(0, -1).reverse(), start]) {
        for (let n = 0; n < 680 && pad.to(hero.pos, p.x, p.z, look, .88) > .22; n++) step();
        pad.world(0, 0, look);
        for (let i = 0; i < 20; i++) step();
        const where = label(hero.pos) + ' walking to ' + label(p);
        expect(Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z), where).toBeLessThan(.43);
        expect(Math.abs(hero.pos.y - p.y), where).toBeLessThan(.23);
        expect(hero.grounded, where).toBe(true);
      }
      expect(hero.jumps).toBe(0);
      expect(hero.vital.hp).toBe(health);
      if (engines) expect([...crossings].sort()).toEqual([-1, 1]);
    } finally {
      motion?.stop(); wheels?.end();
      place.phys.removeBody(hero.cap.body);
    }
  }

  it('walks all nine flights up to the stoker and down to the spoke without a lift or a jump', () => {
    const path = [stops.hoop, foot(-191, -122, FLOORS[0]), foot(-186.14, -127.53, FLOORS[0]), stops.rise];
    for (const [i, h] of FLOORS.slice(1).entries()) {
      const west = i % 2 === 0, z = west ? -129.45 : -126.82;
      if (i) path.push(foot(west ? -185.24 : -212.59, z, FLOORS[i]));
      path.push(foot(west ? -212.59 : -185.24, z, h));
    }
    thereAndBack([...path, foot(-212.8, -126.76, 490), roof.sunset, roof.tea,
      foot(-198.85, -127.24, 490), roof.mat, roof.bench]);
  });

  it('walks both meal routes and both ways through the working gust by the signal', () => {
    thereAndBack([stops.three, foot(-225.47, -154), stops.order, foot(-225.36, -148), stops.links,
      foot(-225.5, -141), stops.kitchen, stops.knot, foot(-225.17, -129.65), stops.drum, foot(-225.5, -124.56),
      foot(-225.64, -120.04), stops.five, foot(-225.5, -119), stops.third, foot(-224.62, -109.14),
      foot(-226.78, -109.14), foot(-226.84, -94.81), stops.flag], true);
  });
});
