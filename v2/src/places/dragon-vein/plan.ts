// Dragon Vein by hand (quest 6, and the Plumb Line): the numbers its grey (layout.ts) and its checks are made from.
// Metres; x east, z south, y up, in the city's own place (docs/v2/city-plan.json).
//
// One idea: one red pipe as thick as a house, and you follow it from daylight to daylight. You come in over Taiping's
// canyon with the Dial straight ahead on its trunk. From there the pipe runs west along Trunk Street, on the roofs of
// the houses, and at the end of the street it turns up the Vein Well into the sky. The street is the way out, the top
// of the pipe is the way back (quest 6 climbs it), and from the Dial you drop home to the gauge yard. It is dark in the
// middle only: the far end of every stretch is the brightest thing in the picture. From the Well one stair goes up round
// the shaft to West Market, and the steam goes up beside it for who can glide.
import type { LifeSpot, LifeWay, PlaceLife } from '../../town/spots';
import type { P3, Span } from '../build';

/** every floor you walk on first; the Market's ground */
export const F = 187, MARKET = 262;
export const BOX = { x: [-200, -70], z: [-80, 17] } as const satisfies Record<string, Span>;
/** the join with Taiping Ward (taiping-ward/plan.ts VEIN_JOIN) and the bridge over the canyon */
export const PIPE_JOIN = { at: [-113, F, 17] as P3, wide: 5 } as const;
export const BRIDGE = { x: [-116, -110], z: [4, 18] } as const satisfies Record<string, Span>;
export const CANYON = { x: [-128, -70], floor: 168, top: 240, pipes: [[-107, 1.5], [-103.4, 1.2], [-99.6, 1.5]] as const } as const;
/** the gauge yard, open on the canyon side from x[0] on */
export const YARD = { x: [-136, -106], z: [-30, 4], lid: 222, open: [-128, 206] } as const;
/** The heart of the place: seen whole between the posts of the Pipe Gate from the bridge; a ring of bulbs round it, and a vent of steam on each side of the yard before it */
export const DIAL = { at: [-120.6, 206.4, -28.1] as P3, r: 5.2 } as const, VENTS: readonly (readonly [x: number, z: number])[] = [[-133.4, -22.6], [-113.4, -16.4]];
/** Trunk Street: straight from the yard to the Well; the houses on its north side carry the pipe */
export const STREET = { x: [-160, -136], z: [-20, -8], lid: 208, roof: 191.8, mid: -14 } as const;
/** The Vein: the one great pipe. Its middle as it runs west, where it turns south, where it goes up; the flat on its top */
export const VEIN = { r: 3.6, y: 196, z: -26, x: [-175, -117], up: [-175, -11], top: 199.9, side: [-29.8, -22] } as const;
/** the stage under the Dial */
export const STAGE = { x: [-133, -117], z: [-29.8, -20.6] } as const satisfies Record<string, Span>;
/** Ma's scaffold: three planks, a jump from each to the next, from the stage down to the yard, and 3 m of floor to land on before the wall */
export const SCAFFOLD = { z: [-27.6, -22.4], x: [-117, -114.4, -111.8, -109.2], step: 3.22 } as const;
/** the Well: its shaft is the Market's (west-market/plan.ts WELL); under 206 m it is wider to the north, where the Vein comes in */
export const WELL = { x: [-190, -160], z: [-20, 10], north: -30, hall: 206 } as const;
/** the stair round it: four flights and a tunnel, all one slope */
export const WIDE = 4.75, RISE = 13.75;
const [WX0, WX1] = WELL.x, [WZ0, WZ1] = WELL.z;
export const INNER = { x: [WX0 + WIDE, WX1 - WIDE], z: [WZ0 + WIDE, WZ1 - WIDE] } as const;
/** the corners, from the first landing up: north-west (the pipe's top is beside it), north-east, south-east, south-west */
export const CORNERS: readonly P3[] = [[WX0 + WIDE / 2, F + RISE, WZ0 + WIDE / 2], [WX1 - WIDE / 2, F + 2 * RISE, WZ0 + WIDE / 2], [WX1 - WIDE / 2, F + 3 * RISE, WZ1 - WIDE / 2], [WX0 + WIDE / 2, F + 4 * RISE, WZ1 - WIDE / 2]];
export const FOOT_AT: P3 = [WX0 + WIDE / 2, F, INNER.z[1] + 1.6];
/** the tunnel from the last corner to the middle of the Market's ramp (west-market/plan.ts VEIN_STAIR) */
export const TUNNEL = { x: [WX0, INNER.x[0]], z: [WZ1, 39.75], y: [F + 4 * RISE, MARKET], hole: 29.5 } as const;
export const OUT: P3 = [(TUNNEL.x[0] + TUNNEL.x[1]) / 2, MARKET, 41];
/** what of the plain city it has built its own way: the door of the tunnel, in the Well's wall */
export const TAKEN = { cover: [{ min: [-190, 240, 9] as [number, number, number], size: [WIDE, 8, 3] as [number, number, number] }] };
/** it is dark: what its lamps do shows (places/light.ts) */
export const UNDER = { day: 0.2, lamps: 2, sky: 2, top: 244 } as const;
/** the steam: a glide goes up it from the floor of the Well to over the Market's terrace, and is held in it until `keeps` under its top */
export const STEAM = { at: [-175, -1.2], r: 5.6, y: [F, 288], keeps: 7 } as const;
/** bays off the main way, all on its own level: the bath, east of the yard; Warm Row, south of the street */
export const BATH = { x: [-106, -97], z: [-18, -8] } as const satisfies Record<string, Span>;
/** the soup shop's tables in it */
export const SOUPS: readonly (readonly [x: number, z: number])[] = [[-145.6, -2], [-145.4, -5.4]];
export const WARM = { x: [-155, -143], z: [-8, 1] } as const satisfies Record<string, Span>;

