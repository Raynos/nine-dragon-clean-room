// The foot of the New Tower: the bridge over the gorge, the west gate, and the tower's face over them. All of it is new and all of it is alike:
// pale stone, bronze, jade steel, warm light behind frosted glass. No neon, no washing, no dirt: nobody lives here, and that is what one should feel.
import type { Solid } from '../../core/place';
import { signShape } from '../../look/doors/fronts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ROOMS } from '../../look/parts/panes';
import { dice } from '../../look/stand/street';
import { CARDS } from '../../zone/city/district';
import { AFAR as LEFT, ALL, BRIDGE, COURT_GAP, FLOORS, GATE, HALF, LANDING, LETTERS, NORTH, OUT, PLATE, RAILS, SILL, STOREY, TOWER, WIDE, Y, face, floorsOf } from './plan';

export const STONE: Paint = { scan: 'paving-granite', tint: [1.05, 1.02, .96], wet: .8, grime: .2 }, STRIP: Paint = { scan: 'paving-granite', tint: [.2, .25, .36], wet: 1, grime: .05 };
export const PALE: Paint = { scan: 'concrete-plain', tint: [1.5, 1.5, 1.46], wet: .3, grime: .06 }, FOOT: Paint = { scan: 'paving-granite', tint: [.74, .72, .68], wet: .5, grime: .3 }, TILE: Paint = { scan: 'tile-white', tint: [1.1, 1.06, .96], wet: .3, grime: .1 };
export const BRONZE: Paint = { scan: 'plain', tint: [.27, .19, .11], metal: .85, wet: .45, grime: .3 }, JADE: Paint = { scan: 'plain', tint: [.03, .066, .056], wet: .35, grime: .3 };
/** the lamps' glass, and their roofs */
const HONEY: Paint = { scan: 'plain', tint: [1, .6, .2], glow: .05 }, ROOF: Paint = { scan: 'plain', tint: [.05, .042, .036], metal: .5, wet: .4, grime: .3 };
export const BRASS: Paint = { scan: 'plain', tint: [.5, .31, .11], metal: .9, wet: .6, grime: .15 }, IVORY: Paint = { scan: 'plain', tint: [1, .72, .4], glow: .1 }, SLIT: Paint = { scan: 'plain', tint: [1, .66, .34], glow: .16 }, DARK: Paint = { scan: 'plain', tint: [.1, .11, .12], wet: .9, grime: .1 };
const WARM = [1, .64, .32] as const, RAD = Math.PI / 180;

/** a railing along +x from 0 to `long`, its face to +z: a kerb, posts, thin bars, a broad handrail */
export function railing(s: Shape, long: number): void {
  const bays = Math.max(1, Math.round(long / 2.06)), w = long / bays; s.box([0, 0, -.16], [long, .2, .16], STONE, { skip: 'y', bevel: .02 });
  for (let i = 0; i <= bays; i++) s.box([i * w - .05, .2, -.05], [i * w + .05, 1.08, .05], JADE, { skip: 'yY' });
  s.box([0, .3, -.02], [long, .34, .02], JADE); s.box([-.05, 1.06, -.07], [long + .05, 1.13, .07], BRONZE, { bevel: .015 });
  for (let i = 0; i < bays; i++) for (let k = 1; k < 13; k++) { const x = (i + k / 13) * w; s.box([x - .011, .34, -.011], [x + .011, 1.06, .011], JADE, { skip: 'yY' }); }
}
/** a lamp on a slim post: six panes of honey yellow glass between dark ribs, under two dark roofs, the lower one wide. They all stand alike, and all of them are lit */
export function post(s: Shape, at: V3): void {
  s.at(at, 0, () => { s.tube([[0, 0, 0], [0, .5, 0]], .1, BRONZE, 10, true); s.tube([[0, .5, 0], [0, 3.06, 0]], .045, JADE, 8); s.tube([[0, 3.02, 0], [0, 3.08, 0]], .19, BRONZE, 6, true);
    const six = (k: number, r: number, y: number): V3 => [Math.cos(k * Math.PI / 3) * r, y, Math.sin(k * Math.PI / 3) * r], [lo, hi] = [3.08, 3.6];
    const roof = (k: number, y: number, out: number, mid: number, top: number): void => {
      // (flat at its rim, steep in the middle; from below one sees its underside)
      s.quad(six(k + 1, out, y), six(k, out, y), six(k, mid, y + .055), six(k + 1, mid, y + .055), ROOF); s.quad(six(k + 1, mid, y + .055), six(k, mid, y + .055), six(k, top, y + .2), six(k + 1, top, y + .2), ROOF); s.quad(six(k, out, y), six(k + 1, out, y), six(k + 1, .1, y - .02), six(k, .1, y - .02), ROOF); s.tube([six(k, out, y), six(k + 1, out, y)], .014, BRONZE, 4);
    };
    for (let k = 0; k < 6; k++) {
      s.quad(six(k + 1, .17, lo), six(k, .17, lo), six(k, .235, hi), six(k + 1, .235, hi), HONEY); s.tube([six(k, .173, lo), six(k, .239, hi)], .02, ROOF, 4); s.tube([six(k, .239, hi), six(k + 1, .239, hi)], .02, ROOF, 4); s.tube([six(k, .218, 3.44), six(k + 1, .218, 3.44)], .009, ROOF, 4);
      roof(k, hi + .02, .45, .2, .14); roof(k, hi + .23, .27, .11, .02);
    }
    s.tube([[0, hi + .41, 0], [0, hi + .54, 0]], .022, BRASS, 6, true); s.lamp({ at: [0, 3.34, 0], colour: WARM, power: 52, reach: 9, kind: 'lamp' }); });
}
/** the house's own sign, a ring round nine points, flat before the plane z = `z` */
export function nine(s: Shape, x: number, y: number, z: number, r: number, by: Paint): void {
  s.tube(Array.from({ length: 33 }, (_, i): V3 => [x + Math.cos(i * Math.PI / 16) * r, y + Math.sin(i * Math.PI / 16) * r, z]), r * .055, by, 5);
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) s.tube([[x + a * r * .38, y + b * r * .38, z - .01], [x + a * r * .38, y + b * r * .38, z + r * .07]], r * .115, by, 10, true);
}
/** metres along the bridge where its lamps stand, in pairs */
export const LAMPS = [3, 9.2, 15.4, 21.6] as const;

