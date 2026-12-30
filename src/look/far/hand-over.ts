// From near to far without a moment one could point at (row L10). A cell is drawn once, whole, and its pieces are put in order: what
// shows from farthest off comes first. Each piece knows how far it can be seen, to where it is about half a pixel wide, and grows
// thin on its way there, in the vertex shader. So whoever draws only the first part of the list, up to the pieces that still show at the
// cell's distance, draws the same picture: the rest has no width left. The far cell IS that first part, cut off and kept by itself, and
// when the whole one takes its place nothing changes on the screen, whatever moment that is.
//
//   await ready(); const whole = inOrder(shape.build()), far = cut(whole, 64);   // when the cell is baked: two files
//   const over = new HandOver(); thinning(material, over);              // once for each material; every mesh in it must be in order
//   over.look(camera.position, camera.fov);  geometry.setDrawRange(...range(whole, over.near(low, high)));   // each frame
//
// Many small pieces alike, such as leaves, would leave a bare wall that way. Of those (`many`) one after the other goes, and the ones
// that stay grow, so that together they cover as much as before.
//
// What stays is still finely cut: a tin roof has a thousand triangles. From 24, 64, 128 and 256 m on (LEVELS) each piece is drawn with fewer, over
// the same corners, and never more than half a pixel beside where it was. Only the list of triangles is longer for it.
//
// Cost: 4 bytes a corner, some 20 steps in the vertex shader, no draw, nothing in the pixels. A cell must not be turned, only moved.
import { common } from '../common';
import * as THREE from 'three/webgpu';
import { MeshoptSimplifier } from 'meshoptimizer';
import { attribute, float, length, max, min, smoothstep, vec4 } from '../tsl';
import { modelWorldMatrix, positionLocal } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** A piece shows as far off as this many times its width: half a pixel on 1080 lines at 60 degrees. A pipe of 5 cm goes at 85 m */
export const SHOWS = 1700;
/** it starts to get thin at this part of the way */
export const FROM = .78;
/** the least and most that the byte can say (m). What is wider than the most is never thinned */
const LEAST = 4, STEPS = 9, KEEPS = 127;
const byteOf = (d: number): number => d >= LEAST * 2 ** STEPS ? KEEPS : Math.max(0, Math.min(KEEPS - 1, Math.floor(Math.log2(Math.max(d, LEAST) / LEAST) / STEPS * KEEPS))), metres = (b: number): number => b >= KEEPS ? Infinity : LEAST * 2 ** (b / KEEPS * STEPS);

export interface Many { /** how far off the first one goes (m) */ from: number; /** a piece reaches no farther than this from its middle (m) */ size: number; /** they do not grow: one after the other shrinks away, and from so far off none is there (m) */ until?: number; /** with `until`: what reaches no farther than `size` from its middle is gone sooner */ tiny?: { size: number; until: number } }
/** from how far off each coarser list of triangles is good enough (m) */
export const LEVELS = [0, 24, 64, 128, 256] as const;
export interface Level { from: number; /** where it begins in the index */ start: number; /** for each step of the byte: how many of its numbers belong to pieces that show from farther off than that step */ counts: Uint32Array }
export interface Ordered { geometry: THREE.BufferGeometry; levels: Level[]; /** which corner of the thing before each one is: whoever has this, `aFar` and the lists has the order (kept.ts) */ from?: Int32Array }
/** what cuts the triangles down is a small program of its own, and has to be there first */
export const ready = (): Promise<void> => MeshoptSimplifier.ready;

/** One piece: all that hangs together. Its long way, and how wide it is across that */
interface Piece { shows: number; first: number; /** m */ wide: number }

