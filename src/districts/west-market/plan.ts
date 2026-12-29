// The first street of West Market as the street kit takes it (src/look/street/plan.ts): from the road's gate in the south, past the
// market yard where the bridge lands, to the bare cliff in the north. The two towers are the city's; the low shops against the rock are ours.
import type { Front, FrontDoor, StreetPlan, WayPoint } from '../../look/street/plan';
import { card as terrace } from '../kitchen-line-arm/card';
import { HOUSES, NORTH_STALLS, RAIL_STALLS } from './stalls';
import type { Card } from '../../zone/city/district';
import { HALF, ROAD, SHELF, east, outOf, road, spot } from './where';

/** where this street begins and ends, m from the bridge */
export const FROM = -35.5, TO = 103;
/** the first street ends here: beyond is the way to Kitchen Line */
export const FIRST = 41;
/** how high the kit builds a tower's front; the homes above it are one drawing (above.ts) */
export const KIT_TOP = 266.4;
/** a tower of the city: its middle, half its length along the street, half its depth, its turn in degrees, its roof */
export interface Tower { id: string; x: number; z: number; hx: number; hz: number; yaw: number; top: number }
/** the city's two towers here (its pieces 2185 and 2186): middle, half length along the street, half depth, turn in degrees, roof */
export const TOWERS = [{ id: 'north tower', x: -224.93, z: 115.5, hx: 7.42, hz: 5.77, yaw: -107.07, top: 304.9 }, { id: 'south tower', x: -234.7, z: 158.7, hx: 4.35, hz: 5.77, yaw: -97.69, top: 288.2 },
  // the two at the way to Kitchen Line (2184)
  { id: 'arcade 1', x: -206.9, z: 38.8, hx: 4, hz: 6.25, yaw: -129.5, top: 276.2 }, { id: 'arcade 2', x: -205, z: 29.6, hx: 4, hz: 6.25, yaw: -130.6, top: 276.2 }] as const;
type V2 = readonly [number, number];
export const at = (s: number, q: number): V2 => { const p = spot(s, q); return [p[0], p[2]]; };

/** the walls of the towers that look into the yard, or north along the road: left and right as seen from there */
export function sideOf(t: Tower, north: boolean, out = .1): { left: V2; right: V2 } {
  const { left, right } = wallOf(t, 0), end = north ? right : left, f = [Math.sin(t.yaw * Math.PI / 180), Math.cos(t.yaw * Math.PI / 180)] as const, k = f[0] < 0 ? 1 : -1, back: V2 = [end[0] + f[0] * k * t.hz * 1.9, end[1] + f[1] * k * t.hz * 1.9], l = Math.hypot(right[0] - left[0], right[1] - left[1]), o = (north ? out : -out) / l, push = (p: V2): V2 => [p[0] + (right[0] - left[0]) * o, p[1] + (right[1] - left[1]) * o];
  return north ? { left: push(end), right: push(back) } : { left: push(back), right: push(end) };
}
export const SIDES = [sideOf(TOWERS[1], true), sideOf(TOWERS[0], false), sideOf(TOWERS[0], true), sideOf(TOWERS[1], false)];
/** the free sides of our own houses: the first one's towards the yard in the south, the last one's in the north, and what looks out over a lower neighbour */
export const HOUSE_SIDES = [{ left: at(HOUSES[0].from - .1, HOUSES[0].q - 7.4), right: at(HOUSES[0].from - .1, HOUSES[0].q - .1), from: 3.4, top: HOUSES[0].top }, { left: at(HOUSES[2].to + .1, HOUSES[2].q + .2), right: at(HOUSES[2].to + .1, HOUSES[2].q - 6.4), from: HOUSES[3].top + .6, top: HOUSES[2].top }, { left: at(HOUSES[2].from - .1, HOUSES[2].q - 6.4), right: at(HOUSES[2].from - .1, HOUSES[2].q - .1), from: HOUSES[1].top + .6, top: HOUSES[2].top }, { left: at(HOUSES[3].to + .1, HOUSES[3].q + .2), right: at(HOUSES[3].to + .1, HOUSES[3].q - 6.4), from: 3.4, top: HOUSES[3].top }] as const;

