// What only the lantern makers have, drawn and solid out of the same numbers (where.ts): the coloured sky of drying lanterns, the great one that lies in the yard, shelves, tubs, sheets and tables.
// For the worker: no pictures, no `document`.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { boards } from '../riverside/crossing';
import { CORDS, DYES, FENCES, GREAT, SHEETS, SHELVES, TABLES, TUBS, Y, type RGB } from './where';

const CANE: Paint = { scan: 'plain', tint: [.46, .3, .12], grime: .4, wet: .1 }, OLD: Paint = { scan: 'wood-dark', tint: [1, .74, .5], grime: .6, wet: .3 }, IRON: Paint = { scan: 'metal-flaking', tint: [.3, .29, .28], grime: .8, wet: .4 }, STRING: Paint = { scan: 'plain', tint: [.1, .08, .06] }, POT: Paint = { scan: 'plain', tint: [.7, .66, .56], wet: .5 };
const WOOD = (i: number, k: number): Paint => { const t = .7 + hash2(i, k) * .5; return { scan: 'wood-planks', tint: [.9 * t, .66 * t, .42 * t], grime: .6, wet: .2 }; };
/** lit paper of a colour, a little darker or lighter */
const paper = ([r, g, b]: RGB, t: number, glow = .22): Paint => ({ scan: 'plain', tint: [r * t, g * t, b * t], glow });

