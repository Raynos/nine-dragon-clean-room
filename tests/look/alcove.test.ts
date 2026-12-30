import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { cut, whole } from '../../src/core/ktx-cut';
import { ROOMS } from '../../src/look/parts/panes';
import { LEFT, RIGHT } from '../../src/look/parts/alcove';

it('gives every painted room two different returns and puts the right fittings in each', () => {
  const fit = (id: number) => [LEFT,RIGHT].map(side => (side >>> (id*2)) & 3);
  for (const id of Object.values(ROOMS)) {
    expect(id).toBeLessThan(16);
    expect(new Set(fit(id)).size).toBe(2);
  }
  expect(fit(ROOMS.bedroom)).toContain(0);
  expect(fit(ROOMS.kitchen)).toContain(1);
  expect(fit(ROOMS.noodleShop)).toContain(1);
  expect(fit(ROOMS.tailor)).toContain(2);
  expect(fit(ROOMS.repairs)).toContain(3);
  expect(fit(ROOMS.workshop)).toContain(3);
});

it('packs the existing rooms above the shops in one texture with all twelve levels', () => {
  const data = new Uint8Array(readFileSync(new URL('../../src/look/painted/interiors.ktx2',import.meta.url)));
  const field = (at: number) => new DataView(data.buffer).getUint32(at,true);
  expect([field(20),field(24),field(40)]).toEqual([1536,2048,12]);
  expect(data.byteLength).toBeLessThan(780_000);
  expect(cut(data)!.low.length).toBeLessThan(350_000);
});

it('streams four 512-square walls without paying for the closest view up front', () => {
  const data = new Uint8Array(readFileSync(new URL('../../src/look/painted/alcoves.ktx2',import.meta.url)));
  const field = (at: number) => new DataView(data.buffer).getUint32(at,true);
  expect([field(20),field(24),field(40)]).toEqual([1024,1024,11]);
  const {low, sharp} = cut(data)!;
  expect(low.length).toBeLessThan(120_000);
  expect(data.byteLength).toBeLessThan(270_000);
  expect(Buffer.compare(whole(low,sharp),data)).toBe(0);
});