/** the two ends of a tower's street front, `out` before its wall: left is south, as somebody sees it who stands on the road */
export function wallOf(t: Tower, out = .1): { left: V2; right: V2 } {
  const a = t.yaw * Math.PI / 180, u = [Math.cos(a), -Math.sin(a)] as const, v = [Math.sin(a), Math.cos(a)] as const, side = Math.sign(v[0]) || 1, put = (k: number): V2 => [t.x + u[0] * k * t.hx + v[0] * side * (t.hz + out), t.z + u[1] * k * t.hx + v[1] * side * (t.hz + out)], ends = [put(-1), put(1)].sort((p, q) => q[1] - p[1]);
  return { left: ends[0]!, right: ends[1]! };
}
/** a low row of shops with its back to the cliff */
const low = (id: string, from: V2, to: V2, top: number, sells: Front['sells'], deep = 3): Front => ({ id, left: from, right: to, foot: [SHELF, SHELF], top: SHELF + top, deep, doors: [], sells });

/** The three low houses sit on the shelf. Their ground floor opens straight onto the yard. */
function kitchen(id: string, to: string, s: number, q: number, half: number, high: number, wide: number): Front {
  const [x, y, z] = spot(s, q), a = east(s) * Math.PI / 180;
  const side = (n: number): V2 => [x + n * Math.cos(a), z - n * Math.sin(a)];
  return {
    id, left: side(-half), right: side(half), foot: [y, y], top: y + high, deep: 3,
    tidy: true, walked: true, ground: 'blank', clear: [0, half * 2],
    doors: [{ id: to + ' sill', at: half, wide, high: 2.6, y, open: true, through: true, to }],
  };
}
export const YARD_HOUSES = [
  kitchen('yard 1', 'west-market-steamers', -10.1, -14.9, 4.1, 4.5, 4.2),
  kitchen('yard 2', 'west-market-rice', -1.75, -15.3, 4.4, 4.9, 5.2),
  kitchen('yard 3', 'west-market-tea', 6.4, -14.4, 3.8, 4.4, 3.8),
] as const;

/** Real doors, for the rooms one can enter: metres from the left end of a front, and the room a door leads into, once that is open. Then it shows light; without a room it hangs in padlocks */
export type Doors = Readonly<Record<string, readonly { at: number; to?: string }[]>>;
export const doorsOf = (all: Doors, id: string): FrontDoor[] => (all[id] ?? []).map(({ at, to }, k) => ({ id: `${id} door ${k}`, at, y: SHELF + .03, wide: 1.2, high: 2.3, open: !!to, to }));
const DOORS: Doors = { 'south tower': [{ at: 7.64, to: 'darkroom' }], 'north tower': [{ at: 1.1, to: 'crickets' }], 'tea lodging': [{ at: 1.1, to: 'cloth' }], 'scale house': [{ at: 9.36, to: 'weights' }] };

const north = wallOf(TOWERS[0]), south = wallOf(TOWERS[1]);
/** the yard between the towers: how far its shops stand back from the road's middle */
export const YARD = { from: -14.5, to: 10.4, back: -14.2 } as const;
export const line = (s: number): WayPoint => { const r = road(s); return { at: [r.x, ROAD, r.z], free: 4.6 }; };
export const rails = (from: number, to: number): Front[] => { const out: Front[] = [], n = Math.ceil((to - from) / 6); for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; out.push({ id: `rail ${from} ${i}`, kind: 'rail', left: at(b, HALF - .12), right: at(a, HALF - .12), foot: [ROAD, ROAD], top: ROAD, deep: 0, doors: [] }); } return out; };

/** Where the railing is open to Kitchen Line's terrace, by that card's own ways: from and to along the road. None while the terrace is shut: he would walk out over it */
export const gapsTo = (c: Pick<Card, 'open' | 'ways'>): (readonly [number, number])[] => (c.open ? (c.ways ?? []).filter((w) => w.to === 'west-market' && w.wide < 5).map((w) => { const { s } = outOf(w.at.x, w.at.z); return [s - w.wide / 2, s + w.wide / 2] as const; }).sort((a, b) => a[0] - b[0]) : []);
/** the railing from the bridge's northern side to the street's end, with those gaps */
export const northRails = (gaps: readonly (readonly [number, number])[]): Front[] => [5.1, ...gaps.map((g) => g[1])].flatMap((from, i) => rails(from, gaps[i]?.[0] ?? TO));
/** does one of our own stalls stand at this piece of the railing? Then the kit sets none into it */
const ours = (f: Front): boolean => { const a = outOf(...f.right).s, b = outOf(...f.left).s; return [...RAIL_STALLS, ...NORTH_STALLS].some(([s, wide]) => s + wide / 2 + 1.3 > a && s - wide / 2 - 1.3 < b); };

