// A hand-built place, dressed. The input is a Build (src/places/build.ts): parts, each a box or a drum with a
// shade that says what it is, walls of homes written as text (one letter a bay), and marks where a set piece
// stands. Homes are drawn by the kit's own bays, a module a letter; every other part by the material its shade
// asks for; all of it lands in one chunk, so a whole District is a few dozen draws and is dressed before it is seen.
//
// The shapes below are the Build's own, written out here so the look does not import the places lane.
import * as THREE from 'three/webgpu';
import { Geo, S, type SurfaceId } from './geo';
import { KitBatch, type KitChunk } from './kit';
import { PAINTS } from './facade';
import { rng } from './rng';
import type { Look } from './index';

export interface PlacePart {
  shade: string;
  x: number; y: number; z: number; hx: number; hy: number; hz: number;
  rot?: { x: number; y: number; z: number; w: number };
  drum?: boolean; soft?: boolean; ghost?: boolean;
  /** set on what homes() made itself: the kit draws that wall, so the part is left out */
  home?: number;
  /** set on what stands in for a set piece: the look's own model is drawn instead */
  mark?: number;
  /** which paint, where the builder cares: an index into PAINTS, or a colour */
  paint?: number | readonly [number, number, number];
}
export interface PlaceFace { along: 'x' | 'z'; at: number; out: 1 | -1 }
export interface HomeWall {
  face: PlaceFace;
  u: readonly [number, number];
  y0: number;
  /** one string a storey, the top one first, one letter a bay (see LETTERS) */
  rows: readonly string[];
  h?: number;
  back?: number;
  seed?: number;
  paint?: number | readonly [number, number, number];
}
export interface PlaceMark { kind: string; at: readonly [number, number, number]; yaw: number; size?: readonly [number, number, number]; id?: string }
export interface PlaceInput { parts: readonly PlacePart[]; walls?: readonly HomeWall[]; marks?: readonly PlaceMark[] }
export interface PlaceDress {
  group: THREE.Group;
  chunk: KitChunk;
  count: { parts: number; bays: number; marks: number; triangles: number; draws: number };
}

type RGB = readonly [number, number, number];
const ST = 3.5, BAY = 3.2;

/** What a shade is made of by day: surface, colour, and whether its colour is one of several by place. */
const SHADES: Record<string, { s: SurfaceId; c: RGB; pick?: readonly RGB[] }> = {
  floor: { s: S.stone, c: [0.56, 0.52, 0.46] },
  wall: { s: S.plaster, c: [1, 1, 1], pick: PAINTS },
  mass: { s: S.concrete, c: [0.6, 0.58, 0.54] },
  slab: { s: S.concrete, c: [0.66, 0.64, 0.6] },
  trim: { s: S.paintedMetal, c: [0.2, 0.24, 0.23] },
  room: { s: S.plaster, c: [0.1, 0.1, 0.11] },
  dark: { s: S.plaster, c: [0.05, 0.06, 0.07] },
  metal: { s: S.corrugated, c: [0.5, 0.53, 0.54] },
  rail: { s: S.paintedMetal, c: [0.16, 0.4, 0.33], pick: [[0.16, 0.4, 0.33], [0.5, 0.15, 0.1], [0.22, 0.24, 0.26]] },
  wood: { s: S.timber, c: [0.46, 0.31, 0.19] },
  cloth: { s: S.cloth, c: [0.9, 0.9, 0.86], pick: [[0.92, 0.92, 0.88], [0.5, 0.72, 0.95], [0.98, 0.82, 0.3], [0.95, 0.6, 0.7], [0.45, 0.8, 0.66], [0.94, 0.94, 0.94]] },
  red: { s: S.cloth, c: [0.82, 0.12, 0.08] },
  plant: { s: S.foliage, c: [0.09, 0.24, 0.06], pick: [[0.09, 0.24, 0.06], [0.12, 0.28, 0.07], [0.07, 0.2, 0.08]] },
  far: { s: S.concrete, c: [0.6, 0.66, 0.74] },
  warm: { s: S.emissive, c: [2.2, 1.5, 0.7] },
  cold: { s: S.emissive, c: [1.2, 1.7, 2.0] },
  glow: { s: S.emissive, c: [2.4, 0.5, 0.35] },
  lamp: { s: S.emissive, c: [3.0, 2.2, 1.2] },
  sign: { s: S.emissive, c: [2.4, 0.5, 0.3], pick: [[2.4, 0.5, 0.3], [0.4, 2.0, 2.2], [2.4, 1.6, 0.4], [2.2, 0.5, 1.4]] },
};

/**
 * A letter of a homes wall, as the kit builds it: the bay, and what hangs on it.
 *   # blank   w d c r windows (lit, dark, cold, red)   s shutter   B b balconies   C k cages   L washing out
 *   A blank with a cooler   a window with a cooler   T window under an awning   D door   X a room built on   . nothing
 */
