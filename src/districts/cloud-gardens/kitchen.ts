// The third kitchen of the rich flat behind the gardeners' door. It lies inside the one house behind the white wall, by the rules of the city's rooms
// (src/zone/rooms, src/zone/open/rooms.ts): while he is in it that house is out of his way, the city isn't drawn, the four spare lamps burn, and no gang wakes.
// Unlike those rooms it belongs to a story, and somebody may fight in it. Its own metres: x to the right and z towards the door for whoever looks at the
// back wall, where the jars and the range are; the floor is y 0.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { type BoxCol, G_WORLD, groups } from '../../core/physics';
import { openJars, type JarsName } from '../../look/catalogue/jars';
import { openKitchenStreet, type KitchenStreetName } from '../../look/catalogue/kitchen-street';
import { Green } from '../../look/green/green';
import { bakeNoise } from '../../look/noise';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { type Steam, steamMesh } from '../../look/parts/steam';
import { ball, BLACK, BRASS, can, CHINA, DARK, dyed, ENAMEL, INOX, p, PAPER, plain, RED_WOOD, soft, turned, WOOD, worn } from '../../look/things/make';
import { indoors } from '../../zone/city/now';
import type { Zone } from '../../zone/open';
import { type RoomCard, comesIn, goesOut, holds, hull, placeIn, type Side } from '../../zone/rooms/card';
import { RoomLens } from '../../zone/rooms/lens';
import { behind, draws, finishOf, shadeOf, SIDES, solids } from '../../zone/rooms/shell';
import type { Props } from '../../zone/stories/props';
import { chair } from '../../zone/stories/things';
import { DOOR, Y } from './where';

const W = 3.7, D = 2.8, H = 2.9;
/** a warm lamp over the middle, the fire under the hood, the evening in the window, and what the ceiling throws back */
export const ROOM: RoomCard = {
  id: 'kitchen', name: 'The third kitchen', only: 'Twenty jars without a label, and a bell for every room of the flat.', door: { at: [DOOR.x, Y, DOOR.z], out: Math.PI }, up: 0, behind: 1.4, size: [W * 2, D * 2, H], taste: 'neat', finish: 0,
  lamps: [{ at: [-.2, 2.4, -.3], colour: [1, .74, .46], power: 9, bare: true }, { at: [1.75, 1.6, -1.9], colour: [1, .6, .3], power: 4.5, bare: true }, { at: [3, 1.75, .3], colour: [1, .62, .5], power: 4, bare: true }, { at: [-1.7, 2.6, 1.1], colour: [1, .84, .66], power: 4.5, bare: true }], pieces: [], does: [],
};
export const spot = (x: number, z: number, up = 0): Vec => placeIn(ROOM, x, z, up);
/** which way in the city that is, for a way in here (0 looks to the door) */
export const way = (f: number): number => f + ROOM.door.out;

/** the wall of jars: three boards of seven, and on the last place the flour. y: the boards' tops */
const ROWS = [2, 1.64, 1.28] as const, jarAt = (i: number, row: number): V3 => [-1.2 + i * .3, ROWS[row]!, -2.67];
const ORDER = [['mushroom', 'orange-peel', 'red-beans', 'bark', 'ginseng', 'pepper', 'lily'], ['dates', 'chilli', 'lotus', 'peanuts', 'ginger', 'buttons', 'liquorice'], ['star-anise', 'salt', 'goji', 'cloves', 'mint', 'seaweed']] as const;
export const JARS: Readonly<Record<string, V3>> = Object.fromEntries(ORDER.flatMap((row, k) => row.map((id, i) => [id, jarAt(i, k)])));
/** on the range: the staff's pot at the back, the small blue one at the front; its top; the oven's door; and where she stands */
export const RANGE = { x0: .85, x1: 2.55, z: -2.05, top: .84 } as const, BLACK_POT: V3 = [1.4, RANGE.top, -2.5], BLUE_POT: V3 = [2.12, RANGE.top, -2.27], OVEN = { x: 1.2, half: .26, y0: .14, y1: .6 } as const, STOVE = { x: 1.8, z: -1.62 } as const;
export const SINK = { x: 3.05, z: .3 } as const, LIFT = { y0: 1, y1: 1.52, z: -1.35, half: .3 } as const;
/** the double door to the dining room, in the left wall; and where the oil runs */
export const SWING = { z: .6, half: .75, high: 2.12 } as const, OIL = { x: .7, z: -.45, r: 1.05 } as const;

