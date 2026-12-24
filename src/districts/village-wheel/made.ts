// What only the village's wheel has: the wheel on its two legs out over the gorge, the masts and stays that hold it, the drum its rope comes from, the planks before it with their rail of poles, the two
// long ropes the basket runs on, and the basket. Everything is wood, hemp and red cloth, as in the rest of the village (../hanging-village/houses.ts).
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { ball } from '../../look/things/make';
import { edge } from '../../zone/city/edges';
import { HEMP, IRON, lashing, luck, slack } from '../hanging-village/houses';
import { WARM } from '../quarter';
import { CAGE, DECK, DRUM, FOOT, GATE, HEAD, HIGH, LOW, ROW_END, WHEEL } from './where';

const wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.35 * k, 1.08 * k, .82 * k], wet: .3, grime: .45 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .45 }, PALE: Paint = { scan: 'wood-dark', tint: [2.3, 1.8, 1.3], wet: .2, grime: .3 };
const RED: Paint = { scan: 'wood-dark', tint: [2.5, .42, .24], wet: .3, grime: .35 }, CLOTH: Paint = { scan: 'plain', tint: [.42, .05, .03], wet: 0, grime: .25 }, PAPER: Paint = { scan: 'plain', tint: [1, .5, .14], glow: .42 }, SAIL: Paint = { scan: 'plain', tint: [1, .13, .04], glow: .16 }, RUDDY: Paint = { scan: 'plain', tint: [1, .17, .05], glow: .34 }, TILE: Paint = { scan: 'roof-tiles', tint: [.62, .5, .42], wet: .3, grime: .7 };
const { x: X, y: Y, z: Z, r: R } = WHEEL, { x0, x1, z0, z1 } = DECK, { half: h, high, rope: up } = CAGE;
/** the masts' feet, their heads, and where their stays are tied down */ const MASTS = [-1, 1].map((k) => ({ foot: [-180.6, HIGH, Z + k * 3.1] as V3, head: [-180.2, HIGH + 11.4, Z + k * 2.2] as V3, tie: [-189.9, HIGH + .1, Z + k * 3.7] as V3 }));
/** the shed over the coils: from x to x, from z to z, and how high its front is */ const SHED = { x0: -190.2, x1: -185.6, z0: -95.2, z1: -92.9, high: 2.7 } as const;
const ring = (r: number, z: number, n = 32): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [Math.cos(i / n * 2 * Math.PI) * r, Math.sin(i / n * 2 * Math.PI) * r, z]);

/** the wheel by itself, its axle at zero and along z: two rims with planks between them, eight pairs of spokes, three turns of rope, and a paper lamp at the end of every spoke */
export function wheel(): Shape {
  const s = new Shape(), W = .62; for (const z of [-W, W]) { s.tube(ring(R - .12, z), .15, RED, 8); s.tube(ring(R * .52, z), .075, PALE, 6); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * Math.PI, c = Math.cos(a) * (R - .1), n = Math.sin(a) * (R - .1); s.tube([[c, n, -W], [c, n, W]], .075, i % 5 ? wood(.8 + luck('wheel', i) * .5) : RED, 5); }
  for (const z of [-.26, 0, .26]) s.tube(ring(R + .06, z, 40), .07, HEMP, 6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a); for (const k of [-1, 1]) { s.tube([[c * .3, n * .3, k * W * .8], [c * (R - .1), n * (R - .1), k * W]], .095, PALE, 7); const b = a + Math.PI / 8; s.tube([[c * R * .52, n * R * .52, k * W], [Math.cos(b) * (R - .15), Math.sin(b) * (R - .15), k * W]], .05, OLD, 5);
    s.tube([[c * (R - .1), n * (R - .1), k * W], [c * (R - .1), n * (R - .1), k * (W + .2)]], .03, IRON, 4); ball(s, [c * (R - .1), n * (R - .1), k * (W + .5)], .36, PAPER, 9); } }
  // red paper in every second field, so that it is a wheel from afar as well, and not a few lines
  for (let i = 0; i < 16; i += 2) for (let k = 0; k < 3; k++) { const a = (i + k / 3) / 16 * 2 * Math.PI, b = (i + (k + 1) / 3) / 16 * 2 * Math.PI, q = (f: number, r: number): V3 => [Math.cos(f) * r, Math.sin(f) * r, 0], [u, v] = [R * .53, R - .2]; s.quad(q(a, u), q(a, v), q(b, v), q(b, u), SAIL); s.quad(q(b, u), q(b, v), q(a, v), q(a, u), SAIL); }
  s.tube([[0, 0, -1.05], [0, 0, 1.05]], .16, IRON, 10, true); s.tube([[0, 0, -W - .1], [0, 0, W + .1]], .42, RED, 12, true); return s;
}
/** the drum by itself, its middle at zero, along z, with two cranks */
export function drum(): Shape { const s = new Shape(), W = 1.05, r = DRUM.r; s.tube([[0, 0, -W], [0, 0, W]], r * .8, wood(1), 14, true); for (let i = 0; i < 13; i++) s.tube(ring(r * .92, -W + .18 + i * .14, 14), .07, HEMP, 5); for (const z of [-W, W]) { s.tube([[0, 0, z - .05], [0, 0, z + .05]], r + .16, RED, 16, true); s.tube([[0, 0, z], [0, 0, z * 1.3]], .05, IRON, 6); s.tube([[0, 0, z * 1.3], [.5, 0, z * 1.3], [.5, 0, z * 1.62]], .035, IRON, 6, true); } return s; }