const LETTERS: Record<string, { bay: string; add?: readonly (readonly [module: string, x: number, y: number, z: number])[]; lit?: number }> = {
  '#': { bay: 'bay.blank' },
  w: { bay: 'bay.window', lit: 0.4 }, d: { bay: 'bay.window', lit: -1 }, c: { bay: 'bay.wide', lit: 0.4 }, r: { bay: 'bay.window', lit: 0.4 },
  s: { bay: 'bay.shop' }, D: { bay: 'bay.shop' },
  B: { bay: 'bay.balcony', lit: 0.4, add: [['planter', -0.8, 0.16, 0.6]] }, b: { bay: 'bay.balcony', lit: -1 },
  C: { bay: 'bay.window', lit: 0.4, add: [['attach.cage', 0, 0.85, 0], ['planter', 0.3, 0.9, 0.35]] }, k: { bay: 'bay.window', lit: -1, add: [['attach.cage', 0, 0.85, 0]] },
  L: { bay: 'bay.window', lit: 0.4, add: [['attach.laundry', 0, 1.15, 0.05]] },
  A: { bay: 'bay.blank', add: [['attach.ac', 0, 1.2, 0]] }, a: { bay: 'bay.window', lit: -1, add: [['attach.ac', 0.5, 0.18, 0]] },
  T: { bay: 'bay.window', lit: 0.4, add: [['attach.awning', 0, 3.05, 0]] },
  X: { bay: 'bay.room', lit: 0.4 },
};

const paintOf = (p: number | RGB | undefined, pick: () => RGB): RGB => (p === undefined ? pick() : typeof p === 'number' ? PAINTS[Math.abs(p) % PAINTS.length] : p);

/** Dress a Build. Nothing is added to the scene: add `group` when the place should be seen. */
export function dressPlace(look: Look, input: PlaceInput, o: { seed?: number; setPiece?: (chunk: KitChunk, mark: PlaceMark) => boolean } = {}): PlaceDress {
  const chunk = look.kit.chunk(), r = rng((o.seed ?? 1) * 7919 + 3);
  const big = new Geo(), small = new Geo();
  const q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4(), v = new THREE.Vector3();
  let parts = 0, bays = 0, marks = 0;

  // ---- set pieces: the look's own models on the marked spots ----
  const drawn = new Set<number>();
  (input.marks ?? []).forEach((mk, i) => { if (o.setPiece?.(chunk, mk)) { drawn.add(i); marks++; } });

  // ---- parts, by shade ----
  // a colour that is one of several is chosen by where the part stands, so a building is one paint from foot to roof
  const here = (p: PlacePart, n: number) => { const h = Math.sin(Math.floor(p.x / 9) * 12.9898 + Math.floor(p.z / 9) * 78.233 + n * 3.7) * 43758.5453; return h - Math.floor(h); };
  for (const p of input.parts) {
    if (p.ghost || p.shade === 'folk' || p.home !== undefined || (p.mark !== undefined && drawn.has(p.mark))) continue;
    const sh = SHADES[p.shade] ?? SHADES.mass;
    let c: RGB = sh.pick ? paintOf(p.shade === 'wall' ? p.paint : undefined, () => sh.pick![Math.floor(here(p, sh.pick!.length) * sh.pick!.length)]) : sh.c;
    let s: SurfaceId = sh.s;
    // a big red thing is lacquer (a post, a door, a hoarding); a thin one is cloth
    if (p.shade === 'red' && Math.min(p.hx, p.hy, p.hz) > 0.06) { s = S.lacquer; c = [0.7, 0.1, 0.06]; }
    const tiny = p.soft === true && Math.max(p.hx, p.hy, p.hz) < 1.2 && Math.min(p.hx, p.hz) < 0.12;
    const g = tiny ? small : big;
    g.color(c[0], c[1], c[2]).surf(s);
    if (p.rot) { q.set(p.rot.x, p.rot.y, p.rot.z, p.rot.w); g.push(m.compose(v.set(p.x, p.y, p.z), q, one)); } else g.at(p.x, p.y, p.z);
    if (p.shade === 'plant') {
      // a clump of leaves in place of a box: two rough balls that fill it
      g.sphere(1, -p.hx * 0.2, -p.hy * 0.1, 0, 7, 5, p.hy * 0.95, p.hx * 0.85, p.hz * 0.95);
      g.sphere(1, p.hx * 0.3, p.hy * 0.2, p.hz * 0.1, 6, 4, p.hy * 0.7, p.hx * 0.7, p.hz * 0.75);
    } else if (p.drum) g.cyl(p.hx, p.hx, p.hy * 2, p.hx > 0.5 ? 16 : 8, 0, -p.hy, 0);
    else g.box(p.hx * 2, p.hy * 2, p.hz * 2);
    g.pop();
    parts++;
  }
  chunk.addGeo(big);
  chunk.addGeo(small, undefined, 0, [1, 1, 1], 'kit', true);

  // ---- homes: a kit bay a letter ----
  const shell = new Geo();
  for (const w of input.walls ?? []) {
    const wr = rng((w.seed ?? Math.round(w.face.at * 31 + w.u[0] * 17 + w.y0 * 7)) + 11);
    const h = w.h ?? ST, back = w.back ?? 3, f = w.face;
    const paint = paintOf(w.paint, () => wr.pick(PAINTS));
    // the kit's wall faces +z turned by yaw, and runs to its own right from its left end seen from outside
    const yaw = f.along === 'x' ? (f.out === 1 ? 0 : Math.PI) : f.out === 1 ? Math.PI / 2 : -Math.PI / 2;
    const flip = (f.along === 'x') === (f.out === -1);
    const base = new THREE.Matrix4().compose(f.along === 'x' ? v.set(flip ? w.u[1] : w.u[0], w.y0, f.at) : v.set(f.at, w.y0, flip ? w.u[1] : w.u[0]), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), one);
    const at = (lx: number, ly: number, lz: number, sx = 1, sy = 1) => new THREE.Matrix4().multiplyMatrices(base, m.compose(v.set(lx, ly, lz), q.identity(), new THREE.Vector3(sx, sy, 1)));
    const span = w.u[1] - w.u[0];
    w.rows.forEach((row, k) => {
      const ly = (w.rows.length - 1 - k) * h, n = row.length, bw = span / n;
      for (let i = 0; i < n; i++) {
        const L = LETTERS[row[i]];
        if (!L) continue;
        const lx = flip ? span - (i + 0.5) * bw : (i + 0.5) * bw, seed = wr(), shade = wr.range(0.9, 1.06);
        chunk.add(L.bay, at(lx, ly, 0, bw / BAY, h / ST), seed, { tint: [paint[0] * shade, paint[1] * shade, paint[2] * shade] });
        for (const [mod, ax, ay, az] of L.add ?? []) chunk.add(mod, at(lx + ax * Math.min(1, bw / BAY), ly + ay, az), seed);
        bays++;
      }
    });
    // the building behind the bays: its sides and its roof, in the same paint a little darker
    if (back > 0.3) {
      const top = w.rows.length * h;
      shell.color(paint[0] * 0.9, paint[1] * 0.9, paint[2] * 0.9).surf(S.plaster).push(base).box(span, top, back - 0.25, span / 2, top / 2, -(back + 0.25) / 2).pop();
      shell.color(0.5, 0.48, 0.45).surf(S.concrete).push(base).box(span + 0.3, 0.3, back + 0.5, span / 2, top + 0.15, -back / 2 + 0.2).pop();
    }
  }
  chunk.addGeo(shell);

  const group = new THREE.Group(), statics = chunk.buildStatics(), batch = new KitBatch(look.kit);
  batch.set([chunk]);
  group.add(statics, batch.group);
  group.name = 'place';
  return { group, chunk, count: { parts, bays, marks, triangles: chunk.triangles, draws: statics.children.length + batch.group.children.length } };
}

