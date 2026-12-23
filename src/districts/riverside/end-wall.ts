// The end of the arcade's row, by the quay's stop: a gable without a window, 12 m over a yard. Under the roof's edge hangs a balcony in a cage, as they hang
// everywhere, and from it a ledge runs along the wall. Up there the wall was bricked anew once, by somebody who hadn't done it before.
// On the roof every aerial has its wire, and every wire goes down to a window. One goes over the end of the house, where there is none (side story The Wall).
//
//   u   along the gable, from the wall's middle towards the river        v   out from it, over the yard        both in metres, y in the city's height
import { turned } from '../../look/things/make';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import type { Hook } from '../../zone/hooks';

const RAD = Math.PI / 180;
/** the wall's middle, and how far it is turned (degrees; measured in city 878defec: d.cofq1.3) */
const MID = { x: -79.78, z: -73.03 } as const; export const TURN = -8.3;
const E = { x: Math.cos(TURN * RAD), z: -Math.sin(TURN * RAD) }, N = { x: Math.sin(TURN * RAD), z: Math.cos(TURN * RAD) };
export const gable = (u: number, v: number, y: number): Vec => ({ x: MID.x + E.x * u + N.x * v, y, z: MID.z + E.z * u + N.z * v });
/** the way he faces who looks at the wall, and along it to the river */
export const INTO = Math.atan2(-N.x, -N.z), ALONG = Math.atan2(E.x, E.z);
/** the roof, the top of the bare wall, the ledge, and where the wire goes in; the wall's face, and that of the homes, which lies further back */
export const ROOF = 77, LEDGE = 73.8, FACE = 0.475, BACK = -0.49, GAP = { u: 0.06, y: 75.02 } as const;
/** the balcony, and the ledge along the wall */
const CAGE = { u0: 3.02, u1: 6.55, out: 1.55, top: 76.35 } as const, SHELF = { u0: -3, u1: 3.02, out: 1.45 } as const, /* the tin on the cage */ TOP = { u0: 5.2, u1: 6.47, v0: -0.03, v1: 1.5 } as const;

/** the roofs of the row from the gable on: middle and turn. `a` to the river, `b` to the south */
const ROOFS = [[-77.24, -76.01, -8.3], [-76.44, -82.36, -6.04], [-75.88, -88.71, -4.02], [-75.5, -95.05, -2.86]] as const;
export const roof = (n: number, a: number, b: number, y = ROOF): Vec => { const [x, z, t] = ROOFS[n]!, c = Math.cos(t * RAD), s = Math.sin(t * RAD); return { x: x + c * a + s * b, y, z: z - s * a + c * b }; };
/** the edge over the river */ const FRONT = 6.04;
/** the aerials, each with the way of its wire to where it leaves the roof. The first is the one that goes to no window */
const DRAIN = { u: 3.4, v: 0.12 } as const;
export const AERIALS: readonly { at: Vec; high: number; over: Vec }[] = [
  { at: roof(0, -1.6, 0.4), high: 3.7, over: gable(DRAIN.u, DRAIN.v - 0.05, ROOF) },
  { at: roof(0, 1.4, -1.9), high: 4.3, over: roof(0, FRONT, 0.6) },
  { at: roof(1, -0.6, 1.7), high: 3.5, over: roof(1, FRONT, 1.9) },
  { at: roof(1, 1.9, -1.4), high: 4.6, over: roof(1, FRONT, -1.9) },
  { at: roof(2, -0.4, 0.9), high: 4, over: roof(2, FRONT, -0.2) },
];

