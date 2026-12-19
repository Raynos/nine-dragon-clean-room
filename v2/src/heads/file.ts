// Heads worked out while the site is built (tools/heads.ts) and shipped as a file: buildHead's own numbers, and where a point
// of the face lies on its painted map. Both are walks in to a sculpted skin, two seconds of them on a slow phone. Nothing is
// decided here: the file is made from hero/ by bake.ts, and whoever is not in it is built on the page as before.
import { Vector3 } from 'three/webgpu';
import type { Outfit } from '../hero/garments';
import { Geo } from '../hero/geo';
import { thetaOfU, uvAtSkin, uvU, type HeadBuild, type HeadMarks } from '../hero/head';
import type { BodyParams, FaceParams, Tier } from '../hero/params';

/** what create() is given */
export interface Who { params: Partial<Omit<BodyParams, 'face'>> & { face?: Partial<FaceParams> }; seed: number; tier: Tier; outfit: Outfit }
/** all that a head comes from: the body it sits on, its soles, its hair (and hero/ itself, which the file is made anew for) */
export const keyOf = (w: Who): string => JSON.stringify([w.tier, w.seed, w.outfit.boots.sole, w.outfit.hair, Object.entries(w.params).sort(([a], [b]) => (a < b ? -1 : 1))]);

/** the part of the face the painter works in, in metres of the head's own (town/faces.ts has the same) */
const FACE = { x: 0.1, y0: -0.12, y1: 0.16 };
/** the grid of answers, its lines this far apart (m). For a face that has the painter's own answers it is only there in case, and coarse */
const FINE = 0.002, COARSE = 0.004, HAIR = 1025;
const grid = (pitch: number): [number, number] => [Math.round((2 * FACE.x) / pitch) + 1, Math.round((FACE.y1 - FACE.y0) / pitch) + 1];
/** one question in so many is kept, to be sure that these are the answers to what is being asked */
const EACH = 16;

/** how fine each number is kept, and how many go together */
const PARTS = { pos: [2e-5, 3], nrm: [1 / 1000, 3], uv: [5e-5, 2], uv1: [5e-5, 2], col: [1 / 1000, 4], si: [1, 4], sw: [1 / 2000, 4], mat: [1, 1], idx: [1, 1] } as const;
type Part = keyof typeof PARTS;
const MORPH = 1e-5, TURN = 1 / 1000, ACROSS = 5e-5, LINE = 1e-5;
/** a point asked about is the one that was answered if it is this near it (m): browsers round their sines differently */
const SAME = 2e-5, AT = 1e-5;

/** Numbers as whole steps from the one before of their kind, low bytes together and high bytes together: a tenth of it is left when it is zipped. */
class Out {
  readonly bytes: Uint8Array[] = [];
  put(a: ArrayLike<number>, step: number, wide: number): number {
    const n = a.length, b = new Uint8Array(n * 3), rows = n / wide;
    let o = 0;
    for (let k = 0; k < wide; k++) for (let i = 0, was = 0; i < rows; i++, o++) {
      const v = Math.round(a[i * wide + k] / step), d = v - was, z = d < 0 ? -2 * d - 1 : 2 * d;
      if (!(z < 1 << 24)) throw new Error(`${a[i * wide + k]} does not fit a head's file`);
      was = v; b[o] = z; b[n + o] = z >> 8; b[2 * n + o] = z >> 16;
    }
    this.bytes.push(b);
    return n;
  }
}
class In {
  at = 0;
  constructor(private readonly b: Uint8Array) {}
  take(n: number, step: number, wide: number): Float32Array {
    const { b, at } = this, a = new Float32Array(n);
    let o = at;
    for (let k = 0; k < wide; k++) for (let i = k, was = 0; i < n; i += wide, o++) { const z = b[o] | (b[o + n] << 8) | (b[o + 2 * n] << 16); was += z & 1 ? -((z + 1) >> 1) : z >> 1; a[i] = was * step; }
    this.at = at + 3 * n;
    return a;
  }
}

type Cut = Record<Part, number>;
interface Entry { key: string; geo: Cut; shade: Cut | null; morphs: number[]; turns: number[] | null; verts: number; asks: number; pitch: number; marks: Omit<HeadMarks, 'sdf' | 'uvOf' | 'uvAt' | 'hairline' | 'origin'> & { origin: number[] }; /** its place in the bytes */ at: number }

const geoOut = (g: Geo, out: Out): Cut => Object.fromEntries((Object.keys(PARTS) as Part[]).map((k) => [k, out.put(g[k], PARTS[k][0], PARTS[k][1])])) as Cut;
const geoIn = (c: Cut, b: In): Geo => {
  const g = new Geo();
  for (const k of Object.keys(PARTS) as Part[]) g[k] = Array.from(b.take(c[k], PARTS[k][0], PARTS[k][1]));
  // (weights that were rounded add up to one again)
  for (let i = 0; i < g.sw.length; i += 4) { const t = g.sw[i] + g.sw[i + 1] + g.sw[i + 2] + g.sw[i + 3] || 1; for (let j = 0; j < 4; j++) g.sw[i + j] /= t; }
  return g;
};

