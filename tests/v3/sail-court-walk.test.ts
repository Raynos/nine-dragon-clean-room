// The audience is on a quarter deck at 395.13 m. The runway is rock at
// 395.00 m. Try the actual east return, both ways, without jumping the rail.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { shapes as gardens } from '../../src/districts/cloud-gardens/shapes';
import { card } from '../../src/districts/kite-makers/card';
import { groundMarks, lip, STONE } from '../../src/districts/kite-makers/sail-court';
import { ground } from '../../src/districts/kite-makers/shapes';
import { shapes as roofs } from '../../src/districts/kite-roofs/shapes';
import { KitPad } from '../../src/kit/pad';
import { Shape } from '../../src/look/parts/shape';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf } from '../../src/zone/city/bodies';
import { EVERY, spread } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { undress } from '../../src/zone/city/undress';

const city = process.env.CITY ?? `.vite/films/${now.file.split('/').pop()}`;
const near = ({ x, y, z, hx, hy, hz }: { x: number; y: number; z: number; hx: number; hy: number; hz: number }) =>
  x - hx < 218 && x + hx > 130 && y + hy > 310 && z - hz < -212;
const label = (p: Vec) => [p.x, p.y, p.z].map(n => n.toFixed(2)).join(', ');

describe.skipIf(!existsSync(city))('the Kite Roofs flying ground in the packed city', () => {
  let place: Place;
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(city)).toString()) as Packed;
    undress(file, EVERY);
    const geo = builtCity(file, places).geo;
    const rows = JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[];
    const solids = (geo.solids as Solid[]).filter(s => near(spread(s)));
    solids.push(...roofSolids(rows.filter(([, x, y, z]) => x > 130 && y > 310 && z < -200), file.palette, EVERY));
    solids.push(...ground(), ...roofs({ phone: false }).ground.solids, ...gardens({ phone: false }).ground.solids);
    for (const id of ['kite-makers', 'kite-roofs', 'cloud-gardens']) solids.push(...await bodiesOf(id));
    place = new Place(await Physics.create(), { ...geo, solids, spawn: card.spots.stop!.at });
    const half = M.cellSize / 2;
    for (const [id, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer))
      if (near({ ...cellMid(id), hx: half, hy: half, hz: half })) place.phys.addStatic([], tris);
    place.phys.step(); place.phys.refreshQueries();
  }, 60_000);
  afterAll(() => place?.phys.world.free());

  it('registers the chalk, paper, arc ends and return line on actual hard ground', () => {
    const s = new Shape();
    groundMarks(s);
    const g = s.build(), p = g.getAttribute('position');
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const hit = place.phys.below(x, STONE + .38, z, .47);
      if (!hit) throw Error('No hard ground at ' + [x, y, z].join(', '));
      const delta = y - STONE - .38 + hit.t;
      low = Math.min(low, delta); high = Math.max(high, delta);
    }
    g.dispose();
    expect(low).toBeGreaterThan(0);
    expect(high).toBeLessThanOrEqual(.0201);
  });

  it('returns the spar against stone all the way down, on the west face alone', () => {
    for (let z = -242.67; z > -249.43; z -= .089) {
      for (const down of [.012, .24, .46, 1]) {
        const [x, y] = lip(z, down);
        const hit = place.phys.cast(x - .32, y, z, 1, 0, 0, .48);
        const where = [x, y, z].join(', ');
        expect(hit, where).toBeTruthy();
        expect(hit!.t, where).toBeCloseTo(.32, 1);
        expect(hit!.nx, where).toBeLessThan(-.72);
      }
    }
  });

  function player(start: Vec) {
    const pad = new KitPad(), look = { yaw: 0, pitch: 0 }, hero = new Climber(place, { ...start }, 0);
    const tick = () => { pad.now += M.tick; hero.tick(pad, look); place.phys.step(); };
    for (let i = 0; i < 40; i++) tick();
    return { hero, look, tick, pad, stop: () => place.phys.removeBody(hero.cap.body) };
  }

  it('walks from the benches to the launch and back along the rail, reaching the red bundle', () => {
    const { hero, look, tick, pad, stop } = player({ x: 197, y: 395.19, z: -235.5 });
    try {
      const route = [[201.15, -237.2], [204.85, -237.3], [204.83, -243.68], [201.16, -245.14],
        [197, -246], [194.2, -245.1], [192.43, -244.59], [189.74, -245.51], [186.52, -245.36],
        [196.64, -246.19], [201.18, -245.06], [204.87, -243.47], [204.85, -238.92], [202.4, -238.98]];
      const life = hero.vital.hp;
      for (const [x, z] of route) {
        for (let n = 0; n < 480 && pad.to(hero.pos, x, z, look, .93) > .19; n++) tick();
        pad.world(0, 0, look);
        for (let n = 0; n < 20; n++) tick();
        const where = label(hero.pos) + ' walking to ' + [x, z].join(', ');
        expect(Math.hypot(hero.pos.x - x, hero.pos.z - z), where).toBeLessThan(.42);
        expect(Math.abs(hero.pos.y - 395), where).toBeLessThan(.36);
        expect(hero.grounded, where).toBe(true);
      }
      const bundle = card.spots['find 3']!.at;
      expect(Math.hypot(hero.pos.x - bundle.x, hero.pos.z - bundle.z)).toBeLessThan(1.48);
      expect(hero.jumps).toBe(0);
      expect(hero.vital.hp).toBe(life);
    } finally { stop(); }
  });

  // Five of the city's switchbacks (29627 through 29635) climb to the
  // landing just below the court. A short flight can reach the last two.
  const turns = [
    [180.54, -243.69], [179.22, -239.13], [178.02, -239.50],
    [179.44, -244.18], [180.93, -243.71], [179.49, -239.06],
    [178.31, -239.42], [179.74, -244.07], [181.23, -243.57], [179.80, -238.92],
  ];
  function climb({ hero, look, pad, tick }: ReturnType<typeof player>, next: number): void {
    for (const [x, z] of turns.slice(next)) {
      for (let n = 0; n < 260 && pad.to(hero.pos, x, z, look, .77) > .15; n++) tick();
      const where = label(hero.pos) + ' walking to ' + [x, z].join(', ');
      expect(Math.hypot(hero.pos.x - x, hero.pos.z - z), where).toBeLessThan(.32);
    }
    expect(hero.pos.y, label(hero.pos)).toBeCloseTo(384.167, 0);
  }

  it('takes the five open flights from the first landing on foot', () => {
    const walker = player({ x: 181.44, y: 370.75, z: -243.88 });
    try {
      climb(walker, 0);
      expect(walker.hero.jumps).toBe(0);
    } finally { walker.stop(); }
  });

  it.each([
    { delay: 0, turn: 390, shelf: 380.35, catches: 'glide' },
    { delay: .81, turn: 390, shelf: 384.06, catches: 'mantle' },
    { delay: .86, turn: 384, shelf: 374.20, catches: 'glide' },
  ])('leaving the lip with a jump press at $delay seconds reaches $shelf m by $catches', ({ delay, turn, shelf, catches }) => {
    const walker = player({ x: 186.5, y: 395.08, z: -245.36 });
    const { hero, look, tick, pad, stop } = walker;
    const life = hero.vital.hp;
    try {
      hero.umbrella = true;
      look.yaw = Math.PI / 2;
      const trace: string[] = [];
      let first = '';
      for (let i = 0; i < 900; i++) {
        if (i * M.tick >= delay && !first) pad.press('jump');
        if (i === 0 && delay) pad.press('sprint');
        if (i * M.tick < .56) pad.world(-1, 0, look);
        else if (hero.pos.y > turn) pad.world(0, 0, look);
        else if (pad.to(hero.pos, 182.05, -243.71, look) < .38) pad.world(0, 0, look);
        tick();
        if (hero.st === 'glide' || hero.st === 'mantle') { first ||= hero.st; pad.release('jump'); }
        if (i % 40 === 0) trace.push(label(hero.pos) + ' ' + hero.st);
        if (i > 55 && hero.grounded) break;
      }
      const where = trace.join(' / ') + ' -> ' + label(hero.pos);
      expect(first, where).toBe(catches);
      expect(hero.grounded, where).toBe(true);
      expect(hero.pos.y, where).toBeCloseTo(shelf, 0);
      // Holding jump beside the metal shelf takes its edge instead. That
      // existing hard landing costs ten health. The two glides land softly.
      expect(hero.vital.hp, where).toBeGreaterThanOrEqual(life - (catches === 'mantle' ? 10 : 0));
      if (!delay) climb(walker, 7);
    } finally { stop(); }
  });
});
