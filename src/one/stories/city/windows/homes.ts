// The four homes of The Windows Still Dark that have never had their lamp on, from the bottom of the city to its rim: a woman with her hand over the switch, a family with four empty
// sockets, a man who has put a chair under his lamp, and Mr Chiu's own room with thirty-one old books. What stands in them and what moves; who does what in them is in ../four-front-doors.ts.
// Each in its own metres (src/zone/rooms/card.ts): x to the right and z towards the door for whoever looks to it, the floor is y 0.
import type * as THREE from 'three/webgpu';
import { FRONTS as BLACK, before, windows } from '../../../../districts/black-streets/where';
import { doorOf } from '../../../../districts/hanging-village/houses';
import { HOUSES, topOf } from '../../../../districts/hanging-village/where';
import { houseOf, STREET } from '../../../../districts/kite-roofs/where';
import { inFront } from '../../../../districts/station-road/indoors';
import { FRONTS as SOUTH } from '../../../../districts/station-road-south/plan';
import type { Vec } from '../../../../core/hook';
import { hash2 } from '../../../../core/rng';
import type { Shape, V3 } from '../../../../look/parts/shape';
import { ball, BLACK as INK, BRASS, can, CHINA, DARK, dyed, ENAMEL, p, PALE, plain, RED_WOOD, WOOD } from '../../../../look/things/make';
import { type Bulb, goesOut, type RGB, type RoomCard } from '../../../../zone/rooms/card';
import type { Home, StoryRoom } from '../../../../zone/rooms/story-room';

const RAD = Math.PI / 180, WARM: RGB = [1, .78, .5], WICK: RGB = [1, .56, .24], NIGHT: RGB = [.42, .55, .8];
export type Which = 0 | 1 | 2 | 3;
/** where each has its door in the city */
const door = (at: readonly [number, number, number], out: number): RoomCard['door'] => ({ at, out });
const first = ((): RoomCard['door'] => { for (const f of BLACK) { const d = f.doors.find((q) => q.n === 18); if (d) return door(before(f, d.x, .01), f.turn * RAD); } throw new Error('the Black Streets have no door 18'); })();
const second = inFront(SOUTH.find((f) => f.id === 'south house, south')!);
const third = ((): RoomCard['door'] => { const h = HOUSES.find((q) => q.id === 'v56')!, a = h.turn * RAD; return door([h.x + Math.sin(a) * 1.23, topOf(h) + .03, h.z + Math.cos(a) * 1.23 - doorOf(h)], a); })();
/** (the house beside the toll stair is the gang's: indoors.ts of the Kite Roofs) */
const own = houseOf('w6'), fourth = door([own.x - own.hx - .02, STREET, own.z + own.hz - 1.75], -Math.PI / 2);

/** the lamp that hangs in the middle of nothing: a wire, a socket, and the glass */
export interface Lamp { readonly at: V3; readonly dark: readonly Bulb[]; readonly lit: readonly Bulb[]; /** there is none in it at first */ readonly none?: true }
const fill = (x: number, z: number, colour: RGB, power: number): Bulb => ({ at: [x, 1.7, z], colour, power, bare: true });
export const LAMPS: readonly Lamp[] = [
  { at: [.1, 2.02, -.1], dark: [{ at: [1.12, 1.02, -1.32], colour: WICK, power: 2.8 }, fill(-.4, .5, WICK, .7)], lit: [{ at: [.1, 1.96, -.1], colour: WARM, power: 8 }, fill(-1, .8, WARM, 2.2), { at: [1.12, 1.02, -1.32], colour: WICK, power: 1.2 }] },
  { at: [.1, 2.06, -.3], dark: [{ at: [1.2, 1.12, -1.22], colour: WICK, power: 3 }, fill(-.6, .5, WICK, .8)], lit: [{ at: [.1, 2, -.3], colour: WARM, power: 8.5 }, fill(-1, .9, WARM, 2.4)], none: true },
  { at: [0, 1.98, -.25], dark: [fill(-1.2, -.9, NIGHT, 1.5), fill(1, .7, WICK, .6)], lit: [{ at: [0, 1.92, -.25], colour: WARM, power: 9 }, fill(1, .9, WARM, 1.8)] },
  { at: [.2, 1.98, .1], dark: [{ at: [1.75, 1.45, -.35], colour: NIGHT, power: 1.7, bare: true }, fill(-.7, .5, WICK, .55)], lit: [{ at: [.2, 1.92, .1], colour: WARM, power: 7.5 }, fill(-1, -.6, WARM, 2.2), { at: [1.75, 1.45, -.35], colour: NIGHT, power: .7, bare: true }] },
];
const card = (id: string, name: string, only: string, d: RoomCard['door'], n: Which, more: Pick<RoomCard, 'size' | 'taste' | 'finish' | 'pieces'> & Partial<RoomCard>): RoomCard => ({ id, name, only, door: d, up: 3, lamps: LAMPS[n]!.dark, does: [], ...more });

