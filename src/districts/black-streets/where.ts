// The first black street, in the city's metres: the second row of the east bank, 6 m over the river, under the arches of the lid. Every arch has
// a frame of its own: x runs along the street, downstream, and z out over the river; `turn` as in Shape.at, degrees. The pier stands at x -2 to 2,
// the bay between it and the next at 2 to 7.3; what is built by the city ends at z 1, and the wooden decks beyond it are ours.
import { CLIMB, ROWS } from './climb';

export type V3 = readonly [number, number, number];
export const FLOOR = 18, /** under the next street */ CEILING = 25.4, /** the river's surface */ WATER = 11.75;
/** The two streets there are: how much higher than the first, and how high its rooms are (m) */
export interface Row { up: number; high: number }
/** The street above is built, but nobody gets up to it yet: false leaves it as the gorge draws it, its gate locked and nobody in it. True once its floors have been felt */
export const ABOVE: boolean = true;
export const LOWER: Row = { up: 0, high: CEILING - FLOOR }, UPPER: Row = { up: 8, high: 5.4 };
/** the middle of the lane before each pier, and how it is turned (city pieces d.black.<n>.-1.1.lane) */
export const ARCHES: Readonly<Record<number, readonly [x: number, z: number, turn: number]>> = {
  /* (upstream of the fourth there is no street of ours, only the quay under it) */ 0: [-68.989, 46.229, -80.272], 1: [-67.637, 54.114, -80.272], 2: [-66.321, 61.807, -79.133], 3: [-65.05, 69.311, -76.854],
  4: [-63.072, 76.425, -73.44], 5: [-60.457, 83.572, -71.16], 6: [-57.665, 91.266, -72.24], 7: [-54.728, 99.516, -76.68], 8: [-52.266, 108.239, -83.34], 9: [-52.2, 117.471, -90.56], 10: [-52.304, 126.797, -98.34], 11: [-54.04, 135.871, -106.68], 12: [-57.739, 144.017, -112.24], 13: [-61.361, 151.804, -115.68],
};
/** the street's bays, by the arch they come after */
export const BAYS = [5, 6, 7, 8, 9, 10, 11, 12] as const;
export const BACK = -4.2, PIER = 2, FRONT = -1, EDGE = 1;
const RAD = Math.PI / 180;
export const turnOf = (n: number): number => ARCHES[n]![2];
/** a place in an arch's frame, in the city: x along, z out, `up` over the floor */
export function city(n: number, x: number, z: number, up = 0): V3 { const [cx, cz, t] = ARCHES[n]!, c = Math.cos(t * RAD), s = Math.sin(t * RAD); return [cx + x * c + z * s, FLOOR + up, cz - x * s + z * c]; }
export const spot = (n: number, x: number, z: number, turn = 0, up = 0.05): { at: { x: number; y: number; z: number }; facing: number } => { const [a, y, b] = city(n, x, z, up); return { at: { x: a, y, z: b }, facing: (turnOf(n) + turn) * RAD }; };
/** a line from one place to another, as a wall's frame: its middle, its length, and the turn by which +z looks to the river's side */
export function between(a: V3, b: V3): { mid: V3; long: number; turn: number } { const dx = b[0] - a[0], dz = b[2] - a[2]; return { mid: [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], long: Math.hypot(dx, dz), turn: Math.atan2(-dz, dx) / RAD }; }