const IRON: Paint = { scan: 'metal-flaking', tint: [0.52, 0.4, 0.32], grime: 0.85, wet: 0.35 }, CAGED: Paint = { scan: 'metal-green', tint: [0.8, 0.92, 0.82], grime: 0.8, wet: 0.3 }, SLAB: Paint = { scan: 'concrete-stained', tint: [0.8, 0.77, 0.72], grime: 0.8, wet: 0.4 }, TIN: Paint = { scan: 'roof-tin', tint: [0.75, 0.66, 0.58], grime: 0.8, wet: 0.3 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.2, 0.86, 0.6], grime: 0.6 };
const plain = (r: number, g: number, b: number, more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint: [r, g, b], wet: 0.2, grime: 0.5, ...more });
/** cloth wound round it, that was white once: so it can be followed over a dark roof */
const WIRE = plain(0.34, 0.29, 0.2), CLAY = plain(0.5, 0.48, 0.42, { wet: 0.8 }), MORTAR: Paint = { scan: 'plaster-mossy', tint: [0.72, 0.68, 0.6], grime: 0.6 };
const v3 = ({ x, y, z }: Vec): V3 => [x, y, z];

/** a line that hangs a little between its two ends */
const sags = (a: Vec, b: Vec, by: number, n = 8): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n; return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - by * 4 * t * (1 - t), a.z + (b.z - a.z) * t]; });
/** a mast with its rods, on three stays; no two alike */
function aerial(s: Shape, i: number): void {
  const { at, high, over } = AERIALS[i]!, t = Math.atan2(over.x - at.x, over.z - at.z) / RAD + 90, lean = (hash2(i, 3) - 0.5) * 0.16;
  s.at(v3(at), t, () => {
    s.box([-0.2, 0, -0.2], [0.2, 0.16, 0.2], SLAB, { bevel: 0.02 }); s.tube([[0, 0.1, 0], [lean * 0.4, high * 0.5, 0], [lean, high, 0]], 0.024, IRON, 7);
    // (the rods all lie one way, the longest at the back)
    const boom = high - 0.18; s.tube([[lean - 0.75, boom, 0], [lean + 0.7, boom, 0]], 0.014, IRON, 6); for (let k = 0; k < 6; k++) { const x = lean - 0.7 + k * 0.27, w = 0.62 - k * 0.065; s.tube([[x, boom + 0.015, -w], [x, boom + 0.015, w]], 0.008, plain(0.4, 0.4, 0.42, { metal: 1, wet: 0.5 }), 5); }
    if (i % 2) { const y = high - 1.1; s.tube([[lean * 0.7 - 0.5, y, 0], [lean * 0.7 + 0.5, y, 0]], 0.012, IRON, 6); for (const x of [-0.45, 0, 0.45]) s.tube([[lean * 0.7 + x, y, -0.8], [lean * 0.7 + x, y, 0.8]], 0.008, IRON, 5); }
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + i, r = 1.15; s.tube([[lean * 0.6, high * 0.62, 0], [Math.cos(a) * r, 0.03, Math.sin(a) * r]], 0.004, IRON, 4); s.box([Math.cos(a) * r - 0.05, 0, Math.sin(a) * r - 0.05], [Math.cos(a) * r + 0.05, 0.07, Math.sin(a) * r + 0.05], SLAB); }
  });
}
/** down the mast, over the roof from one small post to the next, and over the edge */
function wires(s: Shape): void {
  for (const [i, { at, high, over }] of AERIALS.entries()) {
    aerial(s, i); const foot = { x: at.x + 0.05, y: ROOF + 1.05, z: at.z }, d = Math.hypot(over.x - at.x, over.z - at.z), n = Math.max(1, Math.round(d / 2.4)); let from: Vec = foot; s.tube([[at.x + 0.03, ROOF + high - 0.2, at.z], [at.x + 0.05, ROOF + high * 0.6, at.z + 0.02], v3(foot)], 0.011, WIRE, 5);
    for (let k = 1; k <= n; k++) { const t = k / n, off = k < n ? (hash2(i, k) - 0.5) * 0.7 : 0, x = at.x + (over.x - at.x) * t + off, z = at.z + (over.z - at.z) * t - off, y = ROOF + (k < n ? 0.42 : 0.2), to = { x, y, z }; s.tube(sags(from, to, 0.13), 0.011, WIRE, 5);
      s.tube([[x, ROOF, z], [x, y + 0.02, z]], 0.02, k < n ? WOOD : IRON, 6); s.tube([[x, y - 0.03, z], [x, y + 0.035, z]], 0.032, CLAY, 8, true); from = to; }
    // (over the river's edge and in at a window; the first goes down its drain)
    if (i) { const [e] = [{ x: over.x - at.x, z: over.z - at.z }], l = Math.hypot(e.x, e.z), ox = (e.x / l) * 0.2, oz = (e.z / l) * 0.2; s.tube([v3(from), [over.x + ox, ROOF + 0.05, over.z + oz], [over.x + ox, ROOF - 0.85, over.z + oz], [over.x + ox * 1.4, ROOF - 2.1, over.z + oz], [over.x - ox, ROOF - 2.35, over.z - oz]], 0.011, WIRE, 5); }
  }
}
/** the drain at the corner of the bare wall, from the roof to the yard, and the wire that goes down with it, along the wall and in between two bricks */
function drain(s: Shape): void {
  const { u, v } = DRAIN, x = u - 0.1, z = BACK + 0.12;
  s.box([u - 0.24, ROOF - 0.34, v - 0.12], [u + 0.1, ROOF + 0.02, v + 0.12], IRON, { bevel: 0.012 }); s.tube([[x, ROOF - 0.3, v], [x, ROOF - 0.6, v - 0.05], [x, ROOF - 0.9, z], [x, 64.3, z], [x + 0.04, 64.1, z + 0.16]], 0.062, IRON, 10); for (const y of [75.7, 74.1, 71.8, 69.4, 66.8]) { s.tube([[x, y - 0.05, z], [x, y + 0.05, z]], 0.08, IRON, 10, true); s.box([x - 0.1, y - 0.015, BACK - 0.02], [x + 0.1, y + 0.015, z], IRON); }
  const y = GAP.y + 0.06; s.tube([[u, ROOF + 0.2, v - 0.05], [u + 0.02, ROOF + 0.05, v + 0.13], [u, ROOF - 0.5, v + 0.1], [u - 0.02, ROOF - 0.95, z + 0.07], [u - 0.02, y + 0.12, z + 0.07], [u - 0.06, y + 0.02, z + 0.14], [3.14, y, FACE - 0.2], [3.13, y, FACE + 0.03], [3.02, y - 0.01, FACE + 0.035]], 0.012, WIRE, 6);
  // (held by a nail every half metre, and it hangs between them)
  const nails = [3.02, 2.45, 1.86, 1.3, 0.72, GAP.u + 0.04]; for (let i = 1; i < nails.length; i++) { const a = nails[i - 1]!, b = nails[i]!; s.tube([[a, y - 0.01, FACE + 0.035], [(a + b) / 2, y - 0.05 - 0.02 * hash2(i, 5), FACE + 0.045], [b, y - 0.01, FACE + 0.035]], 0.012, WIRE, 6); s.tube([[a, y, FACE], [a, y, FACE + 0.055]], 0.009, IRON, 5, true); }
  s.tube([[GAP.u + 0.04, y - 0.01, FACE + 0.035], [GAP.u + 0.01, GAP.y, FACE + 0.045], [GAP.u, GAP.y, FACE - 0.06]], 0.012, WIRE, 6);
}
/** Bricks from the ledge up to the wall's top, laid by somebody who learned it on the way: they start level and end 4 cm lower. Where the wire goes in, half a brick is missing, and there is light behind it */
function bricks(s: Shape): void {
  const LONG = 0.235, TALL = 0.075, JOINT = 0.014, U = 1.75, y0 = LEDGE + 0.02, rows = Math.floor((76.12 - y0) / (TALL + JOINT)), edge = (r: number, side: number): number => U + 0.16 * Math.sin(r * 1.3 + side * 2) + 0.12 * hash2(r, side + 9);
  s.box([-U - 0.12, y0, FACE - 0.01], [U + 0.12, 76.14, FACE + 0.006], MORTAR);
  for (let r = 0; r < rows; r++) for (let k = -9; k <= 9; k++) {
    const u = k * (LONG + JOINT) + (r % 2 ? 0.125 : 0) + (hash2(k, r) - 0.5) * 0.012, lo = Math.max(-edge(r, 0), u - LONG / 2), hi = Math.min(edge(r, 1), u + LONG / 2); if (hi - lo < 0.05) continue; const y = y0 + r * (TALL + JOINT) - (u + U) * 0.011 * (r / rows) + 0.012; if (Math.abs(u - GAP.u) < LONG * 0.55 && Math.abs(y + TALL / 2 - GAP.y) < 0.045) continue;
    const c = 0.72 + 0.5 * hash2(k * 3, r * 7), out = 0.02 + 0.014 * hash2(r, k); s.box([lo, y, FACE], [hi, y + TALL, FACE + out], { scan: 'concrete-plain', tint: [1.55 * c, 0.62 * c, 0.4 * c], grime: 0.55, wet: 0.15 }, { bevel: 0.006, skip: 'z-' });
  }
  s.box([GAP.u - 0.13, GAP.y - 0.045, FACE + 0.004], [GAP.u + 0.13, GAP.y + 0.045, FACE + 0.008], plain(0.02, 0.014, 0.01)); s.box([GAP.u - 0.1, GAP.y - 0.026, FACE + 0.008], [GAP.u + 0.09, GAP.y - 0.012, FACE + 0.01], plain(1, 0.5, 0.16, { glow: 0.5 }));
}
/** an iron cage on a slab, with what a household puts out there; and the ledge on its struts, with a pipe along it that was a rail once */
function balcony(s: Shape): void {
  const { u0, u1, out, top } = CAGE, y = LEDGE; s.box([u0, y - 0.16, BACK - 0.02], [u1, y, out], SLAB, { bevel: 0.015 }); s.box([SHELF.u0, y - 0.13, FACE - 0.02], [SHELF.u1 + 0.02, y, SHELF.out], SLAB, { bevel: 0.02 });
  for (const u of [-2.6, -1.3, 0, 1.3, 2.6]) { s.tube([[u, y - 0.12, SHELF.out - 0.12], [u, y - 0.95, FACE]], 0.028, IRON, 6); s.tube([[u, y - 0.15, FACE], [u, y - 0.15, SHELF.out - 0.06]], 0.024, IRON, 6); } for (const u of [u0 + 0.3, u1 - 0.3]) s.tube([[u, y - 0.15, out - 0.15], [u, y - 1.35, BACK]], 0.034, IRON, 6);
  // the cage: two rows of bars, bellied a little below, and open above, where the roof is
  const bar = (u: number, v: number, du: number, dv: number): void => s.tube([[u, y, v], [u + du * 0.09, y + 0.5, v + dv * 0.09], [u, y + 1.15, v], [u, top, v]], 0.0095, CAGED, 5); for (let u = u0 + 0.06; u <= u1 + 0.01; u += 0.135) bar(u, out - 0.02, 0, 1); for (let v = 0.84; v < out - 0.1; v += 0.135) bar(u1, v, 1, 0); for (let v = SHELF.out + 0.02; v < out; v += 0.05) bar(u0, v, 0, 0);
  for (const h of [0.03, 1.15, 1.9, top - y]) { s.tube([[u0, y + h, out - 0.02], [u1, y + h, out - 0.02], [u1, y + h, 0.74]], 0.015, CAGED, 6); } for (const u of [u0, u1]) s.tube([[u, y, out - 0.02], [u, top, out - 0.02]], 0.022, CAGED, 7);
  for (const v of [0.2, 0.95]) s.tube([[u0 + 1.7, top, v], [u1, top, v]], 0.015, CAGED, 6); s.tube([[u0 + 1.7, top, out], [u0 + 1.7, top, 0]], 0.015, CAGED, 6); s.box([TOP.u0, top + 0.03, TOP.v0], [TOP.u1, top + 0.05, TOP.v1], TIN);
  // what is kept in it: pots with what is left of an onion bed, a basin, a broom, a stool, a shirt that was forgotten
  for (const [u, v, r, h] of [[6.2, 1.2, 0.15, 0.24], [5.85, 1.27, 0.11, 0.18], [6.25, 0.86, 0.12, 0.2]] as const) { s.tube([[u, y, v], [u, y + h, v]], r, plain(0.3, 0.12, 0.06), 11, true); for (let k = 0; k < 9; k++) { const a = k * 2.4, l = 0.16 + 0.2 * hash2(k, u * 10); s.tube([[u + Math.cos(a) * r * 0.5, y + h, v + Math.sin(a) * r * 0.5], [u + Math.cos(a) * r, y + h + l, v + Math.sin(a) * r], [u + Math.cos(a) * (r + 0.1), y + h + l * 1.2, v + Math.sin(a) * (r + 0.1)]], 0.006, plain(0.07, 0.19, 0.05), 4); } }
  s.at([5.4, y, -0.18], 14, () => { s.tube([[0, 0, 0], [0, 0.17, 0]], 0.25, plain(0.12, 0.26, 0.34, { wet: 0.7 }), 16, true); s.tube([[0, 0.15, 0], [0, 0.18, 0]], 0.27, plain(0.5, 0.5, 0.46, { wet: 0.7 }), 16, true); }); s.tube([[6.42, y + 0.02, -0.1], [6.5, y + 1.45, -0.34]], 0.014, WOOD, 6); s.box([6.32, y, -0.22], [6.52, y + 0.16, 0], plain(0.4, 0.28, 0.1), { bevel: 0.02 });
  s.tube(sags({ x: 3.9, y: y + 2.05, z: BACK + 0.1 }, { x: 6.5, y: y + 2.1, z: 0.5 }, 0.09), 0.006, plain(0.3, 0.26, 0.18), 4);
  // the ledge's rail, on three posts, and the sheet of tin that shuts its far end
  s.tube([[SHELF.u1, y + 0.92, SHELF.out - 0.05], [0.4, y + 0.88, SHELF.out - 0.04], [SHELF.u0, y + 0.95, SHELF.out - 0.05]], 0.017, IRON, 7); s.tube([[SHELF.u1, y + 0.5, SHELF.out - 0.05], [SHELF.u0, y + 0.46, SHELF.out - 0.05]], 0.012, IRON, 6); for (const u of [SHELF.u1, 0.9, -1.1, SHELF.u0]) s.tube([[u, y - 0.05, SHELF.out - 0.05], [u, y + 0.94, SHELF.out - 0.05]], 0.02, IRON, 6);
  for (let k = 0; k < 4; k++) s.box([SHELF.u0 - 0.03 + (k % 2) * 0.012, y, FACE + k * 0.245], [SHELF.u0 - 0.012 + (k % 2) * 0.012, y + 1.75 + 0.12 * hash2(k, 2), FACE + (k + 1) * 0.245 + 0.02], TIN);
}
/** a bare bulb on an arm, between the cage and the bricks: its light goes along the wall, over every brick that sticks out */
const BULB = { u: 2.05, v: 0.98, y: LEDGE + 2.12 };
function bulb(s: Shape): void {
  s.tube([[BULB.u, BULB.y + 0.34, FACE], [BULB.u, BULB.y + 0.4, FACE + 0.3], [BULB.u, BULB.y + 0.32, BULB.v]], 0.012, IRON, 6); s.tube([[BULB.u, BULB.y + 0.32, BULB.v], [BULB.u, BULB.y + 0.07, BULB.v]], 0.005, plain(0.02, 0.02, 0.02), 4); s.tube([[BULB.u, BULB.y + 0.1, BULB.v], [BULB.u, BULB.y + 0.04, BULB.v]], 0.02, plain(0.03, 0.03, 0.03), 7, true);
  turned(s, [BULB.u, BULB.y - 0.055, BULB.v], [[0, 0], [0.018, 0.004], [0.031, 0.02], [0.034, 0.038], [0.028, 0.062], [0.016, 0.085], [0.015, 0.1]], plain(1, 0.66, 0.34, { glow: 5 }), 14);
}
/** all of it, in the city's metres */
export function endWall(s: Shape): void { wires(s); s.at([MID.x, 0, MID.z], TURN, () => { drain(s); bricks(s); balcony(s); bulb(s); }); s.lamp({ at: v3(gable(BULB.u, BULB.v, BULB.y - 0.12)), colour: [1, 0.62, 0.3], power: 11, reach: 6.5, kind: 'room' }); }

