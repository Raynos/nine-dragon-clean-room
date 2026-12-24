// Two things on Coffin Row with a door in them (indoors.ts): a river boat that hangs outside the lower road's railing on ropes from the logs of the upper one, and on the upper road a booth of boards
// between two racks, for what does not fit into a bed. The railing's body and its unseen edge stay as they were behind the boat's gangway: one looks into the boat over them and goes in by the key.
import type { Solid } from '../../core/place';
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { rockAt } from './face';
import { on, type Road } from './where';

const WOOD: Paint = { scan: 'wood-dark', tint: [1.9, 1.45, 1.1], wet: .15, grime: .4 }, BOARD: Paint = { scan: 'wood-planks', tint: [1.35, 1.05, .8], wet: .1, grime: .5 }, PALE: Paint = { scan: 'wood-planks', tint: [1.7, 1.4, 1.1], wet: .1, grime: .35 };
const GREEN: Paint = { scan: 'wood-planks', tint: [.34, .72, .56], wet: .3, grime: .5 }, RED: Paint = { scan: 'wood-planks', tint: [1.1, .3, .18], wet: .3, grime: .5 }, MAT: Paint = { scan: 'wood-planks', tint: [1.5, 1.15, .62], wet: .05, grime: .35 }, ROPE: Paint = { scan: 'wood-dark', tint: [2.2, 1.8, 1.2], wet: .05, grime: .3 };
const TIN: Paint = { scan: 'roof-tin', tint: [1.1, .8, .62], wet: .5, grime: .45 }, WINDOW: Paint = { scan: 'plain', tint: [1, .66, .3], glow: .75 };

/** in a frame on a road whose +z looks over the gorge and whose x runs to the north */
interface Spot { road: Road; z: number; away: number }
export const BOAT: Spot & { half: number; mid: number } = { road: 'low', z: -86.5, away: 2.34, /** of its length */ half: 2.5, /** its keel's line, out from the road's edge */ mid: 1.16 };
export const BOOTH: Spot & { half: number; high: number } = { road: 'high', z: -73.2, away: -1, half: 1.16, high: 2.5 };
/** the gap in the railing's drawing (way.ts), half of it along the road */ export const GANGWAY = .8;
const frame = ({ road, z, away }: Spot): { at: V3; turn: number } => { const p = on(road, z, away), q = on(road, z, away + 1); return { at: [p.x, p.y, p.z], turn: Math.atan2(q.x - p.x, q.z - p.z) }; };
const DEG = 180 / Math.PI;
/** where their doors are (m, and which way they look: rad) */
export const doorOf = (what: 'boat' | 'booth'): { at: readonly [number, number, number]; out: number } => { const { at: [x, y, z], turn } = frame(what === 'boat' ? BOAT : BOOTH), n = what === 'boat' ? -1 : 1; return { at: [x + Math.sin(turn) * .035 * n, y + .02, z + Math.cos(turn) * .035 * n], out: turn + (n < 0 ? Math.PI : 0) }; };