/** a board that says where the ledge round the foot leads, and an arrow to the right: from x = `x`, its lower edge at y, `tall` high, its face to +z. Gives its width */
function toStation(s: Shape, x: number, y: number, z: number, tall: number): number {
  const wide = tall * signShape('to-station'), room = tall * .95, all = wide + room, m = tall * .08, f = z + .045, gold: Paint = { scan: 'plain', tint: [.72, .5, .12], wet: .2 }, a = x + wide + room * .12, b = x + all - room * .14, c = y + tall / 2, h = tall * .2;
  s.box([x - m, y - m, z], [x + all + m, y + tall + m, z + .04], BRONZE, { bevel: .01 }); s.quad([x + wide, y, f - .002], [x + all, y, f - .002], [x + all, y + tall, f - .002], [x + wide, y + tall, f - .002], { scan: 'plain', tint: [.0065, .033, .023], wet: .2 });
  s.quad([a, c - h * .3, f + .002], [b - h, c - h * .3, f + .002], [b - h, c + h * .3, f + .002], [a, c + h * .3, f + .002], gold); s.quad([b - h * 1.1, c - h, f + .002], [b, c, f + .002], [b, c, f + .002], [b - h * 1.1, c + h, f + .002], gold);
  s.board({ id: 'to-station', at: [x, y, f], wide, tall, glow: .05 }); return all;
}
/** The dark strip: slabs of 1.6 by .9 m, each row half a slab on from the one before, in two shades, with fine pale veins that end within their slab */
function slabs(wet: Shape, a: number, b: number, y: number, mid: number): void {
  const JOINT: Paint = { scan: 'plain', tint: [.012, .013, .018], wet: .5 }, VEIN: Paint = { scan: 'plain', tint: [.16, .15, .14], wet: 1 }, r = dice(2121), up: { normal: V3 } = { normal: [0, 1, 0] };
  const flat = (x0: number, x1: number, z0: number, z1: number, h: number, by: Paint): void => wet.quad([x0, y + h, z1], [x1, y + h, z1], [x1, y + h, z0], [x0, y + h, z0], by, up); flat(a, b, mid - 1.6, mid + 1.6, 0, JOINT);
  for (let row = 0, x = a; x < b; row++, x += .9) for (let k = -1; k < 2; k++) {
    const z0 = Math.max(mid - 1.6, mid - 1.6 + (k + (row % 2 ? .5 : 1)) * 1.6) + .008, z1 = Math.min(mid + 1.6, mid - 1.6 + (k + (row % 2 ? 1.5 : 2)) * 1.6) - .008, x0 = x + .008, x1 = Math.min(b, x + .9) - .008; if (z1 - z0 < .1 || x1 - x0 < .1) continue; const q = .85 + r() * .3;
    flat(x0, x1, z0, z1, .004, { scan: 'plain', tint: r() < .5 ? [.03 * q, .036 * q, .058 * q] : [.034 * q, .04 * q, .064 * q], wet: .55, grime: .05 });
    if (r() < .6) { let px = x0 + .05 + r() * .2, pz = z0 + .06 + r() * (z1 - z0) * .5; const turn = (r() - .3) * .9; for (let i = 0; i < 3; i++) { const nx = Math.min(x1 - .03, px + .12 + r() * .14), nz = Math.max(z0 + .03, Math.min(z1 - .03, pz + turn * .2 + (r() - .4) * .16)), w = .003 + r() * .003; wet.quad([px, y + .007, pz + w], [nx, y + .007, nz + w], [nx, y + .007, nz - w], [px, y + .007, pz - w], VEIN, up); px = nx; pz = nz; } }
  }
}
export function bridge(s: Shape, wet: Shape, walk = false): void {
  const { x: [x0, x1], z: [z0, z1] } = BRIDGE, long = x1 - x0, y = Y + .025, mid = (z0 + z1) / 2;
  const flat = (a: number, b: number, c: number, d: number, by: Paint, up = 0): void => wet.quad([a, y + up, d], [b, y + up, d], [b, y + up, c], [a, y + up, c], by, { u0: a, v0: -d });
  flat(x0 - .1, x1 + 1.1, z0, mid - 1.6, STONE); flat(x0 - .1, x1 + 1.1, mid + 1.6, z1, STONE); slabs(wet, x0 - .1, x1 + 1.1, y, mid);
  for (const e of [-1, 1]) wet.box([x0 - .1, Y, mid + e * 1.6 - .05], [x1 + 1.1, Y + .035, mid + e * 1.6 + .05], BRONZE, { skip: 'y' });
  for (const { at, turn, long: l } of runs(walk)) s.at(at, turn, () => railing(s, l));
  // the plate over the hole between slab and bridge
  wet.box([PLATE.x[0], Y - .3, PLATE.z[0]], [PLATE.x[1], Y + .012, PLATE.z[1]], STONE);
  for (const a of LAMPS) for (const z of [z0 + .55, z1 - .55]) post(s, [x0 + a, Y, z]);
  // three rings of brass let into the dark strip
  for (const a of [6.1, 12.3, 18.5]) for (let i = 0; i < 40; i++) { const p = (k: number, q: number): V3 => [x0 + a + Math.cos(k * Math.PI / 20) * q, y + .012, mid + Math.sin(k * Math.PI / 20) * q]; wet.quad(p(i + 1, .57), p(i, .57), p(i, .515), p(i + 1, .515), BRASS); }
  // its sides over the drop: a deep pale band with a rib under every second post
  for (const [z, e] of [[z0, -1], [z1, 1]] as const) { const at = (a: number, b: number, lo: number, hi: number, out: number, by: Paint): void => s.box([a, Y + lo, Math.min(z, z + e * out)], [b, Y + hi, Math.max(z, z + e * out)], by, { skip: e > 0 ? 'z' : 'Z' }); at(x0, x1, -.95, .02, .14, PALE); at(x0, x1, -1.02, -.95, .18, BRONZE); at(x0, x1, -5, -4.6, .14, PALE); for (let i = 0; i <= 6; i++) at(x0 + long * i / 6 - .14, x0 + long * i / 6 + .14, -4.6, -.95, .12, PALE); }
  // the turned slab he comes from
  wet.at(LANDING.at, LANDING.turn, () => { const l = LANDING.long / 2, w = LANDING.wide / 2; for (const [c, d, by] of [[-w, -1.6, STONE], [1.6, w, STONE], [-1.6, 1.6, STRIP]] as const) wet.quad([-l, .015, d], [l, .015, d], [l, .015, c], [-l, .015, c], by, { u0: 0, v0: -d }); });
  // and once the walk round the foot is open, where that leads: on the slab's railing, and on the last lamp before the way out, which is on one's right
  if (walk) { s.at(LANDING.at, LANDING.turn, () => { toStation(s, -1.5, .33, -LANDING.wide / 2 + .29, .8); }); s.at([x0 + LAMPS[3] - .07, Y, z1 - .55], -90, () => { const w = .64 * (signShape('to-station') + .95); toStation(s, -w - .1, 2.2, .02, .64); for (const y of [2.13, 2.91]) s.box([-w - .1, y - .02, -.03], [.06, y + .02, .02], BRONZE); }); }
  // the seam to the square's strip, which ends at x 34: a step of granite across the slab's end
  s.at(LANDING.at, LANDING.turn, () => s.box([-LANDING.long / 2 - .02, -.02, -LANDING.wide / 2], [-LANDING.long / 2 + .34, .04, LANDING.wide / 2], FOOT, { skip: 'y', bevel: .012 }));
}
/** may he out on to the ledge round the foot? As soon as that walk is open */
export const walks = (): boolean => CARDS.some((c) => c.id === 'tower-walk' && !!c.open);
/** and round the north side, to the people who write letters? */
export const north = (): boolean => CARDS.some((c) => c.id === 'letter-walk' && !!c.open);
/** and down into the court with the screen? */
export const court = (): boolean => CARDS.some((c) => c.id === 'sunken-court' && !!c.open);
type Line = readonly (readonly [number, number])[];
/** a line without the gap at the court's stair */
const apart = (line: Line, n: number): Line[] => { const i = line.findIndex(([x], k) => n > 0 && k > 0 && x > COURT_GAP[1] && line[k - 1]![0] < COURT_GAP[0]); if (i < 0 || !court()) return [line]; const [a, b] = [line[i - 1]!, line[i]!], on = (x: number): readonly [number, number] => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]; return [[...line.slice(0, i), on(COURT_GAP[0])], [on(COURT_GAP[1]), ...line.slice(i)]]; };
/** the railings, one straight run after the other. `walk`: the way out on to the ledge round the foot stands open */
const runs = (walk: boolean): { at: V3; turn: number; long: number; line: number }[] => RAILS.map((line, n) => (n || !north() ? line : [...line.slice(0, -2), NORTH.rail])).flatMap((all, n) => apart(all, n).flatMap((line) => line.slice(1).flatMap((b, i) => { const a = line[i]!; if (walk && a[1] === OUT.z && b[1] === OUT.z) return []; const dx = b[0] - a[0], dz = b[1] - a[1]; return [{ at: [a[0], Y, a[1]] as V3, turn: Math.atan2(-dz, dx) / RAD, long: Math.hypot(dx, dz), line: n }]; })));

