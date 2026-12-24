// What is under his feet on Goodnight Bridge and beside him: steel plates with strips of grating where the screen's light comes up, the railing along both
// open edges, the net on its arms below the edge, and the steps down to it. `deckStops` is the solid side of the same numbers.
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { p, plain } from '../../look/things/make';
import { FRAMES, DECK, DRAWN, HATCH, HATCHES, MID, NET, NETS, RAIL_HIGH, RAIL_PIECES, SCREEN, TO, railAt, spot, type Rail } from './where';

const PLATE: Paint = p('metal-sheet', [.5, .52, .52], { wet: .55, grime: .7 }), KERB: Paint = p('metal-flaking', [.78, .62, .2], { wet: .4, grime: .8 }), GREEN: Paint = p('metal-flaking', [.34, .62, .54], { wet: .35, grime: .55 }), WIRE: Paint = p('metal-flaking', [.7, .7, .68], { wet: .3, grime: .4 }), BAR: Paint = p('metal-flaking', [.36, .36, .36], { wet: .6, grime: .6 }), CORD: Paint = plain([.07, .16, .15]), GRIP: Paint = p('wood-planks', [.95, .62, .38], { wet: .3, grime: .5 });
/** the grating: two strips along the bridge, `q` metres off its middle line, .7 m wide */
export const GRATES = [-3.05, 3.05] as const;
/** how much of the screen's light comes up at x: all of it over the screen, a little at the gap */
export const fromBelow = (x: number): number => Math.max(.16, 1 - Math.max(0, Math.abs(x - SCREEN.x) - SCREEN.wide / 2) / 55);

/** the plates, into the street's wet floor */
/** under the hall's own lamps the same light went nearly white on both sides of a fight, so in there it is a third of that out in the gap */
/** east of the hall the screen falls behind: none of its light is left 60 m on. In the west the ropemakers' street has it for 24 m more */
const far = (x: number): number => Math.max(0, 1 - (x < DRAWN ? (DRAWN - x) / 24 : Math.max(0, x - TO) / 60));
const inHall = (x: number): boolean => x > FRAMES[0]! && x < TO + .4, dim = (x: number): number => (inHall(x) ? .32 : x > TO ? .34 * far(x) : far(x));
/** the deck's paint beside a grating, for its three rows of points, from blue to the deck's own grey. What glows there glows in this colour, so in the hall it is
 *  as blue but darker: its lamps light the paint as well, and a pale blue went white under them */