const Q = { x: 0, y: Math.sin((TURN * RAD) / 2), z: 0, w: Math.cos((TURN * RAD) / 2) };
const box = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, more: Partial<BoxCol> = {}): BoxCol => ({ ...gable((u0 + u1) / 2, (v0 + v1) / 2, (y0 + y1) / 2), hx: (u1 - u0) / 2, hy: (y1 - y0) / 2, hz: (v1 - v0) / 2, rot: Q, ...more });
/** the same across the balcony's two ends: `out` degrees from the way over the yard */
const end = (u: number, v0: number, v1: number, out: number): BoxCol => { const a = ((TURN + out) * RAD) / 2; return { ...gable(u, (v0 + v1) / 2, (LEDGE + ROOF + 4.8) / 2), hx: (v1 - v0) / 2, hy: (ROOF + 4.8 - LEDGE) / 2, hz: 0.06, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, edge: 1 }; };
/** The two slabs, the tin at the end, and what holds him in the cage and at the rail: him only, and no lens. The masts are thin enough to go round */
export const endSolids = (): BoxCol[] => [
  box(CAGE.u0, CAGE.u1, LEDGE - 0.16, LEDGE, BACK, CAGE.out), box(SHELF.u0, SHELF.u1, LEDGE - 0.13, LEDGE, FACE - 0.05, SHELF.out), box(SHELF.u0 - 0.06, SHELF.u0, LEDGE, LEDGE + 1.8, FACE, SHELF.out),
  // (higher than his two leaps from the roof: whoever ran off it came to rest on the top of a lower one, in the air, and went down into the yard)
  box(SHELF.u0, CAGE.u0, LEDGE, ROOF + 4.8, SHELF.out - 0.06, SHELF.out + 0.06, { edge: 1 }), box(CAGE.u0, CAGE.u1, LEDGE, ROOF + 4.8, CAGE.out - 0.08, CAGE.out + 0.04, { edge: 1 }),
  end(CAGE.u1 - 0.02, BACK, CAGE.out, 90), end(SHELF.u0 - 0.03, FACE, SHELF.out, -90),
  // the sheet of tin over half the cage: one comes down on it, and through the open half beside it
  box(TOP.u0, TOP.u1, CAGE.top + 0.03, CAGE.top + 0.05, TOP.v0, TOP.v1),
  /* the city's own water tank on the first roof: it is drawn there and had nothing in it */ { x: -73.3, y: ROOF + 0.75, z: -76.35, hx: 0.55, hy: 0.75, hz: 0.55 },
  ...AERIALS.map(({ at }): BoxCol => ({ x: at.x, y: ROOF + 0.08, z: at.z, hx: 0.2, hy: 0.08, hz: 0.2 })),
];
/** Up from the yard to the roof, beside the balcony: over the last pillar's head, which stands out from the edge */
export const UP: Hook = { id: 'end-of-the-row', at: [gable(7.35, 1.05, 0).x, ROOF + 1.35, gable(7.35, 1.05, 0).z], turn: 180 + TURN, floor: ROOF, in: 2.1 };
