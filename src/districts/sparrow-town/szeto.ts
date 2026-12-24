// Szeto's gantry: a deck of steel plates out over the drop, 6 m under the street and right under her own forge, with a tarpaulin all round it and tin over
// it, so that no light gets in but what she throws. One comes in by a flap at the north end, from a stair down from the street (way-down.ts). Three pieces of the deck are gone; a net hangs under them. In the street's own metres (where.ts): x south
// along it, y over its floor, z out to the drop. Her fight, and the fire, are in src/foes/bosses/szeto.ts and src/zone/open/szeto.ts.
import type { Solid } from '../../core/place';
import type { Lamp, Paint, Shape, V3 } from '../../look/parts/shape';
import { glowsOf, GLOWS } from '../../foes/bosses/szeto-view';
import { dyed } from '../../look/things/make';
import type { Hands } from '../../zone/city/district';
import { DARK, FIRE, IRON, RED, ROPE, beam, post, rod } from './steel';
import { FLAP, across, solid } from './way-down';
import { FLOOR, OUT, spot } from './where';

/** the deck: along the street, out from it, how high; the net under it; the tin over it; and the steel she climbs in */
export const DECK = { from: 8, to: 33, near: 7, far: 11.6, y: -6, net: -9, tin: -0.8, beams: -2.1 } as const;
/** what is taken away: from and to along it, and across. Beside each there is room to go round */
export const GAPS = [{ x: [12.4, 14.2], z: [DECK.near, 10.2] }, { x: [18, 19.8], z: [8.4, DECK.far] }, { x: [23.2, 24.8], z: [DECK.near, 10] }] as const;
/** the beams across, 4 m apart, and where on each she stands */
const ACROSS = [11, 15, 19, 23, 27, 31] as const, STANDS: readonly V3[] = ACROSS.map((x, i) => [x, DECK.beams, i % 2 ? 10.4 : 8.2]);
const RAD = Math.PI / 180, at = ([x, y, z]: V3): { x: number; y: number; z: number } => { const [X, Y, Z] = spot(x, z, y); return { x: X, y: Y, z: Z }; };
/** for the card: her mark beside the forge, looking up the deck, and where one comes in. And what her part of the zone needs, in the city's metres */
export const SZETO = { mark: { at: at([30, DECK.y + 0.05, 9.3]), facing: (OUT - 90) * RAD }, in: { at: at([9.4, DECK.y + 0.05, 9.3]), facing: (OUT + 90) * RAD } };
export const PLACE = { forge: at([31.7, DECK.y, 9.3]), beams: STANDS.map(at), deck: FLOOR + DECK.y };

/** two planks over each gap, in the city's metres: the woman who catches the cones lays them (src/zone/open/szeto.ts). `yaw`: the way they go */
export const PLANKS = { half: [1.25, 0.03, 0.3] as V3, yaw: OUT * RAD, at: GAPS.flatMap(({ x, z }) => [0.3, 0.7].map((k) => at([(x[0] + x[1]) / 2, DECK.y + 0.03, z[0] + (z[1] - z[0]) * k]))) };

