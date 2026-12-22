// What pages/city makes public of the planned city: the plan's words must stay behind (tools/city-page.mjs).
import { expect, it } from 'vitest';
import { cityOf, type CityFile } from '../../src/page/pieces';
import { joinMesh } from '../../src/page/cells';
import { withDrawn, type DrawnFile } from '../../src/page/drawn';
import places from '../../pages/city/places.json';
import now from '../../pages/city/now.json';
// @ts-expect-error a tool in plain JavaScript
import { fewer, plain, words } from '../../tools/city-page.mjs';
// @ts-expect-error a tool in plain JavaScript
import { worse } from '../../tools/city-next.mjs';

const piece = (id: string, g: string, y: number) => ({ id, g, kind: 'slab', own: 'under', dist: 7, shape: 'box', c: [0, y, 0], size: [20, 0.4, 20], yaw: 0, on: ['rock'], mat: 'steel', plan: { lean: ['a secret of the story'] }, look: { surface: 0, colour: [1, 1, 1], glow: 0, seed: 3 } });
const foot = Array.from({ length: 141 }, (_, i) => [-18, i - 70]);
const ROCK = { floor: 40, lean: 0.09, banks: [{ name: 'W', foot, tops: [52], lips: foot.map(() => [2]) }], river: { line: [[20, -80], [14, 0]], half: 5, bed: 35, north: 1.3 }, gorge: { line: [[14, 0], [14, 80]], half: 6, bed: 25, south: 0.7, stair: { wide: 3, long: 26, from: 2, to: 24 } }, shaft: { x: 10, z: 3, r: 9, bed: 12 } };
const city = { city: 'abcdef01', counts: { pieces: 3 }, places: [{ id: 'the-grave' }], pieces: [piece('grave.floor', 'grave', 80), piece('grave.roof', 'grave', 84), piece('hearth', 'hearth', 90)], land: { step: 1, n: 3, heights: [1, 2, 3], rock: ROCK, rooms: [] as never[], rooms_note: 'a note', water: [] } };
const drawn = { city: 'abcdef01', counts: { rows: 1, bars: 1 }, rows: [[0, 11, 0, 1, 1, 1, 0, 3, 0, 1]], bars: [[0, 11, 0, 0, 12, 0, 0.1, 2, 0]] };

it('leaves no word of the plan in the file', () => {
  const is = plain(city, drawn);
  expect([...words({ ...is, city: { ...is.city, city: '' }, drawn: { ...is.drawn, city: '' } })]).toEqual([]);
  expect(JSON.stringify(is)).not.toMatch(/grave|hearth|secret|note|under/);
  // (and the look for words does find them where they are)
  expect([...words(city)]).toEqual(expect.arrayContaining(['grave', 'hearth', 'a secret of the story']));
});

it('keeps the pieces of one building together, and the page builds the same ground from it', () => {
  const is = plain(city, drawn) as { city: CityFile; drawn: DrawnFile };
  expect(is.city.pieces.map((p) => p.g)).toEqual(['0', '0', '1']);
  const bare = (file: CityFile) => { const b = cityOf(file); return b.geo.solids.map(({ of: _, ...s }) => s); };
  expect(bare(is.city)).toEqual(bare(city as unknown as CityFile));
  expect(withDrawn(cityOf(is.city), is.city, is.drawn).geo.solids.length).toBeGreaterThan(3);
});

it('carries every colour to the corners of the mesh, and the windows of homes with it', () => {
  const home = { ...piece('homes', 'hearth', 90), shape: 'homes', kind: 'shell', size: [12, 9, 6], look: { surface: 1, colour: [0.25, 0.09, 0.04], glow: 0, seed: 1 }, homes: { first: 0.5, storey: 3 } };
  const is = plain({ ...city, counts: { pieces: 4 }, pieces: [...city.pieces, home] }, drawn, true) as { city: CityFile; drawn: DrawnFile; palette: number[] };
  const box = cityOf(is.city).geo.solids.find((s) => s.piece === 3)!, at = is.palette[box.paint!.tint];
  expect([at >> 16, (at >> 8) & 255, at & 255].map((v) => (v / 255) ** 2)).toEqual([expect.closeTo(0.25, 1), expect.closeTo(0.09, 1), expect.closeTo(0.04, 1)]);
  // its bottom is at 85.5 m and its first storey at 86: 2 m over a whole number of threes, eight twelfths
  expect(box.paint!.as).toBe(64 + 8);
  const mesh = joinMesh([box], undefined, [0, 0, 0]), kinds = new Set(Array.from({ length: 24 }, (_, i) => mesh.nrm[i * 4 + 3])), windows = Array.from({ length: 24 }, (_, i) => mesh.paint![i * 3 + 1]);
  expect([...kinds]).toEqual([72]); expect(Math.max(...windows)).toBe(4); expect(Math.min(...windows)).toBe(0);
  // without colours nothing changes
  expect(joinMesh([{ ...box, paint: undefined }], undefined, [0, 0, 0]).paint).toBeUndefined();
});

it('keeps to 256 colours, the commonest exact and the others near', () => {
  const all = Array.from({ length: 9000 }, (_, i) => ((i * 7919) % 0xffffff)), { list, of } = fewer([...all, ...Array(50).fill(0x5a6c7e)]);
  expect(list.length).toBe(256); expect(list[of.get(0x5a6c7e)]).toBe(0x5a6c7e); expect(new Set(all.map((c) => of.get(c))).size).toBeGreaterThan(100);
});

it('refuses painted parts of another city', () => { expect(() => plain(city, { ...drawn, city: '00000000' })).toThrow(/of city 00000000/); });

it('names its file by the city in it, and every place once', () => {
  expect(now.file.split('/').pop()).toMatch(new RegExp(`^${now.city}-[0-9a-f]{8}\\.city\\.gz$`));
  expect(new Set(places.map((p) => p.id)).size).toBe(places.length); expect(places[0].id).toBe('start');
});

it('takes a newer city only when its storm is passed and no way or place is lost', () => {
  const on = { ways: [7, 8], places: [23, 44] }, files = { pieces: 'a', coloured: 'b' }, good = { storm: { passed: true }, ways: [8, 8], places: [23, 44], files };
  expect(worse(on, good)).toEqual([]);
  expect(worse(on, { ...good, ways: [7, 9] })).toEqual([]); expect(worse(on, { ...good, ways: [6, 9] })).toEqual([expect.stringContaining('6 of 9 ways')]);
  expect(worse(on, { ...good, storm: { passed: null } })).toEqual([expect.stringContaining('not been run')]);
  expect(worse(on, { ...good, storm: { passed: false }, places: [22, 44] })).toEqual([expect.stringContaining('failed'), expect.stringContaining('22 of 44')]);
  expect(worse(on, { ...good, files: { pieces: 'a', coloured: null } })).toEqual([expect.stringContaining('coloured')]);
});
