// What stands on the plain city's roofs, for whoever flies over them or lands there: huts, water tanks, pavilions, awnings, gardens, signs, pipes, washing, parapets.
//
// Where each stands was found beforehand by a rule (roofs-bake.ts, tools/zone/roofs.mjs) and comes as a small list, roofs/<city>.json: a kind, a place, a turn, a number.
// Here each becomes boxes, and those go to the city's own pieces before it is cut into cells. So one list is what is drawn and what holds him, near and far alike, and none of it
// is a draw of its own: it lies in the cells' meshes. Where a district has a street, clears a place or covers it with its own look, there is none of it.
//
//   built.geo.solids.push(...roofSolids(rows, palette, EVERY));
//
// Cost: no draws; 12 triangles a box, about three boxes a thing. What is thinner than src/far/far.ts asks for is seen only near by, as everywhere in the city.
import type { Solid } from '../../core/place';
import { paintOf } from '../../page/pieces';
import type { Box, Card } from './district';
import { roofsFile } from './files';

/** kind, x, y, z (the roof under it), turn (degrees), a number of its own (0 to 999), and for what is as long as its roof its length (m) */
export type RoofRow = readonly [kind: number, x: number, y: number, z: number, turn: number, no: number, long?: number];

type V3 = readonly [number, number, number];
/** its middle over the roof, its half sizes, its surface (tools/join/togame.py: 0 concrete, 1 homes, 3 tin, 4 a board, 5 stone, 9 glass, 11 wood, 13 a lantern, 14 painted, 22 steel), its colour */
interface Part { at: V3; half: V3; as: number; tint: number; /** degrees, about the upright and then leaning along its own x */ turn?: number; lean?: number; /** its top is so much smaller, 0 to 1: a hipped roof */ hip?: number }
export const TIN = [0x9a4a38, 0x4f8a78, 0x49709a, 0xb08a48, 0x8a8f8c, 0x6f7f58], WALL = [0xd2a45c, 0x7fb59a, 0xc98274, 0x86a5c8, 0xd9cba4, 0xb0563f], CLOTH = [0xc23b28, 0x2f8a6d, 0x3a63ad, 0xe0b040, 0xd8d2c2], BARREL = [0x3f6fa8, 0x8d9698, 0xb8623e, 0x4a4f52], LEAF = [0x4f7a3a, 0x6a8f42, 0x3f6a44], TILE = [0x3f8a6a, 0xc49a3a, 0xa8402c];
const STEEL = 0x6a625a, STONE = 0xb4b0a6, WOOD = 0x7a5a3c, RED = 0xa8301f, GOLD = 0xe0a840;
export const of = <T>(all: readonly T[], n: number): T => all[Math.floor(n) % all.length]!;
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, as: number, tint: number, more: Partial<Part> = {}): Part => ({ at: [x, y, z], half: [hx, hy, hz], as, tint, ...more });
/** a round thing: three boxes laid through one another make six sides */
const round = (x: number, y: number, z: number, r: number, hy: number, as: number, tint: number): Part[] => [0, 60, 120].map((turn) => box(x, y, z, r, hy, r * .577, as, tint, { turn }));