/** things in the rooms that the story asks for by name */
export const METER: V3 = [.05, 1.3, -1.66], DESK = { x: 1.12, z: -1.42, front: -1.17, top: .75 } as const, CHAIR = { x: 0, z: -.25, up: .46 } as const, SILL = { x: 1.98, y: .92, z: -.35 } as const, /** the edge of his bed, and where along it the two sit */ BED = { x: -.84, up: .5, his: -.78, tao: .06 } as const;
export const CARDS: readonly RoomCard[] = [
  card('hand-over-the-switch', 'Number eighteen', 'She sits by a candle and keeps her lamp from coming on.', first, 0, { size: [4.2, 3.4, 2.5], taste: 'poor', finish: 0, pieces: [
    { it: 'plank bed', at: [-1.1, -1.05] }, { it: 'school desk', at: [DESK.x, DESK.z] }, { it: 'wooden stool', at: [1.62, -.62], thin: true }, { it: 'enamel basin on a stand', at: [-1.82, .35], turn: 90 }, { it: 'laundry bags', at: [1.6, 1.25], turn: -90 }] }),
  card('four-empty-sockets', 'Four sockets', 'Four lived here through a winter on the price of four bulbs.', second, 1, { size: [4.4, 3.4, 2.6], taste: 'old', finish: 1, pieces: [
    { it: 'timber bunk with a curtain', at: [-1.72, -.68], turn: 90 }, { it: 'folding table with two stools', at: [1.2, -1.2] }, { it: 'kerosene lamp', at: [1.2, -1.22], up: .78 }, { it: 'rice sacks', at: [1.75, .9], turn: -90 }, { it: 'tear-off calendar', at: [-.4, -1.67], up: 1.35 }] }),
  card('chair-under-the-lamp', 'The chair', 'One chair, in the middle, under the lamp, and nobody dares.', third, 2, { size: [4, 3.2, 2.45], taste: 'trade', finish: 1, behind: 4.6, pieces: [
    { it: 'iron bed', at: [1.02, -.97] }, { it: 'bookcase', at: [-.75, -1.38] }, { it: 'clay stove and wok', at: [-1.7, .55], turn: 90 }, { it: 'round clock', at: [.9, -1.55], up: 1.6 }] }),
  card('thirty-one-books', 'Mr Chiu\'s room', 'Thirty-one old books on a shelf, and every number in them is too low.', fourth, 3, { size: [4.2, 3.1, 2.45], taste: 'old', finish: 0, aside: 1.75 - own.hz, pieces: [
    { it: 'plank bed', at: [-1.46, -.35], turn: 90 }, { it: 'school desk', at: [.55, -1.27] }, { it: 'wooden stool', at: [.55, -.78], thin: true }, { it: 'enamel basin on a stand', at: [1.8, 1.1], turn: -90 }] }),
];