/** how high the hills on the gate's glass stand `x` metres from its middle: the far ones, the middle ones, the near ones. The two peaks are beside the seal */
const hills = (x: number, k: number): number => (k === 0 ? 1.75 + 1.15 * Math.max(0, 1 - Math.abs(Math.abs(x) - 1.15) / 1.5) + .16 * Math.sin(x * 3.1) : k === 1 ? 1.35 + .34 * Math.sin(x * 1.3 + 1) + .14 * Math.sin(x * 3.7) : .85 + .26 * Math.sin(x * .9 + 2.4) + .1 * Math.sin(x * 2.9 + 1));
/** One of the gate's four leaves, 3.2 m wide and 4.4 m high: ivory glass in a lattice of dark bronze, and hills etched into the glass, which go on from leaf to leaf. `from`: where its middle stands in the gate */
function leaf(s: Shape, from = 0): void {
  s.box([-1.6, .06, 0], [1.6, 4.46, .06], BRONZE, { bevel: .012 }); const [a, b, lo, hi] = [-1.5, 1.5, .18, 4.36], glass: Paint = { scan: 'plain', tint: [1, .72, .4], glow: .05 };
  s.quad([a, lo, .064], [b, lo, .064], [b, hi, .064], [a, hi, .064], glass);
  for (const [k, tint] of [[.92, .6, .3], [.8, .48, .22], [.62, .35, .15]].entries()) for (let i = 0; i < 20; i++) { const x0 = a + (b - a) * i / 20, x1 = a + (b - a) * (i + 1) / 20, z = .067 + k * .004; s.quad([x0, lo, z], [x1, lo, z], [x1, hills(from + x1, k), z], [x0, hills(from + x0, k), z], { scan: 'plain', tint: tint as unknown as V3, glow: .036 - k * .008 }); }
  for (const x of [-1.6, -.05, 1.5]) s.box([x, .06, .06], [x + .1, 4.46, .13], BRONZE, { skip: 'z', bevel: .01 }); for (const y of [.06, 3.4, 4.34]) s.box([-1.6, y, .06], [1.6, y + (y === .06 ? .16 : .1), .12], BRONZE, { skip: 'z' });
}