/** The decks of wood where washing dries: from an arch and x to an arch and x, and so far out over the river */
export const DECKS = [{ from: [5, 3], to: [7, 5], out: 3.4 }, { from: [9, 0.5], to: [11, 3], out: 4.6 }] as const;
/** the deck's sections, each between two lines across it: inner a and b on the street's edge, outer c and d (from the end back) */
export function sections({ from, to, out }: (typeof DECKS)[number]): { a: V3; b: V3; c: V3; d: V3 }[] {
  const cuts: V3[][] = []; const at = (n: number, x: number): void => { cuts.push([city(n, x, EDGE), city(n, x, out)]); };
  at(from[0], from[1]); if (from[1] < 6) at(from[0], 6); for (let n = from[0] + 1; n <= to[0]; n++) { at(n, -PIER); at(n, n === to[0] ? to[1] : 6); }
  return cuts.slice(1).map(([b, c], i) => ({ a: cuts[i]![0]!, b: b!, c: c!, d: cuts[i]![1]! }));
}
/** where the street has its open edge, and a railing: from an arch and x to an arch and x. Along a stairwell too: its wall stands 0.7 m off, and he would fall between them. Only the landings (WAYS_IN) are open */
/** a wooden box between the trader's table and the door to its right: arch, x, z */
export const CRATE = [10, 5.72, -3.35] as const;
/** the shelf behind the cook on the deck, on the ninth bay: x of its middle, z, and how high its board lies */
export const SHELF = { n: 9, x: 5.2, z: 4.2, high: 1.02 } as const;
export const RAILS = [[[4, -1.7], [4, -0.55]], [[4, 1.1], [5, 3]], [[7, 5], [8, -0.95]], [[8, 1], [9, 0.5]], [[11, 3], [12, -0.8]], [[12, 0.75], [13, 2]]] as const, WAYS_IN = [[4, -0.55, 1.1], [8, -0.95, 1], [12, -0.8, 0.75]] as const;
/** Iron gates, locked: across both ends of this first street, and before one landing. (Upstream the gate stands at the fourth pier, just past the stair down to the quay.) The streets behind them are not
 *  made yet. Each a line, from and to: arch, x, z */
export const GATES = [[[4, -1.7, -1.02], [4, -1.7, EDGE]], [[13, 1.9, BACK], [13, 1.9, EDGE]], ...WAYS_IN.slice(ABOVE ? 2 : 1).map(([n, a, b]) => [[n, a, EDGE - 0.06], [n, b, EDGE - 0.06]] as const)] as const;
/** The same for the street above: at both its ends, before the second well, and in the wells: the way down from the first street, and the way on up from the second */
export const UP_RAILS = [[[4, 3], [8, -0.95]], [[8, 1], [12, -0.8]], [[12, 0.75], [13, 2]]] as const;
/** (climb.ts says whether the well is open to the lid) */
export const SHUT: readonly (readonly [V3, V3])[] = [
  ...GATES.map(([[n, x, z], [m, u, w]]) => [city(n, x, z), city(m, u, w)] as const),
  ...(!ABOVE ? [] : [[[4, 3.2, BACK], [4, 3.2, EDGE]], [[13, 1.9, BACK], [13, 1.9, EDGE]], [[12, -0.8, EDGE - 0.06], [12, 0.75, EDGE - 0.06]]] as const).map(([[n, x, z], [m, u, w]]) => [city(n!, x!, z!, UPPER.up), city(m!, u!, w!, UPPER.up)] as const),
  ...(!ABOVE ? [] : [[[-56.72, FLOOR, 109.32], [-55.3, FLOOR, 109.32]]] as const),
  ...(CLIMB ? ROWS.map((up) => [city(8, -0.95, EDGE - 0.06, up), city(8, 1, EDGE - 0.06, up)] as const) : !ABOVE ? [] : [[[-55.25, FLOOR + UPPER.up, 109.32], [-53.85, FLOOR + UPPER.up, 109.32]]] as const),
];
/** all that is drawn and stands here */
/** the whole gorge under the lid: the city's plain pieces that lie wholly in here are not drawn, gorge.ts draws them (the same numbers in tools/zone/gorge.py). It begins just over the water, which stays the city's to swim in; what stands in the water lies in the boxes of covers.json, between the middles of the waters */
export const GORGE = { min: { x: -128, y: 11.45, z: 41 }, max: { x: -40, y: 63.9, z: 247 } };
/** The city's boards over the joints between two bays, 14 cm high: hidden here with everything of the city's, but solid, so that he walked on air. The floor under them is ours (street.ts, `solidsOf`) */
export const BUMPS = [FLOOR, FLOOR + UPPER.up].map((y) => ({ min: { x: -68, y: y - 0.05, z: 82 }, max: { x: -44, y: y + 0.25, z: 153 } }));
/** The quay under the first street, 0.95 m over the river, from the stair at the fourth arch upstream to the passage into the First Station (first-station/stair.ts): how much lower than the street, and the two boxes he may be in there, the stair's and its own */
export const QUAY = 12.7 - FLOOR, DOWN_THERE = [{ min: { x: -70, y: 11, z: 74 }, max: { x: -58, y: 21, z: 87 } }, { min: { x: -72.5, y: 11, z: 40 }, max: { x: -56.5, y: 17.3, z: 80 } }] as const;
/** a thin pole of the city's on the turn of that stair: nobody sees it in here, and it stood in everybody's way */
export const POLE = { min: { x: -63.6, y: 15.3, z: 84.55 }, max: { x: -63.3, y: 17.9, z: 84.9 } } as const;
export const BOX = { min: { x: -66, y: 10.5, z: 77 }, max: { x: -40, y: ABOVE ? 31.6 : 27, z: 158 } };