/** a kind of thing: how much room it takes (half, m), how high it is, how often it is chosen, on roofs of what size at least (m2), and what it is made of */
export interface Kind { name: string; half: readonly [number, number]; high: number; often: number; least: number; /** it stands at an edge and looks out */ edge?: true; /** as long as there is room */ long?: true; parts(n: number, long: number): Part[] }
export const KINDS: readonly Kind[] = [
  { name: 'hut', half: [2.3, 1.9], high: 3.2, often: 16, least: 30, parts: (n) => [box(0, 1.25, 0, 2, 1.25, 1.5, 1, of(WALL, n)), box(0, 2.72, 0, 2.3, .07, 1.9, 3, of(TIN, n / 7), { lean: 4 }), box(-1.2, 3.02, .4, .35, .22, .3, 3, STEEL), box(0, 2.05, 1.85, 1.5, .03, .4, 14, of(CLOTH, n / 3))] },
  { name: 'two huts', half: [3.1, 2.4], high: 5.6, often: 7, least: 60, parts: (n) => [box(-.5, 1.3, 0, 2.4, 1.3, 2, 1, of(WALL, n)), box(-.5, 2.68, 0, 2.7, .08, 2.3, 0, STONE), box(-1, 3.95, -.3, 1.6, 1.2, 1.4, 1, of(WALL, n / 5)), box(-1, 5.22, -.3, 1.9, .07, 1.7, 3, of(TIN, n / 7), { lean: -5 }), box(2.4, 1, .6, .6, 1, 1, 3, of(TIN, n / 11)), box(1.4, 3.05, 1.2, .5, .3, .4, 11, WOOD)] },
  { name: 'tank', half: [1.15, 1.15], high: 3.3, often: 11, least: 12, parts: (n) => [box(0, .45, 0, .34, .45, .34, 0, STONE), box(0, .95, 0, 1, .06, 1, 22, STEEL), ...round(0, 1.9, 0, .95, .88, 3, of(BARREL, n)), box(0, 2.84, 0, .45, .07, .45, 22, STEEL)] },
  { name: 'tanks', half: [2.2, 1.1], high: 2.1, often: 5, least: 30, parts: (n) => [box(0, .2, 0, 2.1, .2, .9, 0, STONE), ...round(-1.05, 1.15, 0, .85, .75, 14, of(BARREL, n)), ...round(1.05, 1.15, 0, .85, .75, 14, of(BARREL, n / 4)), box(0, 1.98, 0, 1.9, .06, .08, 22, STEEL)] },
  { name: 'stair head', half: [1.5, 1.8], high: 2.8, often: 6, least: 40, parts: (n) => [box(0, 1.2, 0, 1.25, 1.2, 1.5, 0, of(WALL, n)), box(0, 2.5, .1, 1.45, .1, 1.75, 0, STONE, { lean: 5 }), box(0, 1.02, 1.53, .48, 1, .04, 3, of(TIN, n / 3))] },
  { name: 'awning', half: [2.1, 1.6], high: 2.7, often: 13, least: 18, parts: (n) => [...[-1.8, 1.8].flatMap((x) => [-1.3, 1.3].map((z) => box(x, 1.15, z, .05, 1.15, .05, 22, STEEL))), ...[-1.35, -.45, .45, 1.35].map((x, i) => box(x, 2.38, 0, .45, .015, 1.6, 14, i % 2 && n % 3 ? 0xe4ddca : of(CLOTH, n))), box(-.6, .38, 0, .7, .38, .45, 11, WOOD), box(1, .24, .3, .165, .24, .165, 14, RED)] },
  { name: 'garden', half: [2, 1.5], high: 1.2, often: 9, least: 20, parts: (n) => [-1.05, 0, 1.05].flatMap((z, i) => [box(0, .2, z, 1.8, .2, .36, 11, WOOD), box(-.7 + (n >> i) % 3 * .2, .5, z, 1, .1, .24, 14, of(LEAF, n + i)), box(1.1, .49, z, .55, .09, .22, 14, of(LEAF, n / 3 + i))]) },
  { name: 'arbour', half: [1.9, 1.6], high: 2.6, often: 5, least: 30, parts: (n) => [...[-1.6, 1.6].flatMap((x) => [-1.3, 1.3].map((z) => box(x, 1.1, z, .06, 1.1, .06, 11, WOOD))), box(0, 2.3, 0, 1.75, .06, 1.45, 14, of(LEAF, n)), box(-.5, 2.44, .2, .85, .08, .85, 14, of(LEAF, n + 1)), box(1.5, 1.4, 1.2, .17, .88, .17, 14, of(LEAF, n + 2)), box(0, .4, 0, .6, .4, .6, 5, STONE)] },
  { name: 'pavilion', half: [2.6, 2.6], high: 5, often: 4, least: 80, parts: (n) => { const tile = of(TILE, n); return [box(0, .15, 0, 2.5, .15, 2.5, 5, STONE), ...[-1.7, 1.7].flatMap((x) => [-1.7, 1.7].map((z) => box(x, 1.6, z, .105, 1.3, .105, 14, RED))), box(0, 2.95, 0, 1.95, .12, 1.95, 14, RED), box(0, 3.3, 0, 2.6, .28, 2.6, 14, tile, { hip: .35 }), box(0, 4.05, 0, 1.7, .5, 1.7, 14, tile, { hip: .85 }), box(0, 4.7, 0, .14, .22, .14, 14, GOLD), box(0, 2.4, 0, .2, .26, .2, 13, 0xff8a3a)]; } },
  { name: 'shrine', half: [.9, .8], high: 2, often: 3, least: 16, parts: () => [box(0, .3, 0, .7, .3, .55, 5, STONE), box(0, 1.05, 0, .55, .45, .42, 14, RED), box(0, 1.68, 0, .85, .18, .7, 14, 0x3f8a6a, { hip: .5 }), box(0, 1.1, .44, .2, .2, .03, 13, 0xff7a30)] },
  { name: 'loft', half: [1.3, 1], high: 2.5, often: 5, least: 20, parts: (n) => [box(0, .3, 0, 1.05, .3, .7, 11, WOOD), box(0, 1.3, 0, 1.15, .7, .8, 11, of(TIN, n)), box(0, 2.1, 0, 1.3, .06, 1, 3, of(TIN, n / 3), { lean: 7 })] },
  { name: 'coolers', half: [2, .6], high: 1.4, often: 9, least: 16, parts: (n) => [box(0, .16, 0, 1.9, .08, .45, 22, STEEL), ...Array.from({ length: 2 + n % 2 }, (_, i) => box(-1.25 + i * 1.25, .68, 0, .5, .44, .36, 14, 0xb9b9ae))] },
  { name: 'roof light', half: [1.4, 1.1], high: 1, often: 5, least: 30, parts: () => [box(0, .18, 0, 1.3, .18, 1, 0, STONE), box(0, .6, 0, 1.2, .26, .9, 9, 0x7fa0a8, { hip: .7 })] },
  { name: 'washing', half: [2.2, .5], high: 2.2, often: 9, least: 16, parts: () => [...[-2, 2].map((x) => box(x, 1.05, 0, .045, 1.05, .045, 11, WOOD)), box(0, 2.05, 0, 2.1, .03, .03, 11, WOOD)] /* (its clothes hang in roof-near.ts: he walks through them) */ },
  { name: 'aerial', half: [.5, .5], high: 4.4, often: 3, least: 10, parts: (n) => [box(0, 2.1, 0, .03, 2.1, .03, 22, STEEL), ...[3.4, 3.75, 4.1].map((y, i) => box(0, y, 0, .7 - i * .14, .015, .015, 22, STEEL, { turn: n % 180 })), box(0, .1, 0, .35, .1, .35, 0, STONE)] },
  { name: 'pipes', half: [2.6, .5], high: .7, often: 8, least: 20, long: true, parts: (n, long) => [box(0, .42, -.14, long / 2, .07, .07, 3, of(TIN, n)), box(0, .42, .18, long / 2, .09, .09, 22, STEEL), ...[-1, 1].map((e) => box(e * (long / 2 - .4), .15, 0, .12, .15, .4, 0, STONE))] },
  { name: 'sign', half: [2.6, .5], high: 5, often: 6, least: 24, edge: true, parts: (n) => [...[-1.7, 1.7].map((x) => box(x, 1.6, -.2, .05, 1.6, .05, 22, STEEL)), box(0, 3.4, .06, 2.4, .95, .12, 4, of(CLOTH, n)), box(0, 2.38, .06, 2.45, .06, .16, 22, STEEL)] },
  { name: 'parapet', half: [2, .14], high: .75, often: 0, least: 0, edge: true, long: true, parts: (n, long) => [box(0, .36, 0, long / 2, .36, .12, 0, of([STONE, STONE, 0xc9a57a, 0x9db3a2, 0xb5705f], n))] },
];

