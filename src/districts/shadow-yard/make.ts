// What only the shadow players have, drawn and solid out of the same numbers (where.ts): the painted stage with its wings and little roof, the frame of the other sheet and the lamp before it, the
// makers' bench, puppets hung up to dry, and the oil. For the worker: no pictures, no `document`.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { globe } from '../lantern-yard/make';
import { boards } from '../riverside/crossing';
import { cut, round } from './puppets';
import { BENCH, FENCES, LAMP, OIL, RACK, SELF, STAGE, Y } from './where';

const LACQUER: Paint = { scan: 'wood-dark', tint: [2, .34, .22], grime: .4, wet: .5 }, DARK: Paint = { scan: 'wood-dark', tint: [.8, .5, .34], grime: .5, wet: .3 }, GILT: Paint = { scan: 'plain', tint: [.62, .36, .08], metal: .7, wet: .6 }, TILE: Paint = { scan: 'plain', tint: [.05, .13, .11], wet: .7 }, CANE: Paint = { scan: 'plain', tint: [.46, .3, .12], grime: .4, wet: .1 };
const CLOTH: Paint = { scan: 'plain', tint: [.3, .025, .02], grime: .3 }, IRON: Paint = { scan: 'metal-flaking', tint: [.3, .29, .28], grime: .8, wet: .4 }, BLACK: Paint = { scan: 'plain', tint: [.022, .017, .02], grime: .2 }, INK: Paint = { scan: 'plain', tint: [.02, .012, .008] }, JAR: Paint = { scan: 'plain', tint: [.17, .09, .05], wet: .8 }, WARM = [1, .5, .18] as const, GOLD = [1, .5, .1] as const;

