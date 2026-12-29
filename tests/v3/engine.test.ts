// B11 with the city's own ground, player controller, baked ways and company patrol.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { cellMid } from '../../src/core/space';
import { bolted } from '../../src/districts/engine-row/edge';
import { shapes as row } from '../../src/districts/engine-row/shapes';
import { PINS, zone } from '../../src/districts/engine-row/zone';
import { shapes as street } from '../../src/districts/engine-row-last/shapes';
import { shapes as watch } from '../../src/districts/engine-watch/shapes';
import { stops as service } from '../../src/districts/engine-watch/site';
import { card as tower } from '../../src/districts/last-roof/card';
import { moving } from '../../src/districts/last-roof/moving';
import { ground as roof } from '../../src/districts/last-roof/shapes';
import { LIFTS, SHAFT, X0, Z0 } from '../../src/districts/last-roof/where';
import { shapes as stair } from '../../src/districts/last-stair/shapes';
import { ground as village } from '../../src/districts/village-wheel/shapes';
import { ground as wheel } from '../../src/districts/wheel-makers/shapes';
import { KitPad } from '../../src/kit/pad';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf } from '../../src/zone/city/bodies';
import { EVERY, spread } from '../../src/zone/city/district';
import { shuts } from '../../src/zone/city/edge';
import { unpackLand } from '../../src/zone/city/land';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { undress } from '../../src/zone/city/undress';
import { allHooks, ownHooks, type OwnHooks, type Row } from '../../src/zone/hooks';
import { camp } from '../../src/zone/street-camps';
import { all as nav, follows, spot } from '../zone/follows';

const city = process.env.CITY ?? `.vite/films/${now.file.split('/').pop()}`;
const point = (x: number, y: number, z: number): Vec => ({ x, y, z });
const here = (p: Vec) => [p.x, p.y, p.z].map(q => +q.toFixed(2)).join(',');
const close = ({ x, y, z, hx, hy, hz }: { x: number; y: number; z: number; hx: number; hy: number; hz: number }): boolean =>
  x - hx < -172 && y + hy > 380 && z - hz < -77 && z + hz > -246;
const start = point(-226.4, 450.12, -165.6);
const EW = Math.PI / 2;
const LEAPS = [
  ['houses', -225, -145, EW],
  ['tea', -225.2, -158, EW],
  ['north', -226.6, -176, EW],
  ['end of the rock', -234.6, -223.4, 1.9],
  ['hut', -232, -215.4, EW],
] as const;

