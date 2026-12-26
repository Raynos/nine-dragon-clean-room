// Between the yard with the fruit stall and the strip along the neighbour's wall the ground is torn open, 12 m deep and more, and whoever walked beside the arrow fell in. The stallkeeper's boards lie over it now
// (26 December 2026, src/districts/red-door/crack.ts). With his real body in the real city: he crosses them from both sides, all along, and falls without them.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { crackSolids, LAID } from '../../src/districts/red-door/crack';
import { shapes as yard } from '../../src/districts/mask-yard/shapes';
import { shapes } from '../../src/districts/red-door/shapes';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { placed } from '../../src/zone/city/bake';
import { bodyOf } from '../../src/zone/city/bodies';
import { EVERY, spread } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import { bodiesOfRail, sideRails } from '../../src/zone/city/side-rails';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { undress } from '../../src/zone/city/undress';
import { folk } from '../../src/zone/folk/folk';

const path = `.vite/films/${now.file.split('/').pop()!}`, SLOPE = 29.7 * Math.PI / 180, /** along the crack, and off it towards the yard */ spot = (along: number, off: number): readonly [number, number] => [138 + Math.sin(SLOPE) * along - Math.cos(SLOPE) * off, 2.4 + Math.cos(SLOPE) * along + Math.sin(SLOPE) * off];

