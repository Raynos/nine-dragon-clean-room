// The street's faces, painted in a tenth of the time. The painter (hero/facetex.ts) asks where a point of the face lies on
// its map some 25,000 times, and every answer is a walk in to the skin. Here the walk is made on a small grid, and the
// points in between are read off it: good for the street's small maps (tests/town/faces.test.ts), not for a hero's.
import * as THREE from 'three/webgpu';
import { faceTexture } from '../hero/facetex';
import type { HeadMarks } from '../hero/head';
import type { BodyParams } from '../hero/params';

/** the part of the face the painter works in, in metres of the head's own, and the grid's lines across it, 2.5 mm apart */
const X = 0.09, Y0 = -0.11, Y1 = 0.15, NX = 73, NY = 105;

/** The same marks, with the quick answer: one step a row, so that it can be spread over frames. */
export function* gridding(m: HeadMarks): Generator<void, HeadMarks> {
  const z = new Float32Array(NX), u = new Float32Array(NX * NY), far = 0.16, mid = NX >> 1;
  /** In to the skin from in front of it. Beside a point whose depth is known that is a short way, unless it lies behind a ledge. */
  const skin = (x: number, y: number, from: number): number => {
    let a = from, d = m.sdf(x, y, a);
    while (d < 5e-5 && a < far) d = m.sdf(x, y, (a = Math.min(far, a + 0.012)));
    for (let n = 0; n < 40 && d >= 5e-5; n++) d = m.sdf(x, y, (a -= d * 0.9));
    return d < 5e-5 ? a : -1;
  };
  for (let j = 0; j < NY; j++) {
    // from the middle of the face to its two sides: so each is begun from in front, never from behind the head
    for (let n = 0; n < NX; n++) {
      const i = n <= mid ? mid + n : NX - 1 - n, side = n === 0 ? z[mid] : z[i + (n <= mid ? -1 : 1)], x = -X + (2 * X * i) / (NX - 1), y = Y0 + ((Y1 - Y0) * j) / (NY - 1);
      z[i] = skin(x, y, (n || j) && side > -1 ? side + 0.006 : far);
      // (past the edge of the face: where the painter has it)
      u[j * NX + i] = z[i] > -1 ? m.uvAt(x, y, z[i])[0] : m.uvOf(x, y)[0];
    }
    yield;
  }
  return { ...m, uvOf: (x, y) => {
    const a = ((x + X) / (2 * X)) * (NX - 1), b = ((y - Y0) / (Y1 - Y0)) * (NY - 1);
    if (a < 0 || b < 0 || a >= NX - 1 || b >= NY - 1) return m.uvOf(x, y);
    const i = a | 0, j = b | 0, s = a - i, t = b - j, k = j * NX + i;
    // (up the map is up the face, and nothing else)
    return [(u[k] * (1 - s) + u[k + 1] * s) * (1 - t) + (u[k + NX] * (1 - s) + u[k + NX + 1] * s) * t, m.uvAt(0, y, 0.1)[1]];
  } };
}
export function quick(m: HeadMarks): HeadMarks { const g = gridding(m); for (;;) { const r = g.next(); if (r.done) return r.value; } }

/** a face to give to create(), painted afterwards: the painter needs the head that create() makes */
export const blank = (): THREE.Texture => new THREE.CanvasTexture();
/** `m`: the quick marks */
export function paint(face: THREE.Texture, m: HeadMarks, p: BodyParams, hair: { col: [number, number, number]; style: string }, size: number, seed: number): void {
  const done = faceTexture(m, p, hair, size, seed);
  if (done) { face.copy(done); face.needsUpdate = true; }
}
