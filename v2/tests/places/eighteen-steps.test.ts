// Eighteen Steps on its own ground, joined to Taiping Ward: one stair from the train to the Water Gate, its foot seen
// from its head, nothing beside it to choose, and as easy to go up as down. The hero's own body runs it (body.ts).
import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, describe, expect, it } from 'vitest';
import { G_PLATFORM, G_WORLD, groups, Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { fromCar, Rides } from '../../src/core/rides';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { M } from '../../src/metrics';
import type { P3 } from '../../src/places/build';
import { place as square } from '../../src/places/dragon-gate-square/layout';
import { place } from '../../src/places/eighteen-steps/layout';
import { DOES, FLIGHTS, FOOT, GATE_JOIN, LIFE, spots, stairY, WIDE } from '../../src/places/eighteen-steps/plan';
import { place as taiping } from '../../src/places/taiping-ward/layout';
import { GATE, STEPS_JOIN } from '../../src/places/taiping-ward/plan';
import { place as throughTowerStation } from '../../src/places/through-tower-station/layout';
import { place as market } from '../../src/places/west-market/layout';
import { LINE_ID, openRides } from '../../src/world/open-rides';
import { Bot } from '../bot';
import { BLIND, say, sight, type Stretch } from '../ground/sight';
import { noWayDown, runAtWalls, runThrough } from './body';

const V = (p: P3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] }), HEART = spots['eighteen-steps:heart'], at = (n: string): P3 => spots[`eighteen-steps:${n}`], FOOT_AT: P3 = [-40, FOOT, 116], RANGE = 15;
let city: HandCity, nav: FlatNav;
beforeAll(async () => { city = new HandCity([{ ...place, spots: { ...spots, 'eighteen-steps:foot': FOOT_AT } }, taiping]); nav = new FlatNav(await bakeGround(city)); }, 120_000);
const way = (a: P3, b: P3): number => { const p = nav.path(nav.nearest(V(a), 1.5)!, nav.nearest(V(b), 1.5)!); if (!p || p.some((w) => w.drop)) return Infinity; let l = 0, o = V(a); for (const q of p) { l += Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z); o = q; } return l; };

