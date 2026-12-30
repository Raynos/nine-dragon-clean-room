import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { cut } from '../../src/core/ktx-cut';

it('fits six backlit neighbours in two rows of twelve poses each, with filtered steps for the phone', () => {
  const pic = new Uint8Array(readFileSync(new URL('../../src/look/painted/neighbours.ktx2', import.meta.url)));
  const view = new DataView(pic.buffer);
  const field = (byte: number) => view.getUint32(byte,true);
  expect(field(20)).toBe(12 * 144);
  expect(field(24)).toBe(6 * 2 * 168);
  expect(field(40)).toBe(11);
  // Two ETC1S sample descriptors, RGB and an independent distance
  // plane. Losing alpha here would draw a rectangle around each pose.
  expect(field(52)).toBe(60);
  expect(pic[field(48)+47]! & 15).toBe(15);
  expect(cut(pic)!.low.length).toBeLessThan(150_000);
  expect(pic.byteLength).toBeLessThan(350_000);
});
