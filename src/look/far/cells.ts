// Drawn things that stand there whole at once, and get thinner with the distance as soon as a worker has put them in order (hand-over.ts).
// Ordering a square takes ten seconds and more, so nobody waits for it: until then, and if there is no worker, the whole thing is drawn.
//
//   thinning(material, over);  shared.add('walls 3', whole(tile), one);          // now: all of it, at every distance
//   const o = await ordered(tile, MANY.leaves);                                 // later: put it in the tile's place
//   each frame: over.look(eye, fov); shared.part('walls 3', ...range(o, over.near(low, high)));
//
// Dragon Gate Square in tiles of 32 m, 827,000 triangles: 712,000 from its start, 359,000 from 30 m off, 239,000 from 60 m, 169,000 from 90 m.
import * as THREE from 'three/webgpu';
import { bounded, boundsOf, type Bounds } from '../../draw/bounds';
import { HANDS, isWanted, RANKS, takesTurn } from '../../core/hands';
import { Idle } from '../../draw/idle';
import type { Level, Many, Ordered } from './hand-over';

export interface Attr { name: string; array: THREE.TypedArray; size: number; normalized: boolean }
export interface Plain { attrs: Attr[]; index: Uint16Array | Uint32Array; /** how far it reaches: worked out where there is time for it */ bounds?: Bounds }
export interface Order extends Plain { id: number; many?: Many; /** m: it is only ever drawn as from this far off or farther, and the rest is left out (`lighter`) */ least?: number }
export interface Answer { id: number; made?: Plain & { levels: Level[]; low: number[]; high: number[] }; wrong?: string }

/** Ordering already computes the tile's bounds. Skip looking through every
 *  corner for them again when sending the arrays in either direction. */
export const streams = (g: THREE.BufferGeometry): Plain => ({ attrs: Object.entries(g.attributes).map(([name, a]) => ({ name, array: a.array as THREE.TypedArray, size: a.itemSize, normalized: a.normalized })), index: g.index!.array as Uint32Array });
export const plain = (g: THREE.BufferGeometry): Plain => ({ ...streams(g), ...(g.attributes.position?.array instanceof Float32Array && g.attributes.position.itemSize === 3 && { bounds: boundsOf(g.attributes.position.array) }) });
export const drawn = ({ attrs, index, bounds }: Plain): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(); for (const a of attrs) g.setAttribute(a.name, new THREE.BufferAttribute(a.array, a.size, a.normalized)); g.setIndex(new THREE.BufferAttribute(index, 1)); return bounds ? bounded(g, bounds) : g; };

/** Says of each corner that it never gets thin. A material that thins needs this on all it draws, and pieces of one SharedMeshes must be alike */
export function whole(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const n = g.attributes.position!.count, far = new Int8Array(n * 4); for (let i = 3; i < far.length; i += 4) far[i] = 127;
  g.setAttribute('aFar', new THREE.BufferAttribute(far, 4, true)); return g;
}

/** A shared batch copies every corner synchronously. Keep the source for
 *  the worker without a second set of flags it always discards. */
export function wholeCopy(g: THREE.BufferGeometry, copy: () => void): void {
  const was = g.attributes.aFar;
  whole(g);
  try { copy(); } finally { if (was) g.setAttribute('aFar', was); else g.deleteAttribute('aFar'); }
}