/** which of the city's 256 colours is nearest to that one: they are written as the roots of what they give back */
function tints(palette: readonly number[] | undefined): (rgb: number) => number {
  const known = new Map<number, number>(), three = (v: number): V3 => [v >> 16, (v >> 8) & 255, v & 255];
  return (rgb) => { let k = known.get(rgb); if (k !== undefined || !palette) return k ?? 0; k = 0; let least = Infinity; const [r, g, b] = three(rgb); palette.forEach((p, i) => { const [x, y, z] = three(p), d = (x - r) ** 2 * 2 + (y - g) ** 2 * 3 + (z - b) ** 2 * 2; if (d < least) { least = d; k = i; } }); known.set(rgb, k); return k; };
}
/** one thing as the city's own solids */
export function thing([kind, x, y, z, deg, no, long = 0]: RoofRow, tint: (rgb: number) => number): Solid[] {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return KINDS[kind]!.parts(no, long).map(({ at, half: [hx, hy, hz], as, tint: rgb, turn = 0, lean = 0, hip }): Solid => {
    const yaw = (a + turn * Math.PI / 180) / 2, tip = lean * Math.PI / 360, foot = y + at[1] - hy, [cy, sy, ct, st] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tip), Math.sin(tip)];
    // (leaning about its own x: its front lies lower than its back)
    const rot = { x: cy * st, y: sy * ct, z: -sy * st, w: cy * ct }, r = 1 - (hip ?? 0), hull = hip === undefined ? undefined : [-1, 1].flatMap((k) => [-1, 1].flatMap((j) => [-1, 1].flatMap((i) => (j < 0 ? [i * hx, -hy, k * hz] : [i * hx * r, hy, k * hz * r]))));
    return { tone: 'wall', of: 'roofs', x: x + at[0] * c + at[2] * s, y: y + at[1], z: z - at[0] * s + at[2] * c, hx, hy, hz, rot, ...(hull ? { hull } : {}), ...(as === 3 || as === 22 ? { floor: 'metal' as const } : as === 11 ? { floor: 'wood' as const } : {}), paint: paintOf(as, tint(rgb), as === 1 ? foot : undefined) };
  });
}
/** m round a thing that must be free of a district's boxes */
const ROUND = 1;
const meets = ({ min, max }: Box, x: number, y: number, z: number, r: number, high: number): boolean => x + r > min.x && x - r < max.x && z + r > min.z && z - r < max.z && y + high > min.y && y < max.y;
/** Where a mission uses a bare roof of the plain city: the landings under the umbrella and the edges he leaps from again (13, 7), the hoist (6), the pit with the nine (13). What stands in a mission's or a
 *  side story's way without being here, tests/zone/roofs-clear.test.ts finds. On the bridge over Station Road a hut stood between his landing and the edge, and a parapet on it */