/** Puts a drawn mesh in order. Its corners stay as they are, with `aFar` beside them: the way to the piece's own middle line, and how far off it shows */
export function inOrder(g: THREE.BufferGeometry, many?: Many, /** the first one is 0, or what is nearer is never drawn (`cut`) */ steps: readonly number[] = LEVELS): Ordered {
  const at = g.attributes.position!.array as Float32Array, idx = g.index!.array, n = at.length / 3, root = new Int32Array(n).map((_, i) => i), find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]!]!; return i; }, join = (a: number, b: number): void => { a = find(a); b = find(b); if (a !== b) root[Math.max(a, b)] = Math.min(a, b); };
  // (a box has its own corners on every side: two sides are one piece where they share an edge. Where more than two triangles meet at an
  // edge, two things only touch there, such as the bars of a window frame, and each gets thin by itself)
  const spot = spotsOf(at), size = 2 ** Math.ceil(Math.log2(Math.max(4, idx.length * 1.5))), /* the edges, in a table: both ends, how many triangles meet there, and a corner of the first two */ low = new Int32Array(size).fill(-1), high = new Int32Array(size), sides = new Uint8Array(size), one = new Int32Array(size), other = new Int32Array(size);
  for (let t = 0; t < idx.length; t += 3) { join(idx[t]!, idx[t + 1]!); join(idx[t]!, idx[t + 2]!); 
    for (let k = 0; k < 3; k++) { const p = spot[idx[t + k]!]!, q = spot[idx[t + (k + 1) % 3]!]!, a = Math.min(p, q), b = Math.max(p, q); let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663); h = mixed(h) & (size - 1); while (low[h]! >= 0 && (low[h] !== a || high[h] !== b)) h = (h + 1) & (size - 1); if (low[h]! < 0) { low[h] = a; high[h] = b; } if (sides[h] === 0) one[h] = idx[t]!; else if (sides[h] === 1) other[h] = idx[t]!; if (sides[h]! < 3) sides[h]!++; } }
  for (let h = 0; h < size; h++) if (sides[h] === 2) join(one[h]!, other[h]!);
  // Keep each connected piece in index order. All levels use this same list.
  const tris = new Map<number, number[]>();
  for (let t = 0; t < idx.length; t += 3) {
    const r = find(idx[t]!);
    let list = tris.get(r); if (!list) tris.set(r, list = []);
    list.push(idx[t]!, idx[t + 1]!, idx[t + 2]!);
  }
  // The component links are finished. Reuse their slots first to visit
  // each corner once, then for its local index in the simplifier.
  const met = root.fill(-1), normal = new THREE.Vector3();
  const outs = new Float64Array(many ? 0 : n * 3);
  const far = new Int8Array(n * 4), pieces: (Piece & { tris: number[] })[] = []; let seed = 7;
  for (const [first, list] of tris) {
    const ids: number[] = [];
    for (const v of list) if (met[v] !== first) { met[v] = first; ids.push(v); }
    const m = middle(at, ids), way = longWay(at, ids, m);
    let lo = 1e9, hi = -1e9, wide = 0, reach = 0;
    for (const i of ids) {
      const x = at[i * 3]! - m[0]!, y = at[i * 3 + 1]! - m[1]!, z = at[i * 3 + 2]! - m[2]!;
      const l = x * way[0]! + y * way[1]! + z * way[2]!;
      lo = Math.min(lo, l); hi = Math.max(hi, l);
      reach = Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
      const a = x - way[0]! * l, b = y - way[1]! * l, c = z - way[2]! * l;
      wide = Math.max(wide, Math.hypot(a, b, c) * 2);
      if (!many) { outs[i * 3] = a; outs[i * 3 + 1] = b; outs[i * 3 + 2] = c; }
    }
    if (many && reach > many.size) { ids.forEach((i) => { far[i * 4 + 3] = KEEPS; }); pieces.push({ shows: KEEPS, first, wide, tris: list }); continue; }
    if (many) { // one after the other: how many are left falls with the square of the distance, as each of them grows
      seed = (seed * 48271) % 2147483647; const by = seed / 2147483647, byte = Math.min(KEEPS - 1, byteOf(many.until ? (many.tiny && reach <= many.tiny.size ? many.tiny.until : many.until) * (.8 + .2 * by) : many.from / Math.sqrt(Math.max(1e-6, by))));
      ids.forEach((i) => { for (let k = 0; k < 3; k++) far[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, (at[i * 3 + k]! - m[k]!) / many.size)) * 127); far[i * 4 + 3] = byte; }); pieces.push({ shows: byte, first, wide, tris: list }); continue;
    }
    let area = 0;
    const looks = [0, 0, 0];
    for (let t = 0; t < list.length; t += 3) {
      faceAt(normal, at, list, t);
      area += Math.hypot(normal.x, normal.y, normal.z) / 2;
      looks[0]! += normal.x / 2; looks[1]! += normal.y / 2; looks[2]! += normal.z / 2;
    }
    // a wire that hangs in a bow is no wider for it: what counts is the skin it has for its length. It thins towards itself, not towards the straight line
    const flat = Math.min(1, Math.hypot(...looks) / Math.max(1e-9, area)), skin = area / Math.max(.001, hi - lo) * (.5 + .5 * flat), /* (all of a sheet looks one way; a pipe looks every way, and half of it is its back) */ bent = skin < wide * .6 && list.length > 6 * 3, size = bent ? skin : wide, byte = byteOf(size * SHOWS), scale = metres(byte) / SHOWS, close = bent && byte < KEEPS ? middles(at, ids, skin, spot) : null;
    for (let j = 0; j < ids.length; j++) {
      const i = ids[j]!;
      if (byte < KEEPS) for (let k = 0; k < 3; k++) {
        const u = close ? close[j]![k]! : outs[i * 3 + k]!;
        far[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, u / scale)) * 127);
      }
      far[i * 4 + 3] = byte;
    }
    pieces.push({ shows: byte, first, wide, tris: list });
  }
  pieces.sort((a, b) => b.shows - a.shows || a.first - b.first);
  // the corners go in the order the pieces ask for them, so that the first part of the list needs only the first part of the corners
  const to = new Int32Array(n).fill(-1), from: number[] = [], lists: number[] = [], levels: Level[] = [];
  for (const p of pieces) for (const i of p.tris) if (to[i]! < 0) { to[i] = from.length; from.push(i); }
  const before = new Map<(typeof pieces)[number], number[]>(), bare = new Map<(typeof pieces)[number], Bare>(), local = new Int32Array(n).fill(-1), cutUp = pieces.some((p) => p.tris.length > 12 * 3);
  met.fill(-1);
  const bared = (p: (typeof pieces)[number], list: number[]): Bare => { let b = bare.get(p); if (!b) bare.set(p, b = bareOf(g, list, spot, local, met)); return b; };
  for (const level of steps) { if (level && many && !cutUp) break; const start = lists.length, counts = new Uint32Array(KEEPS + 1);
    for (const p of pieces) {
      if (metres(p.shows) <= level) break;
      const list = p.tris, was = before.get(p) ?? list;
      if (!was.length) continue;
      const wide = many ? p.wide / Math.max(1, level / many.from) : metres(p.shows) / SHOWS;
      let now = list;
      if (level && list.length > 12 * 3 && was.length > 3) {
        const form = bared(p, list), off = Math.min(level / SHOWS / (many ? Math.max(1, level / many.from) : 1), wide * .3);
        // Once the error reaches the piece's own width limit, later
        // levels ask for that same simplification of the same input.
        if (form.last !== off) { now = coarser(g, list, form, normal, off); form.last = off; }
      }
      const best = now.length < was.length ? now : was; before.set(p, best);
      for (const i of best) lists.push(to[i]!);
      // The pieces are already sorted by reach. Record only the last
      // count for each byte, then fill the intervening distances once.
      if (p.shows > 0) counts[p.shows === KEEPS ? KEEPS : p.shows - 1] = lists.length - start;
    }
    for (let b = KEEPS - 1; b >= 0; b--) if (!counts[b]) counts[b] = counts[b + 1]!;
    levels.push({ from: level, start, counts }); }
  const order = Int32Array.from(from); return { geometry: placed(g, order, some(new THREE.BufferAttribute(far, 4, true), order) as unknown as Int8Array, n > 65535 ? Uint32Array.from(lists) : Uint16Array.from(lists)), levels, from: order };
}
/** a thing with its corners in this order, how each gets thin, and these lists of triangles */
export function placed(g: THREE.BufferGeometry, from: Int32Array, far: Int8Array, lists: Uint32Array | Uint16Array): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) if (name !== 'aFar') geometry.setAttribute(name, new THREE.BufferAttribute(some(a, from), a.itemSize, a.normalized));
  geometry.setAttribute('aFar', new THREE.BufferAttribute(far, 4, true)); geometry.setIndex(new THREE.BufferAttribute(lists, 1)); geometry.computeBoundingBox(); geometry.computeBoundingSphere(); return geometry;
}
const levelAt = (o: Ordered, d: number): Level => { let l = o.levels[0]!; for (const q of o.levels) if (q.from <= d) l = q; return l; };
/** which part of the index to draw from `d` metres off: its first number, and how many */
export function range(o: Ordered, d: number): [number, number] { const l = levelAt(o, d); return [l.start, l.counts[d <= LEAST ? 0 : byteOf(d)]!]; }
/** the far cell: what shows from `d` metres off, by itself, to be loaded without the rest */
export function cut(o: Ordered, d: number): Ordered {
  const was = o.geometry.index!.array, lists: number[] = [], to = new Map<number, number>(), first = levelAt(o, d), levels = o.levels.filter((q) => q.from >= first.from).map((q) => { const count = q.counts[byteOf(Math.max(d, q.from, LEAST))]!, start = lists.length; for (let i = q.start; i < q.start + count; i++) { const v = was[i]!; let n = to.get(v); if (n === undefined) to.set(v, n = to.size); lists.push(n); } return { from: q.from, start, counts: q.counts.map((c) => Math.min(c, count)) }; });
  const geometry = new THREE.BufferGeometry(), from = [...to.keys()];
  for (const [name, a] of Object.entries(o.geometry.attributes) as [string, THREE.BufferAttribute][]) geometry.setAttribute(name, new THREE.BufferAttribute(some(a, from), a.itemSize, a.normalized));
  geometry.setIndex(new THREE.BufferAttribute(from.length > 65535 ? Uint32Array.from(lists) : Uint16Array.from(lists), 1)); geometry.boundingBox = o.geometry.boundingBox!.clone(); geometry.boundingSphere = o.geometry.boundingSphere!.clone(); return { geometry, levels };
}
/** the numbers of some corners only */
function some(a: THREE.BufferAttribute, from: ArrayLike<number>): Float32Array { const s = a.itemSize, was = a.array as Float32Array, now = new (was.constructor as Float32ArrayConstructor)(from.length * s); for (let j = 0; j < from.length; j++) { const i = from[j]!; for (let k = 0; k < s; k++) now[j * s + k] = was[i * s + k]!; } return now; }

