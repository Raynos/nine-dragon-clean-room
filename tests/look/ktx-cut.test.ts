import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { cut, whole } from '../../src/core/ktx-cut';

const FILES = join(import.meta.dirname, '../../src/look/scans/files'), all = readdirSync(FILES).map((f) => new Uint8Array(readFileSync(join(FILES, f))));
it('every scanned surface is cut in two and comes together again byte for byte; without its sharpest step it is a third of the bytes', () => {
  let low = 0, bytes = 0;
  for (const f of all) { const two = cut(f)!; expect(Buffer.compare(whole(two.low, two.sharp), f)).toBe(0); low += two.low.length; bytes += f.length; }
  expect(low / bytes).toBeLessThan(.35);
});
it('the smaller one is a picture of its own: half as wide, one step fewer, every step inside the file', () => {
  const { low } = cut(all[0]!)!, v = new DataView(low.buffer), n = v.getUint32(40, true), was = new DataView(all[0]!.buffer, all[0]!.byteOffset);
  expect([v.getUint32(20, true), v.getUint32(24, true), n]).toEqual([was.getUint32(20, true) / 2, was.getUint32(24, true) / 2, was.getUint32(40, true) - 1]);
  expect(Number(v.getBigUint64(80, true) + v.getBigUint64(88, true))).toBe(low.length); expect(cut(low)).not.toBeNull();
});
it('leaves alone what it can\'t cut', () => { const one = all[0]!.slice(); new DataView(one.buffer).setUint32(40, 1, true); expect(cut(one)).toBeNull(); expect(cut(all[0]!.subarray(0, all[0]!.length - 1))).toBeNull(); });
