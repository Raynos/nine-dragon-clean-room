// What stands on the casting floor: two cupolas, the sand with its moulds, crucibles in their pits, moulding boxes to climb, the bench with the patterns, and the wheel on the beam. What runs in the sand and
// what the furnaces throw out is in flow.ts. No lantern anywhere: all the light here is iron and coke.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { turned } from '../../look/things/make';
import { DRAWN, SIZE, type Kind } from '../foundry-homes/grown';
import { BEAM, BED, BENCH, BOXES, CUPOLA, CUPOLAS, PIT, PITS, SAND, WHEEL, Y } from './where';

const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, RUST: Paint = { scan: 'metal-flaking', tint: [1, .5, .26], wet: .4, grime: .8 }, OCHRE: Paint = { scan: 'metal-flaking', tint: [1.35, .78, .2], wet: .3, grime: .8 }, BRICK: Paint = { scan: 'paving-blocks', tint: [1, .5, .34], wet: .3, grime: .8 };
const EARTH: Paint = { scan: 'concrete-dark', tint: [1.7, 1.18, .82], wet: .1, grime: .5 }, RIDGE: Paint = { ...EARTH, tint: [1.25, .82, .56] }, BLACK: Paint = { ...EARTH, tint: [.34, .28, .26] }, WOOD: Paint = { scan: 'wood-planks', tint: [1.35, .92, .56], wet: .2, grime: .5 }, CAST: Paint = { scan: 'metal-flaking', tint: [.62, .5, .44], wet: .5, grime: .6 };
const WHITE: Paint = { scan: 'plain', tint: [1, .62, .22], glow: 1 }, GLOW: Paint = { scan: 'plain', tint: [1, .3, .05], glow: .8 }, COAL: Paint = { scan: 'plain', tint: [1, .13, .02], glow: .2 }, FIRE = [1, .42, .14] as const;
/** how strong the two lamps over the running iron are at their brightest */ export const LIGHT = 210;
/** what stands by the pillars and by the wall: what, x, z, turn */ const THINGS: readonly (readonly [kind: Kind, x: number, z: number, turn: number])[] = [['pigs', -125.5, 64.9, 180], ['barrow', -119, 67.1, 0], ['coal', -132, 51.2, 0], ['coal', -112.5, 51.3, 0], ['pigs', -112.5, 67.2, 0], ['stove', -132, 64.9, 180], ['barrow', -112.5, 56.9, 180], ['pigs', -119, 51.1, 0]];

