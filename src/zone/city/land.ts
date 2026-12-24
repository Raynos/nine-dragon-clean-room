// The city's land, cut into its cells beforehand (tools/zone/land.mjs): its rock is one shape for everybody, and cutting it while he waits took
// longer than all the rest of the city together. Read here and written here, so that the two can't differ.
//
// The file, packed with gzip: how many cells; for each one its three numbers, how many corners and how many indices; then all corners and all indices, exact to the bit, but laid out so that gzip
// finds much more to leave out (0.6 MB instead of 1.3): of each number only how far it is from the one before it, and the first bytes of all numbers together, then all second ones and so on.
import type { TriCol } from '../../core/physics';
import type { CellId } from '../../core/space';
import { landFile } from './files';

export type Land = ReadonlyMap<CellId, TriCol>;

const HEAD = (many: number): number => 4 + many * 20, SIGN = (d: number): number => (d << 1) ^ (d >> 31), BACK = (z: number): number => (z >>> 1) ^ -(z & 1);
export function packLand(cells: Land): Uint8Array {
  const all = [...cells], C = all.reduce((n, [, c]) => n + c.verts.length / 3, 0), I = all.reduce((n, [, c]) => n + c.idx.length, 0), head = HEAD(all.length), bytes = new Uint8Array(head + C * 12 + I * 2), view = new DataView(bytes.buffer);
  view.setInt32(0, all.length, true); const was = [0, 0, 0]; let v = 0, i = head + C * 12;
  for (const [n, [id, c]] of all.entries()) {
    if (c.verts.length / 3 > 65535) throw new Error(`cell ${id} has ${c.verts.length / 3} corners, more than 16 bits can count`);
    [...id.split(',').map(Number), c.verts.length / 3, c.idx.length].forEach((x, k) => view.setInt32(4 + n * 20 + k * 4, x, true));
    const bits = new Int32Array(new Float32Array(c.verts).buffer); for (let k = 0; k < bits.length; k += 3, v++) for (let a = 0; a < 3; a++) { const x = bits[k + a]!, d = SIGN((x - was[a]!) | 0); was[a] = x; for (let b = 0; b < 4; b++) bytes[head + (a * 4 + b) * C + v] = d >>> (8 * b); }
    // (an index: how far back from the first corner not yet used)
    let next = 0; for (let k = 0; k < c.idx.length; k++) { const x = c.idx[k]!, d = next - x; bytes[i] = d; bytes[i + I] = d >> 8; i++; if (x >= next) next = x + 1; }
  }
  return bytes;
}
export function unpackLand(file: ArrayBuffer): Land {
  const view = new DataView(file), b = new Uint8Array(file), many = view.getInt32(0, true), head = HEAD(many), rows = Array.from({ length: many }, (_, n) => Array.from({ length: 5 }, (_, k) => view.getInt32(4 + n * 20 + k * 4, true)) as [number, number, number, number, number]);
  const C = rows.reduce((n, r) => n + r[3], 0), I = rows.reduce((n, r) => n + r[4], 0), bits = new Int32Array(C * 3), verts = new Float32Array(bits.buffer), idx = new Uint16Array(I), cells = new Map<CellId, TriCol>();
  for (let a = 0; a < 3; a++) { const p = head + a * 4 * C; let was = 0; for (let n = 0; n < C; n++) { was = (was + BACK(b[p + n]! | b[p + C + n]! << 8 | b[p + 2 * C + n]! << 16 | b[p + 3 * C + n]! << 24)) | 0; bits[n * 3 + a] = was; } }
  let v = 0, i = 0; const q = head + C * 12;
  for (const [x, y, z, corners, indices] of rows) {
    let next = 0; for (let n = i; n < i + indices; n++) { const is = (next - (b[q + n]! | b[q + I + n]! << 8)) & 65535; idx[n] = is; if (is >= next) next = is + 1; }
    cells.set(`${x},${y},${z}` as CellId, { verts: verts.subarray(v, v + corners * 3), idx: idx.subarray(i, i + indices) }); v += corners * 3; i += indices;
  }
  return cells;
}

/** the land of that city, or null: then it is cut on the spot, which takes some seconds */
const begun = new Map<string, Promise<Land | null>>();
/** asked for early (early.ts): whoever asks next gets the same, once */
export function landAhead(city: string): Promise<Land | null> { let p = begun.get(city); if (!p) { begun.set(city, p = landOf(city)); p.catch(() => { begun.delete(city); }); } return p; }
export async function landOf(city: string): Promise<Land | null> {
  const had = begun.get(city); if (had) { begun.delete(city); return had; }
  const url = landFile(city), answer = url ? await fetch(url) : null; if (!answer?.ok || !answer.body) { console.warn(`no land cut beforehand for the city ${city}`); return null; }
  return unpackLand(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