const paint = (x: number, row: number): [number, number, number] => { const k = [1, .5, 0][row]! * far(x), to = x > FRAMES[0]! ? [.05, .2, .32] : [.2, .64, .94]; return [.5, .52, .52].map((own, i) => own + (to[i]! - own) * k) as [number, number, number]; };
/** (the east lays its own part of it: ../goodnight-bridge-east) */
export function plates(wet: Shape, from = DRAWN, to = TO + .4): void {
  const r = dice(907), step = 2.8, n = Math.round((to - from) / step), long = (to - from) / n;
  const flat = (x0: number, x1: number, q0: number, q1: number, up: number, paint: Paint): void => wet.quad(spot(x0, q1, up), spot(x1, q1, up), spot(x1, q0, up), spot(x0, q0, up), paint, { u0: x0, v0: q0 });
  for (let i = 0; i < n; i++) {
    const a = from + i * long, b = a + long;
    flat(a, b, -10, 10, .006, p('metal-sheet', [.12, .12, .12], { wet: .4, grime: .9 }));
    // between the strips the plates lie across the way, outside of them along it. Feet have worn the middle bright
    for (const [q0, q1] of [[-2.66, -.9], [-.88, .88], [.9, 2.66], [3.44, 5.6], [5.62, 7.8], [7.82, 9.74], [-5.6, -3.44], [-7.8, -5.62], [-9.74, -7.82]] as const) {
      const k = .82 + r() * .32, worn = Math.abs(q0 + q1) < .5; flat(a + .012, b - .012, q0, q1, .014, { ...PLATE, tint: [.5 * k * (worn ? 1.25 : 1), .52 * k * (worn ? 1.2 : 1), .52 * k * (worn ? 1.12 : 1)], wet: worn ? .85 : .4 + r() * .3, grime: worn ? .35 : .75 });
    }
    // the hollow under the strips: dark, with the show's blue in it
    for (const q of GRATES) flat(a, b, q - .36, q + .36, .01, { scan: 'plain', tint: a > TO ? [.02 + .01 * far(a), .025 + .115 * far(a), .03 + .17 * far(a)] : [.02 + .04 * far(a), .025 + .245 * far(a), .03 + .35 * far(a)], glow: (.09 + .15 * fromBelow((a + b) / 2)) * dim((a + b) / 2) });
  }
  // the light that comes up through them lies on the plates to each side, and fades within 1.1 m
  for (const q of GRATES) for (const k of [-1, 1]) for (let x = from; x < to - .4; x += 2.4) {
    const x1 = Math.min(to, x + 2.4), ids = [.38, .74, 1.5].map((o, i) => [x, x1].map((at) => { const l = fromBelow(at) * dim(x) * [.07, .022, 0][i]!; return wet.point(spot(at, q + k * o, .0165), [0, 1, 0], at, q + k * o, { ...PLATE, tint: paint(x, i), wet: .6, grime: .5, glow: l }); }));
    for (let i = 0; i < 2; i++) { const [a, b] = ids[i]!, [c, d] = ids[i + 1]!; if (k > 0) { wet.tri(a!, c!, d!); wet.tri(a!, d!, b!); } else { wet.tri(a!, d!, c!); wet.tri(a!, b!, d!); } }
  }
}
/** the bars of the strips, a kerb at each edge, and the plates' bolts beside the way */
const BLUE = [[-46.4, 3.05], [-43.2, 3.05], [-39.6, 3.05], [-46, -3.05], [19, 3.05], [22, -3.05], [26, 3.05]] as const;
export function bars(s: Shape, from = DRAWN, to = TO + .4, blue: readonly (readonly [number, number])[] = BLUE): void {
  // and on whatever stands beside them: the furniture in the gap, and where the blades have settled
  for (const [x, q] of blue) s.lamp({ at: spot(x, q, .3), colour: [.2, .72, 1], power: 8, reach: 3.2, kind: 'sign' });
  for (const q of GRATES) { for (const e of [-.36, .36]) s.box(spot(from, q + e - .02, .008), spot(to, q + e + .02, .03), BAR); for (let x = from; x < to - .1; x += .14) s.box(spot(x, q - .35, .008), spot(x + .03, q + .35, .028), BAR, { skip: 'y' }); }
}
/** down to the net, .33 m each. (With three the last was .41 m, and he did not always get up it) */
const STEPS = 4;
const LEAN = .16;
/** One length of railing: posts that lean out over the drop, a worn wooden grip, four ropes of wire. Its own foot is at 0, +z is outward */
export function rail(s: Shape, long: number, seed: number): void {
  const r = dice(seed), n = Math.max(1, Math.round(long / 2.1)), H = RAIL_HIGH, out = (y: number): number => y * LEAN;
  s.box([-long / 2, 0, -.1], [long / 2, .14, .1], KERB, { bevel: .02, skip: 'y' });
  for (let i = 0; i <= n; i++) { const x = -long / 2 + .04 + (long - .08) * i / n; s.box([x - .09, .1, -.09], [x + .09, .22, .09], GREEN, { bevel: .015 }); s.tube([[x, .1, 0], [x, H - .02, out(H)]], .036, GREEN, 8, true); s.tube([[x, .16, .02], [x, -.34, .19]], .03, GREEN, 6); }
  for (const y of [.36, .58, .8, .98]) s.tube(Array.from({ length: n * 2 + 1 }, (_, i): V3 => { const x = -long / 2 + long * i / (n * 2); return [x, y - (i % 2 ? .012 + r() * .015 : 0), out(y)]; }), .009, WIRE, 4);
  s.tube([[-long / 2, H, out(H)], [long / 2, H, out(H)]], .044, GRIP, 9, true);
}
export function railings(b: Block, pieces: readonly Rail[] = RAIL_PIECES, hatches: typeof HATCHES = HATCHES): void {
  const s = b.walls;
  pieces.forEach((q, i) => { const { x, long, z } = railAt(q); b.at([x, DECK, z], q.side > 0 ? 0 : 180, () => rail(s, long, 40 + i)); });
  for (const { side, x } of hatches) b.at([x, DECK, MID + side * 10], side > 0 ? 0 : 180, () => {
    // a chain hangs open beside it, the steps go down
    for (const e of [-HATCH, HATCH]) s.tube([[e, .1, -.18], [e, RAIL_HIGH + .3, 0]], .045, KERB, 8, true);
    s.tube(Array.from({ length: 6 }, (_, i): V3 => [-HATCH + .04, .95 - i * .15, .02 + Math.sin(i) * .02]), .014, WIRE, 5);
    for (let k = 0; k < STEPS; k++) { const y = -.33 * (k + 1), z = .16 + k * .32; s.box([-HATCH, y - .04, z], [HATCH, y, z + .32], PLATE, { bevel: .01 }); s.box([-HATCH, y - .05, z + .29], [HATCH, y + .004, z + .325], KERB); }
    for (const e of [-HATCH, HATCH]) s.tube([[e, -.1, .1], [e, -NET.down, 1.3]], .035, GREEN, 6);
  });
}
/** the net on its arms */
export function nets(s: Shape): void {
  for (const { side, x0, x1 } of NETS) {
    const y = DECK - NET.down, z = (q: number): number => MID + side * q, n = Math.round((x1 - x0) / 3.2), sag = (t: number): number => Math.sin(Math.PI * t) * .16, L = NET.out - NET.from, r = dice(Math.round(x1) + 300);
    const at = (x: number, t: number, i: number): V3 => [x, y - sag(t) - Math.abs(Math.sin(i * .9)) * .02, z(NET.from + L * t)];
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; s.tube([[x, DECK - .9, z(9.1)], [x, y - .1, z(NET.from)], [x, y - .06, z(NET.out)], [x, y + NET.rim, z(NET.out + .28)]], .05, GREEN, 6, true); s.tube([[x, y - 1.35, z(8.9)], [x, y - .12, z(NET.out - .5)]], .036, GREEN, 5); }
    for (let k = 0; k <= 10; k++) s.tube(Array.from({ length: n * 2 + 1 }, (_, i) => at(x0 + (x1 - x0) * i / (n * 2), k / 10, i)), .008, CORD, 3);
    for (let x = x0, i = 0; x <= x1; x += .25, i++) s.tube([0, .33, .66, 1].map((t) => at(x, t, i)), .008, CORD, 3);
    for (const h of [.3, .6, NET.rim]) s.tube([[x0, y + h, z(NET.out + .26 * h)], [x1, y + h, z(NET.out + .26 * h)]], h === NET.rim ? .02 : .009, h === NET.rim ? WIRE : CORD, 4);
    for (let x = x0; x <= x1; x += .5) s.tube([[x, y, z(NET.out)], [x, y + NET.rim, z(NET.out + .28)]], .008, CORD, 3);
    // what the wind has taken from the street: a slipper, a fan, letters of the show
    for (let k = 0; k < 9; k++) { const x = x0 + (x1 - x0) * r(), q = NET.from + .5 + r() * (L - .9), a = r() * 180; s.at([x, y - .1, z(q)], a, () => { const w = .12 + r() * .16; s.box([-w, 0, -.06], [w, .015 + r() * .05, .08], plain(r() < .4 ? [.5, .07, .05] : r() < .5 ? [.62, .55, .4] : [.1, .28, .34]), { bevel: .01 }); }); }
  }
}
interface Stop { x: number; y: number; z: number; hx: number; hy: number; hz: number }
/** what lies in the net's arms: it takes any fall, also one from the studio's roof (src/move/catches.ts) */
export const netFloors = (): Stop[] => NETS.map(({ side, x0, x1 }) => ({ x: (x0 + x1) / 2, y: DECK - NET.down - .2, z: MID + side * (NET.from + NET.out) / 2, hx: (x1 - x0) / 2, hy: .1, hz: (NET.out - NET.from) / 2 + .1 }));
/** railings, the steps, the net's rim and ends. A railing is a full body's thickness of iron from the deck up */
export function deckStops(pieces: readonly Rail[] = RAIL_PIECES, hatches: typeof HATCHES = HATCHES, nets: readonly Rail[] = NETS): Stop[] {
  const out: Stop[] = [];
  for (const q of pieces) { const { x, z, long } = railAt(q); out.push({ x, y: DECK + RAIL_HIGH / 2, z: z + q.side * .09, hx: long / 2, hy: RAIL_HIGH / 2, hz: .1 }); }
  for (const { side, x } of hatches) for (let k = 0; k < STEPS; k++) { const top = DECK - .33 * (k + 1); out.push({ x, y: top - .06, z: MID + side * (10.16 + k * .32 + .16), hx: HATCH, hy: .06, hz: .17 }); }
  for (const { side, x0, x1 } of nets) { const x = (x0 + x1) / 2, hx = (x1 - x0) / 2, y = DECK - NET.down;
    out.push({ x, y: y + NET.rim / 2, z: MID + side * (NET.out + .16), hx, hy: NET.rim / 2, hz: .12 });
    for (const e of [x0, x1]) out.push({ x: e, y: y + .55, z: MID + side * (NET.from + NET.out) / 2, hx: .08, hy: .65, hz: (NET.out - NET.from) / 2 + .2 }); }
  return out;
}
