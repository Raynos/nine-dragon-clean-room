// The rolling street's shapes: all of it stands still, so that a worker can draw it (src/zone/city/shapes.ts). What moves is in mill.ts.
import { overWay } from '../../look/street/over-way';
import { Shape, type V3 } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { PAVING, SLAB, cooling, flat, ribbon, steps, stops, type Flat } from '../foundry/shapes';
import { DEEP, FLOOR, south, spot } from '../foundry/where';
import { yardStair } from '../yard-stair/open';
import { BRICK, IRON, RUST, STEEL, TIN, works } from '../foundry/works';
import { AT, COOLING, FRAME, GLOWS, PIECE, ROLLS, SHOPS, STACKS, TABLE, TURN, WHEEL, byTable } from './where';

/** m from the middle to each side that the paving is drawn, and bears him */
const CUT = { scan: 'plain', tint: [.115, .125, .14] as [number, number, number] }, BLUE = { scan: 'plain', tint: [.03, .036, .046] as [number, number, number], metal: .6, wet: .2 }, BROWN = { scan: 'plain', tint: [.05, .03, .024] as [number, number, number], metal: .4 }, OCHRE = { scan: 'metal-flaking', tint: [1.1, .55, .09] as [number, number, number], grime: .8, wet: .2 }, TEAL = { scan: 'metal-flaking', tint: [.3, .72, .66] as [number, number, number], grime: .7, wet: .2 }, GREEN = { scan: 'metal-flaking', tint: [.24, .42, .36] as [number, number, number], grime: .8, wet: .1 }, CHALK = { scan: 'plain', tint: [.5, .48, .44] as [number, number, number] }, WIDE = 8.6, HOT = [1, .3, .06] as const;
function floor(wet: Shape): void { const { from, to } = PIECE; ribbon(wet, from, to, -8.4, -6.2, 0, SLAB); ribbon(wet, from, to, 6.2, 8.4, 0, SLAB); ribbon(wet, from, to, -8.4, 8.4, -.015, SLAB); ribbon(wet, from, to, -6.2, 6.2, 0, PAVING); }
/** the table: two beams on legs, rollers between them; in its middle the stand with two rolls, one over the other, and the wheel's shaft */
function table(s: Shape): void {
  s.at(AT, TURN, () => {
    const { half, wide, high } = TABLE, r = ROLLS; for (const k of [-1, 1]) for (const [a, b] of [[-half, -r.half], [r.half, half]] as const) s.box([k * (wide - .05) - .05, high - .2, a], [k * (wide - .05) + .05, high - .02, b], IRON, { bevel: .015 });
    for (let z = -half + .3; z < half; z += .58) if (Math.abs(z) > r.half + .15) s.tube([[-wide + .06, high - .055, z], [wide - .06, high - .055, z]], .05, STEEL, 8);
    for (let z = -half + .2; z <= half; z += 2.24) if (Math.abs(z) > r.half) { for (const k of [-1, 1]) s.box([k * (wide - .06) - .05, 0, z - .06], [k * (wide - .06) + .05, high - .2, z + .06], RUST, { bevel: .01, skip: 'yY' }); s.box([-wide + .1, .16, z - .03], [wide - .1, .24, z + .03], RUST); }
    // a plate at each end, where the bar stops and is turned
    for (const k of [-1, 1]) s.box([-wide, 0, k * half - .09], [wide, high + .22, k * half + .09], RUST, { bevel: .02, skip: 'y' });
    for (const k of [-1, 1]) { s.box([k * .78 - .17, 0, -r.half], [k * .78 + .17, 1.85, r.half], IRON, { bevel: .04, skip: 'y' }); s.tube([[k * .78, 1.85, 0], [k * .78, r.high, 0]], .06, STEEL, 8, true); s.tube([[k * .78 - .16, r.high - .1, 0], [k * .78 + .16, r.high - .1, 0]], .03, RUST, 6, true); }
    s.box([-r.wide, 1.55, -.32], [r.wide, 1.88, .32], IRON, { bevel: .04 }); for (const y of [high - .29, high + .44]) s.tube([[-.61, y, 0], [.61, y, 0]], .285, STEEL, 20, true);
    // an ochre stripe round each post, worn; and two bolts on its foot
    for (const k of [-1, 1]) { s.box([k * .78 - .18, 1.28, -r.half - .012], [k * .78 + .18, 1.46, r.half + .012], OCHRE, { skip: 'yY' }); for (const z of [-.34, .34]) s.box([k * .78 - .05, 1.88, z - .05], [k * .78 + .05, 1.96, z + .05], STEEL, { bevel: .01, skip: 'y' }); }
    s.tube([[.9, high + .44, 0], [WHEEL.x + .3, high + .44, 0]], .07, STEEL, 8, true); s.box([WHEEL.x + .22, 0, -.3], [WHEEL.x + .5, high + .5, .3], BRICK, { bevel: .03, skip: 'y' });
  });
}
/** Bars that are done, in a bundle: square, close together, blue-black, their cut ends bright, two flat straps round them and three strokes of chalk */
function bundle(s: Shape, many: number, seed: number): void {
  const { long, wide, step } = FRAME, n = 6, w = wide * 2 / n, top = many * step; for (let i = 0; i < many; i++) for (let k = 0; k < n; k++) {
    const x = -wide + k * w, off = ((i * 7 + k * 5 + seed) % 5 - 2) * .012, outer = i === many - 1 || k === 0 || k === n - 1; if (outer) s.box([x + .01, i * step + .008, -long + off], [x + w - .01, (i + 1) * step - .008, long + off], (i * 3 + k + seed) % 5 ? BLUE : BROWN, { bevel: .016, skip: 'zZ' });
    for (const e of [-1, 1]) s.box([x + .012, i * step + .01, e > 0 ? long + off - .02 : -long + off], [x + w - .012, (i + 1) * step - .01, e > 0 ? long + off : -long + off + .02], CUT, { skip: e > 0 ? 'z' : 'Z' });
  }
  for (const z of [-long * .55, long * .55]) { s.box([-wide - .015, top - .004, z - .045], [wide + .015, top + .014, z + .045], STEEL, { skip: 'y' }); for (const k of [-1, 1]) s.box([Math.min(k * wide, k * (wide + .015)), 0, z - .045], [Math.max(k * wide, k * (wide + .015)), top, z + .045], STEEL, { skip: 'yY' }); }
  if (seed % 2) for (let k = 0; k < 3; k++) { const x = -.16 + k * .12; s.quad([x, top + .006, .13], [x + .028, top + .006, .13], [x + .1, top + .006, -.11], [x + .072, top + .006, -.11], CHALK, { normal: [0, 1, 0] }); }
}
/** The front behind the mill: a painted board with a wheel and a hot bar, and no word on it; tongs and hooks on a rail; bars that lean there, dull red at their feet. In the front's own metres, +z out */
function sign(s: Shape): void {
  hooded(s, .2);
  s.box([-1.2, 3.62, .1], [1.2, 4.52, .16], TEAL, { bevel: .012 }); for (const y of [3.6, 4.5]) s.box([-1.24, y, .09], [1.24, y + .04, .19], RUST); for (const x of [-1.24, 1.2]) s.box([x, 3.6, .09], [x + .04, 4.54, .19], RUST);
  const ring = Array.from({ length: 19 }, (_, i): V3 => { const a = i / 18 * Math.PI * 2; return [Math.cos(a) * .32, 4.07 + Math.sin(a) * .32, .175]; }); s.tube(ring, .024, CHALK, 5); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + .3, x = Math.cos(a) * .31, y = Math.sin(a) * .31; s.tube([[-x, 4.07 - y, .172], [x, 4.07 + y, .172]], .014, CHALK, 5); } s.box([-.86, 4.03, .18], [.86, 4.11, .2], { scan: 'plain', tint: [1, .22, .03], glow: .5 }, { skip: 'z' });
}
/** one hooded lamp under the canopy: from the side the fronts were black */
function hooded(s: Shape, x: number): void {
  s.tube([[x, 3.1, .1], [x, 3.1, .62], [x, 2.98, .72]], .018, IRON, 6); s.tube([[x, 3, .72], [x, 2.86, .72]], .05, IRON, 8); s.tube([[x, 2.88, .72], [x, 2.8, .72]], .2, IRON, 14, true); s.tube([[x, 2.79, .72], [x, 2.74, .72]], .06, { scan: 'plain', tint: [1, .58, .2], glow: .8 }, 8, true); s.lamp({ at: [x, 2.5, 1.15], colour: [1, .56, .24], power: 26, reach: 6.5, kind: 'room' });
}
/** @param shut its shutter is down: worn green, rust running over it */
function tools(s: Shape, shut: boolean): void {
  if (shut) for (let i = 0; i < 26; i++) { const y = .16 + i * .108; s.box([-3.2, y, .02], [3.2, y + .09, .05], i % 9 === 4 ? { ...RUST, tint: [.75, .32, .13] } : GREEN, { skip: 'zxXyY' }); }
  hooded(s, -1.1);
  s.tube([[-2.4, 2.02, .16], [.3, 2.02, .16]], .022, IRON, 6, true); for (let i = 0; i < 4; i++) { const x = -2.2 + i * .42; for (const k of [-1, 1]) s.tube([[x + k * .03, 2.0, .18], [x + k * .1, 1.62, .18], [x + k * .012, 1.34, .18], [x - k * .07, 1.16, .18], [x - k * .012, 1.03, .18]], .014, IRON, 5, true); }
  for (let i = 0; i < 3; i++) { const x = -.42 + i * .26; s.tube([[x, 2.02, .18], [x, 1.72, .18], [x + .05, 1.62, .18], [x + .1, 1.7, .18]], .014, STEEL, 5, true); }
  for (let i = 0; i < 9; i++) { const x = .75 + i * .17, h = 1.75 + (i * 5 % 4) * .16; s.tube([[x, 0, .62], [x + .02, h, .14]], .032, BLUE, 4, true); s.tube([[x, .01, .625], [x + .002, .2, .575]], .035, { scan: 'plain', tint: [1, .05, .01], glow: .16 }, 4, true); }
}
/** frames of beds, one on the other: a rim, five slats, the cut ends bright, and none lies quite straight */
function stack(s: Shape, many: number, seed: number): void {
  const { long, wide, step } = FRAME; for (let i = 0; i < many; i++) s.at([((i * 7 + seed) % 5 - 2) * .02, i * step, ((i * 5 + seed) % 4 - 1.5) * .025], ((i * 11 + seed) % 7 - 3) * .7, () => {
    const paint = (i + seed) % 4 ? RUST : IRON; for (const k of [-1, 1]) { s.box([k * wide - .025, .02, -long], [k * wide + .025, .075, long], paint, { skip: 'zZ' }); s.box([-wide, .02, k * long - .025], [wide, .13, k * long + .025], paint, { skip: 'xX' }); }
    for (let k = -2; k <= 2; k++) s.box([k * wide * .36 - .035, .05, -long], [k * wide * .36 + .035, .1, long], (i + k + 9) % 3 ? IRON : RUST, { skip: 'zZy' });
    for (const k of [-1, 1]) for (const e of [-1, 1]) s.box([k * wide - .03, .015, Math.min(e * long, e * (long + .03))], [k * wide + .03, .08, Math.max(e * long, e * (long + .03))], CUT, { skip: 'y' });
  });
}
/** cables from roof to roof, a hook on two of them */
function over(s: Shape): void {
  const eaves = (i: number): V3 => { const { x, z, turn, high } = SHOPS[i]!, a = turn * Math.PI / 180, d = DEEP / 2 - .2; return [x + Math.sin(a) * d, FLOOR + high + .1, z + Math.cos(a) * d]; };
  for (const [i, j, sag] of [[0, 7, .8], [1, 8, .6], [2, 9, 1], [3, 9, .7], [4, 11, .5], [5, 12, .9]] as const) { const a = eaves(i), b = eaves(j), on = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; s.tube(Array.from({ length: 13 }, (_, k) => on(k / 12)), .024, IRON, 5); if (i % 2) { const [x, y, z] = on(.55); s.tube([[x, y, z], [x, y - 1.1, z]], .014, IRON, 5); s.box([x - .1, y - 1.36, z - .06], [x + .1, y - 1.1, z + .06], { scan: 'metal-flaking', tint: [1.1, .5, .07], grime: .6, wet: .2 }, { bevel: .03 }); s.tube([[x, y - 1.36, z], [x, y - 1.46, z], [x + .09, y - 1.56, z], [x, y - 1.66, z], [x - .09, y - 1.57, z]], .022, IRON, 6, true); } }
}
/** a wall of tin between two workshops: nobody gets behind them. And one across each end's gap to the first piece */
const GAPS = SHOPS.flatMap((o, i) => SHOPS.slice(i + 1).filter((n) => Math.hypot(n.x - o.x, n.z - o.z) < 9.7).map((n) => ({ a: o, b: n }))), front = (q: { x: number; z: number; turn: number }): [number, number] => { const a = q.turn * Math.PI / 180; return [q.x + Math.sin(a) * (DEEP / 2 - .5), q.z + Math.cos(a) * (DEEP / 2 - .5)]; };
const WALLS = [...GAPS, { a: { x: -86.99, z: 156.56, turn: 61, high: 5.8 }, b: SHOPS[0]! }, { a: { x: -67.36, z: 167.36, turn: -119, high: 5.8 }, b: SHOPS[7]! }].map(({ a, b }) => { const [ax, az] = front(a), [bx, bz] = front(b); return { x: (ax + bx) / 2, z: (az + bz) / 2, turn: (a.turn + b.turn) / 2, half: 1.3, high: Math.min(a.high, b.high) - .3 }; });
function walls(s: Shape): void { for (const g of WALLS) s.at([g.x, FLOOR, g.z], g.turn, () => { s.box([-g.half, 0, -.1], [g.half, g.high, 0], TIN, { skip: 'yxX' }); for (const y of [.9, 2.4]) s.box([-g.half, y, 0], [g.half, y + .09, .06], IRON, { skip: 'z' }); }); }

