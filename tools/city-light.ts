// The light of a whole planned city, worked out before the page opens (pages/city): how much open sky each place sees, what the last sun
// and the noon sun reach, and what shop fronts, signs and lanterns throw on the streets. In cells of 4 m over the 512 m cube, by the same
// sums as the game's light (src/look/light/bake.ts). In the page it is two small pictures and no work: no lamp is lit there.
//
// Cost: about half a minute here, once a city.
import { Baker, LAMP, type Block } from '../src/look/light/bake';
import { Boxes, upright } from '../src/look/light/boxes';
import { drawnOf, type DrawnFile } from '../src/page/drawn';
import { cityOf, type CityFile } from '../src/page/pieces';
import type { Solid } from '../src/core/place';
import { CARDS } from '../src/zone/city/district';
import { BAKED, lightAt, stairLamps } from '../src/zone/city/stair-lamps';
import { SUNS, type CityLightFile } from '../pages/city/hours';

export const BLOCK: Block = { cell: 4, nx: 128, ny: 128, nz: 128 };
/** what gives light, by the number of its surface: its colour, how strong a lamp every few metres of it is, and how far it reaches, m */
const LAMPS: Record<number, { colour: readonly [number, number, number]; power: number; reach: number }> = {
  8: { colour: [1, 0.62, 0.32], power: 11, reach: 16 }, 13: { colour: [1, 0.55, 0.26], power: 5, reach: 11 },
  // (4, the signs: each in its own colour, tools/city-lamps.ts)
};
const half = (h: number): number => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023; return s * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024)); };

/** The lamps: one every 4 m along whatever shines, in its middle */
export function lampsOf(solids: readonly Solid[]): Float32Array {
  const out: number[] = [];
  for (const s of solids) {
    const l = s.paint && LAMPS[s.paint.as - 16]; if (!l) continue; const long = Math.max(s.hx, s.hz) * 2, n = Math.max(1, Math.round(long / 4)), yaw = s.rot ? 2 * Math.atan2(s.rot.y, s.rot.w) : 0, d = s.hx >= s.hz ? [Math.cos(yaw), -Math.sin(yaw)] : [Math.sin(yaw), Math.cos(yaw)];
    // (a small lantern gives less than a shop's whole front)
    const size = Math.min(1, Math.sqrt((long / n) * s.hy * 2) / 1.5);
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * long; out.push(s.x + d[0]! * t, s.y, s.z + d[1]! * t, l.reach, ...l.colour.map((c) => c * l.power * size), 0); }
  }
  return Float32Array.from(out);
}

export function lightOf(city: CityFile, drawn: DrawnFile, block = BLOCK, more: readonly { at: readonly number[]; colour: readonly number[]; power: number; reach: number }[] = []): CityLightFile & { cells: string } {
  const { nx, ny, nz, cell } = block, n = nx * ny * nz, low: [number, number, number] = [-nx / 2, 0, -nz / 2], solids = [...cityOf(city).geo.solids, ...drawnOf(drawn).solids], lamps = Float32Array.from([...lampsOf(solids), ...stairLamps(city.pieces, CARDS.flatMap((c) => c.covers ?? [])).flatMap((l) => { const { at, colour, power, reach } = lightAt(l); return [...at, reach, ...colour.map((c) => c * power * BAKED), 0]; }), ...more.flatMap((l) => [...l.at, l.reach, ...l.colour.map((c) => c * l.power), 0])]);
  const baker = new Baker(block, new Boxes(upright(solids)), new Map()), power = new Float32Array(256).fill(1), cells = new Uint8Array(n * 6);
  // (in steps, each picture for itself: so it packs to a third)
  const put = (picture: number, v: number, value: number, step: number): void => { cells[picture * n + v] = Math.min(255, Math.round((Math.max(0, value) * 255) / step) * step); };
  // (it keeps each cell by its place in the world: here the lowest is the first again)
  const at = (i: number, j: number, k: number): number => ((((k + low[2]) % nz + nz) % nz) * ny + j) * nx + (((i + low[0]) % nx + nx) % nx);
  const evening = baker.bake(low, lamps, power, { dir: SUNS.evening.dir, colour: SUNS.evening.colour });
  const each = (f: (from: number, to: number) => void): void => { for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f(at(i, j, k) * 4, (k * ny + j) * nx + i); };
  each((o, v) => { for (let c = 0; c < 3; c++) put(c, v, Math.sqrt((half(evening.lamps[o + c]!) + half(evening.bounce[o + c]!)) / SUNS.most), 4); put(3, v, half(evening.bounce[o + 3]!), 4); put(4, v, half(evening.lamps[o + 3]!), 17); });
  const noon = baker.bake(low, new Float32Array(0), power, { dir: SUNS.noon.dir, colour: [0, 0, 0] }); each((o, v) => { put(5, v, half(noon.lamps[o + 3]!), 17); });
  return { cell, n: [nx, ny, nz], low: [low[0] * cell, 0, low[2] * cell], lamps: lamps.length / LAMP, cells: Buffer.from(cells).toString('base64') };
}