/** Where the shut gate stands: four leaves across the passage, `x` their front, `z` the middle */
export const SHUT = { x: 76.45, z: 140, half: 6.5 } as const;
/** and in the east, where Mak's round room stands close behind them: the foot of the leaves, their front to +x */
export const EAST = { x: 164.17, z: 140 } as const;
/** The gate's four leaves. Shut, as it is from the first hour on: a line of light under them, and in their middle a seal one sees from the bridge.
 *  Open, from mission 18 on: folded back, two by two, against the passage's walls */
export function leaves(s: Shape, shut: boolean): void {
  // the board everybody passes on the way to the shut gate, on the railing where the evening sun falls on it
  if (shut) s.at(LANDING.at, LANDING.turn, () => { const z = -LANDING.wide / 2 + .26; s.box([-5.35, .26, z], [-1.95, 1.2, z + .06], BRONZE, { bevel: .012 }); s.board({ id: 'no-way', at: [-5.25, .33, z + .07], wide: 3.2, tall: .8, glow: 0 }); });
  if (!shut) { for (const [n, e] of [[17, 1], [15, -1], [1, 1], [31, -1]] as const) inPassage(s, n, e, () => { for (const k of [0, 1]) s.at([(e > 0 ? -1 : 1) * (8.4 - k * .25), 0, 2.2 + k * .16], 0, () => leaf(s)); }); return; }
  for (const [x, z, turn] of [[SHUT.x + .1, SHUT.z, -90], [EAST.x, EAST.z, 90]] as const) s.at([x, Y, z], turn, () => { for (const x of [-4.83, -1.61, 1.61, 4.83]) s.at([x, 0, 0], 0, () => leaf(s, x));
    s.box([-SHUT.half, 4.48, -.1], [SHUT.half, 5, .24], BRONZE, { skip: 'zY' }); s.quad([-SHUT.half, .035, .06], [SHUT.half, .035, .06], [SHUT.half, .06, .02], [-SHUT.half, .06, .02], { ...SLIT, glow: .5 });
    // the lock is a seal: a bronze plate as wide as a man is tall across both middle leaves, with the house's nine points
    s.tube([[0, 1.95, .1], [0, 1.95, .2]], .86, BRONZE, 36, true); s.tube([[0, 1.95, .2], [0, 1.95, .23]], .74, { ...BRONZE, tint: [.17, .115, .06] }, 36, true); nine(s, 0, 1.95, .235, .66, BRASS);
    s.lamp({ at: [0, 3.6, 1.5], colour: WARM, power: 60, reach: 7, kind: 'room' }); });
}
/** beside its two gates the tower's feet stand open to the street: a high window of frosted glass in each, all the way round, so that nobody gets in past a gate */
export const BAYS = ALL.filter((n) => n % HALF !== 0 && n % HALF !== HALF - 1);
/** (whoever may go round the north side sees those near by as well) */
export const afar = (n: number): boolean => !north() && (LEFT as readonly number[]).includes(n);
/** without those that stand open to the letter walk */
const panes = (): readonly number[] => (north() ? BAYS.filter((n) => !(LETTERS as readonly number[]).includes(n)) : BAYS);
const INSIDE = [ROOMS.corridor, ROOMS.workshop, ROOMS.tea, ROOMS.goods, ROOMS.living] as const;
export function bays(s: Shape): void {
  for (const n of panes()) { const { at, turn } = face(n, -.45); s.at(at, turn, () => { const w = 2.7, pane = 2 * w / 3; s.box([-w, 0, -.1], [w, .7, .06], FOOT, { skip: 'zxXy' }); s.box([-w, 4.6, -.1], [w, 5, .06], BRONZE, { skip: 'zxXY' });
    for (let i = 0; i <= 3; i++) s.box([-w + i * pane - .05, .7, -.06], [-w + i * pane + .05, 4.6, .08], BRONZE, { skip: 'zyY' }); s.box([-w, 3.3, -.04], [w, 3.38, .07], BRONZE, { skip: 'zxX' }); /* (a room behind each bay: 5 m of one plain colour looked like card from the walk before it) */ s.pane({ at: [-w, .7, 0], wide: 2 * w, tall: 3.9, room: INSIDE[n % INSIDE.length]!, lit: .5 }); }); }
}
/** the passage from one of its walls: +z looks across it, x runs along it, 0 is 34.6 m from the tower's middle */
const inPassage = (s: Shape, n: 1 | 15 | 17 | 31, e: number, draw: () => void): void => { const a = n * 360 / TOWER.slices * RAD, r = 34.6; s.at([TOWER.x + Math.cos(a) * r, Y, TOWER.z + Math.sin(a) * r], 90 - a / RAD + e * 90, draw); };

