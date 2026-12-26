// The boards at the south end of the yard with the fruit stall. Between its floor and the strip along the neighbour's wall the ground is torn open for six metres, up to a metre wide and 12 m deep, and at the end
// 22 m and more: the stallkeeper has laid what he had across it. At its open end stands a railing (zone/city/side-rails).
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';

/** where the crack begins, and which way it runs: along the strip's edge. Everything here is told as metres along it, and as metres off it towards the yard */
const FROM = [138, 2.4] as const, TURN = 29.7, SIN = Math.sin(TURN * Math.PI / 180), COS = Math.cos(TURN * Math.PI / 180), /** the boards' upper side, lying on the yard's floor and 7 cm over the strip's */ TOP = 192.07, THICK = .035;
const at = (along: number, off: number, y = TOP): V3 => [FROM[0] + SIN * along - COS * off, y, FROM[1] + COS * along + SIN * off];
/** the yard's edge over there, corner by corner; it ends at the railing */
const EDGE = [[0, 0], [1.83, 1.04], [2.17, .43], [3.13, .98], [3.47, .37], [5.04, 1.26], [5.48, .48], [6.47, 1.02], [7.3, .06]] as const, LAST = 7.3;
const edgeAt = (t: number): number => { const i = Math.max(1, EDGE.findIndex(([a]) => a >= t)), [a, p] = EDGE[i - 1]!, [b, q] = EDGE[i]!; return p + (q - p) * (t - a) / (b - a); };
/** the farthest the yard's floor draws back within a board's width */
const widest = (a: number, b: number): number => Math.max(edgeAt(a), edgeAt(b), ...EDGE.filter(([t]) => t > a && t < b).map(([, n]) => n));

interface Board { along: number; wide: number; near: number; far: number; no: number }
/** one beside the other, none as wide or as long as the next, a dark gap of under 5 cm here and there. Behind the railing's line none sticks out more than a hand */
export const LAID: readonly Board[] = (() => {
  const all: Board[] = []; for (let t = .3, no = 0; t < LAST - .12; no++) { const wide = Math.min(.17 + ((no * 7) % 5) * .021, LAST - t), hangs = t > 6.3; all.push({ along: t + wide / 2, wide, near: -.2 - ((no * 5) % 4) * .06, far: widest(t, t + wide) + (hangs ? .06 : .14 + ((no * 3) % 5) * .05), no }); t += wide + [.006, .012, .045, .008, .03, .01][no % 6]!; } return all;
})();

const TONES = [[.62, .52, .42], [.5, .43, .36], [.72, .6, .46], [.42, .38, .34], [.58, .46, .35]] as const, TIN: Paint = { scan: 'metal-sheet', tint: [.55, .6, .58], grime: .9, wet: .5 }, BEAM: Paint = { scan: 'wood-dark', tint: [.6, .52, .45], grime: .9, wet: .5 };
/** the pieces of sheet metal nailed over it: on which board, how far off the edge, and how large */ const PATCHES = [[7, .1, .62, .5], [21, .3, .5, .66]] as const;
/** the yard's paving ends a step before the boards at its south end, and the city's own ground there is so dark that it looked like a hole: old slabs, just over it and under the paving. From, to along; from, to off */
const OLD = [[4.3, 6.5, .2, 2.4], [6.5, 7.1, .2, 1.1]] as const, SLABS: Paint = { scan: 'paving-slabs', tint: [.62, .6, .6], wet: .8, grime: .55 };
export function drawCrack(s: Shape): void {
  for (const [a0, a1, o0, o1] of OLD) s.quad(at(a0, o0, TOP - .058), at(a0, o1, TOP - .058), at(a1, o1, TOP - .058), at(a1, o0, TOP - .058), SLABS, { uv: [[a0, -o0], [a0, -o1], [a1, -o1], [a1, -o0]] });
  for (const { along, wide, near, far, no } of LAID) s.at(at(along, 0), TURN + [0, 1.6, -1.1, .5, -2, .9, -.4][no % 7]!, () => s.box([-far, -THICK - (no % 3) * .003, -wide / 2], [-near, -(no % 3) * .003, wide / 2], { scan: 'wood-planks', tint: [...TONES[(no * 3) % 5]!], grime: .85, wet: .5 }, { shift: no * .37 }));
  for (const [no, off, long, deep] of PATCHES) s.at(at(LAID[no]!.along, off, TOP + .004), TURN + (no % 2 ? 7 : -5), () => s.box([-long, -.004, -deep / 2], [0, .001, deep / 2], TIN));
  // (two timbers under them, across the open end and the middle, or the last ones lay on nothing)
  for (const [a, b] of [[[7.12, -.3], [6.36, 1.3]], [[3.2, -.3], [3.2, 1.25]]] as const) { const p = at(a[0], a[1]), q = at(b[0], b[1]), long = Math.hypot(q[0] - p[0], q[2] - p[2]); s.at([p[0], TOP, p[2]], Math.atan2(-(q[2] - p[2]), q[0] - p[0]) * 180 / Math.PI, () => s.box([0, -THICK - .17, -.06], [long, -THICK - .01, .06], BEAM)); }
}
/** what he walks on there: one level piece for each half metre, as far as the yard's edge draws back there */
export const crackSolids = (): Solid[] => {
  const half = TURN * Math.PI / 360, rot = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, out: Solid[] = []; for (let i = 0; i < LAID.length; i += 3) { const some = LAID.slice(i, i + 3), a = some[0]!.along - some[0]!.wide / 2 - .03, b = some.at(-1)!.along + some.at(-1)!.wide / 2 + .03, near = Math.max(...some.map((l) => l.near)), far = widest(a, b) + .06, [x, , z] = at((a + b) / 2, (near + far) / 2); out.push({ tone: 'floor', x, y: TOP - .06, z, hx: (far - near) / 2, hy: .06, hz: (b - a) / 2, rot }); }
  return out;
};