/** what holds the wheel: it is seen from afar with it, and stays there when the street's own look goes */
export function holds(s: Shape): void {
  for (const [i, k] of [-1, 1].entries()) {
    const { foot, head, tie } = MASTS[i]!, axle: V3 = [X, Y, Z + k * 1]; s.tube([foot, head], .2, OLD, 9, true); s.tube([[head[0], head[1] - .3, head[2]], [head[0], head[1] + .5, head[2]]], .24, RED, 9, true);
    // the two legs lean out from the planks' end to the axle; from the axle a stay goes back over the mast's head and down to the terrace, and a strut holds the planks from the rock
    s.tube([[x1 - .5, HIGH - .25, Z + k * 2.6], axle], .2, RED, 9, true); s.tube([[-181.6, HIGH - .2, Z + k * 3.5], axle], .13, OLD, 8, true); s.tube([axle, head, tie], .045, HEMP, 6); s.tube([[X, Y + .2, Z + k * 1.05], head, [tie[0] + .8, tie[1], tie[2]]], .03, HEMP, 5);
    s.tube([[x1 - .3, HIGH - .4, Z + k * 3.2], [-183.6, HIGH - 9, Z + k * 3.2]], .17, OLD, 8); s.tube([[x1 - 3.4, HIGH - .4, Z + k * 3.2], [-183.6, HIGH - 5.6, Z + k * 3.2]], .13, OLD, 8);
    for (const y of [2, 5, 8]) lashing(s, [foot[0] + (head[0] - foot[0]) * y / 11.4, HIGH + y, foot[2] + (head[2] - foot[2]) * y / 11.4], .22, 4); lashing(s, [axle[0], axle[1], axle[2] + k * .1], .24, 5); s.box([tie[0] - .3, HIGH, tie[2] - .3], [tie[0] + 1.1, HIGH + .3, tie[2] + .3], OLD, { bevel: .03 });
  }
  const [a, b] = [MASTS[0]!.head, MASTS[1]!.head]; s.tube([[a[0], a[1] - .5, a[2] - .5], [b[0], b[1] - .5, b[2] + .5]], .13, RED, 8, true); s.tube([[-180.5, HIGH + 4.6, Z - 3], [-180.5, HIGH + 4.6, Z + 3]], .11, OLD, 8, true);
  // a banner of the rope makers' red between the masts, and lamps that one sees from below
  s.quad([a[0] + .02, HIGH + 6.2, b[2] - .7], [a[0] + .02, HIGH + 6.2, a[2] + .7], [a[0] + .02, a[1] - .6, a[2] + .5], [a[0] + .02, b[1] - .6, b[2] - .5], CLOTH); s.quad([a[0] - .02, HIGH + 6.2, a[2] + .7], [a[0] - .02, HIGH + 6.2, b[2] - .7], [a[0] - .02, b[1] - .6, b[2] - .5], [a[0] - .02, a[1] - .6, a[2] + .5], CLOTH);
  // the rope from the wheel's top back to the drum
  s.tube([[X, Y + R + .06, Z], [X - 1.2, Y + R - .1, Z], [DRUM.x + .3, DRUM.y + DRUM.r, Z]], .06, HEMP, 6);
  // the two long ropes the basket runs on, from the planks down to the first row
  // (paper lamps all the way up them, from side to side: whoever stands below sees where they lead)
  for (let i = 0; i < 17; i++) { const y = LOW + 4.6 + i * 3.8, z = Z + (i % 2 ? 1 : -1) * (h + .16), x = FOOT.x + .9, o = i % 2 ? .46 : -.46; s.tube([[x, y, z], [x, y - .02, z + o]], .02, IRON, 4); ball(s, [x, y - .42, z + o], .3 + (i % 3) * .03, i % 4 === 1 ? RUDDY : PAPER, 9, 1.15); }
  for (const k of [-1, 1]) { s.tube([[FOOT.x + .9, LOW - 5, Z + k * (h + .16)], [FOOT.x + .9, HIGH + 5.1, Z + k * (h + .16)]], .04, HEMP, 5); s.tube([[FOOT.x + .9, HIGH + 5.1, Z + k * (h + .16)], [X - 3.4, Y - 3.05, Z + k * 1.9]], .07, OLD, 6); }
}
/** a rail of poles with rope where one is missing, from there to there, in the village's own way */
function poles(s: Shape, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], y: number, id: string): void {
  const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.6)), at = (k: number, e: number): V3 => [ax + (bx - ax) * k / n, y + e, az + (bz - az) * k / n];
  for (let k = 0; k <= n; k++) { s.tube([at(k, -.3), at(k, 1.14)], .05, wood(1.1), 7, true); lashing(s, at(k, .92), .066, 2); }
  for (let k = 0; k < n; k++) { const c = luck(id, k); if (c < .7) s.tube([at(k, 1.01), at(k + 1, .99)], .038, wood(.9 + c * .5), 6); else slack(s, at(k, 1.02), at(k + 1, 1.02), .07, .026); if (c < .8) s.tube([at(k, .52), at(k + 1, .54)], .026, OLD, 5); else slack(s, at(k, .56), at(k + 1, .56), .09, .02); }
}
/** the planks' rails, from there to there; the terrace is open to the west, where the city's own ground goes on */
export const RAILS = [[[-183.6, z0 + .1], [x1 - .1, z0 + .1]], [[x1 - .1, z0 + .1], [x1 - .1, Z - h - .12]], [[x1 - .1, Z + h + .12], [x1 - .1, z1 - .1]], [[x1 - .1, z1 - .1], [/* (up to the crates: between them and the rail he ran out) */ -185.4, z1 - .1]]] as const;
/** a reel of rope on its side: x, z, radius. (None between the shed and the rail in the north: there the way goes on to the wheel makers) */ const REELS = [[-182.75, -87.85, .62], [-182.3, -94.4, .5], [-184.2, -87.8, .68]] as const;
export function more(b: Block): void {
  const s = b.walls; let n = 0;
  for (let z = z0; z < z1 - .05; z += .26) { const c = luck('deck', n++); s.box([x0 + (c - .5) * .2, HIGH - .05, z + .006], [x1 + (luck('tip', n) - .5) * .08, HIGH + .004 + (c - .5) * .012, z + .254], wood(.74 + c * .55), { skip: 'x' }); }
  for (const x of [-176.1, -178.4, -180.7, -183]) s.box([x - .12, HIGH - .36, z0 - .1], [x + .12, HIGH - .05, z1 + .1], OLD, { bevel: .015 }); for (const z of [z0 + .3, Z - 2.6, Z + 2.6, z1 - .3]) s.box([-184.5, HIGH - .68, z - .14], [x1 - .05, HIGH - .36, z + .14], OLD, { bevel: .015 });
  RAILS.forEach(([a, c], i) => { poles(s, a, c, HIGH, `wheel${i}`); });
  // the drum's two trestles
  for (const k of [-1.2, 1.2]) for (const d of [-.55, .55]) s.tube([[DRUM.x + d, HIGH, Z + k], [DRUM.x, DRUM.y + .1, Z + k]], .085, OLD, 7, true);
  // the shed, and coils on its pegs
  const g = SHED; for (const x of [g.x0, (g.x0 + g.x1) / 2, g.x1]) for (const [z, e] of [[g.z0, -.5], [g.z1, 0]] as const) s.tube([[x, HIGH, z], [x, HIGH + g.high + e, z]], .07, wood(1), 7, true);
  s.quad([g.x0 - .3, HIGH + g.high + .12, g.z1 + .45], [g.x1 + .3, HIGH + g.high + .12, g.z1 + .45], [g.x1 + .3, HIGH + g.high - .5, g.z0 - .2], [g.x0 - .3, HIGH + g.high - .5, g.z0 - .2], TILE); s.quad([g.x0 - .3, HIGH + g.high - .56, g.z0 - .2], [g.x1 + .3, HIGH + g.high - .56, g.z0 - .2], [g.x1 + .3, HIGH + g.high + .06, g.z1 + .45], [g.x0 - .3, HIGH + g.high + .06, g.z1 + .45], wood(.6));
  s.box([g.x0 - .3, HIGH + g.high, g.z1 + .4], [g.x1 + .3, HIGH + g.high + .16, g.z1 + .48], RED, { bevel: .02 });
  for (let i = 0; i < 24; i++) { const c = luck('back', i), x = g.x0 + (g.x1 - g.x0) * i / 24; s.box([x + .01, HIGH, g.z0 - .06], [x + (g.x1 - g.x0) / 24 - .01, HIGH + 2.1 + c * .12, g.z0 - .02], wood(.6 + c * .5), { skip: 'y' }); }
  for (let i = 0; i < 6; i++) { const x = g.x0 + .5 + i * .75, y = HIGH + 1.62; s.tube([[x, y, g.z0 - .02], [x, y + .05, g.z0 + .24]], .025, IRON, 5); for (let k = 0; k < 4; k++) s.tube(Array.from({ length: 15 }, (_, j): V3 => { const a = j / 14 * 2 * Math.PI, r = .24 + (k % 2) * .035; return [x + Math.sin(a) * r, y - .33 + Math.cos(a) * r * 1.35, g.z0 + .05 + k * .045]; }), .024, i % 3 === 1 ? CLOTH : HEMP, 5); }
  for (const [x, z, r] of REELS) { for (const y of [.05, .95]) s.tube([[x, HIGH + y - .05, z], [x, HIGH + y + .05, z]], r, wood(1), 18, true); for (let k = 0; k < 7; k++) s.tube(ring(r * .72, 0, 16).map(([a, c]): V3 => [x + a, HIGH + .17 + k * .11, z + c]), .062, HEMP, 5); }
  // where he steps out to the basket: a frame with paper lamps, above and below
  for (const y of [HIGH, LOW] as const) { const x = y === HIGH ? x1 - .1 : ROW_END.x + .02; for (const k of [-1, 1]) { s.tube([[x, y - .4, Z + k * (h + .12)], [x, y + 2.9, Z + k * (h + .12)]], .085, RED, 8, true); lashing(s, [x, y + 2.55, Z + k * (h + .12)], .1, 4); } s.tube([[x, y + 2.75, Z - h - .5], [x, y + 2.75, Z + h + .5]], .08, RED, 8, true); lanterns(s, [x - .12, y + 2.72, Z - h], [x - .12, y + 2.72, Z + h], { seed: y === HIGH ? 72 : 78, count: 4 }); s.lamp({ at: [x - .6, y + 2.3, Z], colour: WARM, power: 30, reach: 9, kind: 'lamp' }); }
  s.box([ROW_END.x - .06, LOW - .13, ROW_END.z0], [FOOT.x - h - .03, LOW - .01, ROW_END.z1], wood(1), { bevel: .01 }); for (const z of [ROW_END.z0 + .2, ROW_END.z1 - .2]) s.tube([[FOOT.x - h - .1, LOW - .1, z], [ROW_END.x - 1.1, LOW - 1.3, z]], .06, OLD, 6);
  s.lamp({ at: [X + .4, Y - 1, Z + 2.4], colour: [1, .5, .2], power: 60, reach: 13, kind: 'lamp' }); s.lamp({ at: [-179, HIGH + 6, Z - 2], colour: [1, .45, .2], power: 44, reach: 12, kind: 'lamp' });
}
const box = (a0: number, a1: number, y: number, y1: number, c0: number, c1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: (a0 + a1) / 2, y: (y + y1) / 2, z: (c0 + c1) / 2, hx: (a1 - a0) / 2, hy: (y1 - y) / 2, hz: (c1 - c0) / 2 });
export const also = (): Solid[] => [
  box(ROW_END.x - .06, FOOT.x - h - .03, LOW - .25, LOW - .01, ROW_END.z0, ROW_END.z1, 'floor'),
  // the rails, as they are drawn, and over them an unseen edge that holds him alone
  ...RAILS.flatMap(([[ax, az], [bx, bz]]) => { const long = Math.hypot(bx - ax, bz - az) / 2, x = (ax + bx) / 2, z = (az + bz) / 2; return [box(Math.min(ax, bx) - .05, Math.max(ax, bx) + .05, HIGH, HIGH + 1.1, Math.min(az, bz) - .05, Math.max(az, bz) + .05), edge([x, HIGH + 1.1, z, long + .1, 8, ax === bx ? 90 : az < Z ? 180 : 0])]; }),
  // beside the way out to the basket at the first row, as far as it goes
  ...[Z - h - .12, Z + h + .12].map((z) => box(ROW_END.x - .06, FOOT.x - h, LOW, LOW + 2.75, z - .05, z + .05)),
  ...[Z - h - .12, Z + h + .12].map((z) => box(x1 - .2, x1, HIGH, HIGH + 2.8, z - .09, z + .09)),
  ...MASTS.flatMap(({ foot, tie }) => [box(foot[0] - .22, foot[0] + .22, HIGH, HIGH + 10, foot[2] - .22, foot[2] + .22), box(tie[0] - .3, tie[0] + 1.1, HIGH, HIGH + .3, tie[2] - .3, tie[2] + .3)]),
  box(DRUM.x - .75, DRUM.x + .75, HIGH, HIGH + 1.9, Z - 1.75, Z + 1.75), ...REELS.map(([x, z, r]) => box(x - r * .85, x + r * .85, HIGH, HIGH + 1, z - r * .85, z + r * .85)),
  box(SHED.x0 - .1, SHED.x1 + .1, HIGH, HIGH + 2.2, SHED.z0 - .1, SHED.z0 + .05), ...[SHED.x0, (SHED.x0 + SHED.x1) / 2, SHED.x1].map((x) => box(x - .08, x + .08, HIGH, HIGH + SHED.high, SHED.z1 - .08, SHED.z1 + .08)),
];
/** the basket, its floor's middle at zero: planks, four posts, a net of hemp all round but on its western side, a ring over it that the rope holds */
export function basket(): Shape {
  const s = new Shape(); for (let i = 0; i < 10; i++) { const c = luck('basket', i), z = -h + i * h / 5; s.box([-h, -.07, z + .006], [h, (c - .5) * .01, z + h / 5 - .006], wood(.8 + c * .5)); } s.box([-h - .04, -.2, -h - .04], [h + .04, -.07, h + .04], OLD, { bevel: .02 });
  for (const x of [-h, h]) for (const z of [-h, h]) { s.tube([[x, -.1, z], [x, high, z]], .055, wood(1.2), 7, true); lashing(s, [x, 1.05, z], .07, 3); lashing(s, [x, high - .1, z], .07, 4); s.tube([[x, high, z], [0, up - .1, 0]], .035, HEMP, 5); }
  const side = (a: readonly [number, number], c: readonly [number, number]): void => {
    const p = (k: number, y: number): V3 => [a[0] + (c[0] - a[0]) * k, y, a[1] + (c[1] - a[1]) * k]; for (const y of [.5, 1.05, high]) s.tube([p(0, y), p(1, y)], y === .5 ? .025 : .042, y === 1.05 ? RED : wood(1.1), 6);
    const n = 6; for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n; for (const [y, t] of [[1.05, 1.57], [1.57, 2.08], [2.08, high]] as const) { s.tube([p(u, y), p(v, t)], .011, HEMP, 4); s.tube([p(v, y), p(u, t)], .011, HEMP, 4); } } for (let i = 1; i < 9; i++) s.tube([p(i / 9, 0), p(i / 9, 1.05)], .02, OLD, 5);
  };
  side([-h, -h], [h, -h]); side([h, -h], [h, h]); side([h, h], [-h, h]); for (const y of [high]) s.tube([[-h, y, -h], [-h, y, h]], .042, wood(1.1), 6); for (const k of [-.5, 0, .5]) s.tube([[-h, high, k * h], [h, high, k * h]], .02, HEMP, 5);
  s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.cos(i / 6 * Math.PI) * .13, up + Math.sin(i / 6 * Math.PI) * .13, 0]), .035, IRON, 6); s.tube([[0, high - .5, 0], [0, high, 0]], .01, IRON, 4); ball(s, [0, high - .62, 0], .16, PAPER); return s;
}
/** a metre of rope, for the one that holds the basket: it is drawn out as far as the wheel */ export function rope(): Shape { const s = new Shape(); s.tube([[0, 0, 0], [0, 1, 0]], .06, HEMP, 7); return s; }
/** a gate of poles, its middle at the floor, along x. It goes up out of the way */
export function gate(): Shape { const s = new Shape(), w = h - .06; for (const y of [.08, 1.05, 2.1]) s.tube([[-w, y, 0], [w, y, 0]], .032, y === 1.05 ? RED : wood(1.1), 6); for (let i = 0; i <= 7; i++) { const x = -w + i * w / 3.5; s.tube([[x, .08, 0], [x, 2.1, 0]], .017, HEMP, 4); } return s; }
/** the gates of its two landings: their middle, half their size */
export const GATES = [LOW, HIGH].map((y) => ({ x: (y === LOW ? FOOT : HEAD).x - GATE, y: y + 1.35, z: Z, hx: .04, hy: 1.35, hz: h }));