describe('Eighteen Steps', () => {
  it('stands everything the story asks for on a floor, and walks to it from the train and back, with no drop', () => {
    expect(Object.entries(spots).filter(([, p]) => { const q = nav.nearest(V(p), 0.8); return !q || Math.abs(q.y - p[1]) > 0.3; }).map(([n]) => n)).toEqual([]);
    const IN = at('station'), far = Object.entries(spots).map(([n, p]) => `${n} ${way(IN, p).toFixed(0)} ${way(p, IN).toFixed(0)}`); console.log(far.join('\n')); expect(far.filter((l) => l.includes('Inf'))).toEqual([]);
  });
  it('joins Taiping Ward at the Water Gate, level, and both gates open when both are built', () => {
    expect(GATE_JOIN).toEqual({ at: STEPS_JOIN.at, wide: STEPS_JOIN.wide }); expect(GATE).toBe(FOOT);
    expect(way(at('station'), taiping.spots['taiping-ward:heart'])).toBeLessThan(260); expect(way(taiping.spots['taiping-ward:heart'], at('station'))).toBeLessThan(320);
  });
  it('shows the player each next thing of quest 4 with the marker hidden', () => {
    const list: Stretch[] = [
      { from: 'eighteen-steps:station', to: 'eighteen-steps:stair-high', what: 'the man who counts stairs, from the train' },
      { from: 'eighteen-steps:stair-high-2', to: 'eighteen-steps:heart', what: 'the board of the long landing, from Siu Ling', mark: 'long-landing' },
      { from: 'eighteen-steps:station', to: 'eighteen-steps:foot', what: 'the Water Gate at the bottom, from the train', mark: 'steps-foot' },
      { from: 'eighteen-steps:heart', to: 'eighteen-steps:foot', what: 'the Water Gate, from the long landing', mark: 'steps-foot' },
      { from: 'eighteen-steps:foot', to: 'eighteen-steps:station', what: 'the hook poles, from the foot', mark: 'pole-41' },
      { from: 'eighteen-steps:foot', to: 'eighteen-steps:station', what: 'the train’s green ring, from the foot', mark: 'station-mast' },
      { from: 'taiping-ward:heart', to: 'eighteen-steps:station', what: 'the stair back up, from Mr. Ho', mark: 'gate-stair' },
      { from: 'eighteen-steps:foot', to: 'eighteen-steps:station', what: 'the arch at the top, from the foot', mark: 'stair-arch' },
    ], seen = list.map((s) => sight(city, nav, s));
    for (const s of seen) console.log(say(s));
    expect(seen.slice(0, 4).filter((s) => !s.walk || !s.atStart || s.blind > BLIND).map(say)).toEqual([]); expect(seen.slice(4).filter((s) => !s.atStart).map(say)).toEqual([]);
  });
  it('is one stair: beside a flight there is nowhere to walk', () => {
    const home = nav.nearest(V(HEART), 1)!, bad: string[] = [];
    for (const { z: [a, c] } of FLIGHTS) for (let z = c + 1; z < a - 1; z += 2) for (let x = -54.5; x < -25; x += 1) if (x < WIDE.x[0] - 0.5 || x > WIDE.x[1] + 0.5) for (let y = stairY(z) - 8; y < stairY(z) + 24; y += 2) { const q = nav.nearest({ x, y, z }, 0.5); if (q && Math.abs(q.y - y) < 1.01 && nav.path(home, q)) bad.push(`${x} ${q.y.toFixed(1)} ${z}`); }
    expect(bad).toEqual([]);
  });
  it('is pulled up by the hook from the foot to the head, each ring in reach of the last', () => {
    const rings = place.build().anchors.filter((a) => a.id.startsWith('steps-up')).sort((a, b) => a.y - b.y); expect(rings.length).toBe(FLIGHTS.length * 2 + 1);
    // (from the foot of each flight, or from where the ring below it put you down)
    let from = { x: -36, y: FOOT, z: 119 }; const far = rings.map((r) => { const foot = FLIGHTS.find(({ z: [, c] }) => r.z - c < 10 && r.z > c && from.z < c + 1.5); if (foot) from = { x: -36, y: foot.y[1], z: foot.z[1] }; const d = Math.hypot(r.x - from.x, r.y - from.y - 1.2, r.z - from.z); from = { x: r.land!.x, y: r.land!.y, z: r.land!.z }; return `${r.id} ${d.toFixed(1)}`; });
    console.log(far.join(', ')); expect(far.filter((l) => { const d = Number(l.split(' ')[1]); return d > RANGE || d < 3; })).toEqual([]);
  });
  it('nobody walks 50 m without something to do', () => {
    const bad: string[] = [], floors = [...new Set(FLIGHTS.flatMap(({ y }) => y))];
    for (let z = 113; z < 243; z += 3) for (let x = -54; x < -25; x += 3) for (const y of [...new Set([...floors, stairY(z)])]) {
      const q = nav.nearest({ x, y, z }, 0.6); if (!q || Math.abs(q.y - y) > 0.4) continue;
      const near = Math.min(...DOES.map(([, p]) => { if (Math.hypot(p[0] - x, p[2] - z) > 25) return Infinity; const w = nav.path(q, nav.nearest(V(p), 1.5)!); let l = 0, o = { x, z }; if (!w) return Infinity; for (const c of w) { l += Math.hypot(c.x - o.x, c.z - o.z); o = c; } return l; })); if (near > 25) bad.push(`${x} ${y.toFixed(0)} ${z}: ${near.toFixed(0)}`);
    }
    expect(DOES.filter(([, p]) => !nav.nearest(V(p), 1.5)).map(([n]) => n)).toEqual([]); expect(bad).toEqual([]);
  });
  it('stands everybody on a floor, and keeps their ways clear', () => {
    const behind = ['sell', 'cook', 'lean'], bad = LIFE.spots.filter((s) => { const q = nav.nearest(V(s.at as P3), behind.includes(s.doing) ? 2.5 : 0.8); return !q || Math.abs(q.y - s.at[1]) > 0.35; }).map((s) => `${s.id} ${s.at.map((v) => v.toFixed(1))}`);
    for (const w of LIFE.ways) w.points.forEach((p, i) => { const c = w.points[i + 1]; if (c && !nav.lineClear(V(p as P3), V(c as P3))) bad.push(`${w.id} ${p.map((v) => v.toFixed(1))} to ${c.map((v) => v.toFixed(1))}`); });
    expect(bad).toEqual([]);
  });
});

