import { existsSync, readFileSync } from 'node:fs';
import { deflateRawSync, gunzipSync, gzipSync } from 'node:zlib';
import { isDeepStrictEqual } from 'node:util';
import { afterEach, expect, it, vi } from 'vitest';
import now from '../../pages/city/now.json';
import { fetchCity, type Packed } from '../../src/page/city-file';
import { cityAt, isPacked, packCity, packedName, unpackCity } from '../../src/page/city-pack';

const size = (b: Uint8Array): number => deflateRawSync(b, { level: 6 }).length, words = (b: Uint8Array): string => Buffer.from(b).toString('base64');
const again = (file: Packed): Packed => { const back = unpackCity(packCity(file, size)); if (file.light) back.light!.cells = words(back.light!.cells as Uint8Array); return back; };
const box = (id: string, more: object = {}): object => ({ id, kind: '', g: '12', dist: 0, shape: 'box', c: [1.125, -7, 250.001], size: [3, .35, 6], yaw: -33.75, look: { surface: 0, tint: 3 }, ...more });
const small = (pieces: object[]): Packed => ({ city: { city: 'x', counts: { pieces: pieces.length }, pieces, land: { water: [] } }, drawn: { city: 'x', counts: { rows: 3, bars: 1 }, tints: true, rows: [[1.25, -3, 9.99, 1, 2, 3, 90, 7, 0, 1], [1.25, -3.01, 9.99, 1, 2, 3, 90, 7, 0, 2, .75, 0, .5], [0, 0, 0, 1, 1, 1, 0, 0, 0, 0]], bars: [[1, 2, 3, 4, 5, 6, .1, 8, 3]] },
  seen: null, palette: [0xff00ff], light: { cell: 4, n: [2, 2, 2], low: [0, 0, 0], lamps: 1, cells: words(Uint8Array.from({ length: 48 }, (_, i) => (i * 97) % 256)) } }) as unknown as Packed;

it('gives the same city back: numbers of every size, names, what only some pieces have, and lists in lists', () => {
  const file = small([box('0'), box('1', { mat: 'steel', ends: [[1, 2, 3], [-46.1, 215, -7.3]], thick: [2.4, .08] }), box('roof-7', { arch: [15.719350683881437, 0, 1e-9], yaw: 1e9 }), box('3', { mat: 'timber', steps: { n: 4, first: [1, 2, 3], uneven: [] }, note: null })]);
  expect(again(file)).toEqual(file); expect(again({ ...file, light: undefined })).toEqual({ ...file, light: undefined });
});
// (a part of it: the publishing step packs the whole city and compares all of it, tools/films.mjs)
it('gives a part of the real city back, in half the bytes', { skip: !existsSync(`.vite/films/${now.file.split('/').pop()!}`) }, () => {
  const all = JSON.parse(gunzipSync(readFileSync(`.vite/films/${now.file.split('/').pop()!}`)).toString()) as Packed, file = { ...all, light: undefined, city: { ...all.city, pieces: all.city.pieces.slice(46000, 50000) }, drawn: { ...all.drawn, rows: all.drawn.rows.slice(-4000), bars: all.drawn.bars.slice(0, 4000) } } as Packed;
  expect(isDeepStrictEqual({ ...unpackCity(packCity(file, size)), light: undefined }, file)).toBe(true); expect(size(packCity(file, size)) / size(new TextEncoder().encode(JSON.stringify(file)))).toBeLessThan(.6);
});

afterEach(() => { vi.unstubAllGlobals(); });
it('is read from whichever of the two files the site has, and says how much of it has come', async () => {
  const file = small([box('0')]), plain = gzipSync(JSON.stringify(file)), packed = gzipSync(packCity(file, size)), it = { file: 'https://x.y/z/878defec-a805d49a.city.gz', bytes: 9e9 }, asked: string[] = [];
  expect(packedName('878defec-a805d49a.city.gz')).toBe('878defec-a805d49a.city.v1.gz'); expect(cityAt(it, '../films')).toBe('../films/878defec-a805d49a.city.gz'); expect(isPacked(new TextEncoder().encode(JSON.stringify(file)))).toBe(false);
  for (const bytes of [plain, packed]) { vi.stubGlobal('fetch', async (url: string) => { asked.push(url); return new Response(new Uint8Array(bytes), { headers: { 'content-length': String(bytes.length) } }); }); const far: number[] = [], got = await fetchCity(it, '../films', (k) => far.push(k)); expect(got.city.pieces).toEqual(file.city.pieces); expect(got.drawn.rows).toEqual(file.drawn.rows); expect(far.at(-1)).toBe(1); }
});
