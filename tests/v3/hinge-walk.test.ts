// The climbing mark belongs to the real lid, which is higher than the
// nearest point on the street graph. Walk and jump in the shipped city.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { circuit } from '../../src/zone/neighbourhood/new-tower/post';
import { errand } from '../../src/zone/neighbourhood/new-tower/washer';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { solids as doors } from '../../src/districts/door-room/shapes';
import { deck, on } from '../../src/districts/hanging-galleries/plan';
import { ground as galleries } from '../../src/districts/hanging-galleries/shapes';
import { at, solids as letters } from '../../src/districts/letter-walk/plan';
import { solids as gate, walks } from '../../src/districts/new-tower/foot';
import { lidSolid, makSolids } from '../../src/districts/new-tower/mak';
import { shapes as stationSide } from '../../src/districts/station-road-bridge/shapes';
import { solids as court } from '../../src/districts/sunken-court/plan';
import { solids as stair } from '../../src/districts/tower-stair/plan';
import { KitPad } from '../../src/kit/pad';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf } from '../../src/zone/city/bodies';
import { EVERY, spread } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { undress } from '../../src/zone/city/undress';
import { stops } from '../../src/zone/neighbourhood/new-tower/stops';

const city = process.env.CITY ?? `.vite/films/${now.file.split('/').pop()}`;
const near = ({ x, y, z, hx, hy, hz }: { x: number; y: number; z: number; hx: number; hy: number; hz: number }) =>
  x + hx > 38 && x - hx < 172 && y + hy > 215 && y - hy < 275 && z + hz > 70 && z - hz < 163;
const label = (p: Vec) => [p.x, p.y, p.z].map(n => n.toFixed(2)).join(', ');