/** two colours that differ by this much, all three parts together, are two (0 to 3) */
const OTHER = .12;
/** a piece without its paint, one corner a spot: the same for every step */
interface Bare { /** the painted corners that lie in each spot */ here: number[][]; /** its triangles, by spots */ bare: Uint32Array; last?: number; pos: Float32Array; tint: Float32Array }
/** spread over all its bits, for a table */
const mixed = (h: number): number => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return h ^ (h >>> 16); };
/** for each corner the first one that lies where it does, to half a millimetre */
function spotsOf(at: Float32Array): Int32Array {
  const n = at.length / 3, size = 2 ** Math.ceil(Math.log2(Math.max(4, n * 2))), table = new Int32Array(size).fill(-1), spot = new Int32Array(n), q = new Int32Array(n * 3); for (let i = 0; i < q.length; i++) q[i] = Math.round(at[i]! * 2000);
  for (let i = 0; i < n; i++) { const x = q[i * 3]!, y = q[i * 3 + 1]!, z = q[i * 3 + 2]!; let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)); h = mixed(h) & (size - 1);
    for (;; h = (h + 1) & (size - 1)) { const j = table[h]!; if (j < 0) { table[h] = i; spot[i] = i; break; } if (q[j * 3] === x && q[j * 3 + 1] === y && q[j * 3 + 2] === z) { spot[i] = j; break; } } }
  return spot;
}
/** `local`: -1 for every corner, and again so afterwards */
function bareOf(g: THREE.BufferGeometry, list: number[], spot: Int32Array, local: Int32Array, met: Int32Array): Bare {
  const at = g.attributes.position!, c = g.attributes.aTint, here: number[][] = [], bare: number[] = [], more = new Map<number, number[]>();
  /* (where two colours meet, a striped awning's cloths, each side has the spot to itself: with one for both every stripe took its neighbour's colour, and the whole awning was dark from 24 m on) */
  const alike = (v: number, w: number): boolean => !c || Math.abs(c.getX(v) - c.getX(w)) + Math.abs(c.getY(v) - c.getY(w)) + Math.abs(c.getZ(v) - c.getZ(w)) < OTHER;
  for (const v of list) {
    if (met[v]! >= 0) continue; const k = spot[v]!; let s = local[k]!; if (s < 0) { local[k] = s = here.length; here.push([]); }
    else if (!alike(v, here[s]![0]!)) { const others = more.get(k) ?? []; s = others.find((q) => alike(v, here[q]![0]!)) ?? -1; if (s < 0) { s = here.length; here.push([]); more.set(k, [...others, s]); } }
    here[s]!.push(v); met[v] = s;
  }
  for (let t = 0; t < list.length; t += 3) { const x = met[list[t]!]!, y = met[list[t + 1]!]!, z = met[list[t + 2]!]!; if (x !== y && y !== z && z !== x) bare.push(x, y, z); }
  // Components partition the vertices. Only a coincident position may
  // occur again, so it is the position map that needs clearing here.
  for (const l of here) local[spot[l[0]!]!] = -1;
  // a box with soft edges has a small open triangle at each corner, and nothing moves round an opening: they are shut
  const N = here.length, open = new Map<number, number>(), pairs = new Set<number>(); for (let t = 0; t < bare.length; t += 3) for (let k = 0; k < 3; k++) pairs.add(bare[t + k]! * N + bare[t + (k + 1) % 3]!); for (const e of pairs) { const x = Math.floor(e / N), y = e % N; if (!pairs.has(y * N + x)) open.set(x, y); }
  for (const [x, y] of [...open]) { const z = open.get(y); if (z !== undefined && open.get(z) === x) { bare.push(x, z, y); open.delete(x); open.delete(y); open.delete(z); } }
  const pos = new Float32Array(N * 3), tint = new Float32Array(N * 3);
  for (let i = 0, j = 0; i < N; i++, j += 3) {
    const v = here[i]![0]!;
    pos[j] = at.getX(v); pos[j + 1] = at.getY(v); pos[j + 2] = at.getZ(v);
    if (c) { tint[j] = c.getX(v); tint[j + 1] = c.getY(v); tint[j + 2] = c.getZ(v); }
  }
  return { here, bare: Uint32Array.from(bare), pos, tint };
}