/** The rats' roads, all the time that they go up (game/rats.ts): over the floor, and up a trunk; `wide` to either side.
 *  In daylight up two pipes beside the bridge; out of the canyon over the yard and up to the Dial; west along the side of the
 *  Vein over the street; and from a drain along the street to the Well, and up the great trunk into the sky */
export interface RatRoad { n: number; wide: number; way?: readonly P3[]; trunk?: { at: readonly [x: number, z: number]; r: number; y: readonly [number, number]; /** from +x towards +z */ face: number }; purse?: true;
  /** or west along the Vein itself, over the street: `low`, how far down its side from level (rad) */ vein?: { from: number; to: number; low: number } }
export const RATS: readonly RatRoad[] = [
  { n: 64, wide: 0.75, trunk: { at: [CANYON.pipes[0][0], 10], r: 1.5, y: [172, 250], face: 2.5 } },
  { n: 44, wide: 0.6, trunk: { at: [CANYON.pipes[1][0], 10], r: 1.2, y: [172, 250], face: 2.5 } },
  { n: 90, wide: 0.8, way: [[-123.6, F, 3.8], [-125.2, F, -4], [-126.8, F, -17], [DIAL.at[0], F, -28.6]], trunk: { at: [DIAL.at[0], -32], r: 3.4, y: [F, VEIN.y - VEIN.r - 0.2], face: Math.PI / 2 } },
  { n: 120, wide: 0.9, vein: { from: -119, to: VEIN.up[0] + 4.6, low: 0.1 } },
  { n: 170, wide: 0.75, way: [[-134.6, F, -28.8], [-134.6, F, -18.6], [-137, F, -17.2], [-160, F, -16.8], [-168, F, -8.6], [VEIN.up[0] + 3.2 * Math.SQRT1_2, F, VEIN.up[1] + 3.2 * Math.SQRT1_2]], trunk: { at: VEIN.up, r: VEIN.r - 0.4, y: [F, MARKET - 4.2], face: Math.PI / 4 }, purse: true },
];

