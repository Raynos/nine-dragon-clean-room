import { expect, test } from 'vitest';
// @ts-expect-error JavaScript from the production page probe
import { inventoryBytes, repeatedArrays, sameTransfer, warmedAssets, workerTransfer } from '../../tools/v3/pocket-meter.mjs';

test('a worker reuse requires the exact completed response during this cold navigation', () => {
  const row = { key: 'a-2', url: 'http://localhost/assets/house-AbCd1234.webp', status: 200, bytes: 345, start: 11, end: 14 };
  const hit = { ...row, disk: true, at: 20 }, seen = new Map([[row.key, row]]);
  expect(workerTransfer(seen, hit, 10)).toEqual(row);
  expect(workerTransfer(seen, hit, 12)).toBeNull();
  for (const change of [{ key: 'b-1' }, { url: row.url + '?x' }, { status: 304 }, { disk: false }, { bytes: 0 }, { bytes: 344 }, { at: 13 }])
    expect(workerTransfer(seen, { ...hit, ...change }, 10)).toBeNull();
  for (const change of [{ status: 404 }, { end: 9 }, { start: 8 }, { key: 'e-1' }, { bytes: 344 }])
    expect(workerTransfer(new Map([[row.key, { ...row, ...change }]]), hit, 10)).toBeNull();
});

test('the inventory counts each backing array once and compares actual bytes between samples', () => {
  const p = new Float32Array(3072), different = p.slice();
  different[18] = 1;
  const one = (name: string, a: Float32Array) => ({
    object: { name, geometry: { attributes: { position: { array: a, itemSize: 3 } } } },
  });
  const set = [one('jacket', p), one('its shadow', p), one('neighbour', p.slice()), one('shirt', different)];
  expect(repeatedArrays(set)).toEqual({
    distinct: p.byteLength * 3, copied: p.byteLength, by: { 'neighbour / position': p.byteLength },
  });
});

test('a disk hit counts as same-page reuse only after the exact URL transferred on this page', () => {
  const url = 'http://localhost/assets/city-abcdef01.land';
  const reply = { status: 200, url, fromDiskCache: true };
  const bytes = new Map<string, number>();
  expect(sameTransfer(bytes, reply)).toBe(false);
  bytes.set(url, 0); expect(sameTransfer(bytes, reply)).toBe(false);
  bytes.set(url, 74128); expect(sameTransfer(bytes, reply)).toBe(true);
  for (const changed of [{ url: url + '?other' }, { status: 304 }, { fromServiceWorker: true },
    { fromDiskCache: false }, { fromPrefetchCache: true }])
    expect(sameTransfer(bytes, { ...reply, ...changed })).toBe(false);
});

test('only assets transferred on the first page and reused on the second count as warm', () => {
  const bundle = 'http://127.0.0.1:54102/assets/one-BPTbk90z.js';
  const other = 'http://127.0.0.1:54102/assets/city-637e72e0.js';
  const file = 'http://127.0.0.1:54102/films/actual.city.v1.gz';
  const previous = new Map([[bundle, 12], [file, 55], [other, 0]]);
  const cached = [bundle, bundle, 'data:image/jpeg,33', file, other, 'http://127.0.0.1:54102/assets/extra-NMET2xx6.js'];
  expect(warmedAssets(previous, cached.map(url => ({ url })))).toEqual([bundle]);
  expect(warmedAssets(previous, [{ url: other }])).toEqual([]);
});

test('the device inventory keeps shared draws, omitted references and texture layers apart', () => {
  const index = {}, skin = {}, gone = {}, spare = {}, texture = {
    isTexture: true, isDataArrayTexture: true, image: { width: 128, height: 256, depth: 5 },
  };
  const objects = [
    { name: 'shirt', geometry: { attributes: { skinIndex: skin, retired: gone }, index } },
    { name: 'shirt shadow', geometry: { attributes: { skinIndex: skin }, index } },
  ];
  const bytes = new WeakMap<object, unknown>([
    [index, { size: 6 }], [skin, { size: 48 }], [spare, { size: 90 }], [texture, 655360],
  ]);
  const textures = [texture, texture, gone].map(x => new WeakRef(x));
  const r = {
    info: { memoryMap: bytes },
    _objects: { _renderObjects: objects.map(object => ({
      object, _bindings: [{ bindings: [{ isSampledTexture: true, texture }] }],
    })) },
    _attributes: { _tracked: [skin, index, spare].map(x => new WeakRef(x)) },
    _textures: { _tracked: textures },
  };
  const report = inventoryBytes(r);
  expect(report.attributes).toEqual({ 'shirt / skinIndex': 48, 'shirt / index': 6, unassigned: 90 });
  expect(report.textures).toEqual({ 'array 128×256×5': 655360 });
  expect(report.sources).toEqual([
    { name: 'array 128×256×5', bytes: 655360, owners: ['shirt', 'shirt shadow'] },
  ]);
  expect(report.totals).toEqual({ textures: 655360, attributes: 144 });
  expect(JSON.stringify(report)).not.toContain('retired');
});

test('a street still on the card during handover counts once across colour and shadow', () => {
  const index = { count: 24 }, position = { count: 16 }, aRun = {}, batch = {
    isBatchedMesh: true, id: 14, name: 'a brick wall', geometry: { index, attributes: { position, aRun } },
    unusedVertexCount: 3, unusedIndexCount: 7,
  };
  const memoryMap = new WeakMap<object, unknown>([
    [index, { size: 48 }], [position, { size: 192 }], [aRun, { size: 64 }],
  ]);
  const r = {
    info: { memoryMap },
    _objects: { _renderObjects: [{ object: batch }, { object: batch }] },
    _attributes: { _tracked: [] }, _textures: { _tracked: [] },
  };
  expect(inventoryBytes(r).walls).toEqual([{
    id: 14, owner: 'a brick wall', vertices: 16, spare: 3, indices: 24, free: 7, rain: 64, bytes: 304,
  }]);
  memoryMap.delete(index); memoryMap.delete(position); memoryMap.delete(aRun);
  expect(inventoryBytes(r).walls).toEqual([]);
});