/** A small place for trying the dressing on: a paved yard and two walls of homes, written as a Build would give them. */
export function testPlace(x: number, y: number, z: number): PlaceInput {
  const parts: PlacePart[] = [], box = (shade: string, a: number, b: number, c: number, hx: number, hy: number, hz: number, more: Partial<PlacePart> = {}) => { parts.push({ shade, x: x + a, y: y + b, z: z + c, hx, hy, hz, ...more }); };
  box('floor', 0, -0.25, 3, 14, 0.25, 6);
  // a shop awning in red cloth, a line of washing, pots, crates, a rail, a sign
  const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.35);
  box('red', -6, 3.0, 0.9, 2.6, 0.035, 0.9, { rot: { x: tilt.x, y: tilt.y, z: tilt.z, w: tilt.w } });
  for (let i = 0; i < 5; i++) box(i % 3 === 0 ? 'red' : 'cloth', 2 + i * 0.9, 5.2, 1.1, 0.35, 0.5 + (i % 2) * 0.2, 0.03, { soft: true });
  box('rail', 4, 5.75, 1.1, 2.4, 0.015, 0.015, { soft: true });
  for (const px of [-10, -2.5, 5.5]) { box('trim', px, 0.22, 1.2, 0.26, 0.22, 0.26, { drum: true }); box('plant', px, 0.85, 1.2, 0.4, 0.4, 0.4, { soft: true }); }
  box('wood', 8.5, 0.25, 1.0, 0.35, 0.25, 0.25); box('wood', 9.1, 0.25, 1.3, 0.35, 0.25, 0.25); box('wood', 8.8, 0.75, 1.1, 0.35, 0.25, 0.25);
  box('sign', 1.2, 4.2, 0.5, 0.35, 1.3, 0.08);
  box('slab', 0, 14.15, -1.3, 14.2, 0.15, 1.9);
  const walls: HomeWall[] = [
    { face: { along: 'x', at: z, out: 1 }, u: [x - 12.8, x + 0], y0: y, rows: ['wLdB#wCw', 'BwCwaLwd', 'wkwTwBAw', 'DsDwsDDs'], back: 3, seed: 5 },
    { face: { along: 'x', at: z, out: 1 }, u: [x + 0, x + 12.8], y0: y, rows: ['XwLw', 'wBwC', 'CwXw', 'TwBw', 'DssD'].map((s) => s + s.split('').reverse().join('')), back: 3, seed: 9 },
  ];
  return { parts, walls, marks: [] };
}