/** The southern end: the yard's gate, two leaves of tin on a rail between brick piers, a wicket in one of them, and a lamp over it. The western leaf is pushed back over the other one: there the street goes on (../yard-stair) */
const END = { s: 143.9, half: 8.7, high: 6.1 } as const;
function gate(s: Shape): void {
  s.at(spot(END.s, 0), south(END.s) + 180, () => {
    const { half, high } = END, back = yardStair() ? .34 - half : 0; for (const x of [-half, half]) { s.box([x - .45, 0, -.35], [x + .45, high + .5, .35], BRICK, { bevel: .03, skip: 'y' }); s.box([x - .55, high + .5, -.45], [x + .55, high + .66, .45], IRON, { bevel: .02 }); }
    for (const [k, paint] of [[-1, TIN], [1, { ...TIN, tint: [.42, .3, .24] as [number, number, number] }]] as const) {
      const a = k < 0 ? -half + .4 : .06 + back, b = k < 0 ? .1 : half - .4 + back, z = k < 0 ? 0 : .12; s.box([a, .08, z - .04], [b, high, z], paint, { skip: 'y' });
      for (let x = a + .2; x < b; x += .42) s.box([x, .1, z], [x + .09, high - .05, z + .035], paint, { skip: 'yYz' }); for (const y of [.12, 1.5, 3.2, 4.9, high - .16]) s.box([a, y, z + .02], [b, y + .13, z + .08], RUST, { bevel: .01, skip: 'z' });
      for (const x of [a + 1.2, b - 1.3]) { s.tube([[x - .06, high + .16, z + .06], [x + .06, high + .16, z + .06]], .13, IRON, 12, true); s.box([x - .05, high - .1, z], [x + .05, high + .16, z + .06], IRON, { skip: 'yY' }); }
    }
    s.box([-half, high + .28, -.12], [half, high + .5, .18], IRON, { bevel: .02 }); s.box([-half + .4, -.02, -.1], [half - .4, .03, .2], STEEL, { skip: 'y' });
    // the wicket, its bar, and three strokes of ochre paint where the carts have to stop
    s.at([back, 0, 0], 0, () => { s.box([1.5, .12, .12], [2.5, 2.2, .19], { ...RUST, tint: [.3, .12, .07] }, { bevel: .015, skip: 'z' }); s.box([1.35, 1.12, .19], [2.7, 1.22, .24], STEEL, { bevel: .01 }); s.tube([[1.62, 1.0, .2], [1.62, .82, .24]], .035, IRON, 8, true); });
    if (!back) for (let i = 0; i < 6; i++) { const x = -5.8 + i * .8; s.quad([x, .5, .09], [x + .4, .5, .09], [x + .8, 1.3, .09], [x + .4, 1.3, .09], OCHRE, { normal: [0, 0, 1] }); }
    s.at([2, 0, .1], 0, () => hooded(s, 0)); s.at([-5.2, 1.4, .1], 0, () => hooded(s, 0));
  });
}