const both = (s: Shape, a: V3, b: V3, c: V3, d: V3, p: Paint, q = p): void => { s.quad(a, b, c, d, p); s.quad(d, c, b, a, q); };
function boat(s: Shape): void {
  const { half, mid } = BOAT, N = 10, end = (u: number): number => Math.abs(u) ** 2.4;
  // four strakes a side, from the keel to the gunwale: full in the middle, drawn in and up at both ends
  const at = (i: number, k: number, side: number): V3 => { const u = 2 * i / N - 1, e = end(u), beam = 1.1 - .86 * e, foot = -.72 + .5 * e, top = .3 + .5 * e, t = k / 4; return [u * half * (1 + .05 * t * e), foot + (top - foot) * t, mid + side * beam * [.42, .74, .92, .99, 1][k]!]; };
  for (let i = 0; i < N; i++) { for (const e of [-1, 1]) for (let k = 0; k < 4; k++) both(s, at(i, k, e), at(i + 1, k, e), at(i + 1, k + 1, e), at(i, k + 1, e), k === 3 ? RED : GREEN, BOARD); both(s, at(i, 0, -1), at(i + 1, 0, -1), at(i + 1, 0, 1), at(i, 0, 1), WOOD); }
  for (const i of [0, N]) for (let k = 0; k < 4; k++) both(s, at(i, k, -1), at(i, k, 1), at(i, k + 1, 1), at(i, k + 1, -1), k === 3 ? RED : GREEN, BOARD);
  for (const e of [-1, 1]) s.tube(Array.from({ length: N + 1 }, (_, i) => at(i, 4, e)), .045, WOOD, 6);
  // the deck, its boards athwart
  for (let i = 0; i < 20; i++) { const x = -half + .3 + i * (2 * half - .6) / 20, w = 1.08 - .86 * end(x / half); s.box([x, -.02, mid - w], [x + (2 * half - .6) / 20 - .012, .02, mid + w], i % 3 ? BOARD : PALE, { shift: i * .7 }); }
  // the cabin: boards upright, a window with light in it on each side, and a round roof of mats on bent canes
  const c = 1.32, a = .02, b = 2 * mid - .1, eave = 2.2; for (const x of [-c, c]) for (const z of [a + .04, b - .04]) s.box([x - .05, 0, z - .05], [x + .05, eave, z + .05], WOOD, { bevel: .01 });
  for (const z of [a, b - .04]) for (let i = 0; i < 12; i++) { const x = -c + i * c / 6; s.box([x + .004, .02, z], [x + c / 6 - .004, eave, z + .04], i % 5 === 2 ? PALE : BOARD, { shift: i * .9 + z }); }
  for (const x of [-c, c]) { for (let i = 0; i < 10; i++) { const z = a + i * (b - a) / 10; s.box([x - .02, .02, z + .004], [x + .02, eave + .2, z + (b - a) / 10 - .004], i % 4 === 1 ? PALE : BOARD, { shift: i * 1.1 }); } const o = Math.sign(x), z = (a + b) / 2; s.box([x + (o > 0 ? .02 : -.035), 1.05, z - .34], [x + (o > 0 ? .035 : -.02), 1.65, z + .34], WINDOW); for (const q of [-.36, 0, .36]) s.box([x + (o > 0 ? .02 : -.06), 1, z + q - .025], [x + (o > 0 ? .06 : -.02), 1.7, z + q + .025], WOOD); for (const y of [1, 1.66]) s.box([x + (o > 0 ? .02 : -.06), y, z - .38], [x + (o > 0 ? .06 : -.02), y + .05, z + .38], WOOD); }
  const M = 10, arc = (k: number, r = 0): V3 => { const t = Math.PI * k / M, m = (a + b) / 2; return [0, eave - .04 + (.62 + r) * Math.sin(t), m - ((b - a) / 2 + .16 + r) * Math.cos(t)]; };
  for (let k = 0; k < M; k++) for (let i = 0; i < 4; i++) { const x0 = -c - .28 + i * (2 * c + .56) / 4, x1 = x0 + (2 * c + .56) / 4 + .02, r = i % 2 * .018, [, y, z] = arc(k, r), [, v, w] = arc(k + 1, r); both(s, [x0, y, z], [x1, y, z], [x1, v, w], [x0, v, w], MAT, BOARD); }
  for (const x of [-c - .26, -.7, .7, c + .26]) s.tube(Array.from({ length: M + 1 }, (_, k): V3 => { const [, y, z] = arc(k, .03); return [x, y, z]; }), .022, WOOD, 5);
  // the plank over from the road, a pole and a paper lantern at the bow, a coil and an oar nobody has used up here
  for (let i = 0; i < 4; i++) s.box([-.44 + i * .22, -.03, -.22], [-.23 + i * .22, .03, .05], PALE, { bevel: .006 }); s.tube([[half - .5, 0, mid], [half - .48, 1.9, mid], [half - .1, 2.05, mid]], .028, WOOD, 6); s.at([half - .14, 1.66, mid], 0, () => lantern(s, { size: .19, colour: [.62, .11, .04] })); s.lamp({ at: [half - .2, 1.7, mid - .3], colour: [1, .62, .34], power: 9, reach: 5.5, kind: 'lamp' });
  for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 13 }, (_, i): V3 => [-half + .85 + .2 * Math.cos(i * Math.PI / 6), .05 + k * .045, mid + .2 * Math.sin(i * Math.PI / 6)]), .024, ROPE, 5); s.tube([[-half + .35, .72, 2 * mid - .75], [c + .5, 2.98, 2 * mid - .35]], .026, PALE, 6); 
  // four ropes round the hull, two and two into a ring, and from there up to the logs
  for (const x of [-1.95, 1.95]) { const ring: V3 = [x * .97, 3.5, mid - .1], q = at(Math.round((x / half + 1) * N / 2), 4, 1); for (const e of [-1, 1]) s.tube([[x, -.5, mid + e * .4], [x, q[1], mid + e * (q[2] - mid)], ring], .024, ROPE, 5); s.tube([ring, [x * .93, 8.28, .12]], .034, ROPE, 6); s.tube([[x * .97 - .06, 3.44, mid - .1], [x * .97, 3.56, mid - .1], [x * .97 + .06, 3.44, mid - .1]], .02, WOOD, 5); }
}
function booth(s: Shape): void {
  const { half: w, high: h } = BOOTH, { at: [x, y, z] } = frame(BOOTH), back = -Math.max(1.4, x - rockAt(y + 1, z) + .25);
  for (let i = 0; i < 11; i++) { const u = -w + i * 2 * w / 11; s.box([u + .004, 0, -.04], [u + 2 * w / 11 - .004, h - .02 * (i % 3), 0], i % 4 === 1 ? PALE : BOARD, { shift: i * .8 }); }
  for (const e of [-1, 1]) { const n = Math.round(-back / .24); for (let i = 0; i < n; i++) s.box([e * w - .02, 0, back + i * -back / n + .004], [e * w + .02, h + .06 * (i % 2), back + (i + 1) * -back / n - .004], i % 5 === 3 ? PALE : BOARD, { shift: i * 1.2 }); s.box([e * w - .05, 0, -.07], [e * w + .05, h + .05, .03], WOOD, { bevel: .01 }); }
  const lid = (o: number): V3[] => [[-w - .1, h + o - .06, .42], [w + .1, h + o - .06, .42], [w + .1, h + .3 + o, back], [-w - .1, h + .3 + o, back]], [a, b, c, d] = lid(.06) as [V3, V3, V3, V3], [e, f, g, i] = lid(.02) as [V3, V3, V3, V3]; s.quad(a, b, c, d, TIN); s.quad(i, g, f, e, BOARD); s.quad(e, f, b, a, TIN);
  // on the roof what nobody has come back for: three trunks and a roll of bedding
  for (const [u, v, l, t, p] of [[-.7, -.5, .62, .32, RED], [.1, -.7, .72, .38, GREEN], [-.4, -.55, .5, .26, WOOD]] as const) { const up = p === WOOD ? h + .52 : h + .16; s.box([u - l / 2, up, v - .2], [u + l / 2, up + t, v + .2], p, { bevel: .02 }); for (const q of [-.3, .3]) s.box([u + q * l - .02, up, v - .206], [u + q * l + .02, up + t + .006, v + .206], WOOD); } s.tube([[.55, h + .3, -.45], [1.05, h + .3, -.45]], .15, PALE, 9, true);
}
export function kept(s: Shape): void { for (const [spot, draw] of [[BOAT, boat], [BOOTH, booth]] as const) { const { at, turn } = frame(spot); s.at(at, turn * DEG, () => draw(s)); } }
/** the boat's hull and cabin, and the booth */
export const keptSolids = (): Solid[] => {
  const box = (spot: Spot, x: number, y: readonly [number, number], z: readonly [number, number]): Solid => { const { at: [a, b, c], turn } = frame(spot), m = (z[0] + z[1]) / 2; return { x: a + Math.sin(turn) * m, y: b + (y[0] + y[1]) / 2, z: c + Math.cos(turn) * m, hx: x, hy: (y[1] - y[0]) / 2, hz: (z[1] - z[0]) / 2, tone: 'wall', floor: 'wood', rot: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) } }; };
  const { at: [x, y, z] } = frame(BOOTH), deep = Math.max(1.4, x - rockAt(y + 1, z) + .25); return [box(BOAT, 2, [-.7, .02], [.1, 2 * BOAT.mid - .1]), box(BOAT, 1.34, [.02, 2.6], [.04, 2 * BOAT.mid - .08]), box(BOOTH, BOOTH.half, [0, BOOTH.high + .1], [-deep, 0])];
};
