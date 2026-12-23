// The routes of a ground (later: of a district) as one file: a list of what is in it, every gate, and the tiles one after the other.
// Written by tools/zone/ways.mjs. A tile is unpacked when its cell comes in and let go when the cell goes.
import type { CellId } from '../core/space';
import type { Baked } from './bake';
import type { Gate, Gates } from './gates';
import { packTile, unpackTile, type Tile } from './tiles';

interface Head { tiles: Record<CellId, [at: number, bytes: number]>; gates: Record<CellId, (number | string)[][]> }
const cm = (v: number): number => Math.round(v * 100);

export function packWays(b: Baked): Uint8Array<ArrayBuffer> {
  const head: Head = { tiles: {}, gates: {} }, parts: ArrayBuffer[] = []; let at = 0;
  for (const [id, t] of b.tiles) { const p = packTile(t); head.tiles[id] = [at, p.byteLength]; parts.push(p); at += (p.byteLength + 3) & ~3; }
  for (const [id, g] of b.gates) head.gates[id] = g.out.map((o) => [cm(o.a.x), cm(o.a.y), cm(o.a.z), o.from, o.cell, cm(o.b.x), cm(o.b.y), cm(o.b.z), o.to, cm(o.cost), o.drop ? 1 : 0]);
  const text = new TextEncoder().encode(JSON.stringify(head)), start = (4 + text.length + 3) & ~3, out = new Uint8Array(start + at);
  new Uint32Array(out.buffer, 0, 1)[0] = text.length; out.set(text, 4);
  for (const [i, [o]] of Object.values(head.tiles).entries()) out.set(new Uint8Array(parts[i]), start + o);
  return out;
}

export class Ways {
  private readonly head: Head;
  private readonly start: number;
  constructor(private readonly file: ArrayBuffer) { const n = new Uint32Array(file, 0, 1)[0]; this.head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, n))) as Head; this.start = (4 + n + 3) & ~3; }
  get ids(): CellId[] { return Object.keys(this.head.tiles) as CellId[]; }
  /** a copy, so that a tile let go is memory given back */
  tile(id: CellId): Tile | null { const h = this.head.tiles[id]; return h ? unpackTile(this.file.slice(this.start + h[0], this.start + h[0] + h[1])) : null; }
  gates(id: CellId): Gates { const p = (g: (number | string)[], i: number) => ({ x: Number(g[i]) / 100, y: Number(g[i + 1]) / 100, z: Number(g[i + 2]) / 100 }); return { out: (this.head.gates[id] ?? []).map((g): Gate => ({ a: p(g, 0), from: Number(g[3]), cell: g[4] as CellId, b: p(g, 5), to: Number(g[8]), cost: Number(g[9]) / 100, ...(g[10] ? { drop: true as const } : {}) })) }; }
}
