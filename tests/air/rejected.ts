// The city the owner rejected on 21 December 2026, because it floated while every test was green. A copy of its finished shapes,
// taken from the running game before its code is deleted (B3, B14):
//   rejected-solid.bin   all 7,118 boxes the hero could bump into, exactly
//   rejected-drawn.bin   what it drew: every piece 10 m long or more, exactly (188 thousand of its 3.8 million triangles)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import { Heap, type Shapes } from '../../tools/air/shapes.ts';

/** numbers were kept column by column and byte by byte, which packs best */
function unpack(file: string, w: number): Float32Array {
  const p = brotliDecompressSync(readFileSync(join(import.meta.dirname, file))), out = new Uint8Array(p.length), n = p.length / 4 / w; let k = 0;
  for (let c = 0; c < w; c++) for (let y = 0; y < 4; y++) for (let i = 0; i < n; i++) out[(i * w + c) * 4 + y] = p[k++];
  return new Float32Array(out.buffer);
}
/** its ground is not drawn: the bottom of the world is at 0 m */
export const FLOOR = 0;
export function rejectedSolid(): Shapes {
  const q = unpack('rejected-solid.bin', 10), h = new Heap();
  for (let i = 0; i < q.length; i += 10) h.box({ x: q[i], y: q[i + 1], z: q[i + 2], hx: q[i + 3], hy: q[i + 4], hz: q[i + 5], rot: { x: q[i + 6], y: q[i + 7], z: q[i + 8], w: q[i + 9] } });
  return h.done();
}
export const rejectedDrawn = (): Shapes => new Heap().triangles(unpack('rejected-drawn.bin', 9)).done();
