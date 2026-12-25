// Between the playbill stand and the theatre's steps lay a gap one body wide, and the arrow pointed through the stand's end: whoever came down off the wall's base there hung for 75 s, at mission 4's very beginning
// (24 December 2026). With the city's own solids, wherever the city's file is there.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { inCity, STOOP } from '../../src/districts/red-door/doorway';
import { shapes } from '../../src/districts/red-door/shapes';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { EVERY } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';

const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('whoever comes down between the playbill stand and the steps walks away towards the street', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY); const near = (b: Solid): boolean => Math.hypot(b.x - 168.5, b.z - 46.5) < Math.hypot(b.hx, b.hz) + 6 && b.y + b.hy > 190 && b.y - b.hy < 197;
  const solids = [...(builtCity(file, places as never).geo.solids as Solid[]), ...shapes({ phone: false }).ground.solids, ...STOOP.map((b) => ({ ...inCity(b), tone: 'wall' }) as Solid)].filter((b) => !b.edge && near(b)), place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 192, z: 0 } });
  for (const [, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer)) place.phys.addStatic([], tris); place.phys.step(); place.phys.refreshQueries(); const held: string[] = []; let spots = 0;
  /** where the arrow points from there: the street before the steps */ const STREET = [168.5, 48] as const, runs = (h: Climber, at: readonly [number, number] | null, s: number): boolean => { const pad = new CodePad(); h.roams = true; for (let t = 0; t < s; t += M.tick) { pad.now += M.tick; const a = at ? Math.atan2(at[0] - h.pos.x, at[1] - h.pos.z) : 0, look = { yaw: a + Math.PI, pitch: 0 }; if (at) pad.world(Math.sin(a), Math.cos(a), look); h.tick(pad, look); place.phys.step(); if (at && Math.hypot(h.pos.x - at[0], h.pos.z - at[1]) < 1) return true; } return false; };
  for (let x = 168; x < 169.7; x += .15) for (let z = 45.2; z < 47.2; z += .15) {
    const hero = new Climber(place, { x, y: 192.9, z }, 0); runs(hero, null, .8); const at = { ...hero.pos }; if (at.y > 192.3) continue; spots++; if (!runs(hero, STREET, 4)) held.push(`${at.x.toFixed(2)} ${at.z.toFixed(2)}, stands at ${hero.pos.x.toFixed(2)} ${hero.pos.z.toFixed(2)}`);
  }
  expect(spots).toBeGreaterThan(10); expect(held, `${held.length} of ${spots}`).toEqual([]);
}, 120_000);
