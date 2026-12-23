// What the Red Door leaves for good, at rest: the heap of the recording (second-fall.bin, its mound), for places that show the ruin afterwards. It goes into
// the place's own Shape with the place's own paints, so it is lit as everything round it and costs one mesh with the rest.
// Its frame is the house's as one stands before it: x to the right along the front, z out of the hill towards him, y 0 the street. The front wall stood at
// z = 6.7, the house from x -11.8 to 11.8. The heap runs out at z = 16.4 and leans on the hill behind, 11.2 m high.
import { Euler, Quaternion } from 'three/webgpu';
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import H from './heap.json';

export interface HeapPaints { dark: Paint; old: Paint; brick: Paint; iron: Paint }
const raw = (i: number, k: number): number | null => (i < 0 || k < 0 || i >= H.nu || k >= H.nv ? null : (H.h[k * H.nu + i] ?? null));
/** four squares of its grid that lay in gaps between the houses: without those they would stand as thin posts */
const SCRAPS = new Set(['2 17', '2 18', '41 12', '42 12']);
/** how high the heap is there over the street, without what lies on it; null: nothing lies there */
export function heapTop(x: number, z: number): number | null {
  const a = (-x - H.u) / H.cell, b = (-z - H.v) / H.cell, i = Math.floor(a), k = Math.floor(b), p = a - i, q = b - k, c = [raw(i, k), raw(i + 1, k), raw(i, k + 1), raw(i + 1, k + 1)];
  if (SCRAPS.has(`${i} ${k}`) || c.some((h) => h === null)) return null; const [o, r, s, t] = c as number[]; return ((o! * (1 - p) + r! * p) * (1 - q) + (s! * (1 - p) + t! * p) * q) / 100;
}

/** the way in of the recording's mound (`passage` in mound.ts), x and z from and to; and the way up beside it: open, the hole is left out, and nothing lies on either */
const HOLE = { from: 6.75, to: 8.75 }, WAY = { x: 5, half: 0.9 }, inHole = (x: number, z: number, off = 0): boolean => [x, z].every((o) => o > HOLE.from - off && o < HOLE.to + off);
/** how high it may be so far (m) from a way cleared through it */
export const sloped = (room: number): number => 1.1 + 0.9 * Math.max(0, room);
/** `pieces`: slabs, bricks and iron that lie on it; `open`: with the hole of the way in, whose floor and walls the place itself draws; `till`: at this x it was cleared
 *  away beyond that z, and stands there with an upright side; `room`: how far a place is from a way they cleared through it, below 0 in the way itself: towards it the heap slopes down */
export function drawHeap(s: Shape, paint: HeapPaints, pieces = 320, open = false, till: (x: number) => number = () => Infinity, room: (x: number, z: number) => number = () => Infinity): void {
  // (broken ground, not a clean slope: every point of it a little up or down, but for its foot, which stays under the street)
  const at = (i: number, k: number): V3 | null => { const h = raw(i, k); return h === null ? null : [-(H.u + i * H.cell), h / 100 + (h > 30 && !(open && inHole(-(H.u + i * H.cell), -(H.v + k * H.cell), 0.01)) ? (hash2(i * 7 + 3, k * 13 + 5) - 0.5) * 0.5 : 0), -(H.v + k * H.cell)]; }, low = (v: V3 | null): V3 | null => v && [v[0], Math.min(v[1], sloped(room(v[0], v[2]))), v[2]];
  const hole = (i: number, k: number): boolean => open && inHole(-(H.u + (i + 0.5) * H.cell), -(H.v + (k + 0.5) * H.cell));
  const cell = (i: number, k: number): [V3, V3, V3, V3] | null => { const c = [at(i + 1, k), at(i, k), at(i, k + 1), at(i + 1, k + 1)].map(low); return !SCRAPS.has(`${i} ${k}`) && c.every((v) => v) && -(H.v + (k + 0.5) * H.cell) < till(-(H.u + (i + 0.5) * H.cell)) && room(-(H.u + (i + 0.5) * H.cell), -(H.v + (k + 0.5) * H.cell)) > 0 ? (c as [V3, V3, V3, V3]) : null; };
  for (let k = 0; k < H.nv - 1; k++) for (let i = 0; i < H.nu - 1; i++) {
    const c = cell(i, k); if (!c || hole(i, k)) continue; s.quad(...c, hash2(i + 3, k + 41) < 0.7 ? paint.dark : paint.old, { u0: c[0][0], v0: -c[0][2] });
    // (where it lay against a wall or the hill, its side goes down to the street: it can stand without them)
    [cell(i, k - 1), cell(i - 1, k), cell(i, k + 1), cell(i + 1, k)].forEach((next, e) => { const a = c[e]!, b = c[(e + 1) % 4]!; if (!next && Math.max(a[1], b[1]) > 0) s.quad([a[0], -0.3, a[2]], [b[0], -0.3, b[2]], b, a, paint.dark); });
  }
  for (let n = 0, tries = 0; n < pieces && tries < pieces * 4; tries++) {
    const x = (hash2(tries, 1) - 0.5) * 38, z = 16.4 - 27 * hash2(tries, 2), free = room(x, z), h0 = heapTop(x, z), y = h0 === null ? null : Math.min(h0, sloped(free)); if (y === null || y < 0.1 || z > till(x) - 0.8 || free < 1 || (open && (inHole(x, z, 1.4) || Math.abs(x - WAY.x) < WAY.half + 0.8))) continue; n++;
    const bar = tries % 9 === 0, big = hash2(tries, 4) ** 3, w = bar ? 0.6 + hash2(tries, 5) : 0.18 + 1.2 * big, h = bar ? 0.025 : 0.06 + 0.1 * hash2(tries, 6), d = bar ? 0.025 : 0.14 + 0.75 * big;
    s.at([x, y + 0.05, z], 360 * hash2(tries, 7), () => s.box([-w, -h, -d], [w, h, d], bar ? paint.iron : tries % 5 === 0 ? paint.brick : tries % 3 ? paint.dark : paint.old, { shift: tries }), new Quaternion().setFromEuler(new Euler((hash2(tries, 8) - 0.5) * 1.1, 0, (hash2(tries, 9) - 0.5) * 1.1)));
  }
}
