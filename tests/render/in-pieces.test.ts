// How shapes go up on a phone (src/render/in-pieces.ts): the same bytes in small pieces, and on a computer nothing is touched.
import { expect, it } from 'vitest';
import { inPieces, PIECE, SMALL, type Device } from '../../src/render/in-pieces';

const VERTEX = 32, WRITTEN = 8;
function chip(): { device: Device; asked: object[]; pieces: number[]; there: Map<object, Uint8Array> } {
  const asked: object[] = [], pieces: number[] = [], there = new Map<object, Uint8Array>();
  const device: Device = {
    createBuffer(o) { asked.push({ ...o }); const lies = new Uint8Array(o.size), b = { getMappedRange: () => { if (!o.mappedAtCreation) throw new Error('not mapped'); return lies.buffer; }, unmap: () => undefined }; there.set(b, lies); return b; },
    queue: { writeBuffer(to, at, from, start, bytes) { pieces.push(bytes); there.get(to)!.set(new Uint8Array(from, start, bytes), at); } },
  };
  return { device, asked, pieces, there };
}
/** as three does it: asks, writes into it, lets go (nodes: WebGPUAttributeUtils.createAttribute) */
const sends = (device: Device, from: Uint8Array, usage = VERTEX | WRITTEN): object => { const o = { size: from.length, usage, mappedAtCreation: true, label: 'walls' }, b = device.createBuffer(o); o.size = 0; new Uint8Array(b.getMappedRange()).set(from); b.unmap(); return b; };
const shape = (n: number): Uint8Array => Uint8Array.from({ length: n }, (_, i) => (i * 31 + (i >> 9)) & 255), same = (a: Uint8Array, b: Uint8Array): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

it('leaves a computer as it was, the very same function', () => {
  const { device, asked, pieces, there } = chip(), was = device.createBuffer; inPieces({ backend: { device } }, false); expect(device.createBuffer).toBe(was);
  const from = shape(3 * PIECE), b = sends(device, from); expect(asked).toEqual([{ size: from.length, usage: VERTEX | WRITTEN, mappedAtCreation: true, label: 'walls' }]); expect(pieces).toEqual([]); expect(same(there.get(b)!, from)).toBe(true);
});
it('brings every byte to its place on a phone, never more than a piece at once', () => {
  const { device, asked, pieces, there } = chip(); inPieces({ backend: { device } }, true);
  const from = shape(2 * PIECE + 4096), b = sends(device, from); expect(same(there.get(b)!, from)).toBe(true); expect(pieces).toEqual([PIECE, PIECE, 4096]); expect(asked).toEqual([{ size: from.length, usage: VERTEX | WRITTEN, mappedAtCreation: false, label: 'walls' }]);
});
it('lets small ones, and those that nobody may write into, go three\'s own way', () => {
  const { device, asked, pieces } = chip(); inPieces({ backend: { device } }, true); sends(device, shape(SMALL)); sends(device, shape(2 * PIECE), VERTEX); expect(pieces).toEqual([]); expect(asked.every((o) => (o as { mappedAtCreation: boolean }).mappedAtCreation)).toBe(true);
});
it('does without a chip of this kind', () => { expect(() => { inPieces({ backend: {} }, true); }).not.toThrow(); });
