// What the homes have of their own: a ground of brick, slag and boards; the canteen's fire and its long tables; tubs that the slag keeps hot, and pots of it to warm one's hands at; washing high over the
// lanes; a card table; and the wall with the gate to the slag.
import type { Solid } from '../../core/place';
import { line } from '../../look/green/washing';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { grown, solids as corners } from './grown';
import { solids as iron, works } from './works';
import { STANDS as HEAP } from '../slag-heap/card';
import { BOARDS, BRICKS, CANTEEN, CARDS, DECK, GATE, HIGH, LONG, POTS, RANGE, SLAG, TABLES, TUBS, Y } from './where';

const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, TIN: Paint = { scan: 'roof-tin', tint: [.6, .46, .36], wet: .5, grime: .8 }, WOOD: Paint = { scan: 'wood-planks', tint: [1.3, .95, .62], wet: .4, grime: .6 }, STONE: Paint = { scan: 'concrete-stained', tint: [.86, .78, .68], wet: .6, grime: .8 }, BRICK: Paint = { scan: 'paving-blocks', tint: [1, .5, .34], wet: .3, grime: .8 };
const FLOOR: Paint = { scan: 'paving-blocks', tint: [1.15, .62, .42], wet: .55, grime: .5 }, CINDER: Paint = { scan: 'concrete-dark', tint: [1.7, 1.3, 1.08], wet: .45, grime: .5 }, WATER: Paint = { scan: 'plain', tint: [.16, .1, .07], wet: 1 }, GLOW: Paint = { scan: 'plain', tint: [1, .3, .05], glow: .8 }, FIRE = [1, .42, .14] as const;
/** a pot of slag on three legs, its melt still red */
function pot(s: Shape, [x, y, z]: V3): void {
  s.tube([[x, y + .28, z], [x, y + .4, z], [x, y + .86, z]], .44, IRON, 12); s.tube([[x, y + .82, z], [x, y + .9, z]], .5, IRON, 12); s.tube([[x, y + .24, z], [x, y + .84, z]], .4, GLOW, 12, true);
  for (let k = 0; k < 3; k++) { const a = k * 2.09; s.tube([[x + Math.cos(a) * .5, y, z + Math.sin(a) * .5], [x + Math.cos(a) * .34, y + .5, z + Math.sin(a) * .34]], .035, IRON, 5); }
  s.lamp({ at: [x, y + 1.15, z], colour: FIRE, power: 26, reach: 9, kind: 'lamp' });
}
/** what one walks on */
function underfoot(s: Shape): void {
  for (const [paint, list] of [[FLOOR, BRICKS], [CINDER, SLAG]] as const) for (const [x0, x1, z0, z1] of list) { const n = Math.ceil((x1 - x0) / 5), m = Math.ceil((z1 - z0) / 5); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, c = z0 + (z1 - z0) * j / m, d = z0 + (z1 - z0) * (j + 1) / m; s.quad([a, Y, d], [b, Y, d], [b, Y, c], [a, Y, c], paint, { normal: [0, 1, 0], uv: [[a, d], [b, d], [b, c], [a, c]] }); } }
  // boards, no two quite alike: across the walks, and along the deck
  const r = dice(1164), board = (wide: number, long: number): void => { const k = .72 + r() * .5; s.box([-long / 2, -.03, -wide / 2 + .012], [long / 2, .022 + r() * .012, wide / 2 - .012], { ...WOOD, tint: [1.25 * k, .92 * k, .62 * k] }, { skip: 'y' }); };
  for (const [ax, az, bx, bz, wide] of BOARDS) { const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / .32), turn = Math.atan2(bx - ax, bz - az) * 180 / Math.PI; for (let i = 0; i < n; i++) { const k = (i + .5) / n; s.at([ax + (bx - ax) * k, Y, az + (bz - az) * k], turn + (r() - .5) * 3, () => board(long / n, wide + (r() - .5) * .16)); } }
  const [x0, x1, z0, z1] = DECK, n = Math.round((x1 - x0) / .3); for (let i = 0; i < n; i++) s.at([x0 + (i + .5) * (x1 - x0) / n, Y, (z0 + z1) / 2], 90, () => board((x1 - x0) / n, z1 - z0 + (r() - .5) * .1));
}
/** the range: brick, three mouths with fire in them, a pan over each, and a tin hood with its pipe */
function range(s: Shape): void {
  const { x0, x1, z0, z1, high } = RANGE, mid = (x0 + x1) / 2, top = 2.75; s.box([x0, Y - .1, z0], [x1, Y + high, z1], BRICK, { bevel: .03 }); s.box([x0 - .05, Y + high, z0 - .05], [x1 + .08, Y + high + .07, z1 + .05], IRON, { bevel: .015 });
  for (const [k, z] of [z0 + 1, z0 + 2.6, z0 + 4.2].entries()) {
    s.box([x1 - .02, Y + .2, z - .3], [x1 + .015, Y + .62, z + .3], GLOW); s.box([x1, Y + .62, z - .38], [x1 + .06, Y + .7, z + .38], IRON); for (const e of [-1, 1]) s.box([x1, Y + .14, z + e * .34 - .05], [x1 + .05, Y + .64, z + e * .34 + .05], IRON);
    if (k === 1) { s.tube([[mid, Y + high + .06, z], [mid, Y + high + .56, z]], .4, IRON, 14, true); } else { s.tube([[mid, Y + high + .06, z], [mid, Y + high + .14, z]], .34, IRON, 12); s.tube([[mid, Y + high + .14, z], [mid, Y + high + .26, z]], .5, IRON, 14); s.tube([[mid, Y + high + .1, z], [mid, Y + high + .2, z]], .44, WATER, 14, true); }
    s.lamp({ at: [x1 + .7, Y + .6, z], colour: FIRE, power: 30, reach: 11, kind: 'lamp' });
  }
  for (const x of [x0 + .06, x1 + .3]) for (const z of [z0 + .05, z1 - .05]) s.tube([[x, Y, z], [x, Y + top, z]], .035, IRON, 5);
  s.quad([x1 + .5, Y + top - .3, z1 + .3], [x1 + .5, Y + top - .3, z0 - .3], [mid, Y + top + .6, z0 + .9], [mid, Y + top + .6, z1 - .9], TIN); s.quad([x0 - .2, Y + top - .3, z0 - .3], [x0 - .2, Y + top - .3, z1 + .3], [mid, Y + top + .6, z1 - .9], [mid, Y + top + .6, z0 + .9], TIN);
  for (const [z, q] of [[z0 - .3, z0 + .9], [z1 + .3, z1 - .9]] as const) { s.quad([x0 - .2, Y + top - .3, z], [x1 + .5, Y + top - .3, z], [mid, Y + top + .6, q], [mid, Y + top + .6, q], TIN); s.quad([x1 + .5, Y + top - .3, z], [x0 - .2, Y + top - .3, z], [mid, Y + top + .6, q], [mid, Y + top + .6, q], TIN); }
  const pipe = z0 + 2.5; s.tube([[mid, Y + top + .5, pipe], [mid, Y + 7.2, pipe]], .24, IRON, 10); s.tube([[mid, Y + 7.1, pipe], [mid, Y + 7.3, pipe]], .34, IRON, 10, true);
}
export function own(b: Block): void {
  const s = b.walls; underfoot(s); range(s); works(b); grown(b);
  for (const [i, [ax, az, bx, bz, up]] of HIGH.entries()) line(b.washing, s, [ax, Y + up, az], [bx, Y + up, bz], { seed: 40 + i, near: 1, ...(i % 3 === 0 ? { only: 'whites' as const } : {}), size: 1.5, sag: .05 });
  for (const z of TUBS.at) { const { x, wide: w, deep: d, high: h } = TUBS;
    s.box([x - w, Y - .1, z - d], [x + w, Y + h, z + d], STONE, { bevel: .04 }); s.box([x - w + .16, Y + h, z - d + .16], [x + w - .16, Y + h + .012, z + d - .16], WATER, { skip: 'y' }); s.box([x + w - .02, Y + h - .02, z - d], [x + w + .22, Y + h + .05, z + d], WOOD, { bevel: .015 }); }
  for (const p of POTS) pot(s, p);
  for (const [x, z] of TABLES) { s.box([x - LONG, Y + .7, z - .4], [x + LONG, Y + .76, z + .4], WOOD, { bevel: .012 }); for (const e of [-1, 1]) { s.box([x + e * (LONG - .3) - .05, Y - .02, z - .34], [x + e * (LONG - .3) + .05, Y + .7, z + .34], WOOD); s.box([x - LONG, Y + .42, z + e * .82 - .15], [x + LONG, Y + .47, z + e * .82 + .15], WOOD, { bevel: .01 }); for (const q of [-1, 1]) s.box([x + q * (LONG - .3) - .04, Y - .02, z + e * .82 - .12], [x + q * (LONG - .3) + .04, Y + .42, z + e * .82 + .12], WOOD); } }
  const [cx, cz] = CARDS.at; s.tube([[cx, Y + .68, cz], [cx, Y + .74, cz]], .52, WOOD, 16, true); s.tube([[cx, Y, cz], [cx, Y + .68, cz]], .06, IRON, 6); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 1.5, x = cx + Math.sin(a) * CARDS.sits, z = cz + Math.cos(a) * CARDS.sits; if (k < 3) s.tube([[x, Y, z], [x, Y + .4, z]], .17, IRON, 10, true); } s.lamp({ at: [cx, Y + 2.6, cz], colour: [1, .66, .36], power: 22, reach: 8, kind: 'lamp' });
  // the wall of slag bricks round the gate, behind which it glows (the gate itself goes up for the shift: shift.ts)
  const { x, z, half, z0, z1, high: H } = GATE; for (const [a, e] of [[z0, z - half], [z + half, z1]] as const) { s.box([x - .25, Y - .1, a], [x + .25, Y + H, e], BRICK, { bevel: .03 }); s.box([x - .32, Y + H, a], [x + .32, Y + H + .14, e], STONE, { bevel: .03 }); }
  for (const e of [-1, 1]) s.box([x - .36, Y - .1, z + e * half - .3], [x + .36, Y + H + 1.2, z + e * half + .3], STONE, { bevel: .04 }); s.box([x - .2, Y + H + .75, z - half - .3], [x + .2, Y + H + 1.05, z + half + .3], IRON);
  // (a bowl of slag burns on each of its posts, and more of it cools behind the bars, as long as the heap behind them, slag-heap, is shut)
  for (const e of [-1, 1]) { const q = z + e * half, up = Y + H + 1.2; s.tube([[x, up, q], [x, up + .14, q]], .2, IRON, 8); s.tube([[x, up + .14, q], [x, up + .5, q]], .46, IRON, 12); s.tube([[x, up + .2, q], [x, up + .56, q]], .4, GLOW, 12, true); s.lamp({ at: [x - .5, up + .9, q], colour: FIRE, power: 34, reach: 12, kind: 'lamp' }); }
  if (!HEAP) for (let k = 0; k < 6; k++) { const q = z - half + .6 + k * (2 * half - 1.2) / 5; s.box([x + .3, Y - .05, q - .3], [x + .7, Y + .28 + (k % 3) * .12, q + .3], k % 2 ? GLOW : CINDER, { bevel: .08 }); }
  if (!HEAP) s.lamp({ at: [x + .9, Y + 1.1, z], colour: FIRE, power: 90, reach: 18, kind: 'lamp' });
}
const box = (x: number, z: number, hx: number, hz: number, high: number, y = Y): Solid => ({ tone: 'wall', x, y: y + high / 2, z, hx, hy: high / 2, hz });
export const solids = (): Solid[] => [
  box(CANTEEN.left[0] - CANTEEN.deep / 2 - .2, (CANTEEN.left[1] + CANTEEN.right[1]) / 2, CANTEEN.deep / 2, (CANTEEN.left[1] - CANTEEN.right[1]) / 2, CANTEEN.high - 2.9, /* (its ground storey is open behind the kitchens: plan.ts) */ Y + 2.9), box((RANGE.x0 + RANGE.x1) / 2, (RANGE.z0 + RANGE.z1) / 2, (RANGE.x1 - RANGE.x0) / 2, (RANGE.z1 - RANGE.z0) / 2, RANGE.high),
  ...TUBS.at.map((z) => box(TUBS.x + .1, z, TUBS.wide + .1, TUBS.deep, TUBS.high)), ...POTS.map(([x, , z]) => box(x, z, .5, .5, .95)), box(CARDS.at[0], CARDS.at[1], .45, .45, .74),
  ...TABLES.map(([x, z]) => box(x, z, LONG, .4, .76)), ...TABLES.flatMap(([x, z]) => [-1, 1].map((e) => box(x, z + e * .82, LONG, .15, .47))),
  box(GATE.x, (GATE.z0 + GATE.z - GATE.half) / 2, .3, (GATE.z - GATE.half - GATE.z0) / 2, GATE.high), box(GATE.x, (GATE.z1 + GATE.z + GATE.half) / 2, .3, (GATE.z1 - GATE.half - GATE.z) / 2, GATE.high), ...iron(), ...corners(),
];