/** a paper lantern about its middle, its hoops dark through the paper: round, tall or flat */
export function globe(s: Shape, r: number, dye: RGB, tall = 1, glow = .22): void {
  const n = 10, m = 6, at = (j: number, k: number): V3 => { const f = j / m * Math.PI, w = r * (.42 + .58 * Math.sin(f)) + (j % 2 ? .012 * r / .2 : 0), a = k / n * 6.2832; return [Math.cos(a) * w, -Math.cos(f) * r * tall, Math.sin(a) * w]; };
  for (let j = 0; j < m; j++) { /* (its own light makes it bright, not the lamps round it: those washed a violet one out to one flat colour. Hottest at its middle, deep at both ends) */
    const hot = Math.sin((j + .5) / m * Math.PI) ** 1.6, warm = glow > .1 ? hot * .12 : 0, p = paper([dye[0] + (1 - dye[0]) * warm, dye[1] + (.8 - dye[1]) * warm, dye[2] + (.6 - dye[2]) * warm * (dye[2] > .5 ? .3 : 1)], (j % 2 ? 1 : .7) * (.16 + .5 * hot), glow * (1 + 1.7 * hot)); for (let k = 0; k < n; k++) s.quad(at(j, k + 1), at(j, k), at(j + 1, k), at(j + 1, k + 1), p); }
  for (const e of [-1, 1]) s.tube([[0, e * r * tall - .012, 0], [0, e * r * tall + .015, 0]], r * .44, OLD, 7, true);
}
/** what falls on the ground of it: paler than the paper, for one must still see who stands there */ const light = ([r, g, b]: RGB): RGB => [.7 * r + .3, .7 * g + .24, .7 * b + .18];
interface Hung { at: V3; r: number; tall: number; dye: RGB }
/** every lantern in the sky, as it hangs */
export const hung = (): Hung[] => CORDS.flatMap(([ax, az, bx, bz, up, dye], k) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(l / 1.05)); return Array.from({ length: n }, (_, i): Hung => {
  const t = (i + .5) / n, r = .19 + hash2(k, i) * .15, tall = [1, 1.35, .72][Math.floor(hash2(i, k + 40) * 3)]!; return { at: [ax + (bx - ax) * t, Y + up - Math.sin(t * Math.PI) * l * .055 - r * tall - .1, az + (bz - az) * t], r, tall, dye: DYES[dye] };
}); });
function sky(s: Shape): void {
  for (const [ax, az, bx, bz, up] of CORDS) { const l = Math.hypot(bx - ax, bz - az); s.tube(Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8; return [ax + (bx - ax) * t, Y + up - Math.sin(t * Math.PI) * l * .055, az + (bz - az) * t]; }), .012, STRING, 4); }
  hung().forEach(({ at, r, tall, dye }, i) => { s.at(at, 0, () => { globe(s, r, dye, tall, dye === DYES.white ? .13 : .2); s.tube([[0, r * tall, 0], [0, r * tall + .12, 0]], .005, STRING, 3); }); if (i % 3 === 0) s.lamp({ at: [at[0], at[1] - .3, at[2]], colour: light(dye), power: dye === DYES.white ? 13 : dye === DYES.violet ? 30 : 19, reach: 9, kind: 'lamp' }); });
}
/** where its lamps hang, along it; and its canes: dark against the paper that glows */ const BULBS = [-GREAT.long * .28, GREAT.long * .06] as const, RIB: Paint = { scan: 'plain', tint: [.13, .06, .025], grime: .3 };
/** the great lantern: hoops and canes, and paper on it as far as they have got */
function great(s: Shape): void {
  const { x, z, long, r, up, hoops, spokes, paper: done } = GREAT, at = (i: number, k: number, inn = 0): V3 => { const t = i / (hoops - 1) * 2 - 1, R = (r - inn) * (1 - .3 * Math.abs(t) ** 3.2), a = k / spokes * 6.2832; return [Math.sin(a) * R, up + Math.cos(a) * R, t * long / 2]; };
  s.at([x, Y, z], 0, () => {
    const low = (p: V3): V3 => [p[0], Math.max(.03, p[1]), p[2]], sector = (k: number): boolean => at(6, k)[1] > .1 || at(6, k + 1)[1] > .1;
    for (let i = 0; i < hoops; i++) s.tube(Array.from({ length: spokes + 1 }, (_, k) => low(at(i, k))), i % (hoops - 1) ? .022 : .05, i % (hoops - 1) ? RIB : CANE, 6); for (let k = 0; k < spokes; k++) if (sector(k)) s.tube(Array.from({ length: hoops }, (_, i) => low(at(i, k))), .014, RIB, 4);
    for (let i = 0; i < done; i++) for (let k = 0; k < spokes; k++) { // (the last strip is being pasted: a few sheets of it are missing)
      if (!sector(k) || (i === done - 1 && hash2(k, 3) < .5)) continue; const a = low(at(i, k)), b = low(at(i, k + 1)), c = low(at(i + 1, k + 1)), d = low(at(i + 1, k)), /* (it glows by itself: white-hot where a lamp hangs behind the paper, and deep red away from it) */ m = at(i + .5, k + .5), far = Math.min(...BULBS.map((v) => Math.hypot(m[0], m[1] - up - 1.05, m[2] - v))), hot = 1 / (1 + (far / 1.25) ** 2), p = paper([1, .05 + .34 * hot, .02 + .07 * hot], (.42 + .75 * hot) * (.94 + hash2(i, k) * .1), .14 + .5 * hot);
      s.quad(a, d, c, b, p); s.quad(low(at(i, k + 1, .02)), low(at(i + 1, k + 1, .02)), low(at(i + 1, k, .02)), low(at(i, k, .02)), paper([1, .16 + .42 * hot, .02 + .16 * hot], (.4 + .85 * hot) * (.94 + hash2(k, i) * .1), .14 + .55 * hot));
    }
    // the trestles it lies on, and the boards one walks on through it
    for (const v of [-long * .3, long * .3]) for (const e of [-1, 1]) { s.tube([[e * 2.5, 0, v], [e * 1.95, 1.15, v]], .05, OLD, 7); s.tube([[e * 1.95, 0, v], [e * 2.5, 1.35, v]], .05, OLD, 7); }
    for (let i = 0; i < 6; i++) { const u = -1.2 + i * .4; s.box([u + .01, .01, -long / 2 - .25], [u + .39, .05, long / 2 + .25], WOOD(i, 3), { bevel: .008 }); }
    for (const v of BULBS) { s.tube([[0, up + r * .96, v], [0, up + 1.35, v]], .01, STRING, 4); s.at([0, up + 1.2, v], 0, () => { globe(s, .17, DYES.yellow, 1, .7); }); s.lamp({ at: [0, up + .95, v], colour: [1, .42, .14], power: 24, reach: 9, kind: 'lamp' }); }
  });
}
function shelves(s: Shape): void {
  for (const [k, [x, z, turn, long, dye]] of SHELVES.entries()) s.at([x, Y, z], turn, () => {
    for (const u of [-long / 2, 0, long / 2]) for (const v of [.05, .52]) s.tube([[u, 0, v], [u, 2.45, v]], .03, CANE, 6);
    for (const [j, y] of [.35, 1.05, 1.75].entries()) { for (const v of [.05, .52]) s.tube([[-long / 2 - .1, y, v], [long / 2 + .1, y, v]], .025, CANE, 6); for (let i = 0; i * .3 < long; i++) s.box([-long / 2 + i * .3 + .02, y + .02, .03], [-long / 2 + i * .3 + .1, y + .035, .54], CANE);
      const n = Math.floor(long / .42); for (let i = 0; i < n; i++) { const r = .15 + hash2(k * 7 + j, i) * .045; if (hash2(i, k * 5 + j) < .12) continue; s.at([(i + .5) / n * long - long / 2, y + .05 + r * 1.1, .29], 0, () => { globe(s, r, DYES[dye], 1.1, hash2(i, j + k * 11) < .45 ? .2 : .05); }); } }
    s.lamp({ at: [0, 1.5, .9], colour: DYES[dye], power: 20, reach: 6, kind: 'lamp' });
  });
}
function tubs(s: Shape): void {
  for (const [k, [x, z, r, dye]] of TUBS.entries()) s.at([x, Y, z], hash2(k, 1) * 90, () => {
    const n = 16; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (q: number, R: number, y: number): V3 => [Math.cos(q) * R, y, Math.sin(q) * R]; s.quad(p(b, r * .93, 0), p(a, r * .93, 0), p(a, r, .74), p(b, r, .74), WOOD(k + 20, i)); s.quad(p(a, r * .9, .5), p(b, r * .9, .5), p(b, r - .05, .74), p(a, r - .05, .74), OLD); s.quad(p(b, r, .74), p(a, r, .74), p(a, r - .05, .74), p(b, r - .05, .74), OLD, { normal: [0, 1, 0] }); }
    for (const y of [.16, .56]) s.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = i / n * 6.2832, R = r * (.935 + .07 * y / .74) + .008; return [Math.cos(a) * R, y, Math.sin(a) * R]; }), .014, IRON, 4);
    s.tube([[0, .56, 0], [0, .6, 0]], r * .93, { scan: 'plain', tint: DYES[dye], wet: 1, glow: .06 }, n, true);
    // a pole across, and two that drip
    s.tube([[-r - .2, .78, .1], [r + .2, .78, -.05]], .02, CANE, 6); for (const u of [-.35, .3]) { s.tube([[u * r, .78, 0], [u * r, .7, 0]], .005, STRING, 3); s.at([u * r, .56, 0], 0, () => { globe(s, .14, DYES[dye], 1, .1); }); }
  });
}
function sheets(s: Shape): void {
  for (const [k, [ax, az, bx, bz, dyes]] of SHEETS.entries()) { const l = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI; s.at([ax, Y, az], turn, () => {
    for (const u of [0, l]) s.tube([[u, 0, 0], [u, 2.75, 0]], .04, CANE, 7); s.tube([[-.15, 2.68, 0], [l / 2, 2.62, 0], [l + .15, 2.68, 0]], .018, CANE, 5);
    dyes.forEach((dye, i) => { const w = l / dyes.length, x0 = i * w + .08, x1 = (i + 1) * w - .08, N = 18, M = 5, low = .45 + hash2(k, i) * .4, /* uneven folds, as a curtain has, that open toward the hem */ fold = (t: number): number => t * 15 + Math.sin(t * 7 + i * 2.1 + k) * 1.7 + i * 2, wave = (t: number, y: number): number => (Math.sin(fold(t)) * .055 + Math.sin(t * 4 + k + i) * .03) * (.5 + (2.7 - y) * .45); for (let j = 0; j < N; j++) for (let q = 0; q < M; q++) {
      const y = (a: number): number => 2.62 + (low - 2.62) * a / M, p = (a: number, b: number): V3 => [x0 + (x1 - x0) * a / N, y(b), wave(a / N, y(b))], /* (light on the folds that turn to it, and the dye is deeper at the hem, where it dripped) */ c = paper(DYES[dye], (.08 + .2 * (.5 + .5 * Math.cos(fold((j + .5) / N)))) * (1 - q * .035), /* (the lamp behind it comes through where the cloth is thin) */ .12 + .3 * Math.exp(-(((x0 + (x1 - x0) * (j + .5) / N - l / 2) / 1.5) ** 2))); s.quad(p(j, q + 1), p(j + 1, q + 1), p(j + 1, q), p(j, q), c); s.quad(p(j + 1, q + 1), p(j, q + 1), p(j, q), p(j + 1, q), c);
    } }); s.lamp({ at: [l / 2, 1.7, -1.3], colour: light(DYES[dyes[0]!]), power: 8, reach: 6, kind: 'lamp' });
  }); }
}
/** a table with what is on it: hoops, a skeleton of cane, and one that has its paper; a pot of paste and the brush in it */
function tables(s: Shape): void {
  for (const [k, [x, z, turn, dye]] of TABLES.entries()) s.at([x, Y, z], turn, () => {
    for (const u of [-.8, .8]) for (const v of [-.32, .32]) s.box([u - .04, 0, v - .04], [u + .04, .8, v + .04], OLD); for (let i = 0; i < 4; i++) s.box([-.95, .8, -.42 + i * .21], [.95, .845, -.42 + i * .21 + .2], WOOD(k + 40, i), { bevel: .008 });
    const ring = (r: number, y: number, u: number): void => { s.tube(Array.from({ length: 15 }, (_, i): V3 => { const a = i / 14 * 6.2832; return [u + Math.cos(a) * r, y, Math.sin(a) * r]; }), .009, CANE, 4); };
    for (let i = 0; i < 4; i++) ring(.2 - i * .012, .86 + i * .017, -.62); for (let i = 0; i < 6; i++) ring(.24 * Math.sin((i + .6) / 6.2 * Math.PI) + .03, .87 + i * .085, 0); if (dye) s.at([.45, 1.06, .02], 0, () => { globe(s, .2, DYES[dye], 1, .16); });
    s.tube([[.78, .845, -.2], [.78, .96, -.2]], .07, POT, 10, true); s.tube([[.78, .95, -.2], [.86, 1.16, -.24]], .01, OLD, 5); s.lamp({ at: [.3, 1.8, 0], colour: dye ? DYES[dye] : DYES.white, power: 14, reach: 5, kind: 'lamp' });
  });
}
export function drawn(b: Block): void { const s = b.walls; sky(s); great(s); shelves(s); tubs(s); sheets(s); tables(s); const r = dice(71); for (const f of FENCES) boards(s, f, r); }

