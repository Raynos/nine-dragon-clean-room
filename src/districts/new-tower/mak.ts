// Mak's round room: nine metres of clear floor, twelve doors, in the tower's east gate. It is joinery and carries nothing. On most days its two ways
// through stand open and it is a passage like any other. In the fight whoever plays it moves the leaves: `turned` holds how far each one stands open.
//
// Doors are counted clockwise as seen from above: 1 west, 4 north, 7 east, 10 south. 1 and 7 are the ways through, 1.6 m with two leaves; the others
// are .9 by 2.1 m. All open into the room and lie flat against the wall beside them: `open` of a leaf says at how many degrees, since the wall is round. One wedge holds three neighbours: 12-1-2, 3-4-5, 6-7-8, 9-10-11, and the
// brass rod over their lintels shows which. The walls are solid from here (`makSolids`); the leaves are not: the fight says which of them stand shut.
import { marks } from './marks';
import type { Solid } from '../../core/place';
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { TOWER, Y } from './plan';

export const ROOM = { x: TOWER.x + 39.2, z: TOWER.z, r: 4.62, clear: 4.5, high: 4.62, thick: .14 } as const;
export const GROUPS = [[12, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]] as const;
const RAD = Math.PI / 180, /** which neighbour lies on the side of -x: of door 1 that is 12 */ HINGE = -1, STEP = 27.2, WAY = 1.6, DOOR = .9, HEAD = 2.1;
/** where a door's middle is, in degrees clockwise from the west: the two gaps beside each way through are wider */
const middle = (n: number): number => (n === 1 ? 0 : n === 7 ? 180 : n < 7 ? 39.5 + (n - 2) * STEP : 219.5 + (n - 8) * STEP);
/** the place at that angle, `r` from the room's middle; and the turn that looks from there into the room */
const place = (deg: number, r: number, up = 0): V3 => [ROOM.x - Math.cos(deg * RAD) * r, Y + up, ROOM.z - Math.sin(deg * RAD) * r], inward = (deg: number): number => 90 - deg;
export interface Door { n: number; deg: number; wide: number; /** the middle of its sill, on the wall's inner face */ at: V3; /** degrees: looks into the room */ turn: number; /** half the angle it takes up */ half: number }
export const DOORS: readonly Door[] = Array.from({ length: 12 }, (_, i) => { const n = i + 1, deg = middle(n), wide = n === 1 || n === 7 ? WAY : DOOR, half = Math.asin(wide / 2 / ROOM.r) / RAD; return { n, deg, wide, at: place(deg, Math.cos(half * RAD) * ROOM.r), turn: inward(deg), half }; });
/** degrees of bare wall beside that door, on the side where the hinge is: a hinge at -x has the door with the next lower number beside it */
const GAP = (n: number, side: 1 | -1): number => { const d = DOORS[n - 1]!, e = DOORS[(n - 1 + (side > 0 ? HINGE : -HINGE) + 12) % 12]!, apart = Math.abs(((e.deg - d.deg + 540) % 360) - 180); return apart - d.half - e.half; };
/** A leaf: its hinge at the floor, how wide, and to which side it turns. Shut it reaches from the hinge along its own `side` * x */
export interface Leaf { door: number; hinge: V3; turn: number; wide: number; side: 1 | -1; /** degrees at which it lies against the wall */ open: number }
export const LEAVES: readonly Leaf[] = DOORS.flatMap(({ n, at: [x, y, z], turn, wide }) => {
  const near = (side: 1 | -1): number => { const k = GAP(n, side), d = DOORS[n - 1]!; return Math.floor(180 - d.half - k / 2) - 4; }, [cx, cz] = [Math.cos(turn * RAD), -Math.sin(turn * RAD)], on = (side: 1 | -1, w: number): Leaf => ({ door: n, hinge: [x - side * cx * wide / 2, y, z - side * cz * wide / 2], turn, wide: w, side, open: near(side) });
  return wide === WAY ? [on(1, WAY / 2), on(-1, WAY / 2)] : [on(1, DOOR)];
});
/** degrees each leaf stands open, in the order of LEAVES. The fight writes here, and what is drawn follows. Left alone: the ways through open, the rest shut */
export const atRest = (): number[] => LEAVES.map(({ door, open }) => (door === 1 || door === 7 ? open : 0));
export const turned: number[] = atRest();
/** What the fight lets the panes say (shadows.ts reads it). A door's number: somebody stands close behind it, and its pane is lit. Null: nobody behind any of
 *  them. Undefined, as in every quiet hour: the two who wait there anyway */