/** Outward normal whose length is twice the area. A district has a million
 *  of these, so both passes write into a vector they already own. */
function faceAt(normal: THREE.Vector3, pos: Float32Array, list: ArrayLike<number>, t: number): void {
  const a = list[t]! * 3, b = list[t + 1]! * 3, c = list[t + 2]! * 3;
  const x = pos[b]! - pos[a]!, y = pos[b + 1]! - pos[a + 1]!, z = pos[b + 2]! - pos[a + 2]!;
  const u = pos[c]! - pos[a]!, v = pos[c + 1]! - pos[a + 1]!, w = pos[c + 2]! - pos[a + 2]!;
  normal.set(y * w - z * v, z * u - x * w, x * v - y * u);
}

/** The same piece with fewer triangles, nowhere more than `off` metres beside it. The bare form is made simpler, one corner a spot; then each new triangle
 *  takes, of the painted corners that lie in a spot, the one that looks its way most. (Asked with all of them, the program stops at every edge of a box.) */
function coarser(g: THREE.BufferGeometry, list: number[], { here, bare, pos, tint }: Bare, normal: THREE.Vector3, off: number): number[] {
  const n = g.attributes.normal!;
  if (!bare.length) return []; // (a thing that has shrunk to one spot has nothing to draw, and the simplifier takes no empty list)
  let less: ArrayLike<number> = bare; for (let o = off, i = 0; i < 4; i++, o /= 2) { const [now] = MeshoptSimplifier.simplifyWithAttributes(bare, pos, 3, tint, 3, [off * 2, off * 2, off * 2], null, 3, o, ['ErrorAbsolute', 'Permissive']); if (now.length) { less = now; break; } }
  const out: number[] = []; if (less.length >= list.length) return list;
  for (let t = 0; t < less.length; t += 3) {
    faceAt(normal, pos, less, t);
    for (let k = t; k < t + 3; k++) {
      const corners = here[less[k]!]!;
      let best = corners[0]!, most = -Infinity;
      for (const i of corners) {
        const d = n.getX(i) * normal.x + n.getY(i) * normal.y + n.getZ(i) * normal.z;
        if (d > most) { most = d; best = i; }
      }
      out.push(best);
    }
  }
  return out;
}