/** Between the ends of the road's railing and those of the bridge's (they begin 1.6 m from the gate): 2.6 m of open edge on its north side, 2.4 on its south. In the toll fight a shove and a dodge
 *  took him out there, 51 m down, in two crossings of three (24 December 2026). Where the bridge's begin: bridgeRails(WEST), held together by the test */
export const CORNERS: readonly Front[] = ([['corner north', at(5.1, HALF - .12), [-210.04, 135.41]], ['corner south', [-211.63, 142.68], at(-4.9, HALF - .12)]] as const).map(([id, left, right]) => ({ id, kind: 'rail', left, right, foot: [ROAD, ROAD], top: ROAD, deep: 0, doors: [], clear: [0, 9] }));

export const PLAN: StreetPlan = {
  id: 'west-market-1', seed: 2207, bare: true,
  way: [FROM, -26, -17, -8.5, 0, 9.5, 18, 27, FIRST, 50, 60, 70, 80, 90, TO].map(line), yard: -YARD.back,
  fronts: [
    { id: 'south tower', ...south, foot: [SHELF, SHELF], top: KIT_TOP, deep: 11.4, doors: doorsOf(DOORS, 'south tower'), sells: ['tea', 'herbs'] },
    { id: 'north tower', ...north, foot: [SHELF, SHELF], top: KIT_TOP, deep: 11.4, doors: doorsOf(DOORS, 'north tower'), sells: ['hardware', 'noodles', 'roast', 'tailor'] },
    // the yard's back: three low houses, none quite as high as the next, under the homes that hang on the cliff
    ...YARD_HOUSES,
    // before the road's gate, and under the bare cliff in the north
    low('gate row', at(FROM + .4, -9.4), at(outOf(...south.left).s - .5, -9.2), 5, ['cakes', 'electric']),
    low('north row', at(outOf(...north.right).s + .6, -8.6), at(FIRST - .4, -10), 4.6, ['fruit', 'herbs', 'tea', 'hardware']),
    // the porters' lodge, the back of Luk's yard: a house to live in, with nothing before it that would stand in a fight
    { id: 'porters lodge', left: at(39.4, -16.3), right: at(56.2, -16.3), foot: [SHELF, SHELF], top: SHELF + 10.4, deep: 2.6, doors: [], ground: 'homes', tidy: true },
    // the cliff behind the yard, as real rock before the city's; the homes that hang on it stand out through it. (North of it stands the city's own cliff alone, 0 to 3 m behind where a second sheet, 68 m long, stood
    // before it: without light up there, it was a bare black wall for whoever flew by. 25 December 2026)
    { id: 'rock yard', kind: 'rock', left: at(YARD.from - 2, -21.6), right: at(YARD.to + 2, -20.4), foot: [SHELF, SHELF], top: SHELF + 32, deep: 2, doors: [] },
    ...[...rails(FROM, -4.9), ...northRails(gapsTo(terrace)), ...CORNERS].map((f): Front => (ours(f) ? { ...f, clear: [0, 9] } : f)),
    // on the shelf, houses of our own, each of another height, and the two old ones at the end
    ...HOUSES.map((h, i): Front => ({ id: h.id, left: at(h.from, h.q), right: at(h.to, h.q + .3), foot: [SHELF, SHELF], top: SHELF + h.top, deep: h.deep, doors: doorsOf(DOORS, h.id), walked: true, /* (the clock of The Long Hour hangs on the rope house) */ ...(i ? {} : { plain: [4, 12.6] as const }), sells: ([['hardware', 'tailor'], ['tea', 'cakes'], ['herbs', 'noodles'], ['hardware', 'cakes']] as const)[i]! })),
    ...[2, 3].map((i): Front => ({ id: TOWERS[i]!.id, ...wallOf(TOWERS[i]!), foot: [SHELF, SHELF], top: KIT_TOP, deep: 12.4, doors: [], sells: i === 2 ? ['roast'] : ['electric'] })),
  ],
};
