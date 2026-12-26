// The studio on Goodnight Bridge as one sees it from the street: the thirteen steel frames that carry it, the low ceiling of the hall under it with its rows
// of show bulbs, the lit walls over the gap, and the round office on its roof. It is shut: nothing here has a door that opens.
import type { Block } from '../../look/kit/block';
import { Shape as Drawn, type Paint, type Shape, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { dyed, p, plain } from '../../look/things/make';
import { fromBelow } from './deck';
import { LATE, REST } from './title';
import { DECK, FIN, FRAMES, HATCHES, MID, STUDIO, WINDOW } from './where';

const STEEL: Paint = p('metal-flaking', [.36, .64, .56], { wet: .35, grime: .6 }), FOOT: Paint = p('metal-flaking', [.86, .8, .64], { wet: .35, grime: .75 }), EDGE: Paint = p('metal-flaking', [.3, .5, .45], { grime: .7 }), BOARDS: Paint = p('wood-planks', [.62, .42, .3], { grime: .6, wet: .1 }), RUST: Paint = p('metal-flaking', [.62, .2, .1], { grime: .6, wet: .3 }), GOLD: Paint = p('metal-flaking', [1.2, .82, .34], { grime: .4 }), SHEET: Paint = p('metal-sheet', [.72, .52, .36], { grime: .7, wet: .3 }), ROOF: Paint = p('roof-tin', [.4, .62, .58], { grime: .6 });
const BULB: Paint = plain([1, .74, .36], { glow: .85 }), TUBE: Paint = plain([1, .5, .14], { glow: .8 }), RED: Paint = plain([1, .1, .05], { glow: 1 });

/** one frame: two fins with flanges and bolts, a deep beam across, bulbs along both of its lower edges */
function frame(s: Shape, x: number, i: number): void {
  for (const k of [-1, 1]) {
    const z0 = Math.min(MID + k * FIN.from, MID + k * FIN.to), z1 = Math.max(MID + k * FIN.from, MID + k * FIN.to), inner = MID + k * FIN.from;
    s.box([x - .11, DECK + .9, z0], [x + .11, FIN.beam, z1], STEEL, { skip: 'yY' }); s.box([x - .13, DECK, z0 - .02], [x + .13, DECK + .9, z1 + .02], FOOT, { bevel: .02, skip: 'y' }); s.box([x - .15, DECK + .9, z0 - .03], [x + .15, DECK + .98, z1 + .03], EDGE);
    for (const z of [z0, z1]) s.box([x - .24, DECK, z - .035], [x + .24, FIN.beam, z + .035], STEEL, { bevel: .01, skip: 'yY' });
    s.box([x - .32, DECK, inner - .2], [x + .32, DECK + .05, inner + .2], EDGE, { bevel: .01 }); for (const e of [-.24, .24]) for (const f of [-.12, .12]) s.box([x + e - .03, DECK + .05, inner + f - .03], [x + e + .03, DECK + .09, inner + f + .03], EDGE);
    // a knee between fin and beam
    for (const e of [-1, 1]) { const a: V3 = [x + e * .1, FIN.beam - .9, inner], b: V3 = [x + e * .1, FIN.beam, inner - k * .9], c: V3 = [x + e * .1, FIN.beam, inner], /* (three corners say no direction, and without one it was black at every hour) */ faces = { normal: [e, 0, 0] as V3 }; if (e * k > 0) s.quad(a, b, c, a, STEEL, faces); else s.quad(a, c, b, a, STEEL, faces); }
  }
  s.box([x - .12, FIN.beam + .1, MID - 9.3], [x + .12, FIN.ceiling, MID + 9.3], STEEL, { skip: 'Y' }); s.box([x - .3, FIN.beam, MID - 9.3], [x + .3, FIN.beam + .1, MID + 9.3], STEEL, { bevel: .015 });
  for (const e of [-.33, .33]) { s.box([x + e - .02, FIN.beam + .02, MID - 3.9], [x + e + .02, FIN.beam + .08, MID + 3.9], EDGE); for (let k = 0; k < 13; k++) if ((k * 7 + i * 5) % 17) { const z = MID - 3.72 + k * .62; s.box([x + e - .034, FIN.beam - .045, z - .034], [x + e + .034, FIN.beam + .024, z + .034], BULB, { bevel: .02 }); } }
}
function hall(s: Shape): void {
  FRAMES.forEach((x, i) => { frame(s, x, i); });
  // the ceiling: boards on ribs, pipes along it, and a cable tray
  for (let i = 0; i + 1 < FRAMES.length; i++) { const a = FRAMES[i]! + .12, b = FRAMES[i + 1]! - .12, k = .85 + (i * 7 % 5) * .07; s.quad([a, FIN.ceiling, MID - 9.3], [b, FIN.ceiling, MID - 9.3], [b, FIN.ceiling, MID + 9.3], [a, FIN.ceiling, MID + 9.3], { ...BOARDS, tint: [.62 * k, .42 * k, .3 * k] }, { u0: a, v0: 0 }); for (const q of [-6, -2, 2, 6]) s.box([a, FIN.ceiling - .16, MID + q - .08], [b, FIN.ceiling, MID + q + .08], EDGE, { skip: 'Y' });
    // a lamp in each bay, warm in the middle; the screen's blue comes in under the stalls at the edge
    const m = (a + b) / 2; s.tube([[m, FIN.ceiling, MID], [m, 343.35, MID]], .014, EDGE, 4); s.tube([[m, 343.05, MID], [m, 343.38, MID]], .27, EDGE, 14, true); s.tube([[m, 343.02, MID], [m, 343.06, MID]], .17, BULB, 12, true); s.lamp({ at: [m, 342.8, MID], colour: [1, .68, .36], power: 105, reach: 13, kind: 'lamp' }); }
  for (const [q, r, paint] of [[-3.1, .11, RUST], [-2.75, .07, EDGE], [3.2, .14, EDGE]] as const) s.tube([[FRAMES[0]!, FIN.beam - .16, MID + q], [FRAMES.at(-1)!, FIN.beam - .16, MID + q]], r, paint, 9);
}
/** the wall of the studio towards the gap, its two long sides, the lit bands along them, and its roof */
function hallAbove(s: Shape): void {
  const { x0, x1, half, from, to, roof } = STUDIO, r = dice(77), low = FRAMES[0]! - .35, end = FRAMES.at(-1)! + .35, z0 = MID - half, z1 = MID + half;
  s.box([low, FIN.ceiling + .02, MID - 9.32], [end, from, MID + 9.32], EDGE, { bevel: .04 }); s.box([low, to, MID - 9.32], [end, roof, MID + 9.32], EDGE, { bevel: .05 });
  for (const z of [MID - 9.4, MID + 9.4]) for (const y of [from + .12, to - .16]) s.box([low, y - .06, z - .05], [end, y + .06, z + .05], TUBE);
  // sheets on the wall, one a little other than the next
  const wall = (a: V3, turn: number, long: number): void => s.at(a, turn, () => { const n = Math.round(long / 2.1), w = long / n;
    for (let i = 0; i < n; i++) { const k = .78 + r() * .4, lit = i % 3 === 1; s.quad([i * w, 0, 0], [(i + 1) * w, 0, 0], [(i + 1) * w, to - from, 0], [i * w, to - from, 0], { ...SHEET, tint: [.72 * k, .5 * k, .34 * k] }, { u0: i * 3.1 }); s.box([i * w - .05, 0, 0], [i * w + .05, to - from, .12], RUST, { skip: 'yYz' });
      // tall windows of the lamp lofts: behind them somebody is still at work
      if (lit) { s.box([i * w + .28, 5.7, 0], [(i + 1) * w - .28, 10.5, .1], EDGE, { bevel: .02, skip: 'z' }); s.pane({ at: [i * w + .38, 5.8, .11], wide: w - .76, tall: 4.6, room: i % 4, lit: .55 + r() * .8, colour: [1, .62, .3] }); for (let y = 6.9; y < 10.3; y += 1.15) s.box([i * w + .38, y - .025, .1], [(i + 1) * w - .38, y + .025, .15], EDGE); } } });
  wall([x0, from, z0], -90, half * 2); wall([x1, from, z1], 90, half * 2); wall([x0, from, z1], 0, x1 - x0); wall([x1, from, z0], 180, x1 - x0);
  for (let i = 0; i < FRAMES.length; i += 2) for (const k of [-1, 1]) { const x = FRAMES[i]!, z = MID + k * 8.95; s.box([x - .3, from - .2, z - .32], [x + .3, roof + 1.2, z + .32], RUST, { bevel: .04 }); }
  // over the gap, high in the end wall: the great door through which painted scenery comes in, on a crane's beam, and what is left of last year's
  const door = (): void => { s.box([-2.7, 1.1, .02], [2.7, 9.2, .2], EDGE, { bevel: .03 }); for (let i = 0; i < 9; i++) { const k = .8 + r() * .35; s.box([-2.55 + i * .567, 1.25, .16], [-2.55 + i * .567 + .55, 9.05, .24], p('wood-planks', [.98 * k, .2 * k, .1 * k], { turn: true, grime: .5, wet: .3 }), { bevel: .01 }); } for (const y of [2.4, 5.1, 7.8]) s.box([-2.6, y, .22], [2.6, y + .16, .31], GOLD, { bevel: .015 }); s.box([-.16, 9.6, 0], [.16, 10, 3.6], RUST, { bevel: .02 }); s.tube([[0, 9.6, 3.2], [0, 7.6, 3.2]], .02, EDGE, 5); s.tube([[0, 7.6, 3.2], [0, 7.35, 3.34], [0, 7.2, 3.2], [0, 7.3, 3.06]], .035, GOLD, 6);
    for (const e of [-3.4, 3.4]) { s.tube([[e, 8.7, 0], [e, 9.1, .8], [e, 8.8, 1.2]], .03, EDGE, 6); s.tube([[e, 8.5, 1.2], [e, 8.82, 1.2]], .22, EDGE, 12, true); s.lamp({ at: [e, 8.2, 1.35], colour: [1, .7, .4], power: 150, reach: 16, kind: 'lamp' }); } };
  s.at([x0, from, MID], -90, door);
  s.lamp({ at: [x0 - 4, 350, MID], colour: [1, .52, .24], power: 130, reach: 20, kind: 'sign' });
}
function office(s: Shape): void {
  const { x, r, top } = STUDIO.office, base = STUDIO.roof, n = 20, L = 2 * r * Math.tan(Math.PI / n), d = dice(12);
  for (let i = 0; i < n; i++) { const a = 360 * (i + .5) / n; s.at([x, base, MID], a, () => { for (let q = 0; q < 5; q++) { const y = q * 4.1; s.box([-L / 2 - .06, y, r - .3], [L / 2 + .06, y + .55, r + .75], RUST, { bevel: .04, skip: 'z' }); s.box([-L / 2, y + .55, r - .2], [L / 2, y + 1.2, r + .02], SHEET, { skip: 'zY' }); s.pane({ at: [-L / 2 + .12, y + 1.2, r], wide: L - .24, tall: 2.85, room: (i + q) % 4, lit: .5 + d() * 1.1, colour: [1, .58, .26] }); for (const e of [-L / 2, 0, L / 2]) s.box([e - .05, y + 1.2, r - .02], [e + .05, y + 4.1, r + .07], GOLD, { skip: 'yYz' }); }
    s.box([-L / 2 - .1, top - base, r - .4], [L / 2 + .1, top - base + .6, r + .95], TUBE); }); }
  for (let q = 0; q < 6; q++) { const y = top + .6 + q * .85, a = r + .7 - q * 1.7, b = Math.max(.1, a - 1.7); for (let i = 0; i < n; i++) { const at = (R: number, k: number, h: number): V3 => [x + Math.sin(k * 2 * Math.PI / n) * R, h, MID + Math.cos(k * 2 * Math.PI / n) * R]; s.quad(at(a, i, y), at(a, i + 1, y), at(b, i + 1, y + .85), at(b, i, y + .85), ROOF); } }
  s.tube([[x, top + 5, MID], [x, 391, MID]], .15, EDGE, 7); s.tube([[x, 391, MID], [x, 391.7, MID]], .34, RED, 10, true); s.lamp({ at: [x, 392, MID], colour: [1, .1, .06], power: 60, reach: 14, kind: 'sign' });
}
/** what the giant screen throws up over both edges: blue on railings, nets and the bellies of the stalls */
function below(s: Shape): void { for (let x = -46; x <= 34; x += 8) for (const k of [1, -1]) { const near = fromBelow(x) * (k > 0 ? 1 : .45); if (near > .14 && !HATCHES.some((h) => h.side === k && Math.abs(h.x - x) < 1)) s.lamp({ at: [x, DECK - 1.8, MID + k * 13.4], colour: [.3, .66, 1], power: 210 * near, reach: 17, kind: 'sign' }); } for (const x of WINDOW) s.lamp({ at: [x, 340.6, MID + 9.3], colour: [.36, .68, 1], power: 60, reach: 9, kind: 'sign' }); }
/** On its roof: the show's name in tubes as high as two storeys, on a frame of iron (from the square 200 m off one reads it), and on the other side of the office what a house up here needs: tanks, coolers, aerials and a line of washing */
function onRoof(s: Shape): void {
  const y = STUDIO.roof, z = MID + STUDIO.half - .6, H = 7.6, DARK = plain([.05, .02, .02]);
  s.at([-21.4, y + 1.1, z], 0, () => {
    for (const x of [-8.6, -4.3, 0, 4.3, 8.6]) { s.box([x - .09, -1.1, -.3], [x + .09, H + .3, -.12], RUST, { skip: 'y' }); s.tube([[x, H * .8, -.3], [x, -1.1, -3.4]], .07, RUST, 5); } for (const h of [-.2, H * .5, H + .2]) s.box([-8.8, h - .08, -.24], [8.8, h + .08, -.08], RUST);
    for (const [u0, strokes] of [[-8.2, LATE], [.6, REST]] as const) for (const line of strokes) { const on = (d: number): V3[] => line.map(([u, v]) => [u0 + u * H, v * H, d]); s.tube(on(.1), .15, RED, 6); s.tube(on(-.02), .24, DARK, 5); }
  });
  for (const [x, q, r, h] of [[15.2, -4.6, 1.35, 2.7], [18.6, -5, 1.1, 2.2], [27.4, 3.6, 1.5, 3]] as const) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) s.box([x + a * r * .65 - .07, y, MID + q + b * r * .65 - .07], [x + a * r * .65 + .07, y + 1.5, MID + q + b * r * .65 + .07], RUST, { skip: 'y' }); s.tube([[x, y + 1.5, MID + q], [x, y + 1.5 + h, MID + q]], r, EDGE, 14, true); s.tube([[x, y + 1.5 + h, MID + q], [x, y + 1.8 + h, MID + q]], r * .55, ROOF, 12, true); for (const k of [.25, .75]) s.tube([[x, y + 1.46 + h * k, MID + q], [x, y + 1.54 + h * k, MID + q]], r + .04, RUST, 14, true); }
  for (const [x, q, h] of [[13.4, 5.8, 6.4], [23.2, -6.2, 8.2], [30.8, -2, 5.2], [-12.4, -6.4, 7]] as const) { s.tube([[x, y, MID + q], [x, y + h, MID + q]], .05, EDGE, 5); for (const [k, w] of [[.97, .9], [.88, 1.2], [.79, 1.5], [.7, 1.1]] as const) s.box([x - w / 2, y + h * k - .025, MID + q - .025], [x + w / 2, y + h * k + .025, MID + q + .025], EDGE); }
  for (const x of [20.6, 22.4, 24.2]) { s.box([x - .7, y, MID + 1.2], [x + .7, y + 1.1, MID + 2.4], SHEET, { bevel: .03, skip: 'y' }); s.tube([[x, y + 1.1, MID + 1.8], [x, y + 1.2, MID + 1.8]], .45, EDGE, 12, true); }
  // the washing of whoever works late, towards the square
  const r = dice(31), from = 13.6, to = 25.8, l = MID + 7; for (const x of [from, to]) s.tube([[x, y, l], [x, y + 2.5, l]], .05, RUST, 5); s.tube([[from, y + 2.4, l], [(from + to) / 2, y + 2.2, l], [to, y + 2.4, l]], .015, EDGE, 4);
  for (let x = from + .5; x < to - 1; x += 1.05 + r() * .5) { const w = .6 + r() * .4, h = .8 + r() * .8, c = ([[.72, .7, .62], [.55, .12, .08], [.1, .34, .36], [.68, .48, .16], [.2, .26, .42]] as const)[Math.floor(r() * 5)]!, t = dyed(c, { grime: .2 }); s.quad([x, y + 2.25 - h, l + .02], [x + w, y + 2.25 - h, l + .02], [x + w, y + 2.25, l], [x, y + 2.25, l], t); s.quad([x + w, y + 2.25 - h, l + .02], [x, y + 2.25 - h, l + .02], [x, y + 2.25, l], [x + w, y + 2.25, l], t); }
}
/** All of it over the hall: one sees it from all over the city, so it is in the look that is always there (tall.ts), and the bridge's own has only its lamps */
export function overHall(s: Shape): void { hallAbove(s); office(s); onRoof(s); }
export function studio(b: Block, whole = false): void { const s = b.walls, high = whole ? s : new Drawn(); overHall(high); if (!whole) s.lamps.push(...high.lamps); hall(s); below(s); }
interface Stop { x: number; y: number; z: number; hx: number; hy: number; hz: number }
/** the frames' fins; and the whole wall over the gap: his jumps take him up to the stair's porch, and the studio is shut */
export const studioStops = (): Stop[] => [{ x: STUDIO.x0 + .15, y: (STUDIO.from + STUDIO.to) / 2, z: MID, hx: .15, hy: (STUDIO.to - STUDIO.from) / 2, hz: STUDIO.half }, ...FRAMES.flatMap((x) => [-1, 1].map((k) => ({ x, y: (DECK + FIN.beam) / 2, z: MID + k * (FIN.from + FIN.to) / 2, hx: .2, hy: (FIN.beam - DECK) / 2, hz: (FIN.to - FIN.from) / 2 + .04 })))];