describe.skipIf(!existsSync(city))('the public bridge and ring in the packed city', () => {
  let shut: Place, open: Place;
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(city)).toString()) as Packed;
    undress(file, EVERY);
    const geo = builtCity(file, places).geo;
    const rows = JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[];
    const solids = (geo.solids as Solid[]).filter(s => near(spread(s)));
    solids.push(...roofSolids(rows.filter(([, x, y, z]) => x > 36 && x < 174 && y > 210 && y < 280 && z > 65 && z < 168), file.palette, EVERY));
    solids.push(...makSolids(), lidSolid(), ...stair(), ...galleries(), ...letters(), ...court(), ...doors(),
      ...stationSide({ phone: false }).ground.solids);
    for (const id of ['new-tower', 'sunken-court', 'tower-stair', 'letter-walk', 'hanging-galleries', 'door-room', 'station-road-bridge'])
      solids.push(...await bodiesOf(id));
    const world = async (locked: boolean) => new Place(await Physics.create(), {
      ...geo, solids: [...solids, ...gate(locked, walks())], spawn: stops.bench,
    });
    shut = await world(true); open = await world(false);
    const half = M.cellSize / 2;
    for (const [id, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer))
      if (near({ ...cellMid(id), hx: half, hy: half, hz: half }))
        for (const place of [shut, open]) place.phys.addStatic([], tris);
    for (const place of [shut, open]) { place.phys.step(); place.phys.refreshQueries(); }
  }, 60_000);
  afterAll(() => { shut?.phys.world.free(); open?.phys.world.free(); });

  function walker(start: Vec, place = shut) {
    const pad = new KitPad(), look = { yaw: 0, pitch: 0 }, hero = new Climber(place, { ...start }, 0);
    const tick = () => { pad.now += M.tick; hero.tick(pad, look); place.phys.step(); };
    const rest = (n: number) => { pad.world(0, 0, look); for (let i = 0; i < n; i++) tick(); };
    rest(36);
    const hp = hero.vital.hp;
    const go = (p: Vec, jump = false, hard = .72, hold = false, locked = false) => {
      if (jump) {
        if (hold) pad.press('jump'); else pad.tap('jump');
      }
      for (let i = 0; i < 480 && pad.to(hero.pos, p.x, p.z, look, hard) > .17; i++) tick();
      pad.release('jump');
      rest(jump ? 105 : 28);
      const d = Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z);
      const where = label(hero.pos) + ' at ' + label(p);
      expect(hero.grounded, where).toBe(true);
      expect(hero.vital.hp, where).toBe(hp);
      if (locked) {
        expect(d, where).toBeGreaterThan(1.2);
        return;
      }
      if (jump && hold) {
        // A held umbrella can carry him over the lid. The painted
        // direction leads onto the stair with an open path back.
        expect(hero.pos.y, where).toBeGreaterThan(244);
        expect(hero.pos.x, where).toBeGreaterThan(60);
        expect(hero.pos.x, where).toBeLessThan(69);
        return;
      }
      expect(d, where).toBeLessThan(.47);
      expect(Math.abs(hero.pos.y - p.y), where).toBeLessThan(.26);
    };
    return { go, hero, stop: () => place.phys.removeBody(hero.cap.body) };
  }

  test('both locks stop the route before the story opens them', () => {
    const west = walker({ x: 74.04, y: 250.1, z: 140 });
    const east = walker({ x: 166.9, y: 250.1, z: 139.68 });
    try {
      west.go({ x: 82, y: 250.05, z: 140 }, false, .72, false, true);
      east.go(stops.brass, false, .72, false, true);
      expect(west.hero.pos.x).toBeLessThan(76.45);
      expect(east.hero.pos.x).toBeGreaterThan(164.17);
    } finally { west.stop(); east.stop(); }
  });

  test('after the opening, go the long way round to the matching cuts on door seven', () => {
    const w = walker(stops.table, open);
    try {
      for (const [x, z] of [[75.02, 141.3], [74.98, 136.3], [71.94, 134.71]]) w.go({ x, y: 250.09, z });
      for (let n = 17; n <= 30; n++) w.go(at(n, 0, 3, .05));
      w.go({ x: 166.27, y: 250.08, z: 135.39 });
      w.go({ x: 166.9, y: 250.08, z: 139.68 });
      w.go({ x: 162.86, y: 250.08, z: 139.41 });
      expect(Math.hypot(w.hero.pos.x - stops.brass.x, w.hero.pos.z - stops.brass.z)).toBeLessThan(1.24);
      expect(w.hero.jumps).toBe(0);
    } finally { w.stop(); }
  });

  test.each([[true, false], [true, true], [false, true]])('Saan’s delivery and return with shelf %s and letter %s', (shelf, letter) => {
    const path = circuit(shelf, letter).path.map(p => p.at);
    const w = walker(path[0]);
    try {
      for (const p of [...path.slice(1), ...path.slice(0, -1).reverse()]) w.go(p);
      expect(w.hero.jumps).toBe(0);
    } finally { w.stop(); }
  });
  test('the porter’s turn, the whole arc, both fittings and all three public addresses', () => {
    const w = walker(stops.table);
    try {
      for (const p of [stops.load, stops.bench, stops.stair, stops.arc, stops.load, stops.pin, stops.shelf,
        { x: 75.02, y: 250.06, z: 141.3 }, { x: 74.98, y: 250.06, z: 136.3 },
        { x: 71.94, y: 250.06, z: 134.71 },
        at(17, 0, 3, .05), stops.tea, at(19, 0, 3, .05), at(20, .4, 3, .05),
        at(21, .4, 3, .05), stops.trace, stops.chute, stops.trace]) w.go(p);
      expect(w.hero.jumps).toBe(0);
    } finally { w.stop(); }
  });
  test.each([[.38, false], [.52, true], [.72, false], [1, false], [1, true]] as const)('a jump across the yard to the lid, speed %s held %s', (hard, hold) => {
    const w = walker(stops.kite);
    try {
      w.go({ x: 66, y: 238.07, z: 106.8 });
      w.go({ x: 66, y: 244.08, z: 119.3 });
      w.go({ x: 58.67, y: 244.08, z: 119.3 });
      w.go({ x: 58.67, y: 244.08, z: 123.37 });
      w.go(stops.crate, true, hard, hold);
      if (hold) {
        w.go({ x: 66, y: 244.08, z: 120 });
        w.go({ x: 58.67, y: 244.08, z: 119.3 });
        w.go({ x: 58.67, y: 244.08, z: 123.37 });
        w.go(stops.crate, true, .55);
      }
      w.go({ x: 60.5, y: 244.08, z: 120 });
      w.go({ x: 66, y: 244.08, z: 120 });
      w.go({ x: 66, y: 250.09, z: 134.5 });
      w.go(at(16, 0, 3, .05));
    } finally { w.stop(); }
  });

  test('the blue bar goes past the pots without crossing the outward rail', () => {
    const w = walker(stops.wash);
    try {
      for (const p of [...errand, ...errand.slice(0, -1).reverse()]) w.go(p);
      expect(w.hero.jumps).toBe(0);
    } finally { w.stop(); }
  });

  test('two real scaffold flights to the west laundry and its return', () => {
    const point = (x: number, z: number, y = 259.55, n = 26) => {
      const [a, , b] = on(deck(0, n), x, z);
      return { x: a, y, z: b };
    };
    const w = walker(stops.trace);
    const path = [at(22, 0, 3, .05), at(23, 0, 3, .05), at(24, 0, 3, .05), at(25, 0, 3, .05),
      point(4.18, 4.63, 250.09), point(-3.78, 4.63, 254.82), point(-3.78, 3.35, 254.82),
      point(4.15, 3.35), point(0, 2.22, 259.55, 25), point(0, 2.22, 259.55, 24),
      point(0, 2.28, 259.55, 23), stops.wash];
    try {
      for (const p of path) w.go(p);
      for (const p of path.slice(0, -1).reverse()) w.go(p);
      w.go(stops.trace);
      expect(w.hero.jumps).toBe(0);
    } finally { w.stop(); }
  });
});
