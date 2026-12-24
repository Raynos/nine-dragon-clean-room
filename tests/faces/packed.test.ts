import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { pack, unpack, type Run } from '../../src/core/packed';
import { packHead } from '../../tools/packed-heads';

const HEADS = resolve(import.meta.dirname, '../../src/faces/heads'), size = (b: Uint8Array): number => gzipSync(b, { level: 6 }).length;

test('lists of every kind come out as they went in, at the ends of what a number can hold too', () => {
  const file = new Uint8Array(64), view = new DataView(file.buffer); [0, 65535, 1, 32768, 32767, 0].forEach((v, i) => view.setUint16(i * 2, v, true)); [-128, 127, 0, -1, 5, 6].forEach((v, i) => view.setInt8(16 + i, v)); for (let i = 0; i < 20; i++) view.setInt16(24 + i * 2, i * 700 - 7000, true);
  const runs: Run[] = [{ at: 0, bytes: 12, width: 2, step: 3 }, { at: 16, bytes: 6, width: 1, step: 2 }, { at: 24, bytes: 40, width: 2, step: 1 }];
  for (const always of [0, 1]) { let n = 0; const p = pack(file, runs, () => (always ? n++ % 2 : 1)); expect(new Uint8Array(unpack(p.slice().buffer))).toEqual(file); }
});
test('a plain file is left alone, and one with something nobody has listed is refused', () => {
  const plain = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]).buffer; expect(unpack(plain)).toBe(plain); expect(() => pack(new Uint8Array(plain), [{ at: 0, bytes: 12, width: 2, step: 3 }], size)).toThrow('none of its lists');
});
// (every seventh: the build packs and compares all of them)
test('a head is packed whole, and a third smaller on the wire (packHead compares it to the last bit)', () => {
  let was = 0, is = 0, n = 0;
  for (const who of readdirSync(HEADS)) for (const f of ['close', 'play', 'far', 'hair']) { const path = join(HEADS, who, `${f}.bin`); if (!existsSync(path) || n++ % 7) continue; was += size(readFileSync(path)); is += size(packHead(path)); }
  expect(n).toBeGreaterThan(100); expect(is / was).toBeLessThan(.7);
});