// ---------------------------------------------------------------- what is drawn with a wall
const socket = (s: Shape, [x, y, z]: V3, high: number): void => { s.tube([[x, high, z], [x, y + .1, z]], .006, INK, 5); can(s, [x, y + .05, z], .021, .06, INK, 12); };
const toggle = (s: Shape): void => { s.box([-.05, -.06, 0], [.05, .06, .012], ENAMEL, { bevel: .004 }); s.box([-.012, -.02, .012], [.012, .02, .03], INK, { bevel: .003 }); };
/** the sill with two cups, and beyond the glass all the way down: every window of the city, as small as it is from up there */
function rim(s: Shape): void {
  const { y, z } = SILL, x = 2.09, w = .62, h = 1.02; s.at([x, 0, z], -90, () => {
    s.quad([-w, y, .012], [w, y, .012], [w, y + h, .012], [-w, y + h, .012], plain([.012, .016, .03]));
    for (let i = 0; i < 230; i++) {
      const u = hash2(i, 3), v = Math.pow(hash2(i, 7), .8), size = .004 + .007 * (1 - v), warm = hash2(i, 11), q = (u * 2 - 1) * (w - .07), up = y + .05 + (1 - v) * .06 + v * (h - .3), c: RGB = warm > .82 ? [.35, .8, .75] : warm > .7 ? [1, .4, .45] : [1, .72, .36];
      s.quad([q - size, up, .014], [q + size, up, .014], [q + size, up + size * 1.5, .014], [q - size, up + size * 1.5, .014], plain(c, { glow: .5 + .4 * hash2(i, 5) }));
    }
    for (const a of [-w, 0, w]) s.box([a - .022, y, .01], [a + .022, y + h, .06], WOOD, { bevel: .006 }); for (const a of [y, y + h]) s.box([-w - .03, a - .025, .01], [w + .03, a + .025, .06], WOOD, { bevel: .006 }); s.box([-w - .08, y - .05, 0], [w + .08, y - .02, .2], WOOD, { bevel: .008 });
  });
}
/** thirty-one of them, over his bed. The register he has with him is not among them */
function shelf(s: Shape): void {
  s.at([-2.09, 0, -.35], 90, () => {
    for (const y of [1.42, 1.78]) s.box([-.98, y - .025, 0], [.98, y, .22], RED_WOOD, { bevel: .006 });
    for (let i = 0; i < 31; i++) { const row = i < 16 ? 0 : 1, k = row ? i - 16 : i, h = .235 + .012 * hash2(i, 2), c = .5 + .7 * hash2(i, 9); s.at([-.9 + k * .113, 1.42 + row * .36, .11], 0, () => { s.box([-.018 - .012 * hash2(i, 4), 0, -.085], [.034, h, .085], dyed([.06 * c, .028 * c, .022 * c]), { bevel: .004 }); s.box([-.012, h * .62, .0855], [.026, h * .8, .087], PALE); }); }
  });
}
export const HOMES: readonly Home[] = CARDS.map((c, n): Home => ({
  card: c, outside: goesOut(c), blocks: n === 2 ? [[CHAIR.x - .2, CHAIR.x + .2, CHAIR.up, CHAIR.z - .2, CHAIR.z + .2]] : [],
  own: {
    middle: (s) => { socket(s, LAMPS[n]!.at, c.size[2]); if (n === 1) for (const [x, z] of [[-1, .7], [1.3, .3], [1.2, -1.2]] as const) socket(s, [x, 2.1, z], c.size[2]); if (n === 3) s.at([.55, .752, -1.2], 8, () => { s.box([-.17, 0, -.12], [.17, .02, .12], PALE, { bevel: .003 }); }); },
    ...(n === 0 ? { right: (s: Shape) => { s.at([2.09, 1.12, -.72], -90, () => toggle(s)); }, back: (s: Shape) => { s.box([METER[0] - .16, METER[1] - .22, -1.695], [METER[0] + .16, METER[1] + .22, -1.675], WOOD, { bevel: .004 }); s.tube([[METER[0], METER[1] + .2, -1.68], [METER[0], 2.5, -1.68]], .008, INK, 5); } } : {}),
    ...(n === 3 ? { right: (s: Shape) => { rim(s); s.at([2.09, 1.28, -1.18], -90, () => toggle(s)); }, left: shelf } : {}),
  },
}));