/** what of ours one bumps into or stands on: the shops are the city's own */
export function solidsOf(): Flat[] {
  const out: Flat[] = [], paved = steps(PIECE.from - 1, PIECE.to + 1, 2); for (let i = 1; i < paved.length; i++) out.push(flat((paved[i - 1]! + paved[i]!) / 2, 0, 1.35, WIDE, -.5, -.03));
  const own = (x: number, z: number, hx: number, hz: number, high: number, low = 0): void => { const p = byTable(x, z); out.push({ x: p[0], y: FLOOR + (low + high) / 2, z: p[2], hx, hy: (high - low) / 2, hz, yaw: TURN * Math.PI / 180 }); }, { half, wide, high } = TABLE, l = (half - ROLLS.half) / 2;
  for (const k of [-1, 1]) own(0, k * (ROLLS.half + l), wide, l, high); own(0, 0, ROLLS.wide, ROLLS.half, 1.88); own(WHEEL.x + .1, 0, .4, WHEEL.r, high + .3 + WHEEL.r);
  for (const [u, q, turn, many] of STACKS) { const b = flat(u, q, FRAME.long + .04, FRAME.wide + .04, 0, many * FRAME.step); out.push({ ...b, yaw: b.yaw + turn * Math.PI / 180 }); }
  for (const [u, q, turn] of COOLING) { const b = flat(u, q, 1.25, 1.05, 0, .27); out.push({ ...b, yaw: b.yaw + turn * Math.PI / 180 }); }
  out.push(flat(END.s, 4.2, .14, 4.2, 0, END.high)); out.push(...WALLS.map((g) => ({ x: g.x, y: FLOOR + g.high / 2, z: g.z, hx: g.half, hy: g.high / 2, hz: .1, yaw: g.turn * Math.PI / 180 }))); return out;
}
const bodies = (): Flat[] => SHOPS.map((o) => { const a = o.turn * Math.PI / 180, back = o.kind === 'shut' ? 0 : 1.4; return { x: o.x - Math.sin(a) * back, y: FLOOR + o.high / 2, z: o.z - Math.cos(a) * back, hx: o.wide / 2, hy: o.high / 2, hz: DEEP / 2 - back, yaw: a }; });
/** the workshop right behind the mill */
const BEHIND = SHOPS.reduce((n, o, i) => (o.turn < 0 && Math.hypot(o.x - AT[0], o.z - AT[2]) < Math.hypot(SHOPS[n]!.x - AT[0], SHOPS[n]!.z - AT[2]) ? i : n), 7);
export const shapes: Shapes = () => {
  const s = new Shape(), wet = new Shape(); for (const z of GLOWS) s.lamp({ at: byTable(0, z, 1.35), colour: HOT, power: 40, reach: 8, kind: 'lamp' });
  floor(wet); table(s); over(s); walls(s); gate(s); cooling(s, COOLING); STACKS.forEach(([u, q, turn, many], i) => s.at(spot(u, q), south(u) + turn, () => (i % 3 === 1 ? stack : bundle)(s, many, i)));
  SHOPS.forEach((o, i) => { const a = o.turn * Math.PI / 180; s.at([o.x + Math.sin(a) * DEEP / 2, FLOOR, o.z + Math.cos(a) * DEEP / 2], o.turn, () => { works(s, o, i + 24, () => {}); if (i === BEHIND) sign(s); if (i === BEHIND - 1 || i === BEHIND + 1) tools(s, o.kind === 'shut'); }); });
  // the evening from above, as in the first piece: weak and violet, no lamp one sees
  for (const u of [98, 116, 134]) s.lamp({ at: spot(u, 0, 11), colour: [.42, .4, .86], power: 160, reach: 26, kind: 'room' });
  const own = solidsOf(), shade = [...own.filter((q) => q.hx * q.hz > .4), ...bodies()], lens = overWay([s], shade, [90, 96, 102, 108, 114, 120, 126, 132, 138, 143].map((u) => ({ at: spot(u, -2.6), free: 6 })));
  return { look: { shapes: { rolls: s }, wet, lens }, lamps: s.lamps, prints: [], solids: shade, ground: { solids: own.map(stops) } };
};
