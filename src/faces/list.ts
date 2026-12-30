import * as THREE from 'three/webgpu';
import { Few } from './few';
import { LEAST, TURNS } from './deltas';

/** as many moves as any face has, in fours */
export const MOST = 24;
/** points in a row of the picture, and what a half float counts up to exactly, with room */
export const WIDE = 512, STEP = 1024;
/** The integer fields in the point headers and move numbers share the same 2,049 half-float values. */
const small = Uint16Array.from({ length: 2049 }, (_, n) => THREE.DataUtils.toHalfFloat(n));
export interface Listed { data: Uint16Array<ArrayBuffer>; high: number; count: number }
/** All moves of a shape as one list, point by point: first for every point where its own begin and how many there are, then those, each two texels: how far the point goes and by which move, and how its
 *  normal turns. A point of the chin knows two or three of the twenty, one at the back of the head none. (As twenty whole tables side by side, nearly all of it zeros, they were 80 MB of a phone's graphics
 *  chip round West Market and 90 of its page: 24 December 2026.) Half floats: a move of 3 cm to within 0.02 mm */
export function* listMoves(g: THREE.BufferGeometry): Generator<undefined, Listed> {
  const { position, normal } = g.morphAttributes;
  const by = (position ?? []) as THREE.BufferAttribute[], turn = normal as THREE.BufferAttribute[] | undefined;
  return yield* listData(g.attributes.position.count, by, turn);
}

/** A prepared face already has these arrays before its drawing geometry. */
export function* listData(points: number, by: THREE.BufferAttribute[], turn?: THREE.BufferAttribute[]): Generator<undefined, Listed> {
  if (by.length > MOST) throw new Error(`a face with ${by.length} moves: at most ${MOST}`);
  const half = THREE.DataUtils.toHalfFloat, many = new Uint8Array(points), last = new Int8Array(points), next = new Uint32Array(points);
  let all = points;
  // A point can move, turn, or both. Count its two texels once, then write each half directly into its final place.
  function each(k: number, data?: Uint16Array): void {
    for (let from = 0; from < 8; from += 4) {
      const a = from === 0 ? by[k] : turn?.[k];
      if (!a) continue;
      const sparse = a instanceof Few ? a.at : undefined, v = a.array, least = from === 0 ? LEAST : TURNS;
      for (let j = 0, end = sparse?.length ?? a.count; j < end; j++) {
        const i = sparse ? sparse[j]! : j;
        const x = sparse ? v[j * 3]! : a.getX(i), y = sparse ? v[j * 3 + 1]! : a.getY(i), z = sparse ? v[j * 3 + 2]! : a.getZ(i);
        if (Math.abs(x) < least && Math.abs(y) < least && Math.abs(z) < least) continue;
        if (last[i] !== k) {
          last[i] = k;
          if (data) { data[next[i]! + 3] = small[k]!; next[i]! += 8; }
          else { many[i]!++; all += 2; }
        }
        if (data) {
          const p = next[i]! - 8 + from;
          data[p] = half(x); data[p + 1] = half(y); data[p + 2] = half(z);
        }
      }
    }
  }
  // Give the page a chance to draw between expressions in both passes.
  function* pass(data?: Uint16Array): Generator<undefined, void> {
    last.fill(-1);
    for (let k = 0; k < by.length; k++) { each(k, data); yield; }
  }
  yield* pass();
  if (all > STEP * 2048) throw new Error(`a shape with ${(all - points) / 2} moved points: too many for its list`);
  const high = Math.max(1, Math.ceil(all / WIDE)), data = new Uint16Array(WIDE * high * 4);
  let from = points;
  for (let i = 0; i < points; i++) {
    next[i] = from * 4; data[i * 4] = small[from % STEP]!; data[i * 4 + 1] = small[Math.floor(from / STEP)]!;
    data[i * 4 + 2] = small[many[i]!]!; from += many[i]! * 2;
  }
  yield* pass(data);
  return { data, high, count: by.length };
}