/** the deck in pieces, round the gaps */
const PIECES: readonly (readonly [x0: number, x1: number, z0: number, z1: number])[] = (() => {
  const out: [number, number, number, number][] = []; let x: number = DECK.from;
  for (const g of GAPS) { out.push([x, g.x[0], DECK.near, DECK.far]); if (g.z[0] > DECK.near) out.push([g.x[0], g.x[1], DECK.near, g.z[0]]); if (g.z[1] < DECK.far) out.push([g.x[0], g.x[1], g.z[1], DECK.far]); x = g.x[1]; }
  out.push([x, DECK.to, DECK.near, DECK.far]); return out;
})();
const PLATE: Paint = { ...IRON, tint: [0.44, 0.42, 0.42] }, TARP: Paint = dyed([0.03, 0.05, 0.045], { grime: 0.8, wet: 0.2 }), TIN: Paint = { ...DARK, tint: [0.3, 0.29, 0.29] }, EDGE: Paint = { scan: 'plain', tint: [0.75, 0.5, 0.06], grime: 0.5 };
export function gantryOfSzeto(s: Shape): void {
  s.at(spot(0, 0), OUT, () => {
    const { from, to, near, far, y, net, tin } = DECK, mid = (near + far) / 2;
    // plates, 1.2 m at most, each with a hand's breadth of its own height; a yellow lip where one is gone
    for (const [x0, x1, z0, z1] of PIECES) { const n = Math.max(1, Math.round((x1 - x0) / 1.2)), m = Math.max(1, Math.round((z1 - z0) / 1.55)); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = x0 + ((x1 - x0) * i) / n, b = z0 + ((z1 - z0) * k) / m, up = ((i * 7 + k * 3) % 4) * 0.002; s.box([a + 0.008, y - 0.03, b + 0.008], [a + (x1 - x0) / n - 0.008, y + up, b + (z1 - z0) / m - 0.008], PLATE, { bevel: 0.006 }); } }
    for (const { x, z } of GAPS) for (const q of x) s.box([q - 0.05, y + 0.006, z[0]], [q + 0.05, y + 0.014, z[1]], EDGE);
    for (const z of [near + 0.1, mid, far - 0.1]) beam(s, [from, y - 0.03, z], [to, y - 0.03, z], 0.36, 0.2, RED, 0.6); for (let x = from + 0.4; x < to; x += 2.45) beam(s, [x, y - 0.4, near], [x, y - 0.4, far], 0.2, 0.12, IRON);
    // posts, the rail one clips on to, and the steel over it
    ACROSS.forEach((x, i) => { for (const z of [near - 0.15, far + 0.15]) post(s, x, z, y - 0.4, tin, 0.26); beam(s, [x, DECK.beams, near - 0.15], [x, DECK.beams, far + 0.15], 0.4, 0.3, RED, 0.45); if (i) for (const z of [near - 0.15, far + 0.15]) s.tube([[x - 4, DECK.beams + 0.1, z], [x, tin - 0.1, z]], 0.022, RED, 5); });
    for (const z of [near + 1.2, far - 1.2]) beam(s, [ACROSS[0], DECK.beams - 0.4, z], [ACROSS[5], DECK.beams - 0.4, z], 0.24, 0.16, IRON);
    for (const [a, b, z] of [[from, FLAP.from, near + 0.03], [FLAP.to, to, near + 0.03], [from, to, far - 0.03]] as const) for (const h of [0.55, 1.05]) s.tube([[a, y + h, z], [b, y + h, z]], 0.024, IRON, 7); for (const x of [FLAP.from, FLAP.to]) rod(s, x, near + 0.03, y, y + 1.05, 0.022, IRON); for (const x of [from + 0.03, to - 0.03]) for (const h of [0.55, 1.05]) s.tube([[x, y + h, near], [x, y + h, far]], 0.024, IRON, 7);
    for (let x = from; x <= to + 0.1; x += 2.5) for (const z of [near + 0.03, far - 0.03]) rod(s, x, z, y, y + 1.05, 0.022, IRON);
    // tin over it and tarpaulin round it, in lengths that overlap and hang in folds
    for (let x = from - 1; x < to + 0.8; x += 1.7) s.box([x, tin + ((x * 10) % 3) * 0.006, near - 0.9], [x + 1.78, tin + 0.03 + ((x * 10) % 3) * 0.006, far + 0.9], TIN);
    const hangs = (a: readonly [number, number], b: readonly [number, number], seed: number, foot = y - 0.9): void => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(long / 0.22), dx = (b[0] - a[0]) / n, dz = (b[1] - a[1]) / n, nx = -dz / (long / n), nz = dx / (long / n), out = (i: number): number => Math.sin(i * 1.9 + seed) * 0.05 + Math.sin(i * 0.37) * 0.08; for (let i = 0; i < n; i++) { const p = [a[0] + dx * i + nx * out(i), a[1] + dz * i + nz * out(i)] as const, q = [a[0] + dx * (i + 1) + nx * out(i + 1), a[1] + dz * (i + 1) + nz * out(i + 1)] as const, low = foot - 0.06 * Math.sin(i * 0.8 + seed); s.quad([p[0], low, p[1]], [q[0], low, q[1]], [q[0], tin, q[1]], [p[0], tin, p[1]], TARP); s.quad([q[0], low, q[1]], [p[0], low, p[1]], [p[0], tin, p[1]], [q[0], tin, q[1]], TARP); } };
    const [a, b, c, d] = [from - 0.6, to + 0.6, near - 0.5, far + 0.5]; hangs([a, c], [FLAP.from - 0.08, c], 1); hangs([FLAP.from - 0.08, c], [FLAP.from - 0.2, c - 0.42], 5, y + 0.12); hangs([FLAP.from - 0.08, c], [FLAP.to + 0.08, c], 1, y + FLAP.high); hangs([FLAP.to + 0.08, c], [b, c], 1); hangs([b, c], [b, d], 2); hangs([b, d], [a, d], 3); hangs([a, d], [a, c], 4);
    // the net, slack between its two ropes
    const low = (x: number, z: number): number => net - 0.35 * Math.sin((Math.PI * (z - near + 0.6)) / (far - near + 1.2)) - 0.1 * Math.sin(x * 0.7); for (const z of [near - 0.6, far + 0.6]) s.tube([[from, net, z], [to, net, z]], 0.02, ROPE, 5);
    for (const g of GAPS) { for (let x = g.x[0] - 1.4; x <= g.x[1] + 1.4; x += 0.28) s.tube(Array.from({ length: 7 }, (_, i): V3 => { const z = near - 0.6 + ((far - near + 1.2) * i) / 6; return [x, low(x, z), z]; }), 0.007, ROPE, 3); for (let z = near - 0.6; z <= far + 0.61; z += 0.29) s.tube(Array.from({ length: 5 }, (_, i): V3 => { const x = g.x[0] - 1.4 + ((g.x[1] - g.x[0] + 2.8) * i) / 4; return [x, low(x, z), z]; }), 0.007, ROPE, 3); }
  });
}
/** what he stands on and what holds him: the plates, the rails with an unseen edge over them, the net */
export function solidsOfSzeto(): Solid[] {
  const { from, to, near, far, y, net, tin } = DECK, sides = [[from - 0.1, FLAP.from, near - 0.08, near], [FLAP.to, to + 0.1, near - 0.08, near], [from - 0.1, to + 0.1, far, far + 0.08], [from - 0.08, from, near, far], [to, to + 0.08, near, far]] as const;
  /** the unseen edges: over the rail, open at the flap; and in the net, all round */
  const edges = [solid(from - 0.1, FLAP.from, y + 1.1, tin, near - 0.08, near, { edge: -1 }), solid(FLAP.to, to + 0.1, y + 1.1, tin, near - 0.08, near, { edge: -1 }), solid(from - 0.1, to + 0.1, net - 0.2, y - 0.3, near - 0.08, near, { edge: -1 }), ...([[y + 1.1, tin], [net - 0.2, y]] as const).flatMap(([lo, hi]) => [solid(from - 0.1, to + 0.1, lo, hi, far, far + 0.08, { edge: 1 }), across(from - 0.04, lo, hi, near, far, -1), across(to + 0.04, lo, hi, near, far, 1)])];
  return [...PIECES.map(([a, b, c, d]) => solid(a, b, y - 0.3, y, c, d, { tone: 'floor', floor: 'metal' })), ...sides.map(([a, b, c, d]) => solid(a, b, y, y + 1.1, c, d)), ...edges, solid(from, to, net - 0.4, net - 0.2, near, far, { tone: 'floor' })];
}
/** what keeps the day out: the tin and the tarpaulin (boxes as `Looks.solids` takes them) */
export const shadeOfSzeto = (): Solid[] => { const { from, to, near, far, y, tin } = DECK; return [solid(from - 1, to + 1, tin, tin + 0.1, near - 0.9, far + 0.9), solid(from - 0.6, FLAP.from, y - 0.9, tin, near - 0.6, near - 0.5), solid(FLAP.from, FLAP.to, y + FLAP.high, tin, near - 0.6, near - 0.5), solid(FLAP.to, to + 0.6, y - 0.9, tin, near - 0.6, near - 0.5), solid(from - 0.6, to + 0.6, y - 0.9, tin, far + 0.5, far + 0.6), solid(from - 0.7, from - 0.6, y - 0.9, tin, near - 0.6, far + 0.6), solid(to + 0.6, to + 0.7, y - 0.9, tin, near - 0.6, far + 0.6), solid(from - 0.6, to + 0.6, y - 0.4, y - 0.3, near - 0.6, far + 0.6)]; };
/** Her fire and four rivets, for the district's list of lamps; and what is said of them once a picture (Looks.carries): `first` is the place of the first in that list */
export const lampsOfSzeto = (): Lamp[] => Array.from({ length: GLOWS }, (_, i): Lamp => ({ at: [PLACE.forge.x, PLACE.forge.y + 1.1, PLACE.forge.z], colour: FIRE, power: i ? 26 : 60, reach: i ? 8 : 9, kind: 'lamp' }));
export function carriesOfSzeto(h: Hands, scene: object, first: number): void { glowsOf(scene).forEach(({ at: p, much }, i) => { if (much > 0) h.carry(first + i, p.x, p.y, p.z); h.level(first + i, much); }); }