test('the boards lie on both sides, no two neighbours are alike, and no gap between them takes a foot', () => {
  expect(LAID.length).toBeGreaterThan(20);
  LAID.forEach((b, i) => { expect(b.near).toBeLessThan(-.1); const next = LAID[i + 1]; if (!next) return; expect(next.along - next.wide / 2 - b.along - b.wide / 2).toBeLessThan(.05); expect(`${next.wide.toFixed(3)} ${(next.far - next.near).toFixed(2)}`).not.toBe(`${b.wide.toFixed(3)} ${(b.far - b.near).toFixed(2)}`); });
});
test('nobody of the city\'s people stands on them or walks over them', () => {
  const { stands, rounds = [] } = folk(), all = [...stands.map(({ id, at }) => ({ id, at })), ...rounds.flatMap(({ id, along }) => along.slice(1).flatMap((b, i) => { const a = along[i]!, n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .3) || 1; return Array.from({ length: n + 1 }, (_, k) => ({ id, at: { x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, z: a.z + (b.z - a.z) * k / n } })); }))];
  expect(all.length).toBeGreaterThan(300); expect(all.filter(({ at }) => Math.abs(at.y - 192) < 1.5 && crackSolids().some((s) => Math.hypot(at.x - s.x, at.z - s.z) < s.hx + .8)).map(({ id }) => id)).toEqual([]);
});
it.skipIf(!existsSync(path))('he crosses them from the yard and from the strip, walking and dodging, and falls in without them', async () => {
  const near = (b: Solid): boolean => { const { hx, hy, hz } = spread(b); return Math.abs(b.x - 139.8) < hx + 9 && Math.abs(b.z - 5.6) < hz + 9 && Math.abs(b.y - 192) < hy + 16; }, file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY);
  const boards = new Set(crackSolids().map((b) => JSON.stringify([b.x, b.z]))), solids = [...builtCity(file, places as never).geo.solids as Solid[], .../* (the yard's own railing at its south end) */ placed(yard({ phone: false })), ...roofSolids(JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[], undefined, EVERY), ...shapes({ phone: false }).ground.solids.filter((b) => !boards.has(JSON.stringify([b.x, b.z]))), ...(await sideRails()).filter((r) => r.of === 'red-door').flatMap((r) => bodiesOfRail(r).map(bodyOf))].filter((b) => !b.edge && near(b));
  const place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 192, z: 0 } }), { phys } = place; for (const [, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer)) phys.addStatic([], tris);
  const laid = phys.addStatic(crackSolids()), step = (): void => { phys.step(); phys.refreshQueries(); }; step();
  /** from one side to the other: how far below he gets, and how near he comes to where he is going */
  const cross = (along: number, from: number, to: number, dodge: boolean): { low: number; left: number } | null => {
    const [x, z] = spot(along, from), [tx, tz] = spot(along, to), f = phys.cast(x, 193, z, 0, -1, 0, 1.6); if (!f || 193 - f.t > 192.2 || [0, 1, 2, 3].some((k) => phys.cast(x, 192.9, z, Math.cos(k * Math.PI / 2), 0, Math.sin(k * Math.PI / 2), .35))) return null;
    const h = new Climber(place, { x, y: 193 - f.t + .05, z }, 0), pad = new CodePad(), a = Math.atan2(tx - x, tz - z), look = { yaw: a + Math.PI, pitch: 0 }; h.roams = true; let low = 0, left = 9;
    /* (past his goal he is through: he ran on across the yard and down the steps at its far end) */ for (let t = 0, n = 0; t < 3 && left > .5 && low < 3 && Math.hypot(h.pos.x - x, h.pos.z - z) < Math.hypot(tx - x, tz - z) + 1.2; t += M.tick, n++) { pad.now += M.tick; if (n > 8) pad.world(Math.sin(a), Math.cos(a), look); if (dodge && n === 12) pad.press('dodge'); if (n === 17) pad.release('dodge'); h.tick(pad, look); step(); low = Math.max(low, 192 - h.pos.y); left = Math.min(left, Math.hypot(h.pos.x - tx, h.pos.z - tz)); }
    phys.removeCapsule(h.cap); step(); return { low, left };
  };
  const bad: string[] = []; let fell = 0; const ran = { yard: 0, strip: 0 };
  const every = (say: (name: string, r: { low: number; left: number }) => void): void => { for (let along = .8; along < 6.7; along += .2) for (const side of ['yard', 'strip'] as const) for (const dodge of [false, true]) { /* (the fruit stall and its people stand in the yard: from the first place there with room) */ const r = [1.5, 1.8, 2.1, 2.5, 3].reduce<ReturnType<typeof cross>>((was, off) => was ?? (side === 'yard' ? cross(along, off, -.7, dodge) : cross(along, -.7, off, dodge)), null); if (r) say(`${along.toFixed(1)} from the ${side}${dodge ? ', a dodge' : ''}: ${r.low.toFixed(1)} m down, ${r.left.toFixed(1)} m left`, r); } };
  every((name, r) => { ran[name.includes('the yard') ? 'yard' : 'strip']++; if (r.low > .25 || r.left > .6) bad.push(name); }); expect(ran.yard).toBeGreaterThan(12); expect(ran.strip).toBeGreaterThan(12); expect(bad).toEqual([]);
  /** he only stands there, over the crack: how far below that he is after a second. (Straight across he often gets over without boards as well: his hands catch the far edge. And where the crack is narrower than he is he sticks: it is as wide as a metre only at its four bays) */
  const stand = ([along, off]: readonly [number, number]): number => { const [x, z] = spot(along, off), h = new Climber(place, { x, y: 192.12, z }, 0), pad = new CodePad(); h.roams = true; let low = 0; for (let t = 0; t < 1.2 && low < 3; t += M.tick) { pad.now += M.tick; h.tick(pad, { yaw: 0, pitch: 0 }); step(); low = Math.max(low, 192 - h.pos.y); } phys.removeCapsule(h.cap); step(); return low; };
  const over = Array.from({ length: 39 }, (_, k) => .8 + k * .15).flatMap((along) => [.3, .5].map((off) => [along, off] as const)); expect(over.map(stand).filter((low) => low > .1)).toEqual([]);
  laid.setEnabled(false); step(); for (const p of over) if (stand(p) > 2) fell++; if (process.env.SAYS) console.log(`without boards he falls at ${fell} of ${over.length} places`); expect(fell).toBeGreaterThan(5);
}, 120_000);