/** two banners of heavy silk over each gate, on the wall above the street's walls */
function banners(s: Shape): void {
  // (each hangs 1.5 m further from the gate's middle than its wall's middle is)
  for (const [n, out] of [[HALF - 1, 1.5], [HALF, -1.5], [0, -1.5], [TOWER.slices - 1, 1.5]] as const) { const { at: [x, y, z0], turn } = face(n, .3), a = turn * RAD; s.at([x + Math.cos(a) * out, y, z0 - Math.sin(a) * out], turn, () => {
    const w = .875, top = 9.15, low = 4.95, silk = (i: number): Paint => ({ scan: 'plain', tint: [.17 + Math.cos(i * 1.05) * .05, .011, .022], wet: .05, grime: .1, glow: .012 }), z = (i: number, y: number): number => .1 + Math.sin(i * 1.05) * .06 * (top + .6 - y) / 4.2;
    s.tube([[-w - .16, top + .03, .07], [w + .16, top + .03, .07]], .035, BRASS, 8, true); for (const e of [-1, 1]) { s.tube([[e * (w + .13), top + .03, .07], [e * (w + .22), top + .03, .07]], .065, BRASS, 8, true); s.box([e * w * .8 - .02, top, -.2], [e * w * .8 + .02, top + .05, .07], BRONZE); }
    for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) { const x0 = -w + w * i / 6, x1 = x0 + w / 6, y0 = low + (top - low) * k / 4, y1 = low + (top - low) * (k + 1) / 4; s.quad([x0, y0, z(i, y0)], [x1, y0, z(i + 1, y0)], [x1, y1, z(i + 1, y1)], [x0, y1, z(i, y1)], silk(i)); }
    s.tube([[-w - .03, low, .07], [w + .03, low, .07]], .045, BRASS, 8, true); nine(s, 0, 7.35, .17, .56, BRASS);
  }); }
}
export function gate(s: Shape, wet: Shape): void {
  banners(s);
  // the ends of the walls the tower stands on, with a plinth; at the gate they are its jambs
  for (const i of ALL) { const k = i % HALF, jamb = k === 1 || k === HALF - 1, a = i * 360 / TOWER.slices * RAD, r = TOWER.outer - .02, half = jamb ? 2.16 : k ? 1.86 : 0; if (!half) continue;
    s.at([TOWER.x + Math.cos(a) * r, Y, TOWER.z + Math.sin(a) * r], 90 - a / RAD, () => { s.box([-half, 0, 0], [half, 5, .1], PALE, { skip: 'zyY' }); s.box([-half - .04, 0, 0], [half + .04, .6, .16], FOOT, { skip: 'zy', bevel: .02 }); if (jamb) { s.box([-.5, 1.5, .1], [.5, 3.6, .16], BRONZE, { skip: 'z' }); s.quad([-.42, 1.58, .165], [.42, 1.58, .165], [.42, 3.52, .165], [-.42, 3.52, .165], SLIT); s.lamp({ at: [0, 2.6, .9], colour: WARM, power: 60, reach: 9, kind: 'room' }); } });
  }
  // the passage's two walls: a tiled dado with a bronze line, a slit of light along it, and the leaves of the gate folded back
  for (const [n, e] of [[17, 1], [15, -1]] as const) inPassage(s, n, e, () => {
    s.box([-10.3, 0, 2.1], [10.3, 2.3, 2.15], TILE, { skip: 'zyxX' }); s.box([-10.3, 2.3, 2.1], [10.3, 4.99, 2.14], PALE, { skip: 'zYxX' }); s.box([-10.3, 2.28, 2.1], [10.3, 2.36, 2.19], BRONZE, { skip: 'z' }); s.box([-10.3, 0, 2.1], [10.3, .16, 2.2], FOOT, { skip: 'zy' }); s.quad([-10.3, 2.39, 2.17], [10.3, 2.39, 2.17], [10.3, 2.45, 2.17], [-10.3, 2.45, 2.17], SLIT);
    for (const q of [-4.5, 3]) s.lamp({ at: [q, 2.8, 2.9], colour: WARM, power: 44, reach: 9, kind: 'room' });
  });
  // the floor of the passage goes on from the bridge, 13 m wide at the street and narrower inwards
  const strip = (xa: number, xb: number, za: [number, number], zb: [number, number], by: Paint): void => wet.quad([xa, Y + .025, za[1]], [xb, Y + .025, zb[1]], [xb, Y + .025, zb[0]], [xa, Y + .025, za[0]], by, { uv: [[xa, -za[1]], [xb, -zb[1]], [xb, -zb[0]], [xa, -za[0]]] });
  strip(75.1, 95.8, [133.3, 142], [137.3, 142], STONE); strip(75.1, 95.8, [145.2, 146.7], [142.6, 142.7], STONE); strip(75.1, 95.8, [142, 145.2], [142, 142.6], STRIP);
  const [px, pz, w] = GATE.post; s.box([px - w / 2 - .06, Y, pz - w / 2 - .06], [px + w / 2 + .06, Y + 5, pz + w / 2 + .06], PALE, { skip: 'yY' }); s.box([px - w / 2 - .12, Y, pz - w / 2 - .12], [px + w / 2 + .12, Y + .6, pz + w / 2 + .12], FOOT, { skip: 'y', bevel: .02 });
}