// ---------------------------------------------------------------- what moves
/** an iron box with a dial and a glass, its back to -z */
export function meter(s: Shape): void {
  s.box([-.115, -.16, -.05], [.115, .16, .045], p('metal-flaking', [.7, .72, .74], { grime: .5 }), { bevel: .014 }); s.box([-.075, .0, .045], [.075, .085, .05], plain([.6, .58, .5], { wet: .8 }));
  for (let i = 0; i < 5; i++) { s.box([-.068 + i * .028, .02, .05], [-.046 + i * .028, .066, .052], INK); s.box([-.061 + i * .028, .03, .052], [-.053 + i * .028, .056, .0525], PALE); }
  can(s, [0, -.1, .05], .032, .008, BRASS, 14); for (const [x, y] of [[-.095, .14], [.095, .14], [-.095, -.14], [.095, -.14]] as const) ball(s, [x, y, .046], .008, BRASS);
}
const glass = (lit: boolean) => (s: Shape): void => { can(s, [0, .035, 0], .014, .03, BRASS, 12); ball(s, [0, 0, 0], .034, lit ? plain([1, .82, .55], { glow: 1 }) : plain([.3, .31, .32], { wet: 1 }), 12); };
const candle = (s: Shape): void => { can(s, [0, 0, 0], .045, .012, ENAMEL, 16); can(s, [0, .012, 0], .014, .13, plain([.62, .56, .42]), 10); ball(s, [0, .165, 0], .009, plain([1, .62, .24], { glow: 1 }), 7, 2.4); };
const drawer = (s: Shape): void => { s.box([-.2, 0, 0], [.2, .1, .018], WOOD, { bevel: .005 }); s.box([-.18, .008, -.3], [.18, .016, 0], WOOD); for (const x of [-.18, .17]) s.box([x, .008, -.3], [x + .01, .09, 0], WOOD); ball(s, [0, .055, .028], .013, BRASS); };
const chair = (s: Shape): void => {
  const { up } = CHAIR; s.box([-.2, up - .035, -.2], [.2, up, .2], WOOD, { bevel: .01 }); for (const x of [-.17, .17]) for (const z of [-.17, .17]) s.tube([[x, 0, z], [x, z < 0 ? .92 : up - .02, z]], .017, WOOD, 7);
  for (const y of [.62, .74, .87]) s.box([-.17, y, -.18], [.17, y + .06, -.162], WOOD, { bevel: .005 }); for (const x of [-.17, .17]) s.tube([[x, .2, -.17], [x, .2, .17]], .011, WOOD, 6);
};
/** the stick he leans on: from the floor to his hand */
const stick = (s: Shape): void => { s.tube([[0, 0, 0], [0, .84, 0]], .012, WOOD, 7, true); s.tube([[0, .84, 0], [.02, .87, 0], [.09, .875, 0]], .014, WOOD, 7, true); };
const cup = (s: Shape): void => { can(s, [0, 0, 0], .034, .062, CHINA, 16, plain([.2, .09, .03], { wet: 1 })); };
export interface Moves { /** the glass of the lamp, dark and lit */ off: THREE.Group; on: THREE.Group; meter?: THREE.Group; drawer?: THREE.Group; stick?: THREE.Group }
export function furnishes(room: StoryRoom, n: Which): Moves {
  const { at } = LAMPS[n]!, all: Moves = { off: room.put(glass(false), at), on: room.put(glass(true), at) };
  if (n === 0) { all.meter = room.put(meter, METER); all.drawer = room.put(drawer, [DESK.x, .58, DESK.front + .2]); room.put(candle, [DESK.x, DESK.top, DESK.z + .06]); }
  if (n === 2) { room.put(chair, [CHAIR.x, 0, CHAIR.z]); all.stick = room.put(stick); }
  if (n === 3) for (const e of [-.16, .14]) room.put(cup, [SILL.x - .02, SILL.y - .018, SILL.z + e], 'right');
  return all;
}

// ---------------------------------------------------------------- outside
/** Its window, as one sees it from the street: how far along the wall from the door, how high its middle is, half its size, and how far it stands out. The first two houses' own windows are used: over
 *  number eighteen (black-streets/homes.ts), and beside the sliding door (hanging-village/houses.ts) */
