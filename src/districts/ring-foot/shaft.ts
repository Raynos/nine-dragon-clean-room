// What hangs in the hollow of the tower: the cutters' loft, the dance floor and the benders' yard, the stairs between them and the street, and what holds them up.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { neonSign, plant } from '../../look/parts/parts';
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, hung, plain, turned } from '../../look/things/make';
import { RAD } from '../white-wards/where';
import { BRASS, CHROME, COATS, COPPER, DARK, DYES, GLASS, IRON, OLD, STEEL, TUBES, WOOD } from './paint';
import { DANCE, DECKS, FLIGHTS, LOFT, YARD, on, tradeOf, turnOf, type Deck, type Flight, type Trade } from './where';

const RAIL = 1.08, THICK = .22;
const len = (a: V3, b: V3): number => Math.hypot(b[0] - a[0], b[2] - a[2]);
/** a post and three bars from a to b, which may climb */
export function rail(s: Shape, a: V3, b: V3, trade: Trade): void {
  const c = COATS[trade], long = len(a, b), n = Math.max(1, Math.round(long / 1.5)), at = (t: number, up: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i <= n; i++) s.tube([at(i / n, -.12), at(i / n, RAIL)], .03, c.rail, 6); s.tube([at(0, RAIL), at(1, RAIL)], .036, c.grip, 7, true); for (const y of [.12, .62]) s.tube([at(0, y), at(1, y)], .018, c.rail, 5); const m = Math.max(1, Math.round(long / .26)); for (let i = 1; i < m; i++) s.tube([at(i / m, .12), at(i / m, RAIL)], .01, c.rail, 4);
}
/** the paving of a floor with its edge, and the beams under it */
function deck(s: Shape, d: Deck): void {
  const c = COATS[d.trade], gate = d.id.startsWith('gate'); s.at(on(d.bay, 0, d.y, 0), turnOf(d.bay), () => {
    // (a gate's floor begins at the slab's edge, or both would lie at one height)
    const z0 = gate ? 4.5 : d.z0; s.box([d.x0, -.1, z0], [d.x1, 0, d.z1], c.deck, { skip: 'y' }); s.box([d.x0, -THICK, z0], [d.x1, -.1, d.z1], STEEL); for (const [x0, x1, z, q] of [[d.x0, d.x1, d.z1, 1], [d.x0, d.x1, z0, -1]] as const) if (!gate || q > 0) s.box([x0 - .03, -.34, z - (q > 0 ? .02 : .06)], [x1 + .03, -.04, z + (q > 0 ? .06 : .02)], c.low, { bevel: .012 }); for (const x of [d.x0 - .06, d.x1 - .02]) s.box([x, -.34, z0], [x + .08, -.04, d.z1], c.low, { bevel: .012 });
    const wide = d.x1 - d.x0, n = Math.max(2, Math.round(wide / 2.6)); for (let i = 0; i <= n; i++) { const x = d.x0 + .12 + (wide - .24) * i / n; s.box([x - .07, -.52, z0], [x + .07, -THICK, d.z1], IRON); }
    for (const [ax, az, bx, bz] of d.rails) rail(s, [ax, 0, az], [bx, 0, bz], d.trade);
  });
}
/** treads between two stringers, open under them, a rail on both sides; on a landing at each end he is on the level */
function flight(s: Shape, f: Flight): void {
  const c = COATS[f.trade], { from: a, to: b, wide } = f, long = len(a, b), rise = b[1] - a[1], n = Math.max(4, Math.round(Math.abs(rise) / .17)), turn = Math.atan2(b[0] - a[0], b[2] - a[2]) / RAD, h = wide / 2; s.at(a, turn, () => {
    // (going down the first tread lies one under the landing, going up one over it)
    for (let i = 0; i < n; i++) { const z = long * i / n, y = rise > 0 ? rise * (i + 1) / n : rise * i / n; s.box([-h, y - .055, z - .02], [h, y, z + long / n + .02], c.deck, { bevel: .008 }); s.box([-h, y - .06, rise > 0 ? z - .03 : z + long / n - .02], [h, y + .003, rise > 0 ? z + .02 : z + long / n + .03], c.line); }
    for (const e of [-1, 1]) { const x = e * (h + .03); s.quad([x, -.34, 0], [x, rise - .34, long], [x, rise + .06, long], [x, .06, 0], c.low); s.quad([x, .06, 0], [x, rise + .06, long], [x, rise - .34, long], [x, -.34, 0], c.low); s.tube([[x, .06, 0], [x, rise + .06, long]], .035, IRON, 5); rail(s, [x, 0, .06], [x, rise, long - .06], f.trade); }
    for (const t of [.25, .75]) s.lamp({ at: [0, rise * t + 1.6, long * t], colour: c.lamp, power: 10, reach: 6, kind: 'lamp' });
  });
}
/** a stay from a corner of a floor up to the street two and more bays higher, with bulbs on it or without */
function stay(s: Shape, a: V3, b: V3, bulbs: number, i: number): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - (bulbs ? Math.sin(t * Math.PI) * .9 : 0), a[2] + (b[2] - a[2]) * t]; s.tube(Array.from({ length: bulbs ? 13 : 2 }, (_, k) => at(k / (bulbs ? 12 : 1))), bulbs ? .012 : .022, bulbs ? DARK : STEEL, 5);
  for (let k = 1; k < bulbs; k++) { const [x, y, z] = at(k / bulbs); ball(s, [x, y - .07, z], .06, plain((k + i) % 3 ? [1, .66, .3] : TUBES[(k + i) % 6]!, { glow: .95 }), 6); }
}
/** the glass panels of the dance floor: x, z of the first, how many, m of one */
export const PANELS = { x: -3.9, z: 8.1, nx: 6, nz: 5, wide: 1.3 } as const;
/** the bar under its tin roof at the dance floor, and the loudspeakers one climbs up beside it: x0, x1, z0, z1, height */
export const BAR = { x0: 3.4, x1: 6.2, z0: 7.2, z1: 8.1, roof: 3.15, out: 9.1 } as const;
export const STACKS: readonly (readonly [x0: number, x1: number, z0: number, z1: number, high: number])[] = [[5.2, 6.3, 11.3, 12.4, 1.05], [5.2, 6.3, 10.1, 11.3, 2.1], [-6.2, -5.2, 18.1, 19.4, 2.1], [.3, 1.3, 18.1, 19.4, 2.1]];
/** a loudspeaker as tall as a man */
function speaker(s: Shape, x0: number, x1: number, z0: number, z1: number, high: number, turn: number): void {
  s.at([(x0 + x1) / 2, 0, (z0 + z1) / 2], turn, () => { const h = (turn % 180 ? z1 - z0 : x1 - x0) / 2, d = (turn % 180 ? x1 - x0 : z1 - z0) / 2; for (let y = 0; y < high - .1; y += 1.05) { s.box([-h, y + .02, -d], [h, y + 1.03, d], DARK, { bevel: .03 }); s.box([-h + .05, y + .07, d - .01], [h - .05, y + .98, d + .012], IRON); s.tube([[0, y + .38, d], [0, y + .38, d + .035]], .29, STEEL, 18, true); s.tube([[0, y + .38, d + .02], [0, y + .38, d + .045]], .23, DARK, 18, true); ball(s, [0, y + .38, d + .03], .08, CHROME, 8); s.tube([[0, y + .82, d], [0, y + .82, d + .04]], .11, CHROME, 12, true); } });
}
/** the dance floor's own: panels of glass over tubes that burn, the bar, the band's end */
function dance(s: Shape): void {
  s.at(on(DANCE, 0, 0, 0), turnOf(DANCE), () => {
    const { x, z, nx, nz, wide } = PANELS; s.box([x - .12, 0, z - .12], [x + nx * wide + .12, .022, z + nz * wide + .12], STEEL, { skip: 'y' }); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const n = Math.floor(hash2(i, j * 7) * 6), t = TUBES[n]!; s.box([x + i * wide + .03, .02, z + j * wide + .03], [x + (i + 1) * wide - .03, .036, z + (j + 1) * wide - .03], plain([t[0] * .4 + .03, t[1] * .4 + .03, t[2] * .4 + .03], { glow: (i + j) % 3 ? .16 : .05, wet: 1 }), { skip: 'y' }); }
    for (const [q, r, n] of [[-2, 9.6, 0], [1.6, 12.4, 1], [-1.4, 13.4, 4], [2.2, 9.4, 3]] as const) s.lamp({ at: [q, .9, r], colour: TUBES[n]!, power: 15, reach: 6.5, kind: 'sign' });
    // the bar: a counter with bottles behind it under a roof of tin
    const b = BAR; s.box([b.x0, 0, b.z1 - .02], [b.x1, 1.02, b.z1 + .45], COATS.wire.low, { bevel: .02 }); s.box([b.x0 - .06, 1.02, b.z1 - .08], [b.x1 + .02, 1.08, b.z1 + .55], WOOD, { bevel: .02 }); for (const [px, pz] of [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.out], [b.x1, b.out]] as const) s.box([px - .05, 0, pz - .05], [px + .05, b.roof - .08, pz + .05], IRON); s.box([b.x0 - .3, b.roof - .1, b.z0 - .15], [b.x1 + .15, b.roof, b.out + .35], { scan: 'roof-tin', tint: [.75, .95, .95], wet: .5, grime: .5 }, { bevel: .012 });
    for (const y of [1.25, 1.7]) { s.box([b.x0 + .1, y - .03, b.z0 - .1], [b.x1 - .1, y, b.z0 + .16], OLD); for (let i = 0; i < 13; i++) turned(s, [b.x0 + .25 + i * .185, y, b.z0 + .03], [[.035, 0], [.038, .15], [.014, .21], [.014, .28]], plain(([[.05, .2, .06], [.3, .12, .02], [.45, .5, .48], [.28, .02, .04]] as const)[(i * 3 + Math.round(y * 9)) % 4]!, { wet: 1 }), 7); }
    s.at([(b.x0 + b.x1) / 2, b.roof + .1, b.out + .3], 0, () => neonSign(s, '冰室', { size: .75, colour: TUBES[1]!, edge: TUBES[0]!, power: 22 })); s.lamp({ at: [(b.x0 + b.x1) / 2, 2.6, b.z1], colour: [1, .7, .4], power: 18, reach: 6, kind: 'room', inside: true }); for (const q of [3.9, 4.8, 5.7]) { s.tube([[q, 0, b.z1 + 1.05], [q, .72, b.z1 + 1.05]], .035, CHROME, 6); s.tube([[q, .7, b.z1 + 1.05], [q, .77, b.z1 + 1.05]], .18, plain([.4, .04, .06], { wet: .6 }), 12, true); }
    for (const [i, [x0, x1, z0, z1, high]] of STACKS.entries()) speaker(s, x0, x1, z0, z1, high, i < 2 ? -90 : 180);
    // the band's end: a low stage, three microphones, a drum, a mirror ball over the floor
    s.box([-5, 0, 16.6], [.1, .3, 19.3], COATS.cloth.deck, { bevel: .02 }); s.box([-5.02, .02, 16.56], [.12, .28, 16.6], plain(TUBES[0]!, { glow: .16 }), { skip: 'z' }); for (const q of [-3.9, -2.4, -.9]) { s.tube([[q, .3, 17.2], [q, 1.75, 17.2]], .014, CHROME, 5); s.tube([[q, 1.75, 17.2], [q, 1.82, 17.08]], .035, DARK, 7, true); s.tube([[q, .3, 17.2], [q, .33, 17.2]], .16, CHROME, 10, true); }
    s.tube([[-2.4, .75, 18.1], [-2.4, .75, 18.7]], .42, plain([.4, .03, .05], { wet: .6 }), 18, true); s.tube([[-2.4, .75, 18.08], [-2.4, .75, 18.1]], .38, plain([.6, .56, .46]), 18, true); for (const [q, y, r] of [[-3.05, 1.2, .2], [-1.75, 1.2, .2]] as const) { s.tube([[q, .3, 18.2], [q, y, 18.2]], .014, CHROME, 4); s.tube([[q, y, 18.2], [q, y + .02, 18.2]], r, BRASS, 14, true); }
    // two arches of tube over the floor; whoever dances does it under them
    for (const [z1, n] of [[8, 0], [15.2, 3]] as const) { for (const [k, r] of [0, .16].entries()) s.tube(Array.from({ length: 21 }, (_, i): V3 => { const a = Math.PI * i / 20; return [-.05 - Math.cos(a) * (4.6 - r), Math.sin(a) ** .6 * (4.4 - r) + .02, z1]; }), .028, plain(TUBES[(n + k * 4) % 6]!, { glow: .9 }), 6); s.lamp({ at: [0, 4.1, z1], colour: TUBES[n]!, power: 24, reach: 9, kind: 'sign' }); }
    ball(s, [0, 4.0, 11.4], .42, CHROME, 14); s.tube([[0, 4.4, 11.4], [0, 9, 11.4]], .01, DARK, 4);
  });
}
/** the cutters' loft: long tables in the open, and whole bolts hung out over its edge to dry */
export const TABLES: readonly (readonly [x0: number, x1: number, z0: number, z1: number])[] = [[-1.9, 1.7, 8.6, 9.7]], CLOTHS: readonly (readonly [x: number, drop: number, dye: number])[] = [[-1.9, 9.5, 0], [-.6, 7, 1], [.7, 10.5, 2], [2, 8, 3]];
function loft(s: Shape, cloth: Shape): void {
  s.at(on(LOFT, 0, 0, 0), turnOf(LOFT), () => {
    for (const [x0, x1, z0, z1] of TABLES) { s.box([x0, .8, z0], [x1, .86, z1], WOOD, { bevel: .015 }); for (const x of [x0 + .1, x1 - .1]) for (const z of [z0 + .1, z1 - .1]) s.box([x - .04, 0, z - .04], [x + .04, .8, z + .04], OLD); s.box([x0 + .3, .865, z0 + .08], [x1 - .9, .88, z1 - .06], plain(DYES[3]!)); s.tube([[x1 - .5, .95, z0 + .1], [x1 - .5, .95, z1 - .1]], .09, plain(DYES[3]!), 9, true); }
    for (const x of [-2.6, 2.75]) s.tube([[x, 0, 13.35], [x, 3.4, 13.35], [x, 3.55, 13.9]], .05, IRON, 6); s.tube([[-2.8, 3.55, 13.9], [2.95, 3.55, 13.9]], .04, WOOD, 7, true); for (const [x, drop, n] of CLOTHS) hung(cloth, [x - .52, x + .52], 3.56, 3.56 + drop, 13.9, plain(DYES[n]!, { glow: .012 }), { folds: 3, deep: .09, seed: n * 5, fine: .5 });
    for (const x of [-4.6, 3]) s.at([x, 0, 7.5], 0, () => plant(s, { size: .7, seed: 5 + x })); s.lamp({ at: [-.5, 2.8, 10.4], colour: COATS.cloth.lamp, power: 26, reach: 9, kind: 'lamp' }); s.lamp({ at: [.4, .5, 14.6], colour: [1, .55, .3], power: 16, reach: 9, kind: 'lamp' });
  });
}
/** the benders' yard: finished signs leant and hung to burn in, crates, and one great one over it all */
export const RACKS: readonly (readonly [x0: number, x1: number, z0: number, z1: number, high: number])[] = [[-5.7, -5, 8.2, 11.4, 2.2], [1.7, 3.1, 7.3, 8.3, .9]];
function yard(s: Shape): void {
  s.at(on(YARD, 0, 0, 0), turnOf(YARD), () => {
    for (const z of [8.3, 11.3]) s.box([-5.6, 0, z - .05], [-5.5, 2.3, z + .05], IRON); s.box([-5.62, 2.2, 8.2], [-5.48, 2.3, 11.4], IRON); s.at([-5.45, .12, 9.05], 90, () => neonSign(s, '酒', { size: 1.1, colour: TUBES[2]!, edge: TUBES[0]!, power: 16 })); s.at([-5.45, .12, 10.55], 90, () => neonSign(s, '冰', { size: 1.1, colour: TUBES[3]!, edge: TUBES[4]!, power: 16 }));
    s.box([1.7, 0, 7.3], [3.1, .55, 8.3], WOOD, { bevel: .02 }); for (let i = 0; i < 9; i++) s.tube([[1.85 + i * .13, .5, 7.55], [1.9 + i * .13, 1.35 + (i % 3) * .14, 7.4]], .013, i % 3 ? GLASS : plain(TUBES[i % 6]!, { glow: .9 }), 5);
    // the great one stands on two masts over the far edge, and looks both ways across the hollow
    for (const x of [-2.6, 3.6]) s.tube([[x, -.3, 14.75], [x, 6.4, 14.75]], .07, IRON, 7); s.at([.5, 3.3, 14.75], 0, () => neonSign(s, '九龍城', { size: 1.75, colour: TUBES[0]!, edge: TUBES[1]!, both: true, power: 34, glow: .85 }));
    s.at([.4, 0, 9.5], 0, () => { for (const x of [-1, 1]) for (const z of [-.35, .35]) s.box([x - .03, 0, z - .03], [x + .03, .78, z + .03], IRON); s.box([-1.1, .78, -.45], [1.1, .84, .45], STEEL, { bevel: .012 }); for (let k = 0; k < 9; k++) turned(s, [-.3 + k * .075, .84, 0], [[.022, 0], [.026, .06], [.003, .2 + (k % 3) * .04]], plain(k % 2 ? [.2, .5, 1] : [1, .6, .2], { glow: 1 }), 5); s.lamp({ at: [0, 1.4, 0], colour: [.7, .75, 1], power: 12, reach: 5, kind: 'lamp' }); });
  });
}
const BURNER = [-.7, 1.5, 9.05, 9.95] as const;
export function shaft(shapes: Readonly<Record<Trade, Shape>>, cloth: Shape, phone: boolean): void {
  for (const d of DECKS) deck(shapes[d.trade], d); for (const f of FLIGHTS) flight(shapes[f.trade], f); loft(shapes.cloth, cloth); dance(shapes.wire); yard(shapes.glass);
  // each floor hangs from the street over it: a stay from every corner, and two strings of bulbs
  for (const [k, id] of ['loft', 'dance', 'yard'].entries()) { const d = DECKS.find((q) => q.id === id)!, s = shapes[d.trade]; for (const [i, [x, z, b]] of ([[d.x0, 7.1, d.bay + 20], [d.x1, 7.1, d.bay + 27], [d.x0, d.z1, d.bay + 15], [d.x1, d.z1, d.bay + 32]] as const).entries()) { stay(s, on(d.bay, x, .9, z), on(b > -89 ? b - 24 + 24 : b, 0, -.4, 4.4), 0, i); if (i < 2 && !phone) stay(s, on(d.bay, x, 3.4, z), on(d.bay + (i ? 9 : 14), -1, 2.6, 4.4), 11, i + k); } }
}
const quarterTurn = (yaw: number, pitch = 0): NonNullable<Solid['rot']> => { const a = yaw / 2, b = pitch / 2; return { x: Math.cos(a) * Math.sin(b), y: Math.sin(a) * Math.cos(b), z: -Math.sin(a) * Math.sin(b), w: Math.cos(a) * Math.cos(b) }; };
/** a solid box in a bay's own metres */
export function block(bay: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid { const [x, y, z] = on(bay, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return { x, y, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: quarterTurn(turnOf(bay) * RAD), tone }; }
/** what bears him in the hollow, and what stands in his way there */
export function shaftSolids(): Solid[] {
  const out: Solid[] = [];
  for (const d of DECKS) { out.push(block(d.bay, d.x0, d.x1, d.y - .3, d.y, d.z0, d.z1, 'floor')); for (const [ax, az, bx, bz] of d.rails) out.push(block(d.bay, Math.min(ax, bx) - .04, Math.max(ax, bx) + .04, d.y - .1, d.y + RAIL + .05, Math.min(az, bz) - .04, Math.max(az, bz) + .04)); }
  for (const f of FLIGHTS) {
    const { from: a, to: b, wide } = f, flat = len(a, b), rise = b[1] - a[1], long = Math.hypot(flat, rise), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pitch = -Math.atan2(rise, flat), half = .2, m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], c = Math.cos(yaw), n = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    out.push({ x: m[0] - n * sp * half, y: m[1] - cp * half, z: m[2] - c * sp * half, hx: wide / 2 + .05, hy: half, hz: long / 2 + .06, rot: quarterTurn(yaw, pitch), tone: 'floor' });
    for (const e of [-1, 1]) { const o = e * (wide / 2 + .06), up = .5; out.push({ x: m[0] + c * o + n * sp * up, y: m[1] + cp * up, z: m[2] - n * o + c * sp * up, hx: .04, hy: .62, hz: long / 2 - .05, rot: quarterTurn(yaw, pitch), tone: 'wall' }); }
  }
  const b = BAR; out.push(block(DANCE, b.x0, b.x1, 0, 1.08, b.z1 - .05, b.z1 + .5), block(DANCE, b.x0, b.x1, 0, 2, b.z0 - .1, b.z0 + .15), block(DANCE, b.x0 - .3, b.x1 + .15, b.roof - .1, b.roof, b.z0 - .15, b.out + .35, 'floor'), block(DANCE, -5, .1, 0, .3, 16.6, 19.3, 'floor'), block(DANCE, -2.85, -1.95, .3, 1.2, 17.9, 18.8)); for (const [x0, x1, z0, z1, high] of STACKS) out.push(block(DANCE, x0, x1, 0, high, z0, z1));
  for (const [x0, x1, z0, z1] of TABLES) out.push(block(LOFT, x0, x1, 0, .88, z0, z1)); for (const [x0, x1, z0, z1, high] of RACKS) out.push(block(YARD, x0, x1, 0, high, z0, z1)); out.push(block(YARD, BURNER[0], BURNER[1], 0, .85, BURNER[2], BURNER[3])); return out;
}

