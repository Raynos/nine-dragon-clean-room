// The red gate house over the street: two storeys of homes on four feet, a lantern house on its roof. It is the first shelter from the wind, and the frame
// through which one sees the gap and the lit studio.
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { p, plain } from '../../look/things/make';
import { facade } from '../../look/street/dress';
import { cords } from '../west-market/dressing';
import { lamp } from '../west-market/made';
import { flat } from './stair';
import { DECK, GATE, HOMES, MID, WEST_GATE } from './where';

const REDDISH: Paint = p('wood-planks', [.98, .15, .08], { grime: .5, wet: .35 }), DARK: Paint = p('wood-dark', [.9, .5, .36], { grime: .5 }), TILE: Paint = p('roof-tin', [.3, .5, .46], { grime: .6, wet: .4 }), GOLD: Paint = p('metal-flaking', [1.25, .86, .34], { grime: .35 }), STONE: Paint = p('concrete-stained', [.9, .85, .78], { grime: .8, wet: .3 });
/** a tiled roof with two slopes along z, eaves that turn up, and its ridge */
function tiled(s: Shape, x: number, y: number, hx: number, hz: number, high: number, RED: Paint): void {
  const n = 5; for (const k of [-1, 1]) { let a: V3 = [x + k * hx, y + .34, 0];
    for (let i = 1; i <= n; i++) { const t = i / n, b: V3 = [x + k * hx * (1 - t), y + high * Math.pow(t, 1.35) + .34 * (1 - t) ** 3, 0], q0: V3 = [a[0], a[1], MID - hz], q1: V3 = [a[0], a[1], MID + hz], r1: V3 = [b[0], b[1], MID + hz], r0: V3 = [b[0], b[1], MID - hz]; if (k > 0) s.quad(q1, q0, r0, r1, TILE, { v0: i }); else s.quad(q0, q1, r1, r0, TILE, { v0: i }); if (k > 0) s.quad(q0, q1, r1, r0, DARK); else s.quad(q1, q0, r0, r1, DARK); a = b; }
    for (let z = -hz; z <= hz + .01; z += .62) s.tube(Array.from({ length: 6 }, (_, i): V3 => { const t = i / 5; return [x + k * hx * (1 - t), y + .04 + high * Math.pow(t, 1.35) + .34 * (1 - t) ** 3, MID + z]; }), .05, TILE, 4); }
  s.box([x - .16, y + high - .08, MID - hz - .2], [x + .16, y + high + .26, MID + hz + .2], GOLD, { bevel: .05 }); for (const e of [-1, 1]) for (const k of [-1, 1]) { const z = MID + e * hz; s.quad(...(e * k > 0 ? [[x, y, z], [x + k * hx * .92, y, z], [x, y + high, z], [x, y + high, z]] : [[x + k * hx * .92, y, z], [x, y, z], [x, y + high, z], [x, y + high, z]]) as [V3, V3, V3, V3], RED); }
}
export interface House { x: number; half: number; from: number; to: number; ceiling: number; over: number; roof: number; /** of the lantern house on its roof. Left out: none */ top?: number }
/** `RED` is the one at the gap; the one at the west end is painted `paint` and has a flat roof ridge and nothing on it */
export function gateHouse(b: Block, house: House = GATE, seed = 311, RED: Paint = REDDISH, /** its floor and the storey on it are drawn elsewhere (loft.ts) */ hollow = false): void {
  const s = b.walls, { x, half, from, ceiling, over, roof, top } = house;
  // its four feet towards the street, the beams between them, the floor over the street
  for (const k of [-1, 1]) for (const e of [-1, 1]) { const px = x + e * (half + .1), z = MID + k * (from - .12); s.box([px - .24, DECK, z - .24], [px + .24, ceiling, z + .24], RED, { bevel: .04, skip: 'yY' }); s.box([px - .34, DECK, z - .34], [px + .34, DECK + .55, z + .34], STONE, { bevel: .05, skip: 'y' }); for (const h of [1.1, 5.7]) s.box([px - .27, DECK + h, z - .27], [px + .27, DECK + h + .1, z + .27], GOLD, { bevel: .01 });
    s.quad(...([[px, ceiling - 1.3, z - k * .2], [px, ceiling, z - k * 1.6], [px, ceiling, z - k * .2], [px, ceiling, z - k * .2]] as [V3, V3, V3, V3]), RED); }
  if (!hollow) s.box([x - half - .35, ceiling, MID - 9.5], [x + half + .35, over, MID + 9.5], RED, { bevel: .05 }); for (let q = -3; q <= 3; q += 1) s.box([x - half, ceiling - .22, MID + q - .09], [x + half, ceiling, MID + q + .09], DARK, { skip: 'Y' });
  for (const e of [-1, 1]) for (let z = -9; z <= 9; z += .75) s.box([x + e * (half + .35) - .05, over - .5, MID + z - .11], [x + e * (half + .35) + .05, over - .28, MID + z + .11], GOLD, { bevel: .015 });
  // two storeys of homes over it, seen from both sides and from the edges; a roof, and the lantern house on it
  const w0 = x - 4.5, w1 = x + 4.5, z0 = MID - 8.8, z1 = MID + 8.8;
  if (!hollow) { facade(b, { left: [w1, z1], right: [w1, z0], from: over, top: roof, seed, reach: 1, bare: true }); facade(b, { left: [w0, z0], right: [w0, z1], from: over, top: roof, seed: seed + 6, reach: 1, bare: true }); facade(b, { left: [w0, z1], right: [w1, z1], from: over, top: roof, seed: seed + 12, reach: .8, bare: true }); facade(b, { left: [w1, z0], right: [w0, z0], from: over, top: roof, seed: seed + 20, reach: .8, bare: true }); }
  tiled(s, x, roof, 5.7, 9.7, 2.2, RED); if (top) { s.box([x - 2.5, roof + .5, MID - 3], [x + 2.5, top, MID + 3], RED, { bevel: .04, skip: 'y' }); tiled(s, x, top, 3.5, 4, 1.7, RED);
  for (const e of [-1, 1]) for (let i = -2; i <= 2; i++) { const pz = MID + i * 1.12; s.box([x + e * 2.5 - .05, roof + 2.4, pz - .46], [x + e * 2.5 + .05, roof + 4.7, pz + .46], DARK, { bevel: .01 }); s.box([x + e * 2.54 - .03, roof + 2.5, pz - .38], [x + e * 2.54 + .03, roof + 4.6, pz + .38], plain([1, .6, .26], { glow: .55 })); for (let y = 2.9; y < 4.6; y += .42) s.box([x + e * 2.58 - .02, roof + y, pz - .4], [x + e * 2.58 + .02, roof + y + .04, pz + .4], DARK); }
  s.lamp({ at: [x + 4, roof + 3.4, MID], colour: [1, .5, .22], power: 70, reach: 13, kind: 'sign' }); }
  // big lanterns under the arch, on the side of the gap
  for (const q of [-2.1, 0, 2.1]) { lamp(s, [x + half + .8, ceiling - 1.55 + Math.abs(q) * .12, MID + q], .42); s.tube([[x + half + .8, ceiling - .75, MID + q], [x + half + .3, ceiling + .1, MID + q]], .02, DARK, 5); } s.lamp({ at: [x + half + .8, ceiling - 2.2, MID], colour: [1, .4, .16], power: 90, reach: 12, kind: 'lamp' }); s.lamp({ at: [x, ceiling - 1, MID], colour: [1, .7, .4], power: 70, reach: 11, kind: 'lamp' });
}
/** What the street's own look keeps of such a house, which is drawn in the look that is always there (tall.ts): its plants, its washing and its lamps */
export function gateGreens(b: Block, house?: House, seed?: number, RED?: Paint): void { const aside = new Shape(); gateHouse(Object.create(b, { walls: { value: aside } }) as Block, house, seed, RED); b.walls.lamps.push(...aside.lamps); }
/** what one sees of the homes beside the gap from the gap itself and from the edge, and the cords across it */
export function homesAround(b: Block): void {
  const s0 = b.walls;
  HOMES.forEach((h, i) => { const z = (q: number): number => MID + h.side * q, near = z(h.from + .05), far = z(h.to), lo = Math.min(near, far), hi = Math.max(near, far);
    // (the painted sky hangs on a plain wall: a dressed one put shelves and coolers through it)
    if (h.side > 0) s0.box([h.x1 - .25, DECK, lo], [h.x1 + .04, h.top - .14, hi], STONE, { bevel: .02, skip: 'yY' }); else facade(b, { left: [h.x1 + .02, hi], right: [h.x1 + .02, lo], from: DECK + .1, top: h.top, seed: 341 + i, reach: .5 });
    if (h.side > 0) facade(b, { left: [h.x0, far], right: [h.x1, far], from: DECK + 3.14, top: h.top, seed: 351, reach: .3, bare: true }); else facade(b, { left: [h.x1, far], right: [h.x0, far], from: DECK + .1, top: h.top, seed: 353, reach: .3, bare: true }); });
  // their roofs, which one can stand on
  for (const h of HOMES) { const a = MID + h.side * h.from, b = MID + h.side * h.to; s0.box([h.x0, h.top - .14, Math.min(a, b)], [h.x1, h.top + .015, Math.max(a, b)], STONE, { bevel: .02, skip: 'y' }); }
  // the whole end wall of the low home is a sky out of the show, one of the great backcloths' boards, with two lamps on arms over it
  const { x1, from, to } = HOMES[0]!; b.at([x1 + .1, DECK + .55, MID + to - .1], 90, () => { const s = b.walls, wide = to - from - .25; flat(s, 0, wide / 2 - .02, 4.9, 31); flat(s, wide / 2 + .02, wide, 4.9, 34); for (const x of [1.5, wide - 1.5]) { s.tube([[x, 5.2, 0], [x, 5.5, .5], [x, 5.3, .95]], .03, DARK, 6); s.box([x - .2, 5.12, .78], [x + .2, 5.3, 1.1], plain([1, .76, .42], { glow: .8 }), { bevel: .06 }); s.lamp({ at: [x, 4.8, 1.3], colour: [1, .76, .46], power: 85, reach: 10, kind: 'lamp' }); } });
  // over the gap: from the gate house to the studio's frames, slack enough for the wind
  const cord = cords(b.walls); for (const [q, up, to, n] of [[-3.1, 7.4, -3.6, 9], [2.9, 7.2, 3.7, 9]] as const) cord([GATE.x + GATE.half + .6, DECK + up, MID + q], [-33.9, DECK + 5.6, MID + to], n, 1.15, 3);
}
interface Stop { x: number; y: number; z: number; hx: number; hy: number; hz: number }
/** the homes and the feet of the gate house reach the edge: the city's own bodies stand there; ours are the pillars */
export const gateStops = (): Stop[] => [GATE, WEST_GATE].flatMap((g) => [-1, 1].flatMap((k) => [-1, 1].map((e) => ({ x: g.x + e * (g.half + .1), y: DECK + 3.2, z: MID + k * (g.from - .12), hx: .26, hy: 3.2, hz: .26 }))));