interface Outside { readonly along: number; readonly up: number; readonly w: number; readonly h: number; readonly off: number }
const over18 = ((): Outside => { const d = BLACK.flatMap((f) => f.doors).find((q) => q.n === 18)!, q = windows(d)[1]!; return { along: q.x - d.x, up: q.y + q.tall / 2, w: q.wide / 2, h: q.tall / 2, off: .1 }; })();
const beside = ((): Outside => { const h = HOUSES.find((q) => q.id === 'v56')!, W = h.wide / 2 - .15, at = doorOf(h), [a, b] = at < 0 ? [at + 1.02, W - .4] : [-W + .4, at - 1.02], n = b - a > 3 ? 2 : 1, wide = (b - a) / n, c = at < 0 ? a + wide / 2 : b - wide / 2; return { along: c - at, up: 1.45, w: Math.min(.62, wide / 2 - .3), h: .53, off: .17 }; })();
const OUTSIDE: readonly Outside[] = [over18, { along: -1.55, up: 3.4, w: .48, h: .45, off: .04 }, beside, { along: 0, up: 3.3, w: .48, h: .45, off: .04 }];
export const windowAt = (n: Which): Vec => { const { at: [x, y, z], out } = CARDS[n]!.door, { along, up, off } = OUTSIDE[n]!; return { x: x + Math.cos(out) * along + Math.sin(out) * off, y: y + up, z: z - Math.sin(out) * along + Math.cos(out) * off }; };
/** its face to +z: black, or with somebody's lamp behind a thin curtain */
export const pane = (n: Which, lit: boolean) => (s: Shape): void => {
  const { w, h } = OUTSIDE[n]!; s.quad([-w, -h, .012], [w, -h, .012], [w, h, .012], [-w, h, .012], lit ? plain([1, .68, .34], { glow: .75 }) : plain([.012, .013, .016], { wet: 1 })); if (lit) for (const [a, b] of [[-w, -w * .42], [w * .5, w]] as const) s.box([a, -h, .014], [b, h, .018], plain([.8, .4, .17], { glow: .5 }));
  for (const x of [-w, 0, w]) s.box([x - .022, -h, 0], [x + .022, h, .05], DARK, { bevel: .005 }); for (const y of [-h, h * .22, h]) s.box([-w, y - .02, 0], [w, y + .02, .045], DARK, { bevel: .005 }); s.box([-w - .06, -h - .06, 0], [w + .06, -h - .02, .12], p('concrete-plain', [.8, .78, .72], { grime: .8 }), { bevel: .008 });
};
/** the stall on the corner, 3.4 m along the wall from the second door: two crates, a board, a dozen bulbs in paper and one to see */
export const STALL = ((): { at: Vec; before: Vec; turn: number } => { const { at: [x, y, z], out } = second, q = (along: number, off: number): Vec => ({ x: x + Math.cos(out) * along + Math.sin(out) * off, y, z: z - Math.sin(out) * along + Math.cos(out) * off }); return { at: q(-3.4, .55), before: q(-3.4, 1.35), turn: out }; })();
export function stall(s: Shape): void {
  for (const x of [-.42, .42]) s.box([x - .2, 0, -.2], [x + .2, .62, .2], p('wood-planks', [1.4, 1.1, .8], { grime: .7 }), { bevel: .01 }); s.box([-.72, .62, -.26], [.72, .66, .28], WOOD, { bevel: .01 }); s.box([-.7, .66, -.24], [.7, .664, .26], dyed([.28, .05, .045]));
  for (let i = 0; i < 12; i++) s.at([-.52 + (i % 6) * .15, .664, -.12 + Math.floor(i / 6) * .17], i * 31, () => { can(s, [0, 0, 0], .036, .07, plain([.44, .36, .24]), 10); ball(s, [0, .085, 0], .034, plain([.34, .35, .36], { wet: 1 }), 11); });
  s.tube([[.55, .66, -.1], [.55, 1.14, -.1], [.42, 1.17, -.1]], .009, INK, 6); s.at([.42, 1.1, -.1], 0, () => glass(true)(s));
}