/** a lathe's piece between heights */ const ring = (s: Shape, r: number, y0: number, y1: number, paint: Paint, n = 26): void => turned(s, [0, 0, 0], [[r - .04, y0], [r, y0 + .02], [r, y1 - .02], [r - .04, y1]], paint, n);
/** a furnace as high as a house: brick at its foot, iron above, riveted bands, a mouth with its spout, peepholes that glow, and a stage from which it is fed */
function cupola(s: Shape, seed: number): void {
  const { r, high: h, pipe } = CUPOLA, d = dice(seed);
  turned(s, [0, 0, 0], [[r + .28, 0], [r + .28, .3], [r + .1, .36], [r + .1, 1.9], [r + .16, 1.94], [r + .16, 2.08], [r, 2.12]], BRICK, 28); turned(s, [0, 0, 0], [[r, 2.1], [r, h], [r * .62, h + 1.3], [r * .5, h + 1.4], [r * .5, pipe], [r * .56, pipe + .02], [r * .56, pipe + .2], [r * .42, pipe + .2], [r * .42, pipe - .5]], RUST, 28);
  for (const y of [2.5, 3.9, 5.2, 6.6, 8]) { ring(s, r + .05, y, y + .16, IRON, 28); for (let k = 0; k < 28; k += 2) { const a = k / 28 * 6.283; s.at([Math.sin(a) * (r + .05), y + .08, Math.cos(a) * (r + .05)], a * 57.3, () => s.box([-.03, -.03, 0], [.03, .03, .03], OCHRE)); } }
  for (const y of [h + 2.2, h + 3.6]) ring(s, r * .5 + .04, y, y + .1, IRON, 20); turned(s, [0, 0, 0], [[r * .41, pipe - .2], [0, pipe - .14]], WHITE, 16);
  // the wind that is blown in: a fat pipe round its waist, and six short ones down into it
  s.tube(Array.from({ length: 25 }, (_, i): V3 => [Math.sin(i / 24 * 6.283) * (r + .42), 2.95, Math.cos(i / 24 * 6.283) * (r + .42)]), .17, IRON, 9); for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * 6.283, at = (q: number, y: number): V3 => [Math.sin(a) * q, y, Math.cos(a) * q]; s.tube([at(r + .42, 2.9), at(r + .38, 2.45), at(r + .02, 2.3)], .075, OCHRE, 7, true); s.at(at(r + .012, 2.62), a * 57.3, () => { s.box([-.07, -.07, 0], [.07, .07, .03], IRON); s.box([-.04, -.04, .02], [.04, .04, .036], WHITE); }); }
  s.tube([[-r - .42, 2.95, 0], [-r - .75, 2.95, -.2], [-r - .8, 1.2, -.5], [-r - .8, 0, -.5]], .17, IRON, 9);
  // its mouth, and the spout the iron runs out of
  s.box([-.5, .32, r + .02], [.5, 1.34, r + .2], IRON, { bevel: .04 }); s.box([-.3, .5, r + .19], [.3, 1.14, r + .215], WHITE); s.box([-.62, 1.34, r], [.62, 1.5, r + .5], IRON, { bevel: .03 }); s.box([-.3, .3, r + .18], [-.17, .5, r + .95], IRON, { bevel: .02 }); s.box([.17, .3, r + .18], [.3, .5, r + .95], IRON, { bevel: .02 }); s.box([-.3, .22, r + .18], [.3, .34, r + .95], IRON); for (const x of [-.24, .24]) s.box([x - .04, 0, r + .74], [x + .04, .24, r + .82], IRON);
  // the stage behind it, its ladder, and the hatch where coke goes in
  const y = 5.9; s.box([-1.5, y, -r - 1.5], [1.5, y + .1, -r + .3], WOOD); for (const x of [-1.42, 1.42]) { s.tube([[x, y, -r - 1.42], [x, y - 1.5, -r + .1]], .05, IRON, 6); for (const z of [-r - 1.44, -r + .2]) s.tube([[x, y, z], [x, y + 1.05, z]], .028, OCHRE, 6, true); for (const u of [.55, 1.05]) s.tube([[x, y + u, -r - 1.44], [x, y + u, -r + .2]], .022, OCHRE, 5); }
  for (const u of [.55, 1.05]) s.tube([[-1.42, y + u, -r - 1.44], [.5, y + u, -r - 1.44]], .022, OCHRE, 5); for (const x of [.7, 1.2]) s.tube([[x, 0, -r - 1.5], [x, y + 1.05, -r - 1.5]], .026, IRON, 6, true); for (let u = .3; u < y; u += .32) s.tube([[.7, u, -r - 1.5], [1.2, u, -r - 1.5]], .016, IRON, 5);
  s.box([-.45, y + .5, -r - .1], [.45, y + 1.3, -r + .12], IRON, { bevel: .03 }); s.box([-.32, y + .62, -r - .125], [.32, y + 1.16, -r - .1], GLOW); for (let i = 0; i < 12; i++) { const q = .05 + d() * .09, x = -1.2 + d() * .9, z = -r - 1.2 + d() * .5; s.box([x - q, y + .1, z - q], [x + q, y + .1 + q * 1.6, z + q], BLACK, { bevel: q * .3 }); }
  s.lamp({ at: [0, 1.5, r + 1.3], colour: FIRE, power: 62, reach: 13, kind: 'lamp' }); s.lamp({ at: [0, pipe + .9, 0], colour: FIRE, power: 34, reach: 11, kind: 'lamp' });
}
/** a round pit with a kerb, coke in it, a crucible in the coke and bars over it */
function pit(s: Shape, seed: number): void {
  const { r, high: h } = PIT, d = dice(seed); turned(s, [0, 0, 0], [[r + .06, 0], [r, .1], [r, h], [r - .16, h], [r - .16, .2]], RUST, 24); ring(s, r + .03, h - .12, h - .02, IRON, 24); turned(s, [0, 0, 0], [[r - .15, .3], [0, .36]], COAL, 20);
  for (let i = 0; i < 26; i++) { const a = d() * 6.28, k = .34 + d() * (r - .58), q = .05 + d() * .06; s.at([Math.cos(a) * k, .3 + d() * .06, Math.sin(a) * k], d() * 360, () => s.box([-q, 0, -q], [q, q * 1.3, q], d() < .55 ? GLOW : BLACK, { bevel: q * .3 })); }
  turned(s, [0, .3, 0], [[.2, 0], [.29, .14], [.3, .4], [.26, .4], [.24, .3]], CAST, 16); turned(s, [0, .3, 0], [[.25, .3], [0, .3]], WHITE, 14);
  for (const x of [-.62, -.44, .44, .62]) { const z = Math.sqrt((r - .06) ** 2 - x * x); s.box([x - .025, h, -z], [x + .025, h + .035, z], IRON); }
  // the tongs that lift it out lie across, their legs over the kerb
  s.tube([[-.3, h + .1, -.24], [0, h + .1, 0], [1.15, h + .12, .3], [1.5, h + .02, .34]], .02, IRON, 6, true); s.tube([[-.3, h + .1, .24], [0, h + .13, 0], [1.15, h + .15, -.16], [1.5, h + .05, -.2]], .02, IRON, 6, true); s.lamp({ at: [0, 1.5, 0], colour: FIRE, power: 27, reach: 9, kind: 'lamp' });
}
/** a moulding box: iron frames one on the other, clamped, black sand in the top one, handles at its ends */
function boxes(s: Shape, hx: number, hz: number, top: number, seed: number): void {
  const d = dice(seed), n = Math.max(1, Math.round(top / .47)); for (let j = 0; j < n; j++) { const a = top * j / n, b = top * (j + 1) / n, off = (d() - .5) * .05, paint = j % 3 === 1 ? RUST : { ...IRON, tint: [.68, .5, .4] as const };
    s.box([-hx + off, a, -hz], [hx + off, b - .025, hz], paint, { bevel: .03 }); for (const e of [-1, 1]) { for (const x of [-hx * .6, 0, hx * .6]) s.box([x + off - .035, a + .02, e * hz - .03], [x + off + .035, b - .05, e * hz + .03], IRON); s.tube([[e * hx + off, (a + b) / 2, -.2], [e * (hx + .12) + off, (a + b) / 2, -.2], [e * (hx + .12) + off, (a + b) / 2, .2], [e * hx + off, (a + b) / 2, .2]], .022, IRON, 5); } }
  s.box([-hx + .1, top - .03, -hz + .1], [hx - .1, top + .004, hz - .1], BLACK, { skip: 'y' });
}
/** a wheel of cast iron in the plane x y: rim, hub, spokes; `lost`: this spoke is only half there */
function wheel(s: Shape, r: number, spokes: number, lost = -1): void {
  const at = (a: number, k: number, z = 0): V3 => [Math.sin(a) * k, Math.cos(a) * k, z], rim = Array.from({ length: 33 }, (_, i) => at(i / 32 * 6.283, r * .92)); s.tube(rim, r * .085, CAST, 8); for (const z of [-.07, .07]) s.tube(rim.map(([x, y]): V3 => [x, y, z]), r * .045, RUST, 6); s.tube([[0, 0, -.16], [0, 0, .16]], r * .2, CAST, 16, true); s.tube([[0, 0, -.2], [0, 0, .2]], r * .1, IRON, 12, true);
  for (let i = 0; i < spokes; i++) { const a = (i + .5) / spokes * 6.283; s.tube([at(a, r * .16), at(a, r * (i === lost ? .52 : .9))], r * .06, CAST, 7, true); }
}
export function own(b: Block): void {
  const s = b.walls, d = dice(1177), [x0, x1, z0, z1] = SAND;
  // (the first two lamps lie over the running iron: flow.ts makes them swell)
  s.lamp({ at: [BED.x, Y + 1.7, 61], colour: FIRE, power: LIGHT, reach: 21, kind: 'lamp' }); s.lamp({ at: [WHEEL.x, Y + 1.7, WHEEL.z], colour: FIRE, power: LIGHT, reach: 21, kind: 'lamp' });
  const n = 9, m = 8; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, e = z0 + (z1 - z0) * j / m, f = z0 + (z1 - z0) * (j + 1) / m, k = .82 + d() * .3; s.quad([a, Y, f], [c, Y, f], [c, Y, e], [a, Y, e], { ...EARTH, tint: [1.7 * k, 1.18 * k, .82 * k] }, { normal: [0, 1, 0], uv: [[a, f], [c, f], [c, e], [a, e]] }); }
  for (const [i, [x, z]] of CUPOLAS.entries()) s.at([x, Y, z], 0, () => cupola(s, 30 + i)); for (const [i, [x, z]] of PITS.entries()) s.at([x, Y, z], i * 71 + 20, () => pit(s, 60 + i)); for (const [i, [x, z, hx, hz, top, turn]] of BOXES.entries()) s.at([x, Y, z], turn, () => boxes(s, hx, hz, top, 80 + i));
  // the bed: black sand between ridges, a comb of moulds on both sides of the sow
  { const { x, z0: a, z1: c, pigs, long, wide } = BED, far = long + .62, step = (c - a) / pigs; s.box([x - far, Y - .02, a - .2], [x + far, Y + .02, c + .2], BLACK, { skip: 'y' }); for (const e of [-1, 1]) { s.box([x + e * far - .1, Y, a - .3], [x + e * far + .1, Y + .15, c + .3], RIDGE, { bevel: .06, skip: 'y' }); for (let i = 0; i <= pigs; i++) { const z = a + i * step, q0 = x + e * .27, q1 = x + e * far, w = (step - wide) / 2; s.box([Math.min(q0, q1), Y, z - w], [Math.max(q0, q1), Y + .07, z + w], BLACK, { bevel: .045, skip: 'y' }); } } s.box([x - far, Y, c + .16], [x + far, Y + .15, c + .36], RIDGE, { bevel: .06, skip: 'y' }); }
  // the mould of the wheel: black sand in a round ridge, and heaps where it was dug
  s.at([WHEEL.x, Y, WHEEL.z], 0, () => { const r = WHEEL.r; turned(s, [0, 0, 0], [[r + .75, 0], [r + .6, .13], [r + .42, .15], [r + .3, .02], [0, .02]], BLACK, 40); turned(s, [0, 0, 0], [[r + .78, 0], [r + .64, .16], [r + .5, .17], [r + .4, .1]], RIDGE, 40); });
  // the runners from the spouts, between two banks of sand
  for (const [x, a, c] of [[BED.x, CUPOLAS[0]![1] + CUPOLA.r + .9, BED.z0], [WHEEL.x, CUPOLAS[1]![1] + CUPOLA.r + .9, WHEEL.z - WHEEL.r - .3]] as const) for (const e of [-1, 1]) s.box([x + e * .34 - .12, Y, a], [x + e * .34 + .12, Y + .13, c], RIDGE, { bevel: .06, skip: 'y' });
  for (const [x, z, r, high] of [[-118.6, 63.9, .8, .55], [-113.2, 64.9, .7, .42], [-131.6, 56.1, .6, .4]] as const) turned(s, [x, Y - .02, z], [[r, 0], [r * .7, high * .5], [r * .3, high * .9], [0, high]], BLACK, 14);
  // the bench: patterns of wood on it, and the great ones lean behind
  s.at([BENCH.x, Y, BENCH.z], 0, () => { const { hx, hz, high: h } = BENCH; s.box([-hx, h - .07, -hz], [hx, h, hz], WOOD, { bevel: .012 }); s.box([-hx + .06, .22, -hz + .1], [hx - .06, .26, hz - .1], WOOD); for (const x of [-hx + .07, hx - .07]) for (const z of [-hz + .08, 0, hz - .08]) s.box([x - .045, 0, z - .045], [x + .045, h - .07, z + .045], WOOD);
    for (const [z, r, k] of [[-1.25, .24, .1], [-.55, .32, .07], [.3, .2, .16], [1.05, .3, .08]] as const) turned(s, [.02, h, z], [[r, 0], [r, k], [r * .7, k], [r * .7, k * .5], [r * .3, k * .5], [r * .3, k * 1.5], [0, k * 1.5]], z > 0 ? WOOD : { ...WOOD, tint: [1.2, .3, .18] }, 18); s.box([-.3, h, -.16], [.1, h + .16, .02], BLACK, { bevel: .03 }); for (const z of [-1, .5]) turned(s, [0, .26, z], [[.3, 0], [.3, .12], [0, .12]], { ...WOOD, tint: [.5, .8, .6] }, 18); });
  s.at([-136.1, Y + 1.16, 56.6], 90, () => s.at([0, 0, 0], 0, () => wheel(s, 1.12, 6, 2)));
  // the beam from pillar to pillar, its trolley, and the wheel on the chain
  { const { z, x0: a, x1: c, up, hangs, r, at } = BEAM; for (const y of [up, up + .42]) s.box([a, Y + y, z - .17], [c, Y + y + .06, z + .17], OCHRE); s.box([a, Y + up + .05, z - .03], [c, Y + up + .43, z + .03], OCHRE); s.box([hangs - .35, Y + up - .3, z - .26], [hangs + .35, Y + up - .02, z + .26], IRON, { bevel: .03 }); for (const x of [-.24, .24]) for (const e of [-.21, .21]) s.tube([[hangs + x, Y + up + .1, z + e - .03], [hangs + x, Y + up + .1, z + e + .03]], .09, RUST, 10, true);
    s.at([hangs, Y + at, z], 24, () => wheel(s, r, 7)); for (const e of [-.05, .05]) s.tube([[hangs + e, Y + up - .3, z], [hangs + e, Y + at + r * .86, z]], .018, IRON, 5); s.tube([[hangs - .06, Y + at + r * .8, z - .16], [hangs, Y + at + r * 1.08, z], [hangs + .06, Y + at + r * .8, z + .16]], .035, IRON, 6); s.tube([[hangs + .5, Y + up - .2, z + .2], [hangs + .5, Y + 2.6, z + .2]], .012, IRON, 4); }
  for (const [i, [kind, x, z, turn]] of THINGS.entries()) s.at([x, Y, z], turn, () => { DRAWN[kind](s, 700 + i * 11); if (kind === 'stove') s.lamp({ at: [0, .5, .55], colour: [1, .36, .1], power: 14, reach: 6, kind: 'lamp' }); });
  // rakes and bars against a pillar, and drops that ran beside the mould and went cold
  for (const [i, x] of [-.24, 0, .2].entries()) s.tube([[-119 + x, Y, 58.9 + i * .06], [-119 + x * .7, Y + 2.3 + i * .16, 58.5]], .022, i ? IRON : WOOD, 6, true);
  for (let i = 0; i < 46; i++) { const x = x0 + .8 + d() * (x1 - x0 - 1.6), z = z0 + .8 + d() * (z1 - z0 - 1.6), q = .05 + d() * .14; if (Math.abs(x - BED.x) < 2.6 && z > BED.z0 - .3 && z < BED.z1 + .4 || Math.hypot(x - WHEEL.x, z - WHEEL.z) < 3.1) continue; s.at([x, Y - .012, z], d() * 360, () => s.box([-q, 0, -q * .5], [q, .03 + d() * .02, q * .5], d() < .5 ? RUST : IRON, { bevel: .01, skip: 'y' })); }
}
const RAD = Math.PI / 180, box = (x: number, z: number, hx: number, hz: number, high: number, turn = 0): Solid => ({ tone: 'wall', x, y: Y + high / 2, z, hx, hy: high / 2, hz, ...(turn ? { rot: { x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) } } : {}) });
/** (the ridges in the sand are no higher than a kerb, and he walks over them) */
export const solids = (): Solid[] => [
  // a round one is two boxes across each other; the furnaces have their spouts, and the pipe that blows into them
  ...CUPOLAS.flatMap(([x, z]) => [...[0, 45].map((t) => box(x, z, CUPOLA.r + .1, CUPOLA.r + .1, CUPOLA.high + 1, t)), box(x, z + CUPOLA.r + .5, .34, .5, .5), box(x - CUPOLA.r - .6, z - .4, .45, .35, 3.1), box(x + .95, z - CUPOLA.r - 1.5, .3, .08, 5.9)]),
  ...PITS.flatMap(([x, z]) => [0, 45].map((t) => box(x, z, PIT.r * .84, PIT.r * .84, PIT.high, t))), ...BOXES.map(([x, z, hx, hz, top, turn]) => box(x, z, hx, hz, top, turn)), box(BENCH.x, BENCH.z, BENCH.hx, BENCH.hz, BENCH.high), box(-136.1, 56.6, .2, 1.1, 2.3),
  ...THINGS.map(([kind, x, z]) => { const [hx, high, hz] = SIZE[kind]; return box(x, z, hx, hz, high); }),
];
