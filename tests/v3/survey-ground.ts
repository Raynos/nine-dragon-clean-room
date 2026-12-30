// Walk the same cut triangles as CityGround. A custom city needs its own rock cut from the file instead.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import now from '../../pages/city/now.json';
import type { Packed } from '../../src/page/city-file';
import { columns, standing } from '../../src/zone/city/bake';
import { unpackLand, type Land } from '../../src/zone/city/land';

const current = '.vite/films/' + now.file.split('/').pop()!;
export const film = process.env.CITY ?? current;
let land: Land | undefined;
export function pavement(cols: ReturnType<typeof columns>) {
  const city = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  if (film === current && !land) {
    const bytes = gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`));
    land = unpackLand(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer);
  }
  return standing(city, cols, land);
}