/** the wall over the street's walls, all the way round, under the homes: those are the city's own (card.ts) */
export function front(s: Shape): void {
  for (const n of ALL) { const { at, turn } = face(n, .1); s.at(at, turn, () => {
    const h = WIDE / 2 + .03, lo = SILL[0] - Y, hi = SILL[1] - Y;
    // a slab with a slit of light under its cornice
    s.box([-h, lo, 0], [h, hi, .12], PALE, { skip: 'z' }); s.box([-h, lo - .02, 0], [h, lo + .3, .3], BRONZE, { skip: 'z' }); s.box([-h, hi - .2, 0], [h, hi + .18, .55], PALE, { skip: 'z', bevel: .03 }); s.quad([-h, hi - .34, .13], [h, hi - .34, .13], [h, hi - .24, .13], [-h, hi - .24, .13], SLIT);
  }); }
}

/** The lights, for a mission: `lit()` as on every evening; `lit(null)` the whole tower black; `lit(31)` black but for that floor of the story, one storey higher for each number */
let only: number | null | undefined; export const lit = (floor?: number | null): void => { only = floor; }, isLit = (): number | null | undefined => only;
/** the story's floor 40 lies at the landing's height in the drawing, 29 storeys over the sill */
export const storeyOf = (floor: number): number => Math.max(0, Math.min(FLOORS - 1, Math.round(floor) - 11));
/** so many storeys stand all the way round; the higher ones only in the north-west, where the ring's top climbs */
export const ROUND = Math.min(...ALL.map(floorsOf));
const dull = (r: number, g: number, b: number, wet = .2): Paint => ({ scan: 'plain', tint: [r, g, b], wet }), NIGHT: Paint = { scan: 'concrete-stained', tint: [.12, .11, .115], grime: .7 }, SLAB: Paint = { scan: 'concrete-stained', tint: [.06, .055, .06], grime: .8 }, SILLS: Paint = { scan: 'concrete-stained', tint: [.21, .195, .19], grime: .6 };
const FRAME = dull(.055, .045, .038), GLASS = dull(.006, .007, .01, .9), BLINDS = [dull(.055, .045, .036), dull(.036, .04, .046), dull(.065, .034, .026), dull(.075, .066, .052)] as const;
/** one ring of windows, `out` before the glass that is there: the middle, half the width, foot and head of each, and how far before the wall */
const windows = (f: number, draw: (s: { n: number; k: number; x: number; w: number; a: number; b: number; z: number }) => void, around: (n: number, all: () => void) => void): void => { for (const n of ALL) if (f < floorsOf(n)) { const y = SILL[1] - Y + f * STOREY; around(n, () => { for (let k = 0; k < 3; k++) draw({ n, k, x: (k - 1) * WIDE / 3 + (k - 1) * -.06, w: .72, a: y + .95, b: y + 3.05, z: f < 7 && !afar(n) ? .03 : .1 }); }); } };
const turned = (s: Shape) => (n: number, all: () => void): void => { const { at, turn } = face(n, .1); s.at(at, turn, all); }, flat = (s: Shape, x0: number, y0: number, x1: number, y1: number, z: number, by: Paint): void => s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], by);
/** how far before the wall it lies: before the balconies and the washing of the homes, whose lamps are the city's and know nothing of a mission */ const VEIL = 1.5;
/** The tower without power, the last picture of the story: a stained wall before the homes, a slab and a line of sills at every storey, and windows in frames, darker than the wall, with a blind here and there, no two alike.
 *  Where he stands then is the bridge before the gate, in the west: what only shows from near is on that side and up to 24 storeys, and a phone does without it */
