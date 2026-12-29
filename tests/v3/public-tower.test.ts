// The full vertical distance and both lips, with a real person, landing gates and moving physics.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { BoxCol } from '../../src/core/physics';
import { Rides } from '../../src/core/rides';
import { floors } from '../../src/districts/four-towers/floors';
import { edges as roadEdges } from '../../src/districts/four-towers/shapes';
import { M } from '../../src/metrics';
import { builtCity, type Packed } from '../../src/page/city-file';
import { hollows } from '../../src/zone/city/bodies';
import { edgesOf } from '../../src/zone/city/edges';
import { undress } from '../../src/zone/city/undress';
import type { Offer, Zone } from '../../src/zone/open';
import { gantry, spindle } from '../../src/zone/public/tower';
import { sites } from '../../src/zone/public/sites';
import { Bot, rig } from '../bot';
import { SaveShelf } from './saves/shelf';

async function climb(startHigh = false, city?: BoxCol[], early = false) {
  const place = await rig(city ?? [
    { x: 136, y: 329.58, z: spindle.z, hx: 5.5, hy: 0.5, hz: 8 },
    { x: 137, y: 422.4, z: spindle.z, hx: 5, hy: 0.5, hz: 10 },
  ]), { phys } = place;
  const rides = new Rides(phys, []), b = new Bot(place, { x: startHigh ? 136 : 132, y: startHigh ? 422.95 : 330.13, z: spindle.z });
  const visit = new SaveShelf().visit();
  if (!early) visit.quests.save.over.push({ id: 'm19', how: 'done' }, { id: 'm20', how: 'done' });
  const scene = new THREE.Scene();
  let hands: Offer[] = [];
  const game = { hero: b.hero, rides, scene, fight: { phys }, sound() {} };
  const zone = { visit, game, fight: game.fight, offers(list: Offer[]) { hands = list; } } as unknown as Zone;
  const part = gantry(zone);
  const walk = (s: number, x = 0, stop = () => false, z = 0): boolean => {
    for (let i = 0; i < s / M.tick; ++i) {
      b.stick(x, z); b.hero.tick(b.pad, b.look); rides.tick(b.hero); phys.step(); b.pad.now += M.tick;
      part.tick?.(M.tick); part.draw?.(M.tick);
      if (stop()) return true;
    }
    return false;
  };
  const walkTo = (x: number, z: number) => {
    for (let i = 0; i < 6 / M.tick; i++) {
      const dx = x - b.hero.pos.x, dz = z - b.hero.pos.z, d = Math.hypot(dx, dz);
      if (d < .18) { walk(.3); return; }
      const slow = Math.min(.45 / d, .85);
      walk(M.tick, dx * slow, undefined, dz * slow);
    }
    throw new Error('Walk to ' + x + ',' + z + ' stopped at ' + JSON.stringify(b.hero.pos));
  };
  walk(0.4);
  const board = (shut = false) => {
    // Approach a closed landing and wait for the empty car to answer it.
    walk(4, -0.52, () => b.hero.pos.x <= spindle.x + 1.65);
    expect(walk(30, 0, () => rides.rides[0]?.gateOpen[Number(b.hero.pos.y > 398)] ?? false), JSON.stringify(b.hero.pos)).toBe(true);
    expect(walk(4, -0.45, () => b.hero.pos.x < spindle.x + 0.13), JSON.stringify(b.hero.pos)).toBe(true);
    walk(0.5); expect(rides.carrying).toBe(rides.rides[0]);
    if (shut) {
      expect(hands).toHaveLength(0);
      expect(rides.rides[0]?.send('keepers-crown')).toBe(false);
      walk(3); expect(rides.rides[0]?.at).toBe(0); return;
    }
    expect(hands.map(h => h.word)).toHaveLength(1);
    hands[0]!.press();
  };
  const leave = (high: boolean) => {
    const end = high ? 1 : 0;
    expect(walk(30, 0, () => rides.rides[0]!.gateOpen[end]!), JSON.stringify(b.hero.pos)).toBe(true);
    expect(walk(5, 0.55, () => b.hero.pos.x > (high ? 136.1 : 131.8)), JSON.stringify(b.hero.pos)).toBe(true);
    walk(0.3);
    expect(b.hero.grounded).toBe(true);
    if (high) {
      walkTo(136, -115);
      expect(b.hero.pos.y).toBeCloseTo(422.9, 1);
      walkTo(140, -111);
      expect(b.hero.pos.y).toBeCloseTo(422.9, 1);
      walkTo(136, -115);
    }
    expect(b.hero.pos.y).toBeCloseTo(high ? 422.9 : 330.08, 1);
    expect(rides.carrying).toBeNull();
    if (high) walkTo(136, spindle.z);
  };
  const end = () => {
    part.end?.(); expect(rides.rides).toHaveLength(0); expect(phys.platforms.size).toBe(0);
    expect(scene.children).toHaveLength(0); expect(hands).toHaveLength(0);
  };
  const leap = (x: number, y: number, dx: number, dz: number) => {
    b.hero.teleport({ x, y, z: spindle.z }, 0); walk(.12);
    for (let i = 0; i < 96; i++) {
      if (i === 0 || i === 17) b.pad.tap('jump');
      walk(M.tick, i < 68 ? dx : 0, undefined, i < 68 ? dz : 0);
      const p = b.hero.pos;
      expect(p.y, JSON.stringify(p)).toBeGreaterThan(y - .55);
      expect(p.x, JSON.stringify(p)).toBeGreaterThan(spindle.x - .93);
      expect(Math.abs(p.z - spindle.z), JSON.stringify(p)).toBeLessThan(1.07);
    }
  };
  return { board, leave, end, leap };
}

test('the service sling is free in both directions after the campaign lever', async () => {
  const r = await climb();
  r.board(); r.leave(true); r.board(); r.leave(false); r.end();
}, 60000);

test('a keeper returning to an empty roof can call the car and get down', async () => {
  const r = await climb(true);
  r.board(); r.leave(false); r.end();
  expect(sites.runaway[2]?.at).toEqual({ x: 140, y: 422.95, z: -111 });
}, 60000);

test('an early visitor can always leave the roof but the car never opens a short cut to the ballroom', async () => {
  const r = await climb(true, undefined, true);
  r.board(); r.leave(false); r.board(true); r.end();
}, 60000);

test('the closed gate, both gangways and the moving cage keep a double jump over the gorge', async () => {
  const r = await climb(true);
  r.leap(129.7, 424.2, -1, 0);
  r.leap(129.7, 424.2, 0, 1);
  r.leap(129.7, 424.2, 0, -1);
  r.leap(128.3, 331.54, -1, 0);
  r.leap(128.3, 331.54, 0, -1);
  r.end();
}, 60000);

const film = '.vite/films/' + now.file.split('/').pop()!;
test.runIf(existsSync(film))('the joined city leaves the ascent, both rims and the whole return clear', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  undress(file);
  const around = (q: BoxCol) => Math.hypot(q.x - 130, q.z - spindle.z) < Math.hypot(q.hx, q.hz) + 18
    && q.y + q.hy > 326 && q.y - q.hy < 430 && !q.hollow;
  const level = hollows(builtCity(file, places as never).geo.solids).filter(around);
  const boxes = [...level, ...floors().filter(around), ...roadEdges().filter(around), ...(await edgesOf(now.city)).filter(around)];
  const r = await climb(false, boxes);
  r.board(); r.leave(true); r.board(); r.leave(false); r.end();
}, 90000);