describe.skipIf(!existsSync(city))('Engine Row in free play', () => {
  let place: Place;
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(city)).toString()) as Packed;
    undress(file, EVERY);
    const geo = builtCity(file, places).geo;
    const solids = (geo.solids as Solid[]).filter(s => close(spread(s)));
    const rows = JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[];
    solids.push(...roofSolids(rows.filter(([, x, y, z]) => x < -158 && y > 370 && z < -65), file.palette, EVERY));
    const bare = solids.length;
    for (const make of [row, street, stair, watch]) solids.push(...make({ phone: false }).ground.solids);
    solids.push(...wheel(), ...village(), ...roof(), ...bolted());
    for (const id of ['engine-row', 'engine-row-last', 'last-stair', 'wheel-makers', 'village-wheel', 'last-roof']) solids.push(...await bodiesOf(id));
    for (const s of solids.slice(bare)) if (!s.edge) {
      const { min, max, on, core } = shuts(s);
      if (max.y > min.y) nav.close(min, max, 'engine', on, core);
    }
    place = new Place(await Physics.create(), { ...geo, solids, spawn: start });
    const half = M.cellSize / 2;
    for (const [id, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer)) {
      if (close({ ...cellMid(id), hx: half, hy: half, hz: half })) place.phys.addStatic([], tris);
    }
    const hooks = JSON.parse(readFileSync(`src/zone/city/hooks/${now.city}.json`, 'utf8')) as Row[];
    place.anchors.add(allHooks(hooks, await ownHooks(import.meta.glob<OwnHooks>('../../src/districts/*/hooks.ts'))));
    place.phys.step();
    place.phys.refreshQueries();
  }, 120_000);
  afterAll(() => place?.phys.world.free());

  function play(at: Vec, facing: number) {
    const hero = new Climber(place, { ...at }, facing), pad = new KitPad(), look = { yaw: facing + Math.PI, pitch: 0 };
    hero.roams = true;
    const step = () => { pad.now += M.tick; hero.tick(pad, look); place.phys.step(); };
    const dispose = () => place.phys.removeBody(hero.cap.body);
    for (let i = 0; i < 30; i++) step();
    expect(hero.grounded, here(hero.pos)).toBe(true);
    return { hero, pad, look, step, dispose };
  }

  // Shift begins a dodge, which consumes the first Space window. Also exercise actual singles and
  // doubles at both speeds, varying the hold and aiming a little either side of each original line.
  for (const [name, x, z, facing] of LEAPS) it(`lands by the ${name} and walks back to the boards`, () => {
    const cases = [['dodge', 2, 4], ['run', 1, 4], ['run', 1, 11], ['run', 2, 4], ['run', 2, 11],
      ['sprint', 1, 4], ['sprint', 1, 11], ['sprint', 2, 4], ['sprint', 2, 11]] as const;
    for (const [drive, taps, hold] of cases) for (const turn of [0, -.15, .15]) {
      const yaw = facing + turn, { hero, pad, look, step, dispose } = play(point(x, 450.12, z), yaw);
      try {
        let low = hero.pos.y;
        pad.world(Math.sin(yaw), Math.cos(yaw), look);
        if (drive !== 'run') pad.press(drive);
        for (let n = 0; n < 159; n++) {
          if (n === 8 || (taps === 2 && n === 33)) pad.press('jump');
          if (n === 8 + hold || n === 33 + hold) pad.release('jump');
          if (n === 117) { if (drive !== 'run') pad.release(drive); pad.world(0, 0, look); }
          step();
          low = Math.min(low, hero.pos.y);
        }
        const how = `${drive} × ${taps}, hold ${hold}, turn ${turn} at ${here(hero.pos)}, ${hero.st}`;
        expect(hero.jumps, how).toBe(drive === 'dodge' ? 1 : taps);
        expect(low, how).toBeGreaterThan(449.4);
        expect(hero.grounded, how).toBe(true);
        for (let n = 0; n < 150 && pad.to(hero.pos, x, z, look) > .35; n++) step();
        pad.world(0, 0, look);
        for (let n = 0; n < 36; n++) step();
        expect(hero.grounded, how).toBe(true);
        expect(Math.hypot(hero.pos.x - x, hero.pos.z - z), how).toBeLessThan(.45);
        expect(Math.abs(hero.pos.y - 450.1), how).toBeLessThan(.3);
      } finally { dispose(); }
    }
  }, 30_000);

  it('resists an outward shove with the stick released', () => {
    for (const [name, x, z, facing] of LEAPS) {
      const { hero, step, dispose } = play(point(x, 450.12, z), facing);
      try {
        const out = 11;
        let low = hero.pos.y;
        for (let n = 0; n < 96; ++n) {
          if (n < 17) hero.drive(out * Math.sin(facing), out * Math.cos(facing), n === 0 ? 5 : undefined);
          step();
          low = Math.min(low, hero.pos.y);
        }
        expect(low, name).toBeGreaterThan(449.4);
        expect(hero.grounded, name).toBe(true);
      } finally { dispose(); }
    }
  });

  it.each([1, -1])('crosses at x = −185, direction %i, without a jump', (d) => {
    const { hero, pad, look, step, dispose } = play(point(-185, 400.15, -159 - d * 1.5), d > 0 ? 0 : Math.PI);
    try {
      pad.world(0, d, look);
      for (let i = 0; i < 36; i++) step();
      expect((hero.pos.z + 159) * d).toBeGreaterThan(1);
      expect(hero.grounded).toBe(true);
      expect(hero.jumps).toBe(0);
    } finally { dispose(); }
  });

  it('takes the two street corners in both directions between Last Stair and Wheel Makers', async () => {
    const shelf = spot('last-stair', 'shelf'), makers = spot('wheel-makers', 'rise');
    for (const [from, to] of [[shelf, makers], [makers, shelf]] as const) {
      const trail = await follows(from, to);
      expect(trail.left, here(trail.at)).toBeLessThanOrEqual(3);
      const path = nav.path(from, to, 500_000);
      expect(path).not.toBeNull();
      const { hero, pad, look, step, dispose } = play({ ...from, y: from.y + .08 }, 0);
      let low = hero.pos.y, high = low, crossed = false;
      try {
        for (const q of [...path!, to]) {
          let previous = Infinity;
          for (let i = 0; i < 300; i++) {
            const dist = pad.to(hero.pos, q.x, q.z, look);
            if (dist < .19 || (dist < .45 && dist > previous)) break;
            previous = dist;
            step();
            if (Math.abs(hero.pos.z + 159) < .1 && Math.abs(hero.pos.x + 185) < 1.5) crossed = true;
            low = Math.min(low, hero.pos.y); high = Math.max(high, hero.pos.y);
          }
          const context = `${here(hero.pos)} to ${here(q)}`;
          expect(Math.hypot(q.x - hero.pos.x, q.z - hero.pos.z), context).toBeLessThan(.55);
          expect(Math.abs(q.y - hero.pos.y), context).toBeLessThan(.5);
        }
        expect(crossed).toBe(true);
        expect(low).toBeGreaterThan(399.8);
        expect(high).toBeLessThan(400.5);
        expect(hero.jumps).toBe(0);
      } finally { dispose(); }
    }
  });

  it('shows an open view between the ironwork, on both sides of the hut', () => {
    for (const [name, x, z, facing] of LEAPS) {
      const cast = (a: number, high: number, tilt: number) => place.phys.cast(x, 450.01 + high, z,
        Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt), 8);
      // At the fifth approach one faces the wind reader's closed door. Look past either jamb.
      for (const a of name === 'hut' ? [facing - .64, facing + .64] : [facing]) {
        expect(cast(a, 1.6, -.085), name).toBeNull();
      }
      expect(cast(facing, 3.56, 0)?.t, name).toBeLessThan(2);
    }
  });

  it('walks the Last Roof exterior from the rock to the watch and back with no dungeon ride', () => {
    const rock = tower.joins![0].at;
    for (const [a, b] of [[rock, service.join], [service.join, rock]]) {
      const path = nav.path(a, b, 100_000, true);
      expect(path).not.toBeNull();
      const { hero, pad, look, step, dispose } = play({ ...a, y: a.y + .08 }, 0);
      try {
        for (const p of [...path!, b]) {
          for (let n = 0; n < 610 && pad.to(hero.pos, p.x, p.z, look, .85) > .18; n++) step();
          const where = here(hero.pos) + ' going to ' + here(p);
          expect(Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z), where).toBeLessThan(.5);
          expect(Math.abs(hero.pos.y - p.y), where).toBeLessThan(.5);
          if (p.y > 401 && p.y < 489.9) expect(hero.pos.z, where).toBeGreaterThan(-132.5);
        }
        expect(hero.jumps).toBe(0);
      } finally { dispose(); }
    }
  });

  it('leaves the adjacent glide into the gorge open', () => {
    const { hero, pad, look, step, dispose } = play(point(-225, 450.12, -140), EW);
    try {
      pad.world(1, 0, look); pad.press('dodge');
      let open = false;
      for (let n = 0; n < 150; n++) {
        if (n === 7) { pad.release('dodge'); pad.world(0, 0, look); }
        if (n === 14 || n === 30) pad.press('jump');
        if (n === 20) pad.release('jump');
        step();
        if (hero.st === 'glide' && hero.pos.x > -221) open = true;
      }
      expect(open).toBe(true);
    } finally { dispose(); }
  });

  const rails = [
    ['company gate', -240, 450.12, -106.4, -EW, -241.5],
    ['gangway', -225.4, 450.12, -125.5, EW, -223],
    ['west return', -185.3, 400.23, -157.8, -EW, -186.6],
    ['east return', -182.4, 400.23, -157.8, EW, -180.94],
    ['first lantern', -182, 400.17, -154.8, EW, -180.94],
    ['last lantern', -182, 400.17, -137, EW, -180.94],
    ['balcony', -177.25, 393.82, -148.8, EW, -176.42],
    ['lower corner', -177.3, 393.82, -140.2, EW, -176.42],
    ['crates', -186.5, 400.21, -87.8, 0, -86.7],
    ['wheel post', -186.42, 400.19, -87.21, .265, -86.7],
    ['loft roof', -195.4, 409.6, -106.75, 0, -105.2],
    ['tea roof', -195.4, 409.6, -101.63, Math.PI, -102.9],
  ] as const;
  it('stops a walk, a dodge and a shove at the gates and the exposed sides', () => {
    for (const [name, x, y, z, a, limit] of rails) for (const how of ['run', 'dodge', 'push']) {
      const { hero, pad, look, step, dispose } = play(point(x, y, z), a);
      try {
        const dx = Math.sin(a), dz = Math.cos(a), across = Math.abs(dx) > .9;
        if (how !== 'push') pad.world(dx, dz, look);
        if (how === 'dodge') pad.press('dodge');
        let past = -Infinity, low = hero.pos.y;
        for (let n = 0; n < 120; n++) {
          if (how === 'push' && n < 16) hero.drive(dx * 12, dz * 12);
          if (how === 'dodge' && n === 7) { pad.release('dodge'); pad.world(0, 0, look); }
          step();
          past = Math.max(past, across ? (hero.pos.x - limit) * dx : (hero.pos.z - limit) * dz);
          low = Math.min(low, hero.pos.y);
        }
        expect(past, name + ' ' + how).toBeLessThan(-.18);
        expect(low, name + ' ' + how).toBeGreaterThan(y - .35);
        expect(hero.grounded, name + ' ' + how).toBe(true);
      } finally { dispose(); }
    }
  });

  it('holds a turn from the approach to the public stair, the wheel shop steps and the high roof', () => {
    // Approach from the treads themselves. Two of the automatic dash samples start on a rail.
    for (const [x, y, z, turnAt, dx, dz, minY, railZ] of [
      [-224.09, 450.14, -184, -178.77, .753, .657, 448.6, -176.67],
      [-177.36, 397.08, -126.87, -127.61, 0, -1, 396.8, -130.6],
      [-178.99, 399.21, -126.87, -127.61, 0, -1, 397.8, -130.6],
      [-184.22, 490.12, -154.6, -155.12, .697, .717, 489.9, -156.2],
    ] as const) for (const dash of [false, true]) {
      const { hero, pad, look, step, dispose } = play(point(x, y, z), 0);
      try {
        const direction = Math.sign(turnAt - z);
        pad.world(0, direction, look);
        for (let i = 0; i < 90 && (hero.pos.z - turnAt) * direction < 0; i++) step();
        expect(Math.abs(hero.pos.z - turnAt)).toBeLessThan(.2);
        pad.world(dx, dz, look);
        let low = hero.pos.y;
        for (let n = 0; n < 145; n++) {
          if (n === 4 && dash) pad.press('dodge');
          step();
          low = Math.min(low, hero.pos.y);
          expect((hero.pos.z - railZ) * direction, here(hero.pos)).toBeLessThan(0);
        }
        expect(low, here(hero.pos)).toBeGreaterThan(minY);
        expect(hero.grounded, here(hero.pos)).toBe(true);
      } finally { dispose(); }
    }
  });

  it('keeps the gap through the board wall and both flights below engine five open', () => {
    for (const [x, y, z, climb] of [[-186.5, 400.15, -167.6, 0], [-221.47, 441.76, -106.75, 1], [-219.9, 441.76, -106.75, -1]] as const) {
      const { hero, pad, look, step, dispose } = play(point(x, y, z), 0);
      try {
        pad.world(0, 1, look);
        for (let n = 0; n < 38; n++) step();
        expect(hero.grounded).toBe(true);
        expect(hero.pos.z).toBeGreaterThan(z + 3);
        if (climb) expect((hero.pos.y - y) * climb).toBeGreaterThan(1.4);
      } finally { dispose(); }
    }
  });

  it('lets the player keep or release the hook to the last tin roof', () => {
    const at = point(-230.2, 450.4, -178.5);
    const tin = place.anchors.near(at, M.grappleRange).find(a => a.id === 'city/-233.65_457.95_-184.53')!;
    expect(tin).toBeDefined();
    for (const release of [true, false]) {
      const { hero, pad, look, step, dispose } = play(at, Math.atan2(tin.x - at.x, tin.z - at.z));
      try {
        look.pitch = .66;
        step();
        expect(hero.hook?.id).toBe(tin.id);
        pad.tap('grapple');
        let low = hero.pos.y;
        for (let n = 0; n < 170; n++) {
          if (n === 14) {
            expect(hero.ropeTo?.id).toBe(tin.id);
            if (release) pad.tap('jump');
          }
          step();
          if (n === 14 && release) expect(hero.ropeTo).toBeNull();
          low = Math.min(low, hero.pos.y);
        }
        expect(hero.grounded, here(hero.pos) + ' ' + hero.st).toBe(true);
        expect(low).toBeGreaterThan(449.4);
        if (!release) expect(Math.abs(hero.pos.y - tin.land.y)).toBeLessThan(.3);
      } finally { dispose(); }
    }
  });

  it('guards the landing and the balcony at the foot of the same flight', () => {
    for (const [x, z] of [[-220.55, -107.4], [-220.8, -107.59]] as const) {
      const { hero, pad, look, step, dispose } = play(point(x, 441.76, z), Math.PI / 4);
      try {
        pad.world(Math.SQRT1_2, Math.SQRT1_2, look);
        let low = hero.pos.y;
        for (let n = 0; n < 260; n++) { step(); low = Math.min(low, hero.pos.y); }
        expect(low, here(hero.pos)).toBeGreaterThan(438.7);
        expect(hero.grounded).toBe(true);
        expect(hero.pos.z).toBeGreaterThan(-100);
        expect(hero.pos.z).toBeLessThan(-93);
        expect(hero.pos.x).toBeLessThan(-219.9);
      } finally { dispose(); }
    }
  });

  it('keeps the jump between the two Wheel Makers roofs in either direction', () => {
    for (const d of [1, -1]) for (const [drive, hold] of [['run', 4], ['run', 9], ['sprint', 8]] as const) {
      const when = d > 0 ? 5 : 3, at = point(-195.4, 409.6, d > 0 ? -106.75 : -101.63);
      const { hero, pad, look, step, dispose } = play(at, d > 0 ? 0 : Math.PI);
      try {
        pad.world(0, d, look);
        if (drive === 'sprint') pad.press('sprint');
        let low = hero.pos.y;
        for (let n = 0; n < 95; n++) {
          if (n === when) pad.press('jump');
          if (n === when + hold) pad.release('jump');
          if ((hero.pos.z + 104) * d > 1.63) { pad.release('sprint'); pad.world(0, 0, look); }
          step(); low = Math.min(low, hero.pos.y);
        }
        expect(hero.jumps).toBe(1);
        expect(low).toBeGreaterThan(409.3);
        expect((hero.pos.z + 104) * d, here(hero.pos)).toBeGreaterThan(1.9);
        expect(hero.grounded).toBe(true);
      } finally { dispose(); }
    }
  });

  it('holds both Last Roof landings until the moving board arrives, then lets him board', () => {
    const { hero, pad, look, dispose } = play(point(-208.25, 431.08, -144.2), -EW);
    const rides = new Rides(place.phys, []), fight = new Fight({ place, hero, level: 19, seed: 'last roof', nav });
    const motion = moving().begin({ hero, fight, rides, sound() {} } as unknown as Game);
    try {
      for (const { id, a, c, off, high } of LIFTS) {
        const door = X0 + a + off * SHAFT, z = Z0 + c, x = door + off * 1.1;
        const lift = rides.rides.find(r => r.spec.id === 'last-roof ' + id)!;
        expect(lift.at).toBe(0);
        hero.teleport({ x, y: high + .06, z }, -off * EW);
        let guarded = 0, aboard = false;
        look.yaw = -off * EW + Math.PI;
        for (let i = 0; i < 420; i++) {
          pad.now += M.tick;
          pad.world(-off, 0, look);
          hero.tick(pad, look); rides.tick(hero); motion.tick?.(M.tick); place.phys.step();
          expect(hero.pos.y, here(hero.pos)).toBeGreaterThan(high - .25);
          if (lift.at === 1 && (door - hero.pos.x) * off > .55) { aboard = true; break; }
          if (lift.at !== 1) {
            expect((hero.pos.x - door) * off, here(hero.pos)).toBeGreaterThan(.2);
            guarded++;
          }
        }
        expect(guarded).toBeGreaterThan(60);
        expect(aboard, here(hero.pos)).toBe(true);
      }
    } finally { motion.stop(); dispose(); }
  });

  it('takes both members of the company patrol from the grease shed to the meter house and back', () => {
    const { hero, pad, look, dispose } = play(start, Math.PI);
    const fight = new Fight({ place, hero, level: 19, seed: 'meter house', nav });
    const den = zone.camps.find(d => d.id === PINS)!;
    fight.dens.add(camp({ ...den, foes: den.bands[0]! }));
    pad.now += M.tick; fight.tick(pad, look);
    const pair = fight.dens.of(PINS), turns = [0, 0], last = pair.map(m => ({ ...m.pos }));
    const samples = pair.map(m => [m.pos.z]);
    expect(pair).toHaveLength(2);
    try {
      for (let n = 0; n < 45 * 60; n++) {
        pad.now += M.tick; fight.tick(pad, look);
        for (const [i, foe] of pair.entries()) {
          const from = den.bands[0]![i]!.at, was = last[i]!;
          if (foe.awake || !foe.alive || !foe.round || Math.hypot(foe.pos.x - was.x, foe.pos.z - was.z) > .035 || Math.abs(foe.pos.y - 450.1) > .25) {
            throw new Error(`Patrol broke on tick ${n} at ${here(foe.pos)}, ${foe.st}`);
          }
          Object.assign(was, foe.pos);
          if ((n + 1) % 30 === 0) samples[i].push(foe.pos.z);
          if (turns[i] === 0 && foe.pos.z > from.z + den.walks!.by.z - .8) turns[i] = 1;
          if (turns[i] === 1 && foe.pos.z < from.z + .8) turns[i] = 2;
        }
      }
      expect(turns).toEqual([2, 2]);
      // As in the page walk, use distance travelled even on the six-second windows
      // straddling the turnaround. Keep both signed differences for the straight runs.
      for (const path of samples) {
        const steps = path.slice(1).map((v, i) => Math.abs(v - path[i]));
        const six = path.slice(12).map((v, i) => v - path[i]);
        expect(Math.max(...six)).toBeGreaterThan(2);
        expect(Math.min(...six)).toBeLessThan(-2);
        for (let i = 0; i < six.length; i++)
          expect(steps.slice(i, i + 12).reduce((a, b) => a + b, 0), 'at ' + i / 2 + ' s').toBeGreaterThan(2);
      }
    } finally { dispose(); }
  }, 30_000);
});