/** where each part of the story stands (quests/places.ts) */
export const spots: Record<string, P3> = {
  'dragon-vein:way-in': [-115.4, F, -0.6], 'dragon-vein:wheel-first': [-139, F, -18], 'dragon-vein:main-street': [-148, F, -14], 'dragon-vein:wheel-second': [-169.4, F, -10.4],
  'dragon-vein:steam': [-175, F, -1.2], 'dragon-vein:pipe-foot': [-157, F, -17.6], 'dragon-vein:pipe-way': [-150, VEIN.top, -26], 'dragon-vein:pipe-top': [-125, VEIN.top, -24.4], 'dragon-vein:heart': [-125, F, -18.4],
  'dragon-vein:ledge': [-149, F, -3.6], 'dragon-vein:condensers': [-166.6, F, 1.4], 'dragon-vein:bath': [-102, F, -13], 'dragon-vein:bath-wheel': [-133, F, -0.4],
};
export const perches: Record<string, readonly P3[]> = { 'dragon-vein:main-street': [[-152, STREET.roof, -21], [-142, STREET.roof, -21]] };

/** where there is something to do: nobody walks 50 m without one */
export const DOES: readonly (readonly [what: string, at: P3])[] = [
  ['chestnuts by the canyon', [-119.6, F, 0.6]], ['dominoes under the pipe', [-184, F, -25.4]], ['the pipe-oiler’s shop', [-186.4, VEIN.top, -26.6]], ['tea on a boiler', [-132, F, -5]], ['the bath', [-102, F, -13]], ['the first wheel', spots['dragon-vein:wheel-first']], ['soup in Warm Row', [-149, F, -3.6]], ['the second wheel', spots['dragon-vein:wheel-second']], ['the Well’s steam', [-175, F, -1.2]],
  ['the Vein’s top', [-164, VEIN.top, -26]], ['the Dial', [-125, VEIN.top, -24.4]], ['the bird man', [-162.6, CORNERS[1][1], -17.6]], ['a bowl over the drop', [-162.6, CORNERS[2][1], 7.6]], ['the Market', [-187.6, MARKET, 41]], ['the last corner’s lamp seller', CORNERS[3]],
];