type Block = readonly [x0: number, x1: number, y1: number, z0: number, z1: number];
/** what stands on its floor and is in his way: counter, range, sink, warm cabinet, rack, steamers */
const BLOCKS: readonly Block[] = [[-1.42, .82, .87, -D, -2.15], [RANGE.x0, RANGE.x1, RANGE.top, -D, RANGE.z], [3.05, W, 1.08, -.4, 1], [-W, -3.08, 1.35, -2.3, -1.55], [-2.95, -1.45, 1.72, 2.15, D], [1.3, 2.05, 1.08, 2.36, D]];
export function walls(): BoxCol[] {
  const { out } = ROOM.door, rot = { x: 0, y: Math.sin(out / 2), z: 0, w: Math.cos(out / 2) };
  return [...solids(ROOM), ...BLOCKS.map(([x0, x1, y1, z0, z1]): BoxCol => ({ ...spot((x0 + x1) / 2, (z0 + z1) / 2, y1 / 2), hx: (x1 - x0) / 2, hy: y1 / 2, hz: (z1 - z0) / 2, rot }))];
}

const TILE = p('tile-white', [1.1, 1.08, 1], { grime: .35, wet: .4 }), IRON = p('metal-flaking', [.4, .4, .42], { grime: .5, wet: .4 }), EMBER = plain([1, .36, .07], { glow: .9 }), GLOW = plain([1, .84, .6], { glow: 1 }), GINGER = dyed([.42, .28, .12]);
const lying = (turn: number): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), turn);
/** back wall: counter and jars, range and hood */
function back(s: Shape): void {
  const z = -D; s.box([-1.42, .1, z], [.82, .82, -2.2], RED_WOOD, { bevel: .01 }); s.box([-1.38, 0, z], [.78, .1, -2.26], BLACK); worn(s, [-1.45, .82, z], [.84, .87, -2.13], WOOD, p('wood-planks', [1.9, 1.6, 1.2]), .012);
  for (let i = 0; i < 4; i++) { const x = -1.36 + i * .54; s.box([x, .17, -2.2], [x + .5, .76, -2.18], RED_WOOD, { bevel: .008 }); can(s, [x + .44, .46, -2.17], .012, .03, BRASS, 8); }
  for (const y of ROWS) s.box([-1.42, y - .032, z], [.84, y, -2.56], WOOD, { bevel: .006 }); s.box([-1.42, 2.36, z], [.84, 2.39, -2.56], WOOD, { bevel: .006 }); for (const x of [-1.42, -.3, .81]) s.box([x, 1.2, z], [x + .03, 2.36, -2.7], WOOD, { bevel: .005 });
  // what she is cutting: a board, a knife, a thumb of ginger and slices of it
  s.box([.02, .87, -2.56], [.5, .905, -2.24], p('wood-planks', [2.2, 1.9, 1.5]), { bevel: .008 }); s.box([.1, .906, -2.33], [.32, .91, -2.27], INOX); s.box([.32, .904, -2.315], [.44, .922, -2.285], BLACK, { bevel: .005 }); soft(s, [.18, .905, -2.45], [.12, .045, .05], GINGER, 3); soft(s, [.25, .905, -2.42], [.05, .05, .045], GINGER, 5); for (let i = 0; i < 5; i++) can(s, [.33 + i * .028, .906, -2.45 + (i % 2) * .02], .016, .004, GINGER, 8);
  turned(s, [-.35, .87, -2.42], [[.08, 0], [.15, .055], [.145, .06], [0, .02]], CHINA, 18); turned(s, [-1, .87, -2.45], [[.1, 0], [.11, .1], [.1, .1], [0, .02]], IRON, 18); s.box([-1.3, .9, -2.46], [-1.09, .925, -2.44], WOOD, { bevel: .006 });
  // the range: tiles, an iron top with two rings, the fire's mouth
  s.box([RANGE.x0, 0, z], [RANGE.x1, .78, RANGE.z], TILE, { bevel: .015 }); s.box([RANGE.x0 - .03, .78, z], [RANGE.x1 + .03, RANGE.top, RANGE.z + .03], IRON, { bevel: .012 }); s.tube([[RANGE.x0, .72, RANGE.z + .07], [RANGE.x1, .72, RANGE.z + .07]], .013, BRASS, 8); for (const x of [RANGE.x0 + .05, RANGE.x1 - .05]) s.tube([[x, .72, RANGE.z], [x, .72, RANGE.z + .07]], .011, BRASS, 6);
  for (const [x, , q] of [BLACK_POT, BLUE_POT]) turned(s, [x, RANGE.top, q], [[.2, 0], [.2, .006], [.12, .006], [.12, 0]], DARK, 22);
  s.box([1.6, .12, RANGE.z], [2.42, .56, RANGE.z + .012], IRON); for (let i = 0; i < 7; i++) s.box([1.67 + i * .105, .2, RANGE.z + .01], [1.72 + i * .105, .48, RANGE.z + .018], EMBER);
  s.box([OVEN.x - OVEN.half - .03, OVEN.y0 - .03, RANGE.z], [OVEN.x + OVEN.half + .03, OVEN.y1 + .03, RANGE.z + .008], IRON); s.quad([OVEN.x - OVEN.half, OVEN.y0, RANGE.z + .01], [OVEN.x + OVEN.half, OVEN.y0, RANGE.z + .01], [OVEN.x + OVEN.half, OVEN.y1, RANGE.z + .01], [OVEN.x - OVEN.half, OVEN.y1, RANGE.z + .01], EMBER);
  // ladles and sieves on a rail beside the hood
  s.tube([[2.62, 1.75, z + .05], [3.5, 1.75, z + .05]], .01, BRASS, 6); for (let i = 0; i < 4; i++) { const x = 2.74 + i * .21; s.tube([[x, 1.75, z + .07], [x, 1.4, z + .07]], .007, INOX, 5); if (i % 2) turned(s, [x, 1.34, z + .07], [[.02, 0], [.055, .03], [.06, .06], [.05, .055], [0, .02]], INOX, 12); else s.box([x - .04, 1.27, z + .065], [x + .04, 1.41, z + .075], INOX, { bevel: .004 }); }
  s.box([1.35, 2.5, z], [2.05, H, z + .42], INOX, { bevel: .01 });
}
/** the window: the evening over the valley, and the towers before it. Beside it the hatch of the little lift */
function right(s: Shape): void {
  const x = W - .012, z0 = -.42, z1 = 1.02, y0 = 1.2, y1 = 2.25, SKY: readonly (readonly [number, number, number])[] = [[1, .52, .22], [1, .47, .27], [.86, .4, .34], [.62, .34, .42], [.42, .29, .47], [.29, .25, .46]], quad = (a: number, b: number, lo: number, hi: number, d: number, paint: Paint): void => { s.quad([x - d, lo, a], [x - d, lo, b], [x - d, hi, b], [x - d, hi, a], paint); };
  SKY.forEach((c, i) => { quad(z0, z1, y0 + (y1 - y0) * i / 6, y0 + (y1 - y0) * (i + 1) / 6, 0, plain(c, { glow: .34 })); });
  for (const [a, b, h] of [[-.42, -.2, .5], [-.2, -.05, .33], [.02, .2, .62], [.2, .42, .4], [.5, .62, .74], [.62, .84, .45], [.84, 1.02, .56]] as const) { quad(a, b, y0, y0 + h, .003, plain([.05, .042, .075])); for (let i = 0; i < 9; i++) if ((i * 7 + Math.round(h * 100)) % 3) { const q = a + .03 + (i % 3) * (b - a - .05) / 3, y = y0 + .05 + Math.floor(i / 3) * h / 3.6; quad(q, q + .022, y, y + .03, .005, plain([1, .7, .36], { glow: .7 })); } }
  for (const z of [z0 - .06, (z0 + z1) / 2 - .02, z1]) s.box([x - .06, y0 - .05, z], [x, y1 + .05, z + .06], WOOD, { bevel: .008 }); for (const y of [y0 - .06, 1.75, y1]) s.box([x - .055, y, z0 - .06], [x, y + .055, z1 + .06], WOOD, { bevel: .008 }); s.box([x - .16, y0 - .08, z0 - .1], [x, y0 - .05, z1 + .1], WOOD, { bevel: .008 });
  for (const [z, r] of [[-.22, .055], [.86, .05]] as const) { can(s, [x - .09, y0 - .05, z], r, .09, dyed([.3, .12, .06]), 12); for (let i = 0; i < 7; i++) s.tube([[x - .09, y0 + .03, z], [x - .09 + Math.cos(i) * .05, y0 + .17 + (i % 3) * .04, z + Math.sin(i * 2.1) * .07]], .006, plain([.1, .24, .06]), 4); }
  const { y0: a, y1: b, z, half } = LIFT; s.box([x - .012, a, z - half], [x, b, z + half], BLACK); for (const e of [-1, 1]) s.box([x - .07, a - .05, z + e * (half + .03) - .035], [x, b + .55, z + e * (half + .03) + .035], WOOD, { bevel: .008 });
  s.box([x - .3, a - .05, z - half - .07], [x, a, z + half + .07], WOOD, { bevel: .01 }); s.box([x - .075, b + .52, z - half - .07], [x, b + .58, z + half + .07], WOOD, { bevel: .008 }); s.tube([[x - .03, b + .58, z], [x - .03, H, z]], .008, BRASS, 5);
}
/** the left wall with the hole for the double door, its frame, and the clock without its hands */
const CLOCK = { along: 4.05, up: 2.12 } as const;
function left(s: Shape): void {
  const f = finishOf(ROOM), { z, half, high } = SWING, g0 = D - z - half, g1 = D - z + half;
  s.at([-W, 0, D], 90, () => {
    for (const [a, b] of [[0, g0], [g1, D * 2]] as const) { s.quad([a, 0, 0], [b, 0, 0], [b, f.rise, 0], [a, f.rise, 0], f.low, { base: 0 }); s.quad([a, f.rise, 0], [b, f.rise, 0], [b, H, 0], [a, H, 0], f.wall, { v0: f.rise, top: H }); s.box([a, f.rise - .025, 0], [b, f.rise + .025, .022], f.band, { skip: 'zxX' }); }
    s.quad([g0, high, 0], [g1, high, 0], [g1, H, 0], [g0, H, 0], f.wall, { v0: high, top: H }); for (const q of [g0 - .09, g1]) s.box([q, 0, -.12], [q + .09, high + .09, .05], RED_WOOD, { bevel: .01 }); s.box([g0 - .09, high, -.12], [g1 + .09, high + .1, .05], RED_WOOD, { bevel: .01 });
    s.at([CLOCK.along, CLOCK.up, 0], 0, () => { turned(s, [0, 0, 0], [[.17, 0], [.17, .045], [.15, .05], [.15, .035], [0, .035]], WOOD, 26, { paints: [WOOD, WOOD, WOOD, ENAMEL] }); for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, c = Math.sin(a) * .125, d = Math.cos(a) * .125; s.box([c - .006, .035, d - .006], [c + .006, .039, d + .006], BLACK); } }, lying(Math.PI / 2));
  });
}
/** the lamp over the middle, a shade of green enamel */
function middle(s: Shape): void {
  const [x, , z] = ROOM.lamps[0]!.at; s.tube([[x, H, z], [x, 2.68, z]], .007, BLACK, 5); turned(s, [x, 2.5, z], [[.21, 0], [.09, .11], [.035, .18], [0, .18]], p('metal-green', [.55, .95, .7], { wet: .6, grime: .25 }), 26); turned(s, [x, 2.505, z], [[.2, 0], [.085, .105], [0, .105]], ENAMEL, 26); ball(s, [x, 2.54, z], .04, GLOW, 12);
}
/** beyond the double door: a dark room with a table laid for one */
export const TABLE = { x: -5.6, z: .6 } as const;
function dining(s: Shape): void {
  const x1 = -W - .02, x0 = -7.4, z0 = -1.7, z1 = 2.9, PANEL = p('wood-dark', [2, 1.15, .75], { wet: .3, grime: .2 }), CLOTH = plain([.62, .6, .54]);
  s.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], dyed([.22, .03, .03])); s.quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], plain([.4, .36, .28])); s.quad([x0, 0, z1], [x0, 0, z0], [x0, H, z0], [x0, H, z1], PANEL); s.quad([x0, 0, z0], [x1, 0, z0], [x1, H, z0], [x0, H, z0], PANEL); s.quad([x1, 0, z1], [x0, 0, z1], [x0, H, z1], [x1, H, z1], PANEL);
  for (let i = 0; i < 5; i++) s.box([x0, .35, z0 + .25 + i * .85], [x0 + .03, 2.3, z0 + .9 + i * .85], p('wood-dark', [1.5, .85, .55], { wet: .3 }), { bevel: .012 });
  s.at([TABLE.x, 0, TABLE.z], 0, () => { s.box([-.5, .1, -.85], [.5, .74, .85], CLOTH, { bevel: .03 }); s.box([-.52, .74, -.87], [.52, .755, .87], CLOTH, { bevel: .006 }); turned(s, [.2, .756, 0], [[.07, 0], [.14, .014], [.13, .018], [0, .008]], CHINA, 22); turned(s, [.05, .756, .26], [[.03, 0], [.045, .06], [.04, .06], [0, .01]], CHINA, 14); s.box([.02, .756, -.42], [.25, .759, -.12], PAPER); s.tube([[.12, .764, -.3], [.24, .77, -.22]], .004, BLACK, 5); for (const e of [-1, 1]) { can(s, [-.2, .755, e * .35], .022, .22, BRASS, 10); ball(s, [-.2, 1, e * .35], .02, GLOW, 8, 1.9); } });
  // (the one chair, on its back)
  s.at([-4.75, .19, 1.35], 65, () => { chair(s); }, lying(-Math.PI / 2));
}
/** what steams, in the room's metres: the big pot under its lid, and a little the hot water in the sink */
const STEAMS: readonly Steam[] = [{ at: [BLACK_POT[0] + .1, BLACK_POT[1] + .34, BLACK_POT[2] + .1], high: .85, wide: .15, thick: .5 }, { at: [W - .35, .95, SINK.z], high: .5, wide: .13, thick: .25 }];
const leafOf = (dir: 1 | -1) => (s: Shape): void => { const w = SWING.half - .01, slab = (lo: number, hi: number, a: number, b: number, t: number, paint: Paint): void => { const [q0, q1] = dir > 0 ? [a, b] : [-b, -a]; s.box([-t, lo, q0], [t, hi, q1], paint, { bevel: .006 }); }; slab(.02, SWING.high - .01, 0, w, .022, RED_WOOD); slab(.12, .5, .08, w - .08, .028, BRASS); slab(1.35, 1.85, .2, w - .2, .027, plain([.95, .66, .36], { glow: .25 })); };

