// Lists of numbers, laid out so that the server's gzip makes them small, and put back here to the last bit. A file of points and triangles hardly shrinks as it is: its
// numbers differ, but each only a little from the one before. So each is written as that difference, all low bytes first and then all high ones.
// The heads (tools/packed-heads.ts packs them while the site is built) went from 1,415 to 1,020 KB each on the wire, all sizes together. In the repository and on a development server the files lie as they are.
//
// The file: MARK, how long the plain one is, how many lists; for each its place, its bytes, how many bytes a number has, how many numbers a point has, and how it is
// written (0 as it was, 1 as differences); then the lists. Whatever lies between them in the plain file is zero.

/** a list in the plain file. `width`: bytes of a number. `step`: numbers of a point, each is told from the same one of the point before */
export interface Run { at: number; bytes: number; width: 1 | 2; step: number }
export const MARK = 0x314b504e, HEAD = 12, ROW = 12;

const plain = (file: Uint8Array, r: Run): Uint8Array | Uint16Array => { const own = file.slice(r.at, r.at + r.bytes); return r.width === 1 ? own : new Uint16Array(own.buffer); };

export function differences(file: Uint8Array, r: Run): Uint8Array {
  const from = plain(file, r), n = from.length, out = new Uint8Array(r.bytes), rows = Math.ceil(n / r.step), bits = 32 - 8 * r.width; if (n % r.step) throw new Error(`${n} numbers can't be points of ${r.step}`);
  for (let i = 0; i < n; i++) { const d = ((from[i]! - (from[i - r.step] ?? 0)) << bits) >> bits, z = (d << 1) ^ (d >> 31), to = Math.floor(i / r.step) + (i % r.step) * rows; out[to] = z; if (r.width === 2) out[n + to] = z >> 8; }
  return out;
}
/** `size`: how small something gets on the wire, which says how each list is written */
export function pack(file: Uint8Array, runs: readonly Run[], size: (bytes: Uint8Array) => number): Uint8Array {
  const rest = file.slice(); for (const r of runs) rest.fill(0, r.at, r.at + r.bytes); if (rest.some((b) => b)) throw new Error('something in this file is in none of its lists');
  const start = HEAD + runs.length * ROW, out = new Uint8Array(start + runs.reduce((n, r) => n + r.bytes, 0)), head = new DataView(out.buffer); head.setUint32(0, MARK, true); head.setUint32(4, file.length, true); head.setUint32(8, runs.length, true); let to = start;
  for (const [i, r] of runs.entries()) {
    const as = file.subarray(r.at, r.at + r.bytes), by = differences(file, r), how = size(by) < size(as) ? 1 : 0, at = HEAD + i * ROW;
    head.setUint32(at, r.at, true); head.setUint32(at + 4, r.bytes, true); out.set([r.width, r.step, how, 0], at + 8); out.set(how ? by : as, to); to += r.bytes;
  }
  return out;
}
/** The plain file. One that was never packed comes back as it is */
export function unpack(file: ArrayBuffer): ArrayBuffer {
  if (file.byteLength < HEAD) return file; const head = new DataView(file); if (head.getUint32(0, true) !== MARK) return file;
  const lists = head.getUint32(8, true), from = new Uint8Array(file), out = new Uint8Array(head.getUint32(4, true)); let at = HEAD + lists * ROW;
  for (let l = 0; l < lists; l++) {
    const h = HEAD + l * ROW, to = head.getUint32(h, true), bytes = head.getUint32(h + 4, true), width = from[h + 8]!, step = from[h + 9]!;
    if (!from[h + 10]) out.set(from.subarray(at, at + bytes), to);
    else if (width === 1) { const rows = bytes / step; for (let s = 0; s < step; s++) { let v = 0; for (let i = 0, p = at + s * rows, q = to + s; i < rows; i++, p++, q += step) { const z = from[p]!; v += (z >>> 1) ^ -(z & 1); out[q] = v; } } }
    else { const n = bytes / 2, rows = n / step; for (let s = 0; s < step; s++) { let v = 0; for (let i = 0, p = at + s * rows, q = to + s * 2; i < rows; i++, p++, q += step * 2) { const z = from[p]! | from[p + n]! << 8; v += (z >>> 1) ^ -(z & 1); out[q] = v; out[q + 1] = v >> 8; } } }
    at += bytes;
  }
  return out.buffer;
}
