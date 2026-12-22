// What pages/city makes public of the planned city: the plan's words must stay behind (tools/city-page.mjs).
import { expect, it } from 'vitest';
import { cityOf, type CityFile } from '../../src/page/pieces';
import { withDrawn, type DrawnFile } from '../../src/page/drawn';
import places from '../../pages/city/places.json';
import now from '../../pages/city/now.json';
// @ts-expect-error a tool in plain JavaScript
import { plain, words } from '../../tools/city-page.mjs';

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

it('refuses painted parts of another city', () => { expect(() => plain(city, { ...drawn, city: '00000000' })).toThrow(/of city 00000000/); });

it('names its file by the city in it, and every place once', () => {
  expect(now.file.split('/').pop()).toMatch(new RegExp(`^${now.city}-[0-9a-f]{8}\\.city\\.gz$`));
  expect(new Set(places.map((p) => p.id)).size).toBe(places.length); expect(places[0].id).toBe('start');
});