export function pack(list: readonly { who: Who; head: HeadBuild; /** what the painter asks of `uvOf`, in its order: x, y, x, y. For the faces seen close: beside the nose and at the face's edge a grid's answers are only a guess */ asks?: readonly number[] }[]): Uint8Array {
  const out = new Out(), size = (): number => out.bytes.reduce((a, b) => a + b.length, 0), entries: Entry[] = [];
  for (const { who, head: h, asks } of list) {
    const at = size(), { sdf: _s, uvOf, uvAt: _a, hairline, origin, ...plain } = h.marks, pitch = asks ? COARSE : FINE, [nx, ny] = grid(pitch), across = new Float64Array(nx * ny), line = new Float64Array(HAIR);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) across[i * ny + j] = uvOf(-FACE.x + i * pitch, FACE.y0 + j * pitch)[0];
    for (let i = 0; i < HAIR; i++) line[i] = hairline(thetaOfU(i / (HAIR - 1)));
    entries.push({ key: keyOf(who), at, verts: h.verts, asks: (asks?.length ?? 0) / 2, pitch, marks: { ...plain, origin: origin.toArray() }, geo: geoOut(h.geo, out), shade: h.shade && geoOut(h.shade, out), morphs: h.morphs.map((m) => out.put(m, MORPH, 3)), turns: h.morphNormals && h.morphNormals.map((m) => out.put(m, TURN, 3)) });
    out.put(across, ACROSS, 1); out.put(line, LINE, 1);
    if (asks) { out.put(asks.filter((_, i) => i % (2 * EACH) < 2), AT, 2); out.put(Float64Array.from({ length: asks.length / 2 }, (_, i) => uvOf(asks[i * 2], asks[i * 2 + 1])[0]), ACROSS, 1); }
  }
  const head = new TextEncoder().encode(JSON.stringify(entries)), all = new Uint8Array(4 + head.length + size());
  new DataView(all.buffer).setUint32(0, head.length, true);
  all.set(head, 4);
  let at = 4 + head.length;
  for (const b of out.bytes) { all.set(b, at); at += b.length; }
  return all;
}

export class HeadFile {
  private readonly entries: ReadonlyMap<string, Entry>;
  private readonly from: number;
  constructor(private readonly all: Uint8Array) {
    const n = new DataView(all.buffer, all.byteOffset).getUint32(0, true);
    this.entries = new Map((JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n))) as Entry[]).map((e) => [e.key, e]));
    this.from = 4 + n;
  }
  get keys(): string[] { return [...this.entries.keys()]; }
  /** a new one each time: create() keeps and changes what it is given */
  head(w: Who): HeadBuild | undefined {
    const e = this.entries.get(keyOf(w));
    if (!e) return undefined;
    const b = new In(this.all.subarray(this.from + e.at)), geo = geoIn(e.geo, b), shade = e.shade && geoIn(e.shade, b), morphs = e.morphs.map((n) => b.take(n, MORPH, 3)), turns = e.turns && e.turns.map((n) => b.take(n, TURN, 3));
    const { pitch } = e, [nx, ny] = grid(pitch), across = b.take(nx * ny, ACROSS, 1), line = b.take(HAIR, LINE, 1), asks = b.take(Math.ceil(e.asks / EACH) * 2, AT, 2), told = b.take(e.asks, ACROSS, 1), { origin, ...plain } = e.marks;
    const none = (): never => { throw new Error('a head out of the file has no sculpt to ask'); };
    let next = 0, lost = false;
    const uvOf = (x: number, y: number): [number, number] => {
      const n = next++, k0 = (n / EACH) * 2;
      if (n % EACH === 0 && n < told.length && !(Math.abs(asks[k0] - x) < SAME && Math.abs(asks[k0 + 1] - y) < SAME)) lost = true;
      if (n < told.length && !lost) return [told[n], uvAtSkin(0, y, FACE.x)[1]];
      const p = Math.min(nx - 1.001, Math.max(0, (x + FACE.x) / pitch)), q = Math.min(ny - 1.001, Math.max(0, (y - FACE.y0) / pitch)), i = p | 0, j = q | 0, s = p - i, t = q - j, k = i * ny + j;
      // (up the map is up the face, and nothing else)
      return [(across[k] * (1 - s) + across[k + ny] * s) * (1 - t) + (across[k + 1] * (1 - s) + across[k + ny + 1] * s) * t, uvAtSkin(0, y, FACE.x)[1]];
    };
    const hairline = (theta: number): number => { const p = Math.min(HAIR - 1.001, Math.max(0, uvU(theta) * (HAIR - 1))), i = p | 0; return line[i] + (line[i + 1] - line[i]) * (p - i); };
    return { geo, shade, morphs, morphNormals: turns, verts: e.verts, marks: { ...plain, origin: new Vector3().fromArray(origin), sdf: none, uvOf, uvAt: uvAtSkin, hairline } };
  }
}