const middle = (at: Float32Array, ids: number[]): number[] => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of ids) for (let k = 0; k < 3; k++) { const v = at[i * 3 + k]!; if (v < lo[k]!) lo[k] = v; if (v > hi[k]!) hi[k] = v; } return lo.map((v, k) => (v + hi[k]!) / 2); };
/** for each corner of a bent piece: from the middle of what lies round it, no farther than `wide`, to itself. In a pipe that is the ring it belongs to */
function middles(at: Float32Array, ids: number[], wide: number, spot: Int32Array): number[][] {
  const spots = new Map<number, number[]>(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of ids) { const k = spot[i]!; if (spots.has(k)) continue; const p = [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!]; spots.set(k, p); for (let c = 0; c < 3; c++) { const v = Math.floor(p[c]! / wide); lo[c] = Math.min(lo[c]!, v); hi[c] = Math.max(hi[c]!, v); } }
  const M = hi[1]! - lo[1]! + 3, L = hi[2]! - lo[2]! + 3, plane = M * L;
  const room = (p: readonly number[]): number => ((Math.floor(p[0]! / wide) - lo[0]! + 1) * M + Math.floor(p[1]! / wide) - lo[1]! + 1) * L + Math.floor(p[2]! / wide) - lo[2]! + 1;
  const rooms = new Map<number, number[][]>();
  for (const p of spots.values()) { const q = room(p), l = rooms.get(q); if (l) l.push(p); else rooms.set(q, [p]); }
  const done = new Map<number, number[]>(), radius = wide * wide, margin = radius * 1e-12;
  for (const [k, p] of spots) {
    const home = room(p);
    let u = 0, v = 0, w = 0, n = 0;
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const near = rooms.get(home + x * plane + y * L + z);
      if (!near) continue;
      for (const o of near) {
        const a = o[0]! - p[0]!, b = o[1]! - p[1]!, c = o[2]! - p[2]!, d = a * a + b * b + c * c;
        if (d > radius + margin || (d >= radius - margin && Math.hypot(a, b, c) > wide)) continue;
        n++; u += o[0]!; v += o[1]!; w += o[2]!;
      }
    }
    done.set(k, [p[0]! - u / n, p[1]! - v / n, p[2]! - w / n]);
  }
  return ids.map((i) => done.get(spot[i]!)!);
}
/** the way in which its corners lie farthest apart */
function longWay(at: Float32Array, ids: number[], m: number[]): number[] {
  const c = [0, 0, 0, 0, 0, 0]; for (const i of ids) { const x = at[i * 3]! - m[0]!, y = at[i * 3 + 1]! - m[1]!, z = at[i * 3 + 2]! - m[2]!; c[0]! += x * x; c[1]! += x * y; c[2]! += x * z; c[3]! += y * y; c[4]! += y * z; c[5]! += z * z; }
  const major = c[0]! >= c[3]! && c[0]! >= c[5]! ? 0 : c[3]! >= c[5]! ? 1 : 2;
  let x = major === 0 ? 1 : .01, y = major === 1 ? 1 : .01, z = major === 2 ? 1 : .01;
  for (let n = 0; n < 12; n++) {
    const a = c[0]! * x + c[1]! * y + c[2]! * z;
    const b = c[1]! * x + c[3]! * y + c[4]! * z;
    const d = c[2]! * x + c[4]! * y + c[5]! * z;
    const l = Math.hypot(a, b, d);
    if (l < 1e-12) break;
    x = a / l; y = b / l; z = d / l;
  }
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

/** What `many` never lets go, being too large to shrink, and the rest: corners of triangles, for whoever puts the first with things that stay */
export function lasting(g: THREE.BufferGeometry, many: Many): { stay: number[]; go: number[] } {
  const at = g.attributes.position!.array as Float32Array, idx = g.index!.array, n = at.length / 3, spot = spotsOf(at), root = new Int32Array(n).map((_, i) => i), find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]!]!; return i; }, join = (a: number, b: number): void => { a = find(a); b = find(b); if (a !== b) root[Math.max(a, b)] = Math.min(a, b); };
  /* (all that shares a corner is one here: a little more than what `inOrder` takes for one piece, and a tenth of its work) */ const first = new Map<number, number>(); for (let i = 0; i < n; i++) { const f = first.get(spot[i]!); if (f === undefined) first.set(spot[i]!, i); else join(f, i); } for (let t = 0; t < idx.length; t += 3) { join(idx[t]!, idx[t + 1]!); join(idx[t]!, idx[t + 2]!); }
  const low = new Float32Array(n * 3).fill(Infinity), high = new Float32Array(n * 3).fill(-Infinity); for (let i = 0; i < n; i++) { const r = find(i); for (let k = 0; k < 3; k++) { const v = at[i * 3 + k]!; if (v < low[r * 3 + k]!) low[r * 3 + k] = v; if (v > high[r * 3 + k]!) high[r * 3 + k] = v; } }
  const large = (r: number): boolean => [0, 1, 2].some((k) => (high[r * 3 + k]! - low[r * 3 + k]!) / 2 > many.size), is = new Int8Array(n), stay: number[] = [], go: number[] = [];
  for (let t = 0; t < idx.length; t += 3) { const r = find(idx[t]!); if (!is[r]) is[r] = large(r) ? 1 : 2; (is[r] === 1 ? stay : go).push(idx[t]!, idx[t + 1]!, idx[t + 2]!); } return { stay, go };
}
/** Where the eye is, for all materials at once. (Not the camera's own place: in the shade's picture that is the sun's) */
export class HandOver {
  readonly eye: N = common(new THREE.Vector3()); /** how much nearer the lens brings things than 60 degrees do */ readonly lens: N = common(1); /** 0: nothing gets thin, to see what that does */ readonly on: N = common(1);
  look(eye: { x: number; y: number; z: number }, fov = 60): void { this.eye.value.set(eye.x, eye.y, eye.z); this.lens.value = Math.tan(Math.PI / 6) / Math.tan(fov * Math.PI / 360); }
  /** how far off a box is, as the lens sees it. `ahead`: so many metres nearer than it is, for whoever asks only once in a while */
  near(low: readonly number[], high: readonly number[], ahead = 0): number {
    if (!this.on.value) return 0; const e = this.eye.value as THREE.Vector3, x = Math.max(low[0]! - e.x, 0, e.x - high[0]!), y = Math.max(low[1]! - e.y, 0, e.y - high[1]!), z = Math.max(low[2]! - e.z, 0, e.z - high[2]!);
    return Math.max(0, Math.sqrt(x * x + y * y + z * z) - ahead) / this.lens.value;
  }
}
/** Lets a material's pieces get thin with the distance. After whatever else moves its corners */
export function thinning<M extends THREE.MeshStandardNodeMaterial>(mat: M, over: HandOver, many?: Many): M {
  const a: N = attribute('aFar', 'vec4'), at: N = (mat as N).positionNode ?? positionLocal, away: N = length((modelWorldMatrix as N).mul(vec4(positionLocal, 1)).xyz.sub(over.eye)).div(over.lens), shows: N = float(2).pow(a.w.mul(STEPS)).mul(LEAST), never: N = a.w.greaterThan(.996), left: N = max(float(1).sub(smoothstep(shows.mul(FROM), shows, away)), max(never.select(1, 0), float(1).sub(over.on)));
  const scale: N = many ? left.mul(many.until ? 1 : never.select(1, max(1, min(away.div(many.from), 6)).sub(1).mul(over.on).add(1))).sub(1).mul(many.size) : left.sub(1).mul(shows.div(SHOWS));
  (mat as N).positionNode = at.add(a.xyz.mul(scale)); return mat;
}
/** two ways that differ by less than this (the cosine) are one; two flat sides no farther apart than this lie in one plane (m) */ const SAME = .985, PLANE = .03;
type V3 = readonly [number, number, number];
/** a triangle of a flat side as it was before: its corners, the way it looks, and how far along that way it lies */ interface Flat { v: readonly number[]; way: V3; off: number }
/** For a phone, which never gets the finest form: from `d` metres on the same as `cut`, and nearer than that it may be looked at closely all the same. What is thin is there as on a computer: sticks of incense, railings,
 *  wires, cords (left out they saved 9 MB in five districts, and pots stood empty before him). And a flat side keeps its pattern: with fewer triangles its corners are those of other sides, look half round the edge and
 *  carry another side's pattern, and it was smeared across the wall (2,400 m2 of Temple Street instead of 700). So each new triangle of a flat side takes all but its place from one that lay there before */
