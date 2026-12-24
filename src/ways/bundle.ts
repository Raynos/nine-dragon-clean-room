// The routes of a ground (later: of a district) as one file: a list of what is in it, every gate, and the tiles one after the other.
// Written by tools/zone/ways.mjs. A tile is unpacked when its cell comes in and let go when the cell goes.
import type { CellId } from '../core/space';
import type { Baked } from './bake';
import type { Gate, Gates } from './gates';
import { packed, packTile, spread, unpackTile, type Tile } from './tiles';

interface Head { tiles: Record<CellId, [at: number, bytes: number]>; /** its gates lie in thirteen rows of numbers after the tiles; in files from before 24 December they are written out here */ gates: Record<CellId, readonly [at: number, many: number] | (number | string)[][]> }
const cm = (v: number): number => Math.round(v * 100);

export function packWays(b: Baked): Uint8Array<ArrayBuffer> {
  const head: Head = { tiles: {}, gates: {} }, parts: ArrayBuffer[] = []; let at = 0;
  for (const [id, t] of b.tiles) { const p = packTile(t); head.tiles[id] = [at, p.byteLength]; parts.push(p); at += (p.byteLength + 3) & ~3; }
  for (const [id, { out: g }] of b.gates) {
    const rows = g.map((o) => { const a = [cm(o.a.x), cm(o.a.y), cm(o.a.z)], to = [cm(o.b.x), cm(o.b.y), cm(o.b.z)]; return [...a, o.from, ...o.cell.split(',').map(Number), ...to.map((v, k) => v - a[k]!), o.to, cm(o.cost), o.drop ? 1 : 0]; });
    const p = packed(Array.from({ length: 13 }, (_, k) => rows.map((r) => r[k]!)).flat(), 4); head.gates[id] = [at, g.length]; parts.push(p.buffer as ArrayBuffer); at += (p.byteLength + 3) & ~3;
  }
  const text = new TextEncoder().encode(JSON.stringify(head)), start = (4 + text.length + 3) & ~3, out = new Uint8Array(start + at);
  new Uint32Array(out.buffer, 0, 1)[0] = text.length; out.set(text, 4);
  let o = start; for (const p of parts) { out.set(new Uint8Array(p), o); o += (p.byteLength + 3) & ~3; }
  return out;
}

export class Ways {
  private readonly head: Head;
  private readonly start: number;
  constructor(private readonly file: ArrayBuffer) { const n = new Uint32Array(file, 0, 1)[0]; this.head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, n))) as Head; this.start = (4 + n + 3) & ~3; }
  get ids(): CellId[] { return Object.keys(this.head.tiles) as CellId[]; }
  /** a copy, so that a tile let go is memory given back */
  tile(id: CellId): Tile | null { const h = this.head.tiles[id]; return h ? unpackTile(this.file.slice(this.start + h[0], this.start + h[0] + h[1])) : null; }
  gates(id: CellId): Gates {
    const g = this.head.gates[id] ?? []; if (typeof g[0] === 'number') {
      const [at, n] = g as readonly [number, number], v = spread(new Uint8Array(this.file), this.start + at, n * 13), p = (i: number, k: number): number => v[k * n + i]!;
      return { out: Array.from({ length: n }, (_, i): Gate => ({ a: { x: p(i, 0) / 100, y: p(i, 1) / 100, z: p(i, 2) / 100 }, from: p(i, 3), cell: `${p(i, 4)},${p(i, 5)},${p(i, 6)}` as CellId, b: { x: (p(i, 0) + p(i, 7)) / 100, y: (p(i, 1) + p(i, 8)) / 100, z: (p(i, 2) + p(i, 9)) / 100 }, to: p(i, 10), cost: p(i, 11) / 100, ...(p(i, 12) ? { drop: true as const } : {}) })) };
    }
    const p = (q: (number | string)[], i: number) => ({ x: Number(q[i]) / 100, y: Number(q[i + 1]) / 100, z: Number(q[i + 2]) / 100 }); return { out: (g as (number | string)[][]).map((q): Gate => ({ a: p(q, 0), from: Number(q[3]), cell: q[4] as CellId, b: p(q, 5), to: Number(q[8]), cost: Number(q[9]) / 100, ...(q[10] ? { drop: true as const } : {}) })) };
  }
}
