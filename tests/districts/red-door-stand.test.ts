// Between a playbill stand and the theatre's steps lay a gap one body wide, and the arrow pointed through the stand's end: whoever came down off the wall's base there hung for 75 s, at mission 4's very beginning. The stand is gone, and this holds the corner free
// (24 December 2026). With the city's own solids, wherever the city's file is there.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { besideSteps, inCity, STOOP } from '../../src/districts/red-door/doorway';
import { shapes } from '../../src/districts/red-door/shapes';
import { spot } from '../../src/look/street/where';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Mmo } from '../../src/mmo/state';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { Wide } from '../../src/ways/wide';
import { EVERY } from '../../src/zone/city/district';
import { shuts } from '../../src/zone/city/edge';
import { unpackLand } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import part from '../../src/zone/open/road';

const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('whoever comes down in the corner beside the theatre\'s steps walks away towards the street, and past the clothes rail', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY); const near = (b: Solid): boolean => Math.hypot(b.x - 168.5, b.z - 46.5) < Math.hypot(b.hx, b.hz) + 6 && b.y + b.hy > 190 && b.y - b.hy < 197;
  const solids = [...(builtCity(file, places as never).geo.solids as Solid[]), ...shapes({ phone: false }).ground.solids, ...STOOP.map((b) => ({ ...inCity(b), tone: 'wall' }) as Solid)].filter((b) => !b.edge && near(b)), place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 192, z: 0 } });
  for (const [, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer)) place.phys.addStatic([], tris); place.phys.step(); place.phys.refreshQueries(); const held: string[] = []; let spots = 0;
  /** where the arrow points from there: the street before the steps */ const STREET = [168.5, 48] as const, runs = (h: Climber, at: readonly [number, number] | null, s: number): boolean => { const pad = new CodePad(); h.roams = true; for (let t = 0; t < s; t += M.tick) { pad.now += M.tick; const a = at ? Math.atan2(at[0] - h.pos.x, at[1] - h.pos.z) : 0, look = { yaw: a + Math.PI, pitch: 0 }; if (at) pad.world(Math.sin(a), Math.cos(a), look); h.tick(pad, look); place.phys.step(); if (at && Math.hypot(h.pos.x - at[0], h.pos.z - at[1]) < 1) return true; } return false; };
  for (let x = 168; x < 169.7; x += .15) for (let z = 45.2; z < 47.2; z += .15) {
    const hero = new Climber(place, { x, y: 192.9, z }, 0); runs(hero, null, .8); const at = { ...hero.pos }; if (at.y > 192.3) continue; spots++; if (!runs(hero, STREET, 4)) held.push(`${at.x.toFixed(2)} ${at.z.toFixed(2)}, stands at ${hero.pos.x.toFixed(2)} ${hero.pos.z.toFixed(2)}`);
  }
  /* (and before the floors know what stands there the arrow points straight on: past the clothes rail he has to get by himself. On a slow machine he stood at it for six seconds) */ for (const [x, z] of [[167.5, 45.7], [168, 45], [167.2, 46]] as const) { const hero = new Climber(place, { x, y: 192.1, z }, 0); spots++; if (!runs(hero, [164.5, 43.5], 3)) held.push(`${x} ${z} past the rail, stands at ${hero.pos.x.toFixed(2)} ${hero.pos.y.toFixed(1)} ${hero.pos.z.toFixed(2)}`); }
  expect(spots).toBeGreaterThan(10); expect(held, `${held.length} of ${spots}`).toEqual([]);
}, 120_000);
// (and by nothing but the arrow: it pointed through the low wall from his very first spot, and on the way home through the other one)
it.skipIf(!existsSync(path))('the arrow leads him round the steps\' low walls and out of the corner beside them', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY); const near = (b: Solid): boolean => Math.hypot(b.x - 166, b.z - 42) < Math.hypot(b.hx, b.hz) + 22 && b.y + b.hy > 190 && b.y - b.hy < 197, set = shapes({ phone: false }).ground.solids.filter((b) => !b.edge && near(b));
  const solids = [...(builtCity(file, places as never).geo.solids as Solid[]).filter((b) => !b.edge && near(b)), ...set, ...STOOP.map((b) => ({ ...inCity(b), tone: 'wall' }) as Solid)], place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 192, z: 0 } }), { phys } = place;
  for (const [, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer)) phys.addStatic([], tris); phys.step(); phys.refreshQueries();
  const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer), all = new TileNav(), own = new TileNav(); for (const id of ways.ids) { const t = ways.tile(id); if (t) all.put(id, t); all.gates(id, ways.gates(id)); }
  for (const b of set) { const { min, max, on, core } = shuts(b); if (max.y > min.y) own.close(min, max, '', on, core); } besideSteps(own); const HOME = [169.7, 192.4, 48.8] as const, UP = [160.5, 192.1, 26.6] as const, held: string[] = [];
  for (const [from, to] of [[HOME, UP], [[171.4, 192.05, 50.4], HOME], [[172.5, 192.05, 51.6], HOME], ...[[168.2, 45.3], [168.4, 45.1], [168.9, 45.1], [169.5, 45.4], [168.7, 46], [168, 45], [167.6, 45.6], [166.7, 45.9]].map(([x, z]) => [[x!, 192.05, z!], UP] as const)] as const) {
    const [x, y, z] = to, goal = { x, y, z }, hero = new Climber(place, { x: from[0]!, y: from[1]!, z: from[2]! }, 0), pad = new CodePad(), mmo = new Mmo(); hero.roams = true; mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
    for (const id of own.loaded) own.drop(id); const wide = new Wide(own, ways, 90); while (!wide.tick(hero.pos)); const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: own, trips: all.trips }, phys }, visit: { quests: { done: () => true } } } as never))!; let t = 0;
    for (let k = 0; t < 15 && Math.hypot(hero.pos.x - x, hero.pos.z - z) > 1.2; t += M.tick, k++) { pad.now += M.tick; if (k % 15 === 0) { while (!wide.tick(hero.pos)); run.tick!(.25); own.work(1e6); } const at = mmo.roads[0]?.at ?? goal, a = Math.atan2(at.x - hero.pos.x, at.z - hero.pos.z), look = { yaw: a + Math.PI, pitch: 0 }; if (k > 3) pad.world(Math.sin(a), Math.cos(a), look); hero.tick(pad, look); phys.step(); }
    if (process.env.TIMES) console.log(`TIMES ${from.join(' ')} -> ${to.join(' ')}: ${t.toFixed(1)} s`);
    if (t >= 15) held.push(`${from.join(' ')}, stands at ${hero.pos.x.toFixed(1)} ${hero.pos.z.toFixed(1)}`);
  }
  expect(held).toEqual([]);
}, 120_000);
// (25 December 2026: the tailor's table stood in the only passage, and mission 3 before it for 75 s; and Red Thread leapt at him over the rail, on to a floor that no way leads to)
it.skipIf(!existsSync(path))('past the tailor\'s table he walks both ways, and no enemy who leaps at him there lands where no way leads', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY); const near = (b: Solid): boolean => Math.hypot(b.x - 178, b.z - 64) < Math.hypot(b.hx, b.hz) + 18 && b.y + b.hy > 190 && b.y - b.hy < 197, set = shapes({ phone: false }).ground.solids.filter((b) => !b.edge && near(b));
  const solids = [...(builtCity(file, places as never).geo.solids as Solid[]).filter((b) => !b.edge && near(b)), ...set], place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 192, z: 0 } }), held: string[] = [];
  for (const [, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer)) place.phys.addStatic([], tris); place.phys.step(); place.phys.refreshQueries();
  for (const [a, b] of [[37, 30.5], [30.5, 37]] as const) for (const q of [6.4, 6.7, 7]) {
    const [x, , z] = spot(a, q), [tx, , tz] = spot(b, q), hero = new Climber(place, { x, y: 192.12, z }, 0), pad = new CodePad(), yaw = Math.atan2(tx - x, tz - z), look = { yaw: yaw + Math.PI, pitch: 0 }; hero.roams = true;
    for (let t = 0; t < 3; t += M.tick) { pad.now += M.tick; pad.world(Math.sin(yaw), Math.cos(yaw), look); hero.tick(pad, look); place.phys.step(); } const got = (hero.pos.x - x) * Math.sin(yaw) + (hero.pos.z - z) * Math.cos(yaw); if (got < 6.5) held.push(`from ${a} at ${q}: ${got.toFixed(1)} m`);
  }
  expect(held).toEqual([]);
  const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer), all = new TileNav(); for (const id of ways.ids) { const t = ways.tile(id); if (t) all.put(id, t); all.gates(id, ways.gates(id)); } for (const b of set) { const { min, max, on, core } = shuts(b); if (max.y > min.y) all.close(min, max, '', on, core); }
  const [hx, hy, hz] = spot(31, 6.5), hers = all.nearestId({ x: hx, y: hy, z: hz }, 1), got = new Set([hers]), todo = [hers], loose = new Set<string>(); while (todo.length) for (const g of all.beside(todo.pop()!)) if (g >= 0 && !got.has(g)) { const p = all.point(g); if (Math.hypot(p.x - hx, p.z - hz) < 25) { got.add(g); todo.push(g); } }
  let asked = 0; for (let s = 28; s <= 37; s += .2) for (let q = 5.2; q <= 7.5; q += .2) { const [x, y, z] = spot(s, q), n = all.nearestId({ x, y, z }, 1.5); asked++; if (n >= 0 && !got.has(n)) loose.add(Object.values(all.point(n)).map((v) => v.toFixed(1)).join(' ')); } expect(hers).toBeGreaterThanOrEqual(0); expect(asked).toBeGreaterThan(500); expect([...loose]).toEqual([]);
}, 120_000);