/** in the stage's own terms: x to the right of whoever watches, z towards him from the sheet */
function stage(s: Shape): void {
  const { x, wall, out, half, wings, low, high } = STAGE; s.at([x, Y, wall - out], 180, () => {
    // the box under the sheet: panels in frames, with a gilt line round each
    s.box([-wings, 0, -out + .02], [wings, low - .12, .34], DARK, { skip: 'yz' }); s.box([-wings - .08, low - .14, -out + .02], [wings + .08, low, .46], LACQUER, { bevel: .03, skip: 'z' }); s.box([-wings - .06, 0, .3], [wings + .06, .16, .44], LACQUER, { bevel: .03, skip: 'yz' });
    const n = 8, w = 2 * wings / n; for (let i = 0; i < n; i++) { const a = -wings + i * w + .1, b = a + w - .2; s.box([a, .26, .34], [b, low - .24, .37], LACQUER, { skip: 'z' }); for (const [p, q] of [[[a + .08, .34], [b - .08, .34]], [[b - .08, .34], [b - .08, low - .32]], [[b - .08, low - .32], [a + .08, low - .32]], [[a + .08, low - .32], [a + .08, .34]]] as const) s.tube([[p[0], p[1], .375], [q[0], q[1], .375]], .012, GILT, 5);
      s.at([(a + b) / 2, (low + .02) / 2, .38], 0, () => { cut(s, round(0, 0, .2, 16), GILT, [round(0, 0, .15, 12)]); for (let k = 0; k < 5; k++) { const q = k / 5 * 6.2832 + 1.571; cut(s, round(Math.cos(q) * .075, Math.sin(q) * .075, .042, 8), GILT); } }); }
    // the wings: red curtains between posts, in folds, that hide who waits
    for (const e of [-1, 1]) { const x0 = e > 0 ? half : -wings, x1 = e > 0 ? wings : -half; for (let i = 0; i < 10; i++) { const a = x0 + (x1 - x0) * i / 10, b = x0 + (x1 - x0) * (i + 1) / 10, m = (a + b) / 2, d = .16 + .05 * hash2(i, e + 3), t = .7 + .5 * hash2(i, e + 9), fold = (k: number): Paint => ({ ...CLOTH, tint: [.3 * t * k, .025 * t * k, .02 * t * k] }); s.quad([a, low, d], [m, low, d + .13], [m, high, d + .1], [a, high, d], fold(1.25)); s.quad([m, low, d + .13], [b, low, d], [b, high, d], [m, high, d + .1], fold(.6)); }
      s.quad([x0, low, .12], [x0, low, -out], [x0, high, -out], [x0, high, .12], CLOTH); s.quad([x1, low, -out], [x1, low, .12], [x1, high, .12], [x1, high, -out], CLOTH); const tie = (x0 + x1) / 2; s.tube([[x0 + .05, 3, .34], [tie, 2.86, .4], [x1 - .05, 3, .34]], .03, GILT, 6); }
    for (const u of [-wings, -half, half, wings]) { s.box([u - .1, low, .12], [u + .1, high + .1, .36], LACQUER, { bevel: .03 }); for (const v of [low + .1, high - .3]) s.box([u - .13, v, .09], [u + .13, v + .1, .39], GILT, { bevel: .015 }); }
    // over it a carved beam, a row of tassels, and a small roof of green tiles with its corners drawn up
    s.box([-wings - .2, high, .02], [wings + .2, high + .5, .42], LACQUER, { bevel: .03 }); for (let i = 0; i < 15; i++) { const u = -wings + .3 + i * (2 * wings - .6) / 14; s.at([u, high + .25, .43], 0, () => { cut(s, [[-.24, 0], [-.12, .12], [0, .04], [.12, .12], [.24, 0], [.12, -.12], [0, -.04], [-.12, -.12]], GILT, [round(-.12, 0, .05, 8), round(.12, 0, .05, 8)]); }); if (Math.abs(u) < half) { s.tube([[u, high, .3], [u, high - .28, .3]], .035, CLOTH, 6); s.tube([[u, high - .02, .3], [u, high - .06, .3]], .05, GILT, 6); } }
    const N = 40, W = wings + .75, lift = (u: number): number => .55 * Math.abs(u / W) ** 5; for (let i = 0; i < N; i++) { const a = -W + 2 * W * i / N, b = a + 2 * W / N; s.quad([a, high + .62 + lift(a), 1.3], [b, high + .62 + lift(b), 1.3], [b, high + 1.3 + lift(b) * .5, -out + .1], [a, high + 1.3 + lift(a) * .5, -out + .1], TILE); s.quad([b, high + .56 + lift(b), 1.28], [a, high + .56 + lift(a), 1.28], [a, high + 1.2, -out + .1], [b, high + 1.2, -out + .1], LACQUER); s.tube([[a, high + .64 + lift(a), 1.32], [a, high + 1.34 + lift(a) * .5, -out + .1]], .045, TILE, 5); s.quad([a, high + .5 + lift(a), 1.3], [b, high + .5 + lift(b), 1.3], [b, high + .63 + lift(b), 1.31], [a, high + .63 + lift(a), 1.31], GILT); }
    for (const u of [-wings - .1, -half + .5, half - .5, wings + .1]) { s.tube([[u, high + .55, 1.1], [u, high + .2, 1.1]], .008, INK, 4); s.at([u, high - .08, 1.1], 0, () => { globe(s, .25, [1, .1, .04], 1.1, .22); }); s.lamp({ at: [u, high - .4, 1.3], colour: [1, .3, .12], power: 16, reach: 7, kind: 'lamp' }); }
    // the light of the sheet, on those who watch
    for (const u of [-2.2, 2.2]) s.lamp({ at: [u, 3.2, 1.6], colour: WARM, power: 42, reach: 13, kind: 'lamp' });
  });
}
/** the other sheet's frame of cane, and before it the lamp on its stand, with a tin behind the flame */
function self(s: Shape): void {
  const { x, z, half, low, high } = SELF; s.at([x, Y, z], 0, () => {
    for (const u of [-half - .08, half + .08]) { s.tube([[u, 0, 0], [u, high + .35, 0]], .065, CANE, 8); s.tube([[u, 2.4, 0], [u + Math.sign(u) * .1, 0, .9]], .04, CANE, 6); } s.tube([[-half - .4, high + .06, 0], [half + .4, high + .06, 0]], .055, CANE, 8); s.tube([[-half - .2, low - .02, 0], [half + .2, low - .02, 0]], .04, CANE, 7);
    // (black cloth from its sides to the wall: nobody goes in behind it, and nothing of the house shows)
    for (const e of [-1, 1]) { const u = e * (half + .08), back = SELF.wall - z, a: V3 = [u, 0, back], b: V3 = [u, 0, -.06], c: V3 = [u, high + .06, -.06], d: V3 = [u, high + .06, back]; s.quad(a, b, c, d, BLACK); s.quad(b, a, d, c, BLACK); }
    for (let i = 0; i <= 22; i++) { const u = -half + 2 * half * i / 22; s.tube([[u, high - .05, .012], [u + .03, high + .1, .05], [u, high + .1, -.05], [u, high - .05, -.012]], .008, INK, 4); }
    for (const u of [-2.6, 2.6]) s.lamp({ at: [u, 2.6, 1.3], colour: WARM, power: 34, reach: 11, kind: 'lamp' });
    // what the children make with their hands stays in the upper corner
    s.at([-half + 1.05, high - 1.55, .03], 0, () => { cut(s, [[-.4, -.32], [-.5, 0], [-.35, .19], [-.42, .64], [-.32, .88], [-.21, .64], [-.16, .27], [-.06, .29], [.02, .69], [.14, .9], [.19, .66], [.06, .22], [.24, .08], [.4, -.24], [.2, -.5], [-.16, -.5]], { scan: 'plain', tint: [.018, .006, .003] }, [round(-.24, .05, .04, 8)]); });
  });
  s.at([LAMP.x, Y, LAMP.z], 180, () => {
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832 + .5; s.tube([[Math.sin(a) * .34, 0, Math.cos(a) * .34], [Math.sin(a) * .05, .74, Math.cos(a) * .05]], .022, IRON, 6); } s.tube([[0, .72, 0], [0, .86, 0]], .13, GILT, 12, true); s.tube([[0, .86, 0], [0, .9, 0]], .05, IRON, 8, true);
    s.tube([[0, .9, 0], [0, 1.02, .005], [.006, 1.12, 0], [0, 1.2, 0]], .032, { scan: 'plain', tint: [1, .62, .2], glow: 1 }, 7); const M = 9; for (let i = 0; i < M; i++) { const a = -1.15 + 2.3 * i / M, b = -1.15 + 2.3 * (i + 1) / M, p = (q: number, y: number): V3 => [Math.sin(q) * .26, y, -Math.cos(q) * .26]; s.quad(p(b, .8), p(a, .8), p(a, 1.42), p(b, 1.42), IRON); s.quad(p(a, .8), p(b, .8), p(b, 1.42), p(a, 1.42), { scan: 'plain', tint: [.9, .6, .25], glow: .12 }); }
    s.lamp({ at: [0, 1.2, .35], colour: WARM, power: 26, reach: 8, kind: 'lamp' });
  });
}
function things(s: Shape): void {
  s.at([BENCH.x, Y, BENCH.z], BENCH.turn, () => { // the makers' bench: leather, knives and a half-cut fighter lit from below
    for (const u of [-1.1, 1.1]) for (const v of [.1, .8]) s.box([u - .05, 0, v - .05], [u + .05, .78, v + .05], DARK); s.box([-1.3, .78, 0], [1.3, .84, .95], DARK, { bevel: .015 }); s.box([-.5, .842, .16], [.5, .862, .78], { scan: 'plain', tint: [1, .72, .38], glow: .24 });
    for (let i = 0; i < 5; i++) s.box([.62 + i * .1, .842, .2], [.65 + i * .1, .856, .5 + .05 * (i % 3)], i % 2 ? GILT : IRON); for (let i = 0; i < 4; i++) s.box([-1.16 + i * .02, .842 + i * .014, .2 + i * .02], [-.66 - i * .02, .855 + i * .014, .72 - i * .03], { scan: 'plain', tint: [.3 + i * .05, .14 + i * .03, .06] }); s.lamp({ at: [0, 1.5, .5], colour: WARM, power: 14, reach: 5, kind: 'lamp' });
  });
  s.at([RACK.x, Y, RACK.z], RACK.turn, () => { // finished ones, hung up before a lantern each, so that one sees their colours
    const L = RACK.long / 2; for (const u of [-L, L]) s.tube([[u, 0, 0], [u, 2.5, 0]], .045, CANE, 7); for (const y of [2.42, 1.2]) s.tube([[-L - .2, y, 0], [L + .2, y, 0]], .032, CANE, 7);
    for (let i = 0; i < 5; i++) { const u = -L + (i + .5) * 2 * L / 5, own: Paint = { scan: 'plain', tint: i % 2 ? [.95, .16, .06] : [.1, .6, .34], glow: .13 }; s.tube([[u, 2.42, .02], [u, 2.2, .02]], .006, INK, 3); s.at([u, 1.72, .03], 0, () => {
      cut(s, [[-.1, .3], [-.24, .1], [-.2, -.1], [-.3, -.44], [-.12, -.36], [0, -.46], [.12, -.36], [.3, -.44], [.2, -.1], [.24, .1], [.1, .3]], INK, [[[-.08, .2], [-.14, .02], [0, -.1], [.14, .02], [.08, .2]], [[-.14, -.16], [-.16, -.3], [-.04, -.26], [-.03, -.16]], [[.14, -.16], [.16, -.3], [.04, -.26], [.03, -.16]]]); cut(s, [[-.08, .2], [-.14, .02], [0, -.1], [.14, .02], [.08, .2]], own, [], -.004); for (const e of [-1, 1]) cut(s, [[e * .14, -.16], [e * .16, -.3], [e * .04, -.26], [e * .03, -.16]], { scan: 'plain', tint: [1, .6, .16], glow: .2 }, [], -.004); cut(s, round(0, .39, .11), INK, [round(-.03, .4, .03, 7)]); if (i % 2) cut(s, [[-.26, .42], [0, .6], [.26, .42], [0, .48]], INK);
    }); } s.lamp({ at: [0, 1.8, -.7], colour: GOLD, power: 14, reach: 5, kind: 'lamp' });
  });
  for (const [x, z, r] of OIL) s.at([x, Y, z], 0, () => { s.tube([[0, 0, 0], [0, .14, 0]], r * .8, JAR, 14, true); s.tube([[0, .12, 0], [0, .5, 0]], r, JAR, 14, true); s.tube([[0, .5, 0], [0, .64, 0]], r * .62, JAR, 14, true); s.tube([[0, .64, 0], [0, .7, 0]], r * .7, DARK, 14, true); });
}
/** plain paper lanterns over the ways, few and weak: here it is meant to be dark enough for shadows */
const CORDS = [[8.6, -86.4, 11, -80.8, 4.8], [13.4, -92.6, 14.2, -81.8, 6.9], [24.9, -91.4, 26.6, -79.4, 6.8], [34.8, -91, 35, -80.4, 5.4], [11.9, -78.6, 13.9, -78.4, 4.6], [25.5, -78, 27.3, -78.2, 4.6], [9.4, -63.2, 14, -75, 6.4], [25.6, -75, 24.4, -66.4, 6.2], [32, -71.4, 33, -66.8, 5]] as const;
function cords(s: Shape): void {
  for (const [k, [ax, az, bx, bz, up]] of CORDS.entries()) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 2)), on = (t: number): V3 => [ax + (bx - ax) * t, Y + up - Math.sin(t * Math.PI) * l * .05, az + (bz - az) * t]; s.tube(Array.from({ length: 9 }, (_, i) => on(i / 8)), .012, INK, 4); for (let i = 0; i < n; i++) { const [x, y, z] = on((i + .5) / n); s.at([x, y - .32, z], 0, () => { globe(s, .19, [1, .42, .12], hash2(k, i) < .5 ? 1 : 1.3, .18); }); s.lamp({ at: [x, y - .6, z], colour: [1, .56, .28], power: 13, reach: 8, kind: 'lamp' }); } }
}
export function drawn(b: Block): void { const s = b.walls; stage(s); self(s); things(s); cords(s); const r = dice(83); for (const f of FENCES) boards(s, f, r); }