const seen = (n: number): boolean => Math.cos((n + .5) * 2 * Math.PI / TOWER.slices) < .2;
export function black(s: Shape, phone = false): void {
  const by = turned(s), half = (out: number): number => (TOWER.outer + VEIL + .15 + out) * Math.tan(Math.PI / TOWER.slices) + .02;
  for (const n of ALL) { const hi = SILL[1] - Y, top = hi + floorsOf(n) * STOREY, h = half(0); by(n, () => {
    flat(s, -h, hi, h, top + .4, VEIL, NIGHT); s.quad([-h, hi, 0], [h, hi, 0], [h, hi, VEIL], [-h, hi, VEIL], NIGHT); s.quad([-h, top + .4, VEIL], [h, top + .4, VEIL], [h, top + .4, 0], [-h, top + .4, 0], NIGHT); flat(s, -h, hi - .35, h, hi - .23, .142, DARK);
    for (let y = hi, f = 0; f < floorsOf(n); f++, y += STOREY) { const out = half(.22); const near = !phone && seen(n) && f < 24; if (f && near) flat(s, -h, y - .16, h, y + .1, VEIL + .03, SLAB); /* (from below one sees the sills' undersides, in the shade) */ flat(s, -out, y + .78, out, y + .92, VEIL + .22, SILLS); if (near) s.quad([-h, y + .78, VEIL], [h, y + .78, VEIL], [out, y + .78, VEIL + .22], [-out, y + .78, VEIL + .22], SLAB); }
  }); }
  for (let f = 0; f < FLOORS; f++) windows(f, ({ n, k, x, w, a, b, z: z0 }) => {
    const z = z0 + VEIL, dice = (n * 7 + f * 13 + k * 29 + n * f * 3 + k * f) % 11, cloth = BLINDS[(n * 3 + f + k * 2) % 4]!, head = b - .06;
    const near = !phone && seen(n); if (near && f < 24) flat(s, x - w - .1, a - .06, x + w + .1, b + .1, z, FRAME); flat(s, x - w, a, x + w, b, z + .03, GLASS);
    if (dice < 5 && seen(n)) { const down = [1, .4, .55, .72, 1][dice]!, right = dice === 4 ? x - w * .1 : x + w - .04; flat(s, x - w + .04, head - (head - a) * down, right, head, z + .06, cloth); }
    if (near && f < 14) flat(s, x - .035, a, x + .035, b, z + .09, FRAME);
  }, by);
}
/** The one floor that is lit then, that storey counted from 0. Those under ROUND are all alike: one is enough, moved up or down */
export const oneFloor = (s: Shape, storey = 8): void => { windows(storey, ({ x, w, a, b, z }) => { flat(s, x - w, a, x + w, b, z + VEIL + .12, { scan: 'plain', tint: [1, .6, .3], glow: .09 }); }, turned(s)); };
/** Over each railing stands an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`): with a run and a second jump he went over. The north line
 *  has the drop behind it, the south line before it, as they run from the square to the tower */