const LANDED: readonly Box[] = [[113, 211, -17, 124, -6], [58, 288, -50, 68, -42], [122, 250, -61, 132, -51], [160, 192, 48, 170, 60], [220.5, 351.55, 17.5, 228.5, 25.5], [189.5, 292.1, -3, 197.5, 5], [161.5, 242, 33.5, 164.5, 36.5], [-37, 64.1, -107, -23, -93]].map(([x0, y, z0, x1, z1]) => ({ min: { x: x0!, y: y! - 1, z: z0! }, max: { x: x1!, y: y! + 4, z: z1! } }));
/** The wash socket on the lower Well. One hut here stood across the cage walkers' path and pressed the camera into the player's hat. */
const WASH: Box = { min: { x: 20.85, y: 100, z: 19.8 }, max: { x: 21.56, y: 100.1, z: 20.56 } };
/** where a district keeps the plain city's things out: its streets, what it covers and what it clears; of the shut ones too, for whoever builds them sees them */
export const kept = (cards: readonly Card[]): Box[] => [...LANDED, WASH, ...cards.flatMap((c) => [...c.walk ?? [c.box], ...c.covers ?? [], ...c.gone ?? []])];
/** The 6:10's line through the plain city (rides/city-train.ts): its middle, how far to each side and how high it needs the air, his own height on its roofs too. Two huts stood on it, and whoever rode on the
 *  roof was held by the upper one while the train went on under him (24 December 2026, missions 2 and 19) */
export const LINE = { z: -.7, half: 2.5, from: -205, to: 204, y: 278.4, top: 284.5 } as const;
const onLine = (r: RoofRow): boolean => r[1] > LINE.from && r[1] < LINE.to && r[2] > LINE.y - 6 && r[2] < LINE.top && Math.abs(r[3] - LINE.z) < 7 && thing(r, () => 0).some((b) => {
  const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), wide = Math.abs(Math.sin(yaw)) * b.hx + Math.abs(Math.cos(yaw)) * b.hz; return Math.abs(b.z - LINE.z) < LINE.half + wide && b.y + b.hy > LINE.y && b.y - b.hy < LINE.top; });
/** those that no district wants away */
export function standing(rows: readonly RoofRow[], cards: readonly Card[]): RoofRow[] {
  const out = kept(cards); return rows.filter((row) => { const [kind, x, y, z, , , long] = row; const k = KINDS[kind]!, r = Math.max(k.half[1], long ? long / 2 : k.half[0]) + ROUND; return !out.some((b) => meets(b, x, y, z, r, k.high)) && !onLine(row); });
}
/** all of these as the city's own solids */
export const thingsOf = (rows: readonly RoofRow[], palette: readonly number[] | undefined): Solid[] => { const tint = tints(palette); return rows.flatMap((r) => thing(r, tint)); };
export const roofSolids = (rows: readonly RoofRow[], palette: readonly number[] | undefined, cards: readonly Card[]): Solid[] => thingsOf(standing(rows, cards), palette);
/** those of that city, or none: without them it stands all the same */
export async function roofsOf(city: string): Promise<readonly RoofRow[]> {
  const url = roofsFile(city); if (!url) { console.warn(`nothing stands on the roofs of the city ${city}: node tools/zone/roofs.mjs`); return []; }
  return fetch(url).then((r) => (r.ok ? r.json() as Promise<readonly RoofRow[]> : [])).catch(() => []);
}