const turned = (x: number, z: number, turn: number, u: number, v: number, hx: number, hz: number, high: number): Solid => { const t = turn * Math.PI / 180; return { tone: 'wall', x: x + u * Math.cos(t) + v * Math.sin(t), y: Y + high / 2, z: z - u * Math.sin(t) + v * Math.cos(t), hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
const along = (ax: number, az: number, bx: number, bz: number, thick: number, high: number): Solid => turned((ax + bx) / 2, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, 0, 0, Math.hypot(bx - ax, bz - az) / 2 + .05, thick, high);
export const also = (): Solid[] => [
  turned(STAGE.x, STAGE.wall - STAGE.out, 180, 0, -STAGE.out / 2 + .23, STAGE.wings + .1, STAGE.out / 2 + .23, STAGE.high), turned(SELF.x, (SELF.z + SELF.wall) / 2, 0, 0, 0, SELF.half + .15, (SELF.z - SELF.wall) / 2 + .08, SELF.high), turned(LAMP.x, LAMP.z, 0, 0, 0, .28, .28, 1.4),
  turned(BENCH.x, BENCH.z, BENCH.turn, 0, .48, 1.3, .48, 1), turned(RACK.x, RACK.z, RACK.turn, 0, 0, RACK.long / 2 + .1, .1, 2.5), ...OIL.map(([x, z, r]) => turned(x, z, 0, 0, 0, r * .9, r * .9, .7)), ...FENCES.map(([[ax, az], [bx, bz]]) => along(ax, az, bx, bz, .06, 2.7)),
];