export function lighter(o: Ordered, d: number, thin = LEAST): Ordered {
  const first = levelAt(o, d), fine = o.levels[0]!; if (first === fine) return cut(o, d);
  const g = o.geometry, was = g.index!.array, at = g.attributes.position!, n = g.attributes.normal!, N = at.count, far = byteOf(d), near = byteOf(thin), lists: number[] = [], P = at.array as Float32Array, spread = (['uv', 'aRun'] as const).flatMap((k) => g.attributes[k] as THREE.BufferAttribute | undefined ?? []), whole = Object.entries(g.attributes).filter(([k]) => !['position', 'normal', 'aFar', 'uv', 'aRun'].includes(k)).map(([, a]) => a as THREE.BufferAttribute);
  /** the corners that no old one is good enough for: where one lies, and the triangle it takes the rest from */ const more: { v: number; like: number; way: V3; says: number[][] }[] = [];
  // what hangs together, and its flat sides
  const root = new Int32Array(N).map((_, i) => i), find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]!]!; return i; }, join = (a: number, b: number): void => { a = find(a); b = find(b); if (a !== b) root[Math.max(a, b)] = Math.min(a, b); }, end = fine.start + fine.counts[far]!;
  spotsOf(P).forEach((k, i) => { join(i, k); }); for (let t = fine.start; t < end; t += 3) { join(was[t]!, was[t + 1]!); join(was[t]!, was[t + 2]!); }
  const less = (a: number, b: number): V3 => [P[a * 3]! - P[b * 3]!, P[a * 3 + 1]! - P[b * 3 + 1]!, P[a * 3 + 2]! - P[b * 3 + 2]!], dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], turned = (e: V3, f: V3): V3 => [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], place = (i: number): V3 => [P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!];
  const wayOf = (v: readonly number[]): V3 | null => { const w = turned(less(v[1]!, v[0]!), less(v[2]!, v[0]!)), l = Math.hypot(...w); return l > 1e-9 ? [w[0] / l, w[1] / l, w[2] / l] : null; }, looks = (v: number, w: V3): number => (n.getX(v) * w[0] + n.getY(v) * w[1] + n.getZ(v) * w[2]) / Math.max(1e-6, Math.hypot(n.getX(v), n.getY(v), n.getZ(v)));
  /* (a splinter says nothing of how the pattern goes on: it has to be 5 mm high) */ const flat = new Map<number, Flat[]>(); for (let t = fine.start; t < end; t += 3) { const v = [was[t]!, was[t + 1]!, was[t + 2]!], way = wayOf(v); if (!way || v.some((i) => looks(i, way) < .999)) continue; const e = less(v[1]!, v[0]!), f = less(v[2]!, v[0]!), h = less(v[2]!, v[1]!), area = Math.hypot(...turned(e, f)), long = Math.max(Math.hypot(...e), Math.hypot(...f), Math.hypot(...h)); if (area < long * .005) continue; const r = find(v[0]!), l = flat.get(r), one: Flat = { v, way, off: dot(way, place(v[0]!)) }; if (l) l.push(one); else flat.set(r, [one]); }
  /** the shares of a triangle's three corners in a point of its plane; a point beyond it has some below 0 */
  const shares = (v: readonly number[], p: V3): V3 => { const e = less(v[1]!, v[0]!), f = less(v[2]!, v[0]!), a = place(v[0]!), q: V3 = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], ee = dot(e, e), ef = dot(e, f), ff = dot(f, f), qe = dot(q, e), qf = dot(q, f), k = ee * ff - ef * ef, y = (ff * qe - ef * qf) / k, z = (ee * qf - ef * qe) / k; return [1 - y - z, y, z]; };
  const tints = g.attributes.aTint as THREE.BufferAttribute | undefined, sameTint = (a: number, b: number): boolean => !tints || Math.abs(tints.getX(a) - tints.getX(b)) + Math.abs(tints.getY(a) - tints.getY(b)) + Math.abs(tints.getZ(a) - tints.getZ(b)) < OTHER;
  /** of the flat sides that lay there, the triangle its middle is on, or else the nearest to it. Of its own colour, for no two are ever joined (`bareOf`), and of two that lie over each other the nearer: a board on a wall took the wall's paint */
  const beneath = (v: readonly number[], way: V3): Flat | null => {
    const m = [0, 1, 2].map((k) => (place(v[0]!)[k]! + place(v[1]!)[k]! + place(v[2]!)[k]!) / 3) as unknown as V3; let best: Flat | null = null, by = Infinity;
    for (const q of flat.get(find(v[0]!)) ?? []) {
      const apart = Math.abs(dot(q.way, m) - q.off); if (apart > PLANE || dot(q.way, way) < SAME || !sameTint(q.v[0]!, v[0]!)) continue; const s = shares(q.v, m), out = Math.max(0, -Math.min(...s)), c = [0, 1, 2].map((k) => (place(q.v[0]!)[k]! + place(q.v[1]!)[k]! + place(q.v[2]!)[k]!) / 3 - m[k]!);
      const l = apart * 4 + (out ? Math.hypot(...c) * Math.min(1, out) : 0); if (l < by) { by = l; best = q; } }
    return best; };
  const own = new Map<string, number>(), corner = (i: number, q: Flat): number => {
    const s = shares(q.v, place(i)), says = spread.map((a) => Array.from({ length: a.itemSize }, (_, k) => s[0] * a.getComponent(q.v[0]!, k) + s[1] * a.getComponent(q.v[1]!, k) + s[2] * a.getComponent(q.v[2]!, k))), like = q.v[s.indexOf(Math.max(...s))]!;
    if (looks(i, q.way) > SAME && spread.every((a, j) => says[j]!.every((x, k) => Math.abs(x - a.getComponent(i, k)) < .01)) && whole.every((a) => { for (let k = 0; k < a.itemSize; k++) if (Math.abs(a.getComponent(i, k) - a.getComponent(like, k)) > .02) return false; return true; })) return i;
    const key = `${i} ${like} ${q.way.map((x) => x.toFixed(2)).join()} ${says.flat().map((x) => x.toFixed(2)).join()}`; let j = own.get(key); if (j === undefined) own.set(key, j = N + more.push({ v: i, like, way: q.way, says }) - 1); return j; };
  const levels = o.levels.filter((q) => q.from >= first.from).map((q) => {
    const count = q.counts[byteOf(Math.max(d, q.from, LEAST))]!, start = lists.length; let counts = q.counts.map((c) => Math.min(c, count));
    if (q !== first) { for (let i = q.start; i < q.start + count; i++) lists.push(was[i]!); return { from: q.from, start, counts }; }
    for (let t = q.start; t < q.start + count; t += 3) { const v = [was[t]!, was[t + 1]!, was[t + 2]!], w = flat.has(find(v[0]!)) ? wayOf(v) : null, f = w && beneath(v, w); for (const i of v) lists.push(f ? corner(i, f) : i); }
    const from = fine.counts[far]!, to = Math.max(from, fine.counts[near]!); for (let i = fine.start + from; i < fine.start + to; i++) lists.push(was[i]!);
    counts = counts.map((c, b) => (b < far ? count + Math.min(fine.counts[b]!, to) - from : c)); return { from: q.from, start, counts };
  });
  const to = new Map<number, number>(); for (let i = 0; i < lists.length; i++) { const v = lists[i]!; let k = to.get(v); if (k === undefined) to.set(v, k = to.size); lists[i] = k; }
  const geometry = new THREE.BufferGeometry(), ids = [...to.keys()], from = ids.map((v) => (v < N ? v : more[v - N]!.v)), rest = ids.map((v) => (v < N ? v : more[v - N]!.like)); for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) geometry.setAttribute(name, new THREE.BufferAttribute(some(a, whole.includes(a) ? rest : from), a.itemSize, a.normalized));
  const { normal, uv, aRun } = geometry.attributes as Record<string, THREE.BufferAttribute | undefined>, spreads = [uv, aRun].filter((a) => !!a); ids.forEach((v, i) => { if (v < N) return; const { way, says } = more[v - N]!; normal!.setXYZ(i, ...(way as [number, number, number])); spreads.forEach((a, j) => { says[j]!.forEach((x, k) => { a.setComponent(i, k, x); }); }); });
  geometry.setIndex(new THREE.BufferAttribute(from.length > 65535 ? Uint32Array.from(lists) : Uint16Array.from(lists), 1)); geometry.boundingBox = g.boundingBox!.clone(); geometry.boundingSphere = g.boundingSphere!.clone(); return { geometry, levels };
}