let behind: number | null | undefined; export const shows = (door?: number | null): void => { behind = door; }, shown = (): number | null | undefined => behind;
/** for whoever draws or feels a leaf: the turn (degrees) it has now. It swings into the room */
export const leafTurn = (l: Leaf, open: number): number => l.turn - l.side * open;

/** over this height the wall is dark boards: the lamp stands on the doors and on whoever is among them */
const RAIL = 2.74, DUSK: Paint = { scan: 'wood-dark', tint: [.62, .46, .35], wet: .25, grime: .3 };
const PALE: Paint = { scan: 'plain', tint: [.56, .53, .46], wet: .12, grime: .05 }, BACK: Paint = { scan: 'wood-planks', tint: [1.6, 1.3, .95], wet: .05, grime: .15 }, JADE: Paint = { scan: 'plain', tint: [.03, .066, .056], wet: .45, grime: .2 };
const BRASS: Paint = { scan: 'plain', tint: [.42, .29, .12], metal: .9, wet: .6, grime: .15 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.5, 1.05, .75], wet: .5, grime: .08 }, GRANITE: Paint = { scan: 'paving-granite', tint: [.95, .92, .85], wet: .8, grime: .12 }, SLIT: Paint = { scan: 'plain', tint: [1, .66, .34], glow: .12 };