// ---------------------------------------------------------------- the life
const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI, id = (s: string): string => `dragon-vein/${s}`;
/** n round a middle, all facing it */
const round = (group: string, n: number, x: number, y: number, z: number, r: number, doing: LifeSpot['doing'], more: Partial<LifeSpot> = {}): LifeSpot[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI + 0.5; return { id: id(`${group}-${i + 1}`), at: [x + Math.sin(a) * r, y, z + Math.cos(a) * r], facing: a + Math.PI, doing, group, ...more }; });
const life: LifeSpot[] = [
  { id: id('tea-sell'), at: [-135.1, F, -5], facing: E, doing: 'sell', group: 'tea', always: true, dry: true }, { id: id('tea-buy'), at: [-132.6, F, -5], facing: W, doing: 'buy', group: 'tea' },
  { id: id('nuts'), at: [-121.6, F, 1.4], facing: E, doing: 'sell', group: 'nuts', always: true }, { id: id('oiler'), at: [-189, VEIN.top, -26.6], facing: E, doing: 'sell', group: 'oiler', always: true, dry: true },
  { id: id('dom-1'), at: [-184.85, F, -27], facing: E, doing: 'sit', on: 'bench', seat: 0.5, group: 'dominoes' }, { id: id('dom-2'), at: [-183.15, F, -27], facing: W, doing: 'sit', on: 'bench', seat: 0.5, group: 'dominoes' },
  { id: id('canyon-1'), at: [-125.4, F, 3.1], facing: S, doing: 'lean', group: 'canyon' }, { id: id('canyon-2'), at: [-124.2, F, 3.1], facing: S, doing: 'lean', group: 'canyon', who: 'child' },
  { id: id('street-1'), at: [-142.6, F, -9.2], facing: W, doing: 'talk', group: 'street' }, { id: id('street-2'), at: [-143.8, F, -9.2], facing: E, doing: 'talk', group: 'street', who: 'auntie' },
  { id: id('soup-sell'), at: [-150.6, F, 0], facing: N, doing: 'sell', group: 'soup', always: true, dry: true }, { id: id('soup-buy'), at: [-150.6, F, -2], facing: S, doing: 'buy', group: 'soup' },
  // who waits behind them with a bowl, who looks in the pot, and both tables full: this is where the street is warm
  ...([[-150.5, -3.1, 'granny'], [-150.8, -4.2, undefined], [-150.5, -5.3, 'man']] as const).map(([x, z, who], i): LifeSpot => ({ id: id(`soup-queue-${i + 1}`), at: [x, F, z], facing: S, doing: 'stand', group: 'soup', who })),
  { id: id('soup-look'), at: [-149, F, -1.9], facing: S, doing: 'buy', group: 'soup', who: 'child' },
  ...SOUPS.flatMap(([x, z], t) => ([[0, 0.85, N], [0.85, 0, W], [0, -0.85, S], [-0.85, 0, E]] as const).slice(0, t ? 3 : 4).map(([u, v, facing], i): LifeSpot => ({ id: id(`soup-table-${t}${'abcd'[i]}`), at: [x + u, F, z + v], facing, doing: 'sit', on: 'bench', seat: 0.5, group: `soup-table-${t}` }))),
  { id: id('birds'), at: [-159.7, CORNERS[1][1], -17.6], facing: W, doing: 'stand', group: 'birds', who: 'old man', always: true }, { id: id('bowl'), at: [-158, CORNERS[2][1], 7.6], facing: W, doing: 'sell', group: 'bowl', always: true, dry: true },
  { id: id('well-look'), at: [-163.4, VEIN.top, -22.8], facing: S, doing: 'lean', group: 'well' },
  // who looks on at the dominoes; the gasmen at their boiler; who waits for the bath; who talks under the pipe, in the yard and at the foot of the Well
  { id: id('dom-3'), at: [-184, F, -25.4], facing: N, doing: 'watch', group: 'dominoes', who: 'old man' }, { id: id('dom-4'), at: [-182.6, F, -25.7], facing: N, doing: 'stand', group: 'dominoes' },
  ...([[1.5, 0, W], [0, 1.5, N], [0, -1.5, S]] as const).map(([u, v, facing], i): LifeSpot => ({ id: id(`gasmen-${i + 1}`), at: [-131 + u, F, -2.6 + v], facing, doing: 'sit', on: 'bench', group: 'gasmen', who: i ? undefined : 'man' })),
  ...[0, 1, 2].map((i): LifeSpot => ({ id: id(`queue-${i + 1}`), at: [-107.6, F, -15.8 + i * 1.1], facing: E, doing: 'stand', group: 'queue', who: i === 1 ? 'granny' : undefined })),
  // a stick of incense for whoever keeps the pipe
  { id: id('incense'), at: [-158.6, F, -10], facing: S, doing: 'bow', group: 'incense' },
  ...round('yard', 3, -129.6, F, -10.2, 0.66, 'talk'), ...round('under', 4, -167, F, -25, 0.75, 'talk'), ...round('foot', 3, -180.4, F, -15.6, 0.66, 'talk'),
];
const ways: LifeWay[] = [
  { id: id('main'), loop: false, who: 'porters', people: 4, points: [[-113, F, 12], [-113, F, 1], [-118, F, -9], [-131, F, -15], [-146, F, -15.6], [-160, F, -15.6]] },
];
export const LIFE: PlaceLife = { place: 'dragon-vein', spots: life, ways };