/** Forty doors: two at the back of each bay, one in each of its sides, one in the pier's front. Their numbers run downstream */
export interface Front { /** the lower middle of its wall */ at: V3; turn: number; wide: number; doors: readonly { n: number; /** along the wall */ x: number; /** which side its window is on */ side: 1 | -1; /** the window beside it: m */ pane: number }[] }
export const PROUD = 0.2;
export const FRONTS: readonly Front[] = BAYS.flatMap((n, k): Front[] => {
  const first = k * 5, back = between(city(n, PIER, BACK + PROUD), city(n + 1, -PIER, BACK + PROUD)), t = turnOf(n), u = turnOf(n + 1), deep = FRONT - BACK, mid = (FRONT + BACK) / 2, half = back.long / 2, narrow = Math.min(0.8, half - 1.45);
  return [
    { at: city(n, 0, FRONT + PROUD), turn: t, wide: 4, doors: [{ n: first + 1, x: -0.75, side: 1, pane: 0.8 }] },
    { at: city(n, PIER + PROUD, mid), turn: t + 90, wide: deep, doors: [{ n: first + 2, x: -0.55, side: 1, pane: 0.8 }] },
    { at: back.mid, turn: back.turn, wide: back.long, doors: [{ n: first + 3, x: 0.72 - half, side: 1, pane: narrow }, { n: first + 4, x: half - 0.72, side: -1, pane: narrow }] },
    { at: city(n + 1, -PIER - PROUD, mid), turn: u - 90, wide: deep, doors: [{ n: first + 5, x: 0.55, side: -1, pane: 0.8 }] },
  ];
});
/** a place on a front: x along it, `out` before it, `up` over the floor */
export function before({ at, turn }: Pick<Front, 'at' | 'turn'>, x: number, out: number, up = 0): V3 { const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD); return [at[0] + x * c + out * s, FLOOR + up, at[2] - x * s + out * c]; }
export const DOOR = { wide: 1.05, high: 2.15 } as const;
/** Behind these somebody lives again, and one can go in (indoors.ts): their numbers. Their old door is walled up, and the open one hangs before it */
export const OPEN = [1, 16, 23, 26, 36] as const, opened = (n: number): boolean => (OPEN as readonly number[]).includes(n);
/** each door's two windows, beside it and in the room above: from its wall's middle */
export function windows(d: Front['doors'][number]): { x: number; y: number; wide: number; tall: number }[] { return [{ x: d.x + d.side * (DOOR.wide / 2 + 0.17 + d.pane / 2), y: 1.0, wide: d.pane, tall: 1.05 }, { x: d.x + d.side * 0.45, y: 3.75, wide: 1.25, tall: 1.15 }]; }
