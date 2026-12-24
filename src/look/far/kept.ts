// The order of a tile out of the visit before. The same corners always come out in the same order (hand-over.ts), and a square full of them takes a worker half a
// minute, in which all of it is drawn whole. So what the worker found is kept in the browser, by a sum over all that goes into it: not the tile, which the page has
// anyway, but which corner comes where, how each gets thin, and the lists. One corner more or a new build, and it is worked out as ever.
import type * as THREE from 'three/webgpu';
import type { Row, Shelf } from '../light/first';
import type { Plain } from './cells';
import { placed, type Level, type Many, type Ordered } from './hand-over';

/** ms: a store that takes longer than this has nothing */
const WAIT = 400;
/** so many tiles at once in the browser: the oldest go */
export const TILES = 1500;
const bytes = (a: ArrayBufferView): Uint8Array<ArrayBuffer> => new Uint8Array(a.buffer as ArrayBuffer, a.byteOffset, a.byteLength);
const run = (all: readonly Uint8Array[]): Uint8Array<ArrayBuffer> => { const to = new Uint8Array(all.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of all) { to.set(a, at); at += a.length; } return to; };
const through = (b: ArrayBuffer | Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream): Promise<ArrayBuffer> => new Response(new Blob([b]).stream().pipeThrough(by as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer();
/** Each number as the step from the one before it, and first all their low bytes, then all the next ones: the lists run on from corner to corner, and pack to a fraction that way */
function steps(a: Int32Array | Uint32Array | Uint16Array): Uint8Array<ArrayBuffer> {
  const n = a.length, w = a.BYTES_PER_ELEMENT, rest = 32 - w * 8, to = new Uint8Array(n * w); let was = 0;
  for (let i = 0; i < n; i++) { const d = ((a[i]! - was) << rest) >> rest, z = (d << 1) ^ (d >> 31); was = a[i]!; for (let k = 0; k < w; k++) to[k * n + i] = z >>> (k * 8); } return to;
}
function again<T extends Int32Array | Uint32Array | Uint16Array>(b: Uint8Array, to: T): T {
  const n = to.length, w = to.BYTES_PER_ELEMENT; let was = 0;
  for (let i = 0; i < n; i++) { let z = 0; for (let k = 0; k < w; k++) z |= b[k * n + i]! << (k * 8); was = (was + ((z >>> 1) ^ -(z & 1))) | 0; to[i] = was; } return to;
}

/** `build`: the worker's own script, whose name goes with what is in it */
export class Kept {
  constructor(private readonly shelf: Shelf | null, private readonly build: string) {}
  /** the sum over all that an order comes from; null: there is no store */
  async key({ attrs, index }: Plain, many?: Many): Promise<string | null> {
    if (!this.shelf) return null; const told = new TextEncoder().encode(JSON.stringify([this.build, many ?? null, index.BYTES_PER_ELEMENT, index.length, ...attrs.map((a) => [a.name, a.size, a.normalized, a.array.constructor.name, a.array.length])]));
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', run([told, bytes(index), ...attrs.map((a) => bytes(a.array))])))].map((n) => n.toString(16).padStart(2, '0')).join('');
  }
  /** the same tile in the order it had, or null */
  async had(key: string | null, g: THREE.BufferGeometry): Promise<Ordered | null> {
    if (!key || !this.shelf) return null; let late: ReturnType<typeof setTimeout> | undefined;
    try {
      const row = await Promise.race([this.shelf.get(key), new Promise<undefined>((r) => { late = setTimeout(() => r(undefined), WAIT); })]); if (!row) return null;
      const all = await through(row.all, new DecompressionStream('gzip')), [a = 0, b = 0, c = 0, d = 0, e = 0] = row.long, n = g.attributes.position!.count; if (all.byteLength !== a + b + c + d + e || b !== a || a > n * 4 || e % (4 * 128)) return null;
      const from = again(new Uint8Array(all, 0, a), new Int32Array(a / 4)), far = new Int8Array(all.slice(a, a + b)), lists = again(new Uint8Array(all, a + b, c), n > 65535 ? new Uint32Array(c / 4) : new Uint16Array(c / 2)), starts = new Uint32Array(all.slice(a + b + c, a + b + c + d)), counts = new Uint32Array(all.slice(a + b + c + d)), levels: Level[] = [];
      for (let i = 0; i * 2 < starts.length; i++) levels.push({ from: starts[i * 2]!, start: starts[i * 2 + 1]!, counts: counts.slice(i * 128, (i + 1) * 128) });
      return { geometry: placed(g, from, far, lists), levels };
    } catch { return null; } finally { clearTimeout(late); }
  }
  /** (a copy of its parts is made at once: the parts themselves are given to the page) */
  keep(key: string | null, { geometry, levels, from }: Ordered): Promise<void> {
    if (!key || !this.shelf || !from) return Promise.resolve();
    const parts = [steps(from), geometry.attributes.aFar!.array as Int8Array, steps(geometry.index!.array as Uint32Array), Uint32Array.from(levels.flatMap((l) => [l.from, l.start])), ...levels.map((l) => l.counts)].map(bytes), long = [...parts.slice(0, 4).map((p) => p.length), parts.slice(4).reduce((n, p) => n + p.length, 0)], all = run(parts), row = (small: ArrayBuffer): Row => ({ key, at: Date.now(), low: [0, 0, 0], long, all: small });
    /* (a full disk or a private window: then it is worked out again next time) */ return through(all, new CompressionStream('gzip')).then((small) => this.shelf!.put(row(small))).catch(() => undefined);
  }
}
