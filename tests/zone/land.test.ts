// The city's land, cut beforehand: what is read is what was written, and the city that is out has its file.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import { packLand, unpackLand, type Land } from '../../src/zone/city/land';

test('what is read is what was written', () => {
  const cells: Land = new Map([['1,-2,3', { verts: [0, 1.5, 2, 3, 4, 5, 6, 7, 8.25], idx: [0, 1, 2] }], ['4,0,0', { verts: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4], idx: [0, 1, 2, 0, 2, 3] }]]) as Land;
  const back = unpackLand(packLand(cells).buffer as ArrayBuffer); expect([...back.keys()]).toEqual([...cells.keys()]);
  for (const [id, c] of cells) { expect([...back.get(id)!.verts as Float32Array]).toEqual(c.verts); expect([...back.get(id)!.idx as Uint16Array]).toEqual(c.idx); }
});
test('the city that is out has its land cut (node tools/zone/new-city.mjs)', () => {
  const path = new URL(`../../src/zone/city/land/${now.city}.land`, import.meta.url); expect(existsSync(path)).toBe(true);
  const b = gunzipSync(readFileSync(path)), land = unpackLand(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); expect(land.size).toBeGreaterThan(100);
  for (const c of land.values()) for (const i of c.idx as Uint16Array) if (i * 3 >= c.verts.length) throw new Error('an index past the last corner');
});