/** its script did not come: the browser drops whatever is under way when the network changes, and then says nothing of why (seen on the live address, 23 December 2026). ms before each new try */
class NotHere extends Error {} const TRIES = [300, 1500] as const;
let worker: Worker | null = null, last = 0; const waits = new Map<number, { yes(m: NonNullable<Answer['made']>): void; no(e: Error): void }>();
let answered = false;
let gives: (() => void) | null = null; const goes = (): void => { worker?.terminate(); worker = null; answered = false; gives?.(); gives = null; };
/** on a phone he takes his turn with the others, and lets whoever is needed more go before the next tile */
const comes = async (): Promise<void> => { if (!HANDS.phone || waits.size) return; if (gives && isWanted(RANKS.tiles)) goes(); if (!gives) await new Promise<void>((r) => { gives = takesTurn(RANKS.tiles, r); }); };
const breaks = (e: Error): void => { for (const w of waits.values()) w.no(e); waits.clear(); goes(); }, idle = new Idle(() => { if (!waits.size) goes(); });
type Use = 'drawn' | 'batched';
/** A live mesh needs copies. For a static wall already copied into its
 *  batch, the source arrays can go to the worker once it has started. */
export async function ordered(g: THREE.BufferGeometry, many?: Many, least?: number, use: Use = 'drawn'): Promise<Ordered> {
  for (const ms of TRIES) { try { return await asks(g, many, least, use); } catch (e) { if (!(e instanceof NotHere)) throw e; } await new Promise((r) => { setTimeout(r, ms); }); } return asks(g, many, least, use);
}
async function asks(g: THREE.BufferGeometry, many: Many | undefined, least: number | undefined, use: Use): Promise<Ordered> {
  idle.works(); await comes();
  if (!worker) { worker = new Worker(new URL('./cells-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Answer>) => { answered = true; const w = waits.get(data.id); waits.delete(data.id); if (data.made) w?.yes(data.made); else w?.no(new Error(data.wrong)); if (!waits.size) { if (gives && isWanted(Infinity)) goes(); else idle.rests(); } };
    worker.onerror = (e) => { breaks(e.message || answered ? new Error(e.message || 'the ordering worker stopped') : new NotHere('the worker that puts things in order did not come')); };
  }
  const { attrs, index } = streams(g), id = ++last;
  const hand = use === 'batched' && answered;
  const send = <T extends THREE.TypedArray>(a: T): T => hand && a.buffer instanceof ArrayBuffer && a.byteLength === a.buffer.byteLength ? a : a.slice() as T;
  const order: Order = { id, many, least, index: send(index), attrs: attrs.filter((a) => a.name !== 'aFar').map((a) => ({ ...a, array: send(a.array) })) };
  const { levels, low, high, ...made } = await new Promise<NonNullable<Answer['made']>>((yes, no) => {
    waits.set(id, { yes, no });
    worker!.postMessage(order, [...new Set([order.index.buffer, ...order.attrs.map((a) => a.array.buffer)])] as ArrayBuffer[]);
  });
  const geometry = drawn(made); geometry.boundingBox = new THREE.Box3(new THREE.Vector3(...low as [number, number, number]), new THREE.Vector3(...high as [number, number, number])); geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere()); return { geometry, levels };
}
/** what a tile in order draws of its triangles from so far off (m), as a part of all of them: 40 tiles of the Night Market, the Red Door and the Drowned Market, 24 December 2026 */
const DRAWS = [[256, .1], [128, .18], [64, .3], [24, .55]] as const;
export interface Waiting { /** its box in the city */ low: readonly number[]; high: readonly number[]; triangles: number; /** he sees its district */ seen: boolean }
/** Which of those that wait comes first: the one that saves the most triangles from where he stands. They came in the order of their districts, and on the way down into the market 125 waited
 *  6 s after he stood there, all drawn whole, the far ones too: up to 5 million triangles in a picture. `near`: how far off a box is */
export function dearest(all: readonly Waiting[], near: (low: readonly number[], high: readonly number[]) => number): number {
  let best = -1, most = -1; for (const [i, t] of all.entries()) { const d = near(t.low, t.high), saves = t.triangles * (1 - (DRAWS.find(([from]) => d >= from)?.[1] ?? 1)) * (t.seen ? 1 : .1); if (saves > most) { most = saves; best = i; } } return best;
}
/** nobody needs it now: the worker and its memory go */
export const rest = (): void => { breaks(new Error('no longer needed')); };