/** the wall's pieces between two doors, and over each door: from angle to angle, from height to height */
const gaps = (): { a: number; b: number; lo: number }[] => DOORS.flatMap((d, i) => { const e = DOORS[(i + 1) % 12]!, to = e.deg + (i === 11 ? 360 : 0); return [{ a: d.deg + d.half, b: to - e.half, lo: 0 }, { a: d.deg - d.half, b: d.deg + d.half, lo: HEAD }]; });
const flat = (a: number, b: number): { at: V3; turn: number; wide: number } => { const half = (b - a) / 2 * RAD; return { at: place((a + b) / 2, Math.cos(half) * ROOM.r), turn: inward((a + b) / 2), wide: 2 * Math.sin(half) * ROOM.r }; };
export function room(s: Shape): void {
  for (const { a, b, lo } of gaps()) {
    const { at, turn, wide } = flat(a, b), w = wide / 2 + .012; s.at(at, turn, () => {
      s.box([-w, lo, -ROOM.thick], [w, RAIL, 0], PALE); s.box([-w, RAIL, -ROOM.thick], [w, ROOM.high, 0], DUSK); s.box([-w, lo, -ROOM.thick - .02], [w, ROOM.high - .1, -ROOM.thick], BACK, { skip: 'z' });
      s.box([-w, ROOM.high, -ROOM.thick - .03], [w, ROOM.high + .09, .05], WOOD, { bevel: .012 }); if (!lo) s.box([-w, 0, 0], [w, .16, .022], WOOD, { skip: 'yz' });
      s.box([-w, RAIL - .04, 0], [w, RAIL + .04, .03], WOOD, { skip: 'z' }); s.box([-w, RAIL, 0], [-w + .07, ROOM.high, .035], WOOD, { skip: 'yYz' });
    });
  }
  marks(s, (deg, draw) => { const d = [...DOORS.keys()].map((i) => gaps()[i * 2]!).find(({ a, b }) => deg > a && deg < b)!, { at, turn } = flat(d.a, d.b); s.at(at, turn, draw); });
  // frames, a sill of brass, and the line of light that every door in this house has under it
  for (const { at, turn, wide } of DOORS) s.at(at, turn, () => { const w = wide / 2; for (const e of [-1, 1]) s.box([Math.min(e * w, e * (w + .075)), 0, -ROOM.thick - .035], [Math.max(e * w, e * (w + .075)), HEAD + .08, .03], WOOD, { bevel: .008 }); s.box([-w, HEAD, -ROOM.thick - .035], [w, HEAD + .08, .03], WOOD); s.box([-w, 0, -ROOM.thick], [w, .02, .01], BRASS); s.box([-w + .02, .02, -.075], [w - .02, .044, -.03], SLIT); });
  // behind each of the ten that lead nowhere a closet with a light in it: a leaf that stands open by a hand's breadth is a bright line from across the room
  for (const { n, at, turn, wide } of DOORS) if (n !== 1 && n !== 7) s.at(at, turn, () => { const w = wide / 2 + .06, z = -ROOM.thick - .4; s.quad([-w, 0, z], [w, 0, z], [w, HEAD, z], [-w, HEAD, z], /* (in the fight all twelve stand open: a dim room, and not a lit board) */ { scan: 'plain', tint: [1, .5, .22], glow: .018 }); for (const e of [-1, 1]) s.box([Math.min(e * w, e * (w + .03)), 0, z], [Math.max(e * w, e * (w + .03)), HEAD, -ROOM.thick], BACK, { skip: 'yY' }); s.box([-w, HEAD, z], [w, HEAD + .03, -ROOM.thick], BACK); s.quad([-w, .006, -ROOM.thick], [w, .006, -ROOM.thick], [w, .006, z], [-w, .006, z], GRANITE); });
  // a stop round each hole behind the leaf, so that no light comes past a door that is shut, but under it
  for (const { at, turn, wide } of DOORS) s.at(at, turn, () => { const w = wide / 2; s.box([-w, HEAD - .035, -.095], [w, HEAD, -.066], WOOD, { skip: 'Yz' }); for (const e of [-1, 1]) s.box([Math.min(e * w, e * (w - .03)), .05, -.095], [Math.max(e * w, e * (w - .03)), HEAD, -.066], WOOD, { skip: 'yYz' }); });
  // which three belong together: a thin rod over their lintels
  for (const g of GROUPS) { const all = g.map((n) => DOORS[n - 1]!), from = all[0]!.deg - all[0]!.half - (g[0] === 12 ? 360 : 0), to = all[2]!.deg + all[2]!.half, line = Array.from({ length: 25 }, (_, i) => place(from + (to - from) * i / 24, ROOM.clear - .045, 2.42)); s.tube(line, .016, BRASS, 7, true); for (const q of [0, 6, 12, 18, 24]) { const d = from + (to - from) * q / 24; s.tube([place(d, ROOM.clear - .045, 2.42), place(d, ROOM.r, 2.42)], .009, BRASS, 5); } }
  // the floor: a round of granite with a brass ring where the leaves end, a hair over the gate's paving
  const n = 48, ring = (r0: number, r1: number, by: Paint, up: number): void => { for (let i = 0; i < n; i++) { const a = i * 360 / n, b = a + 360 / n, uv = ([x, , z]: V3): readonly [number, number] => [x, -z], q = [place(a, r1, up), place(b, r1, up), place(b, r0, up), place(a, r0, up)] as const; s.quad(q[0], q[3], q[2], q[1], by, { uv: [uv(q[0]), uv(q[3]), uv(q[2]), uv(q[1])], normal: [0, 1, 0] }); } };
  ring(.02, 3.5, GRANITE, .012); ring(3.5, 3.56, BRASS, .014); ring(3.56, ROOM.r, { ...GRANITE, tint: [.6, .62, .6] }, .012);
  // (behind the east door two floors of the city lie in one plane and flicker: slabs over both, before the shut gate as well, paved as the bridge in the west)
  for (const [x0, x1, z0, z1] of [[163.7, 165.65, 133.2, 146.8], [165.65, 168.2, 132.4, 140.05]] as const) s.quad([x0, Y + .012, z1], [x1, Y + .012, z1], [x1, Y + .012, z0], [x0, Y + .012, z0], { ...GRANITE, tint: [1.05, 1.02, .96] }, { uv: [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]], normal: [0, 1, 0] });
  // the lid: boards from the middle outward on twelve beams, one for each door. No daylight, no sky
  const LID: Paint = { scan: 'wood-dark', tint: [.85, .62, .46], wet: .3, grime: .3 }, top = ROOM.high - .02; for (let i = 0; i < n; i++) { const a = i * 360 / n, b = a + 360 / n; s.quad(place(0, 0, top), place(0, 0, top), place(b, ROOM.r + .05, top), place(a, ROOM.r + .05, top), i % 2 ? LID : { ...LID, tint: [.72, .52, .4] }); s.quad(place(a, ROOM.r + .16, top + .1), place(b, ROOM.r + .16, top + .1), place(0, 0, top + .1), place(0, 0, top + .1), LID); }
  for (const d of DOORS) s.tube([place(d.deg, .3, top - .06), place(d.deg, ROOM.r, top - .06)], .055, WOOD, 6); s.at([ROOM.x, Y + top - .14, ROOM.z], 0, () => s.box([-.34, 0, -.34], [.34, .13, .34], WOOD, { bevel: .03 }));
  // one lamp over the middle and no other: over 4 m, so the lens stays free
  s.at([ROOM.x, Y, ROOM.z], 0, () => { s.tube([[0, 4.5, 0], [0, 4.36, 0]], .02, BRASS, 6); const PAPER: Paint = { scan: 'plain', tint: [1, .7, .4], glow: .16 }, on = (i: number, j: number): V3 => { const a = i * Math.PI / 8, e = j * Math.PI / 8; return [Math.cos(a) * Math.sin(e) * .2, 4.19 - Math.cos(e) * .18, Math.sin(a) * Math.sin(e) * .2]; }; for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) s.quad(on(i + 1, j), on(i, j), on(i, j + 1), on(i + 1, j + 1), PAPER); s.box([-.07, 4.35, -.07], [.07, 4.39, .07], BRASS, { bevel: .015 }); s.lamp({ at: [0, 3.9, 0], colour: [1, .66, .36], power: 46, reach: 8, kind: 'lamp' }); });
  // and a bracket lamp outside, over each way through
  for (const { at, turn } of [DOORS[0]!, DOORS[6]!]) s.at(at, turn, () => { const z = -ROOM.thick; s.box([-.05, 2.5, z - .3], [.05, 2.56, z], BRASS); s.box([-.11, 2.28, z - .4], [.11, 2.5, z - .18], { scan: 'plain', tint: [1, .7, .4], glow: .09 }, { bevel: .06 }); s.lamp({ at: [0, 2.2, z - 1.1], colour: [1, .68, .38], power: 13, reach: 7, kind: 'lamp' }); });
}
/** a leaf by itself: its hinge at 0, reaching to `wide` along its side, its face to the room. Jade boards, a frosted pane, a brass handle */
/** what one makes out through a leaf's frosted pane (shadows.ts): nothing, a lamp alone, shelves with jars, or somebody who stands there and waits */
export type Behind = 'dark' | 'lamp' | 'shelves' | 'who';
export const BEHIND: readonly Behind[] = ['lamp', 'dark', 'dark', 'shelves', 'who', 'dark', 'lamp', 'dark', 'dark', 'who', 'dark', 'shelves', 'lamp', 'dark'];
export function leaf(wide: number, side: 1 | -1, behind: Behind = 'lamp'): Shape {
  const s = new Shape(), at = (a: number, b: number, y0: number, y1: number, z0: number, z1: number, by: Paint, o = {}): void => s.box([Math.min(side * a, side * b), y0, z0], [Math.max(side * a, side * b), y1, z1], by, o), w = wide - .006;
  at(.006, w, .046, HEAD - .008, -.045, 0, JADE, { bevel: .008 });
  for (const [z0, z1] of [[0, .012], [-.057, -.045]] as const) { at(.13, w - .13, 1.06, 1.86, z0, z1, behind === 'dark' ? { scan: 'plain', tint: [.09, .11, .1], wet: .7, grime: .2 } : { scan: 'plain', tint: [1, .66, .36], glow: .016 }); at(.13, w - .13, .2, .86, z0, z1, WOOD); for (const y of [1.03, 1.44, 1.86]) at(.11, w - .11, y, y + .03, z0 - .004, z1 + .004, BRASS); }
  for (const z of [.03, -.075]) at(w - .16, w - .05, 1, 1.03, z, z + .014, BRASS, { bevel: .005 }); at(w - .115, w - .085, .985, 1.045, -.075, .044, BRASS); for (const y of [.25, 1.05, 1.82]) at(-.006, .02, y, y + .1, -.02, .012, BRASS);
  return s;
}
/** A wedge as he drives them in: 26 cm of hard wood with a brass shoe, flat before the sill, its thin end under the leaf. Its origin is the middle of the sill, on the
 *  wall's inner face; put it at `DOORS[n - 1].at`, turned like the door. In the fight it lies at the middle door of each three: 1, 4, 7, 10 */