export const edges = (walk: boolean): Solid[] => runs(walk).map(({ at: [x, , z], turn, long, line }): Solid => ({ x: x + Math.cos(turn * RAD) * long / 2, y: Y + 5.1, z: z - Math.sin(turn * RAD) * long / 2, hx: long / 2 + .08, hy: 4.05, hz: .05, rot: { x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) }, tone: 'wall', edge: line ? 1 : -1 }));
/** what one bumps into: the railings, the lamp posts, the windows between the tower's feet, the shut gate; and the plate he walks on */
export function solids(shut: boolean, walk = false): Solid[] {
  const { x: [x0], z: [z0, z1] } = BRIDGE, rot = (turn: number): Solid['rot'] => ({ x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) });
  const across = ({ at: [x, , z], turn }: { at: V3; turn: number }, hx: number): Solid => ({ x, y: Y + 2.5, z, hx, hy: 2.5, hz: .2, rot: rot(turn), tone: 'wall' });
  return [...(shut ? [across({ at: [SHUT.x + .15, Y, SHUT.z], turn: -90 }, SHUT.half + .1), across({ at: [EAST.x + .08, Y, EAST.z], turn: 90 }, SHUT.half + .1)] : []), ...panes().map((n) => across(face(n, -.5), 2.8)),
    ...runs(walk).map(({ at: [x, , z], turn, long }): Solid => ({ x: x + Math.cos(turn * RAD) * long / 2, y: Y + .56, z: z - Math.sin(turn * RAD) * long / 2, hx: long / 2, hy: .57, hz: .16, rot: rot(turn), tone: 'wall' })),
    ...LAMPS.flatMap((q) => [z0 + .55, z1 - .55].map((z): Solid => ({ x: x0 + q, y: Y + 1.6, z, hx: .1, hy: 1.6, hz: .1, tone: 'wall' }))),
    ...edges(walk),
    { x: (PLATE.x[0] + PLATE.x[1]) / 2, y: Y - .15, z: (PLATE.z[0] + PLATE.z[1]) / 2, hx: (PLATE.x[1] - PLATE.x[0]) / 2, hy: .15, hz: (PLATE.z[1] - PLATE.z[0]) / 2, tone: 'wall' }];
}
