// No shut front of the plain city stands in the opening of a room one walks into: a district that draws the house round its rooms itself must hide the city's (card.ts, `covers`), all of it. A house
// half a metre higher than the box stayed, and its rusty door was drawn across an open barber's.
// (it needs the city's file: node tools/films.mjs .vite/films --city)
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { BoxCol } from '../../src/core/physics';
import { builtCity, type Packed } from '../../src/page/city-file';
import { hollowed, ROOMS } from '../../src/zone/city/cuts-now';
import { EVERY, inside, spread } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';

const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('the city draws no house of its own before a room of The Well', () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file, EVERY); const solids = hollowed(builtCity(file, places as never).geo.solids) as BoxCol[], card = EVERY.find((c) => c.id === 'the-well')!, rooms = ROOMS.filter((r) => r.group === card.id), out: string[] = [];
  let met = 0;
  for (const { id, box } of rooms) for (const b of new Set(solids.map((q) => q.was).filter((q) => q !== undefined))) {
    const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = box.x - b.x, dz = box.z - b.z; if (Math.abs(Math.cos(yaw) * dx - Math.sin(yaw) * dz) > b.hx || Math.abs(Math.sin(yaw) * dx + Math.cos(yaw) * dz) > b.hz || Math.abs(box.y - b.y) > b.hy) continue;
    met++; if (![...card.covers ?? [], ...card.gone ?? []].some((k) => inside(spread(b), k))) out.push(`${id}: a house up to y ${(b.y + b.hy).toFixed(1)}`);
  }
  expect(rooms.length).toBeGreaterThan(40); expect(met).toBeGreaterThan(40); expect(out).toEqual([]);
});
