// The city's land, cut into its cells beforehand (tools/zone/land.mjs): its rock is one shape for everybody, and cutting it while he waits took
// longer than all the rest of the city together. Read here and written here, so that the two can't differ.
//
// The file, packed with gzip: how many cells; for each one its three numbers, how many corners and how many indices; then all corners (three
// 32-bit floats each), then all indices (16 bits, counted within their cell).
import type { TriCol } from '../../core/physics';
import type { CellId } from '../../core/space';
import { landFile } from './files';

export type Land = ReadonlyMap<CellId, TriCol>;

export function packLand(cells: Land): Uint8Array {
  const all = [...cells], corners = all.reduce((n, [, c]) => n + c.verts.length, 0), indices = all.reduce((n, [, c]) => n + c.idx.length, 0), head = 4 + all.length * 20;
  const bytes = new Uint8Array(head + corners * 4 + indices * 2), view = new DataView(bytes.buffer), verts = new Float32Array(bytes.buffer, head, corners), idx = new Uint16Array(bytes.buffer, head + corners * 4, indices);
  view.setInt32(0, all.length, true); let v = 0, i = 0;
  for (const [n, [id, c]] of all.entries()) {
    if (c.verts.length / 3 > 65535) throw new Error(`cell ${id} has ${c.verts.length / 3} corners, more than 16 bits can count`);
    [...id.split(',').map(Number), c.verts.length / 3, c.idx.length].forEach((x, k) => view.setInt32(4 + n * 20 + k * 4, x, true));
    verts.set(c.verts, v); idx.set(c.idx, i); v += c.verts.length; i += c.idx.length;
  }
  return bytes;
}
export function unpackLand(file: ArrayBuffer): Land {
  const view = new DataView(file), many = view.getInt32(0, true), head = 4 + many * 20, cells = new Map<CellId, TriCol>(), rows = Array.from({ length: many }, (_, n) => Array.from({ length: 5 }, (_, k) => view.getInt32(4 + n * 20 + k * 4, true)) as [number, number, number, number, number]);
  let v = head, i = head + rows.reduce((n, r) => n + r[3] * 12, 0);
  for (const [x, y, z, corners, indices] of rows) { cells.set(`${x},${y},${z}` as CellId, { verts: new Float32Array(file, v, corners * 3), idx: new Uint16Array(file, i, indices) }); v += corners * 12; i += indices * 2; }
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