describe('Eighteen Steps, under the hero', () => {
  it('is run from place to place, down to Taiping’s court and back up to the train, with no stop and the camera out of the walls', async () => {
    const T = taiping.spots['taiping-ward:heart'];
    expect(await runThrough(city, nav, [at('station'), ...['stair-top', 'dye-works', 'road-out', 'stair-high', 'stair-high-2', 'heart', 'cobbler', 'bench', 'brother-up', 'brother-down', 'back-stair'].map(at), T, at('station')])).toEqual([]);
  }, 120_000);
  it('holds whoever runs at its rails: nobody falls off, nobody is shut in', async () => { expect(await runAtWalls(city, nav, place, HEART)).toEqual([]); }, 120_000);
  it('lets whoever hooks up come down again', () => { expect(noWayDown(nav, place, HEART)).toEqual([]); });
  it('is a race of well under 45 seconds from Siu Ling to the long landing', () => { expect(way(at('stair-high-2'), HEART) / M.runSpeed).toBeLessThan(20); });
});

describe('the train to Eighteen Steps', () => {
  it('runs the whole line with all four places built, touches nothing, and puts a rider down on the platform', async () => {
    const places = [square, throughTowerStation, market, place], all = new HandCity(places), phys = await Physics.create(), world = new Place(phys, all.geo), rides = new Rides(phys, openRides(places)), ride = rides.get(LINE_ID);
    const bot = new Bot(world, V(at('station'))), h = bot.hero, bad = new Map<string, string>(), stops = new Set<string>(), shape = new RAPIER.Cuboid(1.55, 1.65, 4.5);
    const tick = (): void => { h.tick(bot.pad, bot.look); rides.tick(h); phys.step(); bot.pad.now += M.tick; };
    const meets = (): void => { for (const { pose } of ride.cars) { const c = fromCar(pose, { x: 0, y: 1.8, z: 0 }); phys.world.intersectionsWithShape(c, pose.rot, shape, (hit) => { const t = hit.translation(), k = [t.x, t.y, t.z].map((v) => v.toFixed(1)).join(); if (!bad.has(k)) bad.set(k, `${k} meets a car at ${[c.x, c.y, c.z].map((v) => v.toFixed(1)).join()}`); return bad.size < 50; }, undefined, groups(G_PLATFORM, G_WORLD)); } };
    // out to the Steps and back to the Market, where the rider gets on; then to the Steps again, standing still
    const last = ride.spec.stops.length - 1; let n = 0, steps = 0, boarded = false, pushed = 0;
    for (; n < 60 * 500; n++) {
      tick(); if (n % 3 === 0) meets();
      if (ride.at !== null) stops.add(ride.spec.stops[ride.at].id);
      if (!boarded && stops.size === last + 1 && ride.at === last - 1) { const c = ride.cars[1].pose; h.teleport({ x: c.x, y: c.y + 0.05, z: c.z }); boarded = true; continue; }
      if (boarded && ride.at !== last) { pushed = Math.max(pushed, Math.abs(h.pos.y - ride.cars[1].pose.y)); steps++; }
      if (boarded && ride.at === last && steps > 60) break;
    }
    for (let i = 0; i < 60; i++) tick();
    expect([...bad.values()]).toEqual([]); expect(stops.size).toBe(4); expect(boarded).toBe(true); expect(pushed).toBeLessThan(0.6);
    expect(Math.hypot(h.pos.x + 40, h.pos.z - 245)).toBeLessThan(1.5); bot.stick(0, -1); for (let i = 0; i < 60; i++) tick();
    expect(h.pos.z).toBeLessThan(242.5); expect(Math.abs(h.pos.y - place.spawn.at[1])).toBeLessThan(0.3);
  }, 120_000);
  it('takes along whoever stands on the middle line of a car, at every stop', async () => {
    const all = new HandCity([square, throughTowerStation, market, place]), phys = await Physics.create(), world = new Place(phys, all.geo), rides = new Rides(phys, openRides([square, throughTowerStation, market, place])), ride = rides.get(LINE_ID), bot = new Bot(world, V(at('station'))), h = bot.hero, left: string[] = [];
    for (let i = 0; i < ride.spec.stops.length; i++) for (const [c, car] of ride.cars.entries()) {
      ride.load({ reached: [], shut: [], at: ride.spec.stops[i].id }); rides.tick(h); phys.step(); const p = car.pose; h.teleport({ x: p.x, y: p.y + 0.05, z: p.z });
      for (let n = 0; n < 30; n++) { h.tick(bot.pad, bot.look); rides.tick(h); phys.step(); bot.pad.now += M.tick; }
      if (ride.aboard !== c) left.push(`${ride.spec.stops[i].id}, car ${c}: aboard ${ride.aboard}`);
    }
    expect(left).toEqual([]);
  }, 180_000);
});