export function wedge(): Shape {
  const s = new Shape(), w = .055, by: Paint = { ...WOOD, tint: [1.9, 1.2, .7] }, [z0, z1, lo, hi] = [-.03, .23, .012, .075], side = (x: number, e: 1 | -1): void => { const q: V3[] = [[x, 0, z0], [x, 0, z1], [x, hi, z1], [x, lo, z0]]; if (e < 0) s.quad(q[0]!, q[1]!, q[2]!, q[3]!, by); else s.quad(q[1]!, q[0]!, q[3]!, q[2]!, by); };
  s.quad([-w, lo, z0], [-w, hi, z1], [w, hi, z1], [w, lo, z0], by, { normal: [0, .97, -.23] }); side(-w, -1); side(w, 1); s.quad([-w, 0, z1], [w, 0, z1], [w, hi, z1], [-w, hi, z1], by); s.box([-w - .004, 0, z1 - .035], [w + .004, hi + .004, z1 + .006], BRASS, { bevel: .004 });
  return s;
}
/** places for the fight and for looking, in the city's metres: the middle, before and behind the two ways through, a step inside each door. Not on the card: they lie too far from its box */
const spot = (x: number, z: number, degrees: number): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: Y + .05, z }, facing: degrees * RAD });
export const SPOTS: Readonly<Record<string, ReturnType<typeof spot>>> = { mak: spot(ROOM.x, ROOM.z, 270), 'mak-in': spot(ROOM.x - ROOM.r - 1.5, ROOM.z, 90), 'mak-out': spot(ROOM.x + ROOM.r + .75, ROOM.z, 90), ...Object.fromEntries(DOORS.map(({ n, at: [x, , z], turn }) => [`mak-door-${n}`, spot(x + Math.sin(turn * RAD) * .75, z + Math.cos(turn * RAD) * .75, turn)])) };
/** the lid, so that the lens doesn't rise through it */
export const lidSolid = (): Solid => ({ x: ROOM.x, y: Y + ROOM.high + .05, z: ROOM.z, hx: ROOM.r, hy: .05, hz: ROOM.r, tone: 'wall' });
/** the wall with its twelve holes. It turns with the room, so each piece is a turned box */
export const makSolids = (): Solid[] => gaps().map(({ a, b, lo }) => { const { at: [x, , z], turn, wide } = flat(a, b), back = ROOM.thick / 2, t = turn * RAD; return { x: x - Math.sin(t) * back, y: Y + (lo + ROOM.high) / 2, z: z - Math.cos(t) * back, hx: wide / 2, hy: (ROOM.high - lo) / 2, hz: back, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' }; });