const turned = (x: number, z: number, turn: number, u: number, v: number, hx: number, hz: number, high: number): Solid => { const t = turn * Math.PI / 180; return { tone: 'wall', x: x + u * Math.cos(t) + v * Math.sin(t), y: Y + high / 2, z: z - u * Math.sin(t) + v * Math.cos(t), hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
const along = (ax: number, az: number, bx: number, bz: number, thick: number, high: number): Solid => turned((ax + bx) / 2, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, 0, 0, Math.hypot(bx - ax, bz - az) / 2 + .05, thick, high);
/** what holds him: the great one's sides, but not its two ends */
export const also = (): Solid[] => [
  ...[-1, 1].map((e): Solid => turned(GREAT.x, GREAT.z, 0, e * 1.95, 0, .42, GREAT.long / 2 - .1, 2.7)),
  ...SHELVES.map(([x, z, turn, long]) => turned(x, z, turn, 0, .28, long / 2 + .1, .3, 2.45)), ...TUBS.map(([x, z, r]) => turned(x, z, 0, 0, 0, r * .86, r * .86, .8)), ...TABLES.map(([x, z, turn]) => turned(x, z, turn, 0, 0, .97, .44, 1.1)),
  ...SHEETS.map(([ax, az, bx, bz]) => along(ax, az, bx, bz, .08, 2.7)), ...FENCES.map(([[ax, az], [bx, bz]]) => along(ax, az, bx, bz, .06, 2.7)),
];