/** all that moves in it, by name; each stands in the room's metres in a group of its own */
export interface Moves { jars: ReadonlyMap<string, THREE.Object3D>; lid: THREE.Object3D; blue: THREE.Object3D; oven: THREE.Object3D; leaves: readonly [THREE.Object3D, THREE.Object3D]; dining: THREE.Object3D; hatch: THREE.Object3D; hands: readonly [THREE.Object3D, THREE.Object3D]; oil: THREE.Object3D }
export class Kitchen {
  readonly moves: Moves; /** he is on his way in or out */ busy = false;
  private readonly sides = new Map<Side | 'middle', THREE.Object3D>(); private readonly all = new THREE.Group(); private readonly black: THREE.Mesh; private readonly lens: RoomLens; private steam: ReturnType<typeof steamMesh> | null = null;
  private body: RAPIER.RigidBody | null = null; private readonly off = new Set<number>(); private wait = 0; private was: ((at: Vec) => boolean) | null = null; private readonly quiet = (): boolean => true;
  private constructor(private readonly o: Zone, props: Props, private readonly dressed: (on: boolean) => void) {
    const at = spot(0, 0), { all } = this; this.lens = new RoomLens(o.game.cam); all.position.set(at.x, at.y, at.z); all.rotation.y = ROOM.door.out; all.visible = false; props.group.add(all);
    const put = (draw: (s: Shape) => void, [x, y, z]: V3 = [0, 0, 0], to: THREE.Object3D = all): THREE.Group => { const g = props.add(draw, { x, y, z }); g.visible = true; g.traverse((q) => { q.castShadow = false; }); to.add(g); return g; };
    const own: Readonly<Partial<Record<Side | 'middle', (s: Shape) => void>>> = { middle, back, right, left };
    for (const side of ['middle', ...SIDES] as const) this.sides.set(side, put((s) => { if (side !== 'left') draws(ROOM, s, side, /* (or the walls would run on through the dining room) */ 0); own[side]?.(s); }));
    const wall = (side: Side): THREE.Object3D => this.sides.get(side)!, group = (to: THREE.Object3D, [x, y, z]: V3): THREE.Group => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; }, hand = (long: number, w: number) => (s: Shape): void => { s.box([0, -.012, -w], [.004, long, w], BLACK); };
    this.moves = {
      jars: new Map(Object.entries(JARS).map(([id, q]) => [id, group(wall('back'), q)])), lid: group(wall('back'), [BLACK_POT[0], BLACK_POT[1] + .295, BLACK_POT[2]]), blue: group(all, BLUE_POT),
      oven: put((s) => { s.box([-OVEN.half, 0, 0], [OVEN.half, OVEN.y1 - OVEN.y0, .03], IRON, { bevel: .008 }); s.tube([[-.15, .38, .03], [-.15, .38, .06], [.15, .38, .06], [.15, .38, .03]], .01, BRASS, 6); }, [OVEN.x, OVEN.y0, RANGE.z + .014], wall('back')),
      leaves: [put(leafOf(1), [-W - .03, 0, SWING.z - SWING.half], wall('left')), put(leafOf(-1), [-W - .03, 0, SWING.z + SWING.half], wall('left'))], dining: put(dining, [0, 0, 0], wall('left')),
      hatch: put((s) => { s.box([-.03, 0, -LIFT.half], [0, LIFT.y1 - LIFT.y0, LIFT.half], WOOD, { bevel: .006 }); s.box([-.045, .05, -.08], [-.03, .08, .08], BRASS); }, [W - .016, LIFT.y0, LIFT.z], wall('right')),
      hands: [put(hand(.075, .007), [-W + .042, CLOCK.up, D - CLOCK.along], wall('left')), put(hand(.115, .005), [-W + .048, CLOCK.up, D - CLOCK.along], wall('left'))],
      oil: put((s) => { const wet = plain([.055, .036, .012], { wet: 1 }); for (const [x, z, r] of [[0, 0, 1], [.55, .35, .5], [-.5, .3, .55], [.3, -.5, .45]] as const) turned(s, [x * OIL.r * .8, .004, z * OIL.r * .8], [[OIL.r * r * .8, 0], [OIL.r * r * .74, .003], [0, .003]], wet, 20); }, [OIL.x, 0, OIL.z]),
    };
    this.moves.oil.visible = this.moves.dining.visible = false;
    const m = hull(ROOM); this.black = new THREE.Mesh(new THREE.BoxGeometry((m.hx + 6) * 2, (m.hy + 6) * 2, (m.hz + 6) * 2), new THREE.MeshBasicNodeMaterial({ color: 0, side: THREE.BackSide, fog: false })); this.black.name = 'round the kitchen'; all.add(this.black);
  }
  /** once, with the story: everything is there and hidden until he goes in */
  static async make(o: Zone, props: Props, turned: (on: boolean) => void): Promise<Kitchen> { const k = new Kitchen(o, props, turned); if (typeof document !== 'undefined') await k.furnishes(); return k; }
  /** what comes out of the art catalogue */
  private async furnishes(): Promise<void> {
    const [jars, street] = await Promise.all([openJars(), openKitchenStreet()]), { moves } = this;
    const one = (to: THREE.Object3D, name: JarsName, [x, y, z]: V3 = [0, 0, 0], turn = 0): void => { const g = new Green(); g.at([x, y, z], turn, () => { jars.put(g, name, { dirt: 0 }); }); to.add(jars.mesh(g)); };
    for (const [id, g] of moves.jars) one(g, `jar-${id}` as JarsName); one(moves.lid, 'black-pot-lid'); one(moves.blue, 'poison-pot'); one(moves.blue, 'poison-lid', [0, .138, 0]); one(this.sides.get('left')!, 'bell-board', [-W + .01, 2.26, SWING.z], 90);
    // (it turns to the lens by itself, in the city's metres: so it isn't in the room's group)
    const inCity = ([x, y, z]: V3): V3 => { const q = spot(x, z, y); return [q.x, q.y, q.z]; };
    this.steam = steamMesh(STEAMS.map((q) => ({ ...q, at: inCity(q.at) })), ROOM.lamps.map((l) => ({ at: inCity(l.at), colour: l.colour, power: l.power, reach: 6, kind: 'sign' as const })), bakeNoise()); this.steam.mesh.visible = this.on; this.all.parent!.add(this.steam.mesh);
    const g = new Green(), [x, y] = jarAt(6, 2), still: readonly (readonly [JarsName, V3, number])[] = [['black-pot', BLACK_POT, 0], ['flour-paper', [x, y, -2.63], 0], ['flour-tin', [x, y + .004, -2.68], 0], ['soup-ladle', [-.75, .87, -2.3], 12]]; for (const [name, at, turn] of still) g.at(at, turn, () => { jars.put(g, name, { dirt: 0 }); }); this.sides.get('back')!.add(jars.mesh(g));
    const stands: readonly (readonly [Side | 'middle', KitchenStreetName, V3, number])[] = [['back', 'hood', [1.7, 1.75, -D + .01], 0], ['right', 'steel-sink', [W - .01, 0, SINK.z], -90], ['left', 'warm-cabinet', [-W + .01, 0, -1.92], 90], ['door', 'grocer-rack', [-2.2, 0, D - .01], 180], ['door', 'steamer-shelf', [1.68, 0, D - .01], 180], ['middle', 'low-stool', [3.1, 0, 1.95], 0]];
    for (const [side, wall] of this.sides) { const mine = stands.filter((q) => q[0] === side); if (!mine.length) continue; const f = new Green(); for (const [, name, at, turn] of mine) f.at(at, turn, () => { street.put(f, name, { dirt: .15 }); }); wall.add(street.mesh(f)); }
  }
  get on(): boolean { return this.body !== null; }
  enters(then?: () => void): void { this.under(() => { this.sets(true); this.o.game.put(comesIn(ROOM)); /* (at once: under the dark the lens would look for a freer way round, and he came in looking at the side wall) */ this.lens.update(0, { card: ROOM, him: this.o.game.hero.pos }); }, then); }
  leaves(then?: () => void): void { this.under(() => { this.sets(false); this.o.game.put(goesOut(ROOM)); }, then); }
  private under(work: () => void, then?: () => void): void { if (this.busy) return; this.busy = true; void (this.o.covered?.(work) ?? Promise.resolve(work())).finally(() => { this.busy = false; then?.(); }); }
  /** What of the city is solid in here is off. Asked again and again, for a cell may come in anew: a handle is good for this moment only */
  private clears(): void {
    const { world } = this.o.fight.phys, m = hull(ROOM), found: RAPIER.Collider[] = [];
    world.intersectionsWithShape({ x: m.x, y: m.y, z: m.z }, m.rot!, new RAPIER.Cuboid(m.hx, m.hy, m.hz), (c) => { if (c.parent()?.isFixed()) found.push(c); return true; }, undefined, groups(0xffff, G_WORLD));
    for (const c of found) { c.setEnabled(false); this.off.add(c.handle); }
  }
  private sets(on: boolean): void {
    if (on === this.on) return; const { phys, dens } = this.o.fight, { world } = phys;
    if (on) {
      this.body = phys.platform(walls()); phys.movePlatform(this.body, 0, 0, 0); this.clears(); /* (or he would stand on nothing for a tick) */ phys.step();
      indoors(ROOM.lamps.map((l) => { const q = spot(l.at[0], l.at[2], l.at[1]); return { at: [q.x, q.y, q.z] as const, colour: l.colour, power: l.power, shade: shadeOf(ROOM, l) }; })); this.was = dens.quiet; dens.quiet = this.quiet;
    } else {
      for (const h of this.off) { const c = world.getCollider(h); if (c?.isValid()) c.setEnabled(true); } this.off.clear(); world.removeRigidBody(this.body!); phys.platforms.delete(this.body!); this.body = null;
      indoors(null); if (dens.quiet === this.quiet) dens.quiet = this.was; this.o.game.hero.wade = 1; this.lens.update(0, null);
    }
    this.all.visible = on; if (this.steam) this.steam.mesh.visible = on; this.dressed(on);
  }
  /** (he fell and stood up elsewhere, or a journey has taken him) */
  tick(dt: number): void { if (!this.on) return; if (this.steam) this.steam.time.value += dt; const there = holds(ROOM, this.o.game.hero.pos, .6); if (!this.busy && !there) { this.sets(false); return; } if ((this.wait -= dt) <= 0) { this.wait = .5; this.clears(); } this.lens.update(dt, there ? { card: ROOM, him: this.o.game.hero.pos } : null); }
  /** how near the lens stands to him in here */
  get shot(): { readonly boom: number; readonly rise: number } | undefined { return this.on ? this.lens.shot(this.o.game.camera.aspect) : undefined; }
  /** a wall the lens stands behind isn't drawn */
  draw(): void { if (!this.on) return; const hide = behind(ROOM, this.o.game.camera.position); for (const [side, g] of this.sides) g.visible = side === 'middle' || !hide.has(side); }
  stop(): void { this.sets(false); if (this.steam) { const { mesh } = this.steam; mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); this.steam = null; } this.black.geometry.dispose(); (this.black.material as THREE.Material).dispose(); }
}
