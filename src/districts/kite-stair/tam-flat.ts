// The street that has said yes, on the public stair up the cliff: a sheet of paper by a door, with a tick for every flat but one; and that flat, right over it, one street up.
// The flat itself lies in the house behind its door, as every room one can go into (src/zone/rooms/card.ts): x to the right and z to the door for whoever stands at its back.
// Who is in it, and what is done there, is in src/one/stories/kite-stair/twelve-a-minute.ts.
import type { Vec } from '../../core/hook';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ball, BLACK, BRASS, CHINA, cloth, dyed, ENAMEL, INOX, p, PALE, PAPER, plain, RED_WOOD, soft, turned, WOOD } from '../../look/things/make';
import type { Look } from '../../look/things/thing';
import type { RoomCard } from '../../zone/rooms/card';
import { windowOf } from '../../zone/rooms/own';
import { STREETS } from './plan';

/** the house's front: the middle of its foot in plan, and the way out of it (the city's own block, 3.7 m wide; its front is drawn 0.16 m before the solid) */
const FRONT = { x: 160.979, z: -108.822 } as const, OUT = (101.147 - 180) * Math.PI / 180, SIDE = { x: Math.cos(OUT), z: -Math.sin(OUT) } as const;
/** the street where the man downstairs lives, and hers over it */ export const HIS_STREET = STREETS[1], HER_STREET = STREETS[2];
/** a place before the front: `a` m to its right as one looks out, `far` m out of it */
export const before = (y: number, a: number, far: number): Vec => ({ x: FRONT.x + SIDE.x * a + Math.sin(OUT) * far, y, z: FRONT.z + SIDE.z * a + Math.cos(OUT) * far });
export const OUTWARD = OUT, INWARD = OUT + Math.PI;
/** from the middle of the front to the middle of each door */ export const DOORS = -.55;

// ---------------------------------------------------------------- the room
/** the bed along the back wall under the window, its head to the right, where the machine is */
export const BED = { x: -.62, z: -1.62, long: 1.96, wide: .92, high: .56 } as const, MACHINE = { x: 1.14, z: -1.72, wide: .74, deep: .62, high: 1.02 } as const;
/** he sits up against his pillow; the end of the bed, where she sits down; and he who has the bag */
export const SITS = { x: .02, z: -1.6 } as const, END = { x: -1.3, z: -1.38 } as const, BAG = { x: .12, z: -.72 } as const;
const OLD: Paint = p('metal-flaking', [.95, .95, 1], { grime: .5, wet: .3 }), QUILT = dyed([.09, .14, .2], { grime: .25 }), SHEET = plain([.42, .41, .37]), GREEN = plain([.3, .39, .33], { wet: .5, grime: .3 }), DARK_GREEN = plain([.12, .17, .14], { wet: .4, grime: .3 }), RUBBER = plain([.055, .05, .045], { wet: .35 }), TAPE = plain([.5, .44, .26], { grime: .4 }), PENCIL = plain([.07, .07, .075]);
const own = (name: string, size: readonly [number, number, number], draw: (s: Shape) => void): Look => ({ name, size, draw }) as unknown as Look;
/** an iron bed with its foot to the left, a mattress, a pillow set up, and a quilt over his legs */
const bed: Look = own('a bed he sits up in', [BED.long, BED.wide, 1.12], (s) => {
  const x = BED.long / 2, z = BED.wide / 2;
  for (const [e, h] of [[x - .03, 1.1], [-x + .03, .86]] as const) {
    for (const q of [-z + .03, z - .03]) { s.tube([[e, 0, q], [e, h, q]], .02, OLD, 8, true); ball(s, [e, h + .01, q], .03, BRASS); }
    for (const y of [h - .06, .5]) s.tube([[e, y, -z + .03], [e, y, z - .03]], .015, OLD, 6); for (let i = 1; i < 6; i++) s.tube([[e, .5, -z + i * z / 3], [e, h - .06, -z + i * z / 3]], .008, OLD, 5);
  }
  // (boards down to the floor: what stands under a bed stays there)
  s.box([-x + .05, .04, -z + .04], [x - .05, .34, z - .04], RED_WOOD, { bevel: .01 }); for (const q of [-.5, 0, .5]) s.box([q - .008, .06, z - .045], [q + .008, .32, z - .03], BLACK);
  s.box([-x + .04, .34, -z + .02], [x - .04, .39, z - .02], OLD); soft(s, [0, .39, 0], [BED.long - .1, .16, BED.wide - .02], SHEET, 3, 20, 9); soft(s, [x - .17, .53, 0], [.2, .5, .62], plain([.3, .3, .28]), 5, 12, 3.2);
  // the quilt: over his lap and knees, and down the side
  cloth(s, (u, v) => { const X = -x + .08 + u * 1.24, Z = (.5 - v) * (BED.wide + .2), over = Math.max(0, Math.abs(Z) - z + .03), legs = Math.exp(-((Z * 3.1) ** 2)) * (.17 + .06 * Math.sin(u * 5 + 1)) * Math.min(1, u * 4); return [X, .565 + legs - over * 2.6 + Math.sin(u * 16 + v * 5) * .006, Math.sign(Z) * Math.min(Math.abs(Z), z + .03)]; }, 26, 16, QUILT, { wide: 1.24, tall: 1.1, stripes: dyed([.2, .22, .22]) });
});
/** The machine that breathes for him, as big as a stove. Its bellows and its switch are drawn by themselves (`bellows`, `lever`): they move */
const machine: Look = own('a machine as big as a stove', [MACHINE.wide, MACHINE.deep, MACHINE.high], (s) => {
  const x = MACHINE.wide / 2, z = MACHINE.deep / 2;
  s.box([-x, .07, -z], [x, .82, z], GREEN, { bevel: .03 }); s.box([-x + .03, 0, -z + .03], [x - .03, .08, z - .03], BLACK); s.box([-x + .05, .13, z], [x - .05, .5, z + .012], DARK_GREEN, { bevel: .006 }); for (let i = 0; i < 6; i++) s.box([-x + .1, .19 + i * .045, z + .012], [x - .1, .205 + i * .045, z + .016], BLACK);
  // a round glass with a hand, two knobs, the plate the switch sits on; a rim for the bellows on top
  s.tube([[-.16, .67, z], [-.16, .67, z + .03]], .085, INOX, 22, true); s.tube([[-.16, .67, z + .028], [-.16, .67, z + .034]], .072, plain([.62, .6, .5], { glow: .12 }), 22, true); s.tube([[-.17, .65, z + .038], [-.125, .72, z + .038]], .004, BLACK, 4);
  for (const q of [0, .09]) { s.tube([[q, .72, z], [q, .72, z + .035]], .024, BLACK, 12, true); s.tube([[q, .72, z + .035], [q, .735, z + .037]], .004, ENAMEL, 4); }
  s.box([.17, .59, z], [.3, .77, z + .01], INOX, { bevel: .004 }); s.tube([[-.02, .82, 0], [-.02, .85, 0]], .2, INOX, 24, true);
  // worn through to the iron where a hand leans on it
  s.box([-x - .002, .76, -.12], [-x + .02, .823, .2], OLD, { bevel: .006 }); s.tube([[x - .06, .3, -z], [x - .06, .02, -z - .02]], .012, BLACK, 6);
});
/** a mark for each day it has run, in fives, over the machine: six years */
const DAYS = 2190, marks: Look = own('a pencil mark for every day', [1.3, .03, .95], (s) => {
  let n = 0;
  for (let row = 0; row < 19; row++) for (let five = 0; five < 23; five++) {
    if (n >= DAYS) return; const x = -.64 + five * .0555 + ((row * 7 + five * 3) % 5) * .0014, y = .91 - row * .048 + ((five * 5 + row) % 4) * .0012;
    for (let k = 0; k < 4 && n < DAYS; k++, n++) { const lean = ((n * 13) % 7 - 3) * .0007, q = x + k * .0088; s.quad([q - .0013, y, .002], [q + .0013, y, .002], [q + .0013 + lean, y + .032, .002], [q - .0013 + lean, y + .032, .002], PENCIL); }
    if (n < DAYS) { s.quad([x - .006, y + .0045, .0024], [x + .034, y + .026, .0024], [x + .034, y + .0285, .0024], [x - .006, y + .007, .0024], PENCIL); n++; }
  }
});
const WARM = [1, .74, .42] as const, EVENING = [.62, .6, .85] as const;
export const FLAT: RoomCard = {
  id: 'over-him', name: 'The flat over him', only: 'A machine breathes in it, and on the wall is a mark for every day it has.',
  door: { at: [before(HER_STREET, DOORS, 0).x, HER_STREET, before(HER_STREET, DOORS, 0).z], out: OUT }, up: 0, aside: .4, size: [3.7, 4.3, 2.7], taste: 'poor', finish: 0,
  lamps: [{ at: [.35, 2.02, -.35], colour: WARM, power: 8 }, { at: [-.7, 1.75, -1.2], colour: EVENING, power: 3, bare: true }, { at: [-.5, 2.2, 1.1], colour: [1, .66, .4], power: 3.4, bare: true }, { at: [1.2, 1.5, -.9], colour: WARM, power: 1.7, bare: true }],
  pieces: [
    { it: bed, at: [BED.x, BED.z] }, { it: machine, at: [MACHINE.x, MACHINE.z] }, { it: marks, at: [1.06, -2.125], up: 1.45, thin: true }, { it: windowOf(EVENING, 1.25, 1.05), at: [-.7, -2.08], up: 1.02, thin: true },
    { it: 'wooden stool', at: [-.85, -.55] }, { it: 'enamel sink on pipe legs', at: [1.5, .1], turn: -90 }, { it: 'pans on hooks', at: [1.74, .1], turn: -90, up: 1.5 }, { it: 'tear-off calendar', at: [-1.83, -.35], turn: 90, up: 1.35 }, { it: 'shoe rack', at: [1.62, 1.35], turn: -90 }, { it: 'cloth wardrobe', at: [-1.5, 1.5], turn: 90 },
  ],
  does: [],
};
/** the pleated bellows on the machine, 1 high: drawn as high as the breath is */
export const bellows = (s: Shape): void => { const n = 9; turned(s, [0, 0, 0], Array.from({ length: n * 2 + 1 }, (_, i) => [i % 2 ? .185 : .15, i / (n * 2)] as const), RUBBER, 26); turned(s, [0, 1, 0], [[.19, 0], [.19, .06], [.03, .07], [.03, .16], [0, .17]], INOX, 24); };
/** the switch, down; and the tape over it */
export const lever = (s: Shape): void => { s.box([-.016, -.012, 0], [.016, .012, .035], BLACK, { bevel: .003 }); s.tube([[0, 0, .03], [0, -.055, .055]], .008, INOX, 8, true); ball(s, [0, -.06, .057], .014, plain([.45, .05, .03], { wet: .6 })); };
export const tape = (s: Shape): void => { for (const [a, y, t] of [[-.075, -.045, .004], [-.066, -.075, .005]] as const) s.box([a, y, .056 + t], [a + .145, y + .026, .058 + t], TAPE); for (const e of [-.074, .066]) s.box([e, -.076, .012], [e + .008, -.02, .062], TAPE); };
/** where they sit on it, in the room's metres */ export const TOP: V3 = [MACHINE.x - .02, .85, MACHINE.z], SWITCH: V3 = [MACHINE.x + .235, .69, MACHINE.z + MACHINE.deep / 2 + .012];
/** the ribbed tube from one place in the room to another, hanging a little; or drawn towards `by` */
export const tube = (a: V3, to: V3, by?: V3) => (s: Shape): void => {
  const n = 26, mid: V3 = by ?? [(a[0] + to[0]) / 2, Math.min(a[1], to[1]) - .16, (a[2] + to[2]) / 2 + .12], at = (t: number): V3 => { const u = 1 - t, f = (i: 0 | 1 | 2): number => a[i] * u * u + mid[i] * 2 * u * t + to[i] * t * t; return [f(0), f(1), f(2)]; };
  s.tube(Array.from({ length: n + 1 }, (_, i) => at(i / n)), .015, PALE, 8); for (let i = 0; i < n; i++) s.tube([at((i + .2) / n), at((i + .7) / n)], .02, plain([.42, .4, .34], { wet: .3 }), 8, true);
};
/** the collar with the short end of a tube in it, before his throat */
export const collar = (s: Shape): void => { s.box([-.035, -.018, -.004], [.035, .02, .006], plain([.5, .5, .47]), { bevel: .003 }); s.tube([[0, 0, 0], [0, .004, .035], [0, -.02, .07]], .013, INOX, 10, true); };
/** the rubber bag, as long as two hands are wide, its neck at +x; worn smooth in the middle */
export const bag = (s: Shape): void => {
  const line = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [.012 + Math.sin(Math.PI * t ** .8) ** .7 * .062, -.13 + t * .24] as const; }), smooth = plain([.1, .085, .07], { wet: .75 }), at = (r: number, x: number, w: number): V3 => [x, Math.cos(w) * r, Math.sin(w) * r];
  for (let i = 0; i + 1 < line.length; i++) { const [r0, x0] = line[i]!, [r1, x1] = line[i + 1]!; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = (k + 1) / 16 * Math.PI * 2; s.quad(at(r0, x0, a), at(r0, x0, b), at(r1, x1, b), at(r1, x1, a), i > 3 && i < 8 ? smooth : RUBBER); } }
  s.tube([[.1, 0, 0], [.17, 0, 0]], .017, INOX, 12, true);
};

// ---------------------------------------------------------------- the street
const LEAF = p('metal-green', [.55, .62, .58], { grime: .8 }), FRAME = p('wood-dark', [1, .72, .55], { grime: .7 }), STEP = p('concrete-stained', [.9, .88, .82], { grime: .7 });
/** a front door in the house's face, a step before it, a lamp over it; what is written on it comes apart from it */
export const door = (warm: boolean) => (s: Shape): void => {
  s.box([-.5, 0, .02], [.5, 2.08, .07], LEAF, { skip: 'z', bevel: .01 }); for (const [a, b] of [[.2, .92], [1.08, 1.92]] as const) s.box([-.38, a, .07], [.38, b, .085], LEAF, { skip: 'z', bevel: .012 });
  for (const x of [-.6, .5]) s.box([x, 0, 0], [x + .1, 2.2, .13], FRAME, { skip: 'z', bevel: .01 }); s.box([-.6, 2.08, 0], [.6, 2.2, .13], FRAME, { skip: 'z', bevel: .01 });
  s.box([-.66, 0, .02], [.66, .06, .34], STEP, { bevel: .012 }); ball(s, [.38, 1.02, .115], .028, BRASS); s.tube([[0, 2.42, .02], [0, 2.46, .2], [0, 2.4, .26]], .012, BLACK, 6); turned(s, [0, 2.26, .26], [[.11, 0], [.05, .1], [.015, .14]], DARK_GREEN, 16); ball(s, [0, 2.29, .26], .035, plain(warm ? [1, .72, .4] : [1, .82, .58], { glow: 1 }));
  // (beside hers a window with a curtain, and light behind it: the machine is heard from there)
  if (warm) { const [a, b, y0, y1] = [.95, 1.95, 1.12, 1.98]; for (const [x0, x1, u, v] of [[a, b, y0 - .07, y0], [a, b, y1, y1 + .07], [a - .07, a, y0 - .07, y1 + .07], [b, b + .07, y0 - .07, y1 + .07]] as const) s.box([x0, u, 0], [x1, v, .1], FRAME, { skip: 'z', bevel: .01 }); s.quad([a, y0, .07], [b, y0, .07], [b, y1, .07], [a, y1, .07], plain([.95, .6, .28], { glow: .55 })); for (const [x0, x1] of [[a, a + .34], [b - .3, b]] as const) cloth(s, (u, v) => [x0 + u * (x1 - x0), y0 + v * (y1 - y0), .082 + Math.sin(u * 19) * .006], 14, 2, dyed([.3, .16, .1]), { wide: .34, tall: .86 }); s.box([(a + b) / 2 - .015, y0, .06], [(a + b) / 2 + .015, y1, .1], FRAME); }
};
const ink = plain([.035, .035, .06]);
/** a row of signs, written fast */
function row(s: Shape, x: number, y: number, long: number, seed: number, high = .012): void {
  for (let q = x, i = 0; q < x + long; i++) { const w = .008 + ((seed * 7 + i * 5) % 4) * .0025; s.box([q, y, 0], [q + w, y + .0022, .0012], ink); s.box([q + w * .4, y - high * .55, 0], [q + w * .4 + .0022, y + high * .6, .0012], ink); if ((seed + i) % 3) s.box([q, y - high * .4, 0], [q + w, y - high * .4 + .002, .0012], ink); q += w + .007; }
}
const LAST = 21, check = (s: Shape, x: number, y: number): void => { s.tube([[x - .014, y + .002, .002], [x - .005, y - .009, .002], [x + .017, y + .018, .002]], .0022, plain([.4, .03, .025]), 4); };
/** where flat `n` stands on the sheet, and the place for its tick */ const flat = (n: number): readonly [number, number] => [-.16 + Math.floor(n / 12) * .17, .45 - (n % 12) * .036];
/** where its foot hangs: to the right of the middle, and over the street */ export const SHEET_AT = { a: .55, up: 1.2 } as const;
/** The sheet by his door: two columns of flats, a tick by each, and one without */
export const sheet = (s: Shape): void => {
  s.box([-.21, -.03, 0], [.21, .57, .006], WOOD, { skip: 'z' }); s.box([-.18, 0, .006], [.18, .54, .008], PAPER);
  s.at([0, 0, .009], 0, () => { row(s, -.12, .505, .24, 3, .02); for (let n = 0; n < 24; n++) { const [x, y] = flat(n); row(s, x, y, .06, n); s.box([x + .085, y - .009, 0], [x + .105, y - .0075, .001], ink); s.box([x + .085, y + .011, 0], [x + .105, y + .0125, .001], ink); if (n !== LAST) check(s, x + .096, y); } }); ball(s, [0, .545, .012], .008, BRASS);
};
export const lastTick = (s: Shape): void => { const [x, y] = flat(LAST); s.at([0, 0, .009], 0, () => { check(s, x + .096, y); }); };
/** and under it a second list: six names, twenty minutes each */
export const sixNames = (s: Shape): void => { s.box([-.13, -.4, .006], [.15, -.06, .009], plain([.52, .5, .42])); s.at([0, 0, .0095], 0, () => { row(s, -.08, -.095, .16, 11, .016); for (let i = 0; i < 6; i++) { row(s, -.11, -.15 - i * .042, .1, 20 + i, .015); row(s, .05, -.15 - i * .042, .05, 31 + i, .013); } }); ball(s, [.01, -.075, .011], .007, BRASS); };
const YELLOW = [[.5, .4, .14], [.52, .5, .43], [.46, .41, .3]] as const;
/** one note, its foot curling: a few signs one above the other, in two columns */
function note(s: Shape, x: number, y: number, w: number, h: number, lean: number, i: number): void {
  const a = lean * Math.PI / 180, z = .09 + (i % 4) * .0016, c = Math.cos(a), q = Math.sin(a), at = (u: number, v: number, d = 0): V3 => [x + u * c - v * q, y + u * q + v * c, z + d];
  s.quad(at(-w / 2, -h / 2, .004), at(w / 2, -h / 2, .006), at(w / 2, h / 2), at(-w / 2, h / 2), plain(YELLOW[i % 3]!, { grime: .25 }));
  for (let col = 0; col < 2; col++) for (let k = 0; k < 4 - col; k++) {
    const u = w * (.2 - col * .36), v = h * (.33 - k * .22), e = h * .075, t = .0016;
    for (const [u0, v0, u1, v1] of [[-e, 0, e, 0], [0, -e, 0, e], [-e, e * .8, e * .6, e * .8]] as const) { const flat = v0 === v1, [x0, x1, y0, y1] = flat ? [u0, u1, v0 - t, v0 + t] : [u0 - t, u0 + t, v0, v1]; s.quad(at(u + x0, v + y0, .0075), at(u + x1, v + y0, .0075), at(u + x1, v + y1, .0075), at(u + x0, v + y1, .0075), ink); }
  }
}
const ALL_NOTES: readonly (readonly [number, number, number, number, number])[] = [[-.25, 1.72, .17, .12, 3], [-.02, 1.76, .15, .1, -4], [.2, 1.7, .16, .13, 2], [-.28, 1.52, .15, .13, -3], [-.07, 1.55, .17, .12, 5], [.14, 1.5, .15, .1, -2], [.31, 1.52, .12, .13, 4], [-.2, 1.34, .16, .12, 2], [.03, 1.35, .15, .13, -5], [.24, 1.32, .16, .12, 1], [-.3, 1.15, .13, .12, -2], [-.1, 1.16, .16, .1, 3], [.12, 1.17, .15, .12, -3], [-.2, .98, .15, .11, 6], [.05, .97, .16, .12, -1]];
/** her door, papered with notes in one hand, some of them yellow */
export const notes = (s: Shape): void => { ALL_NOTES.forEach(([x, y, w, h, lean], i) => { note(s, x, y, w, h, lean, i); }); };
/** the new one, a morning later: white, and straight */ export const newNote = (s: Shape): void => { note(s, .02, 1.88, .19, .13, 0, 1); };
/** a cabbage, for whoever has been to both ends of the market */
export const cabbage = (s: Shape): void => { ball(s, [0, .1, 0], .105, plain([.17, .3, .1], { grime: .2 }), 12, .9); for (let i = 0; i < 6; i++) { const a = i * 1.05; cloth(s, (u, v) => { const r = .108 + v * .012, w = a + (u - .5) * 1.3, h = -.5 + v * 1.3; return [Math.cos(w) * Math.cos(h) * r, .1 + Math.sin(h) * r, Math.sin(w) * Math.cos(h) * r]; }, 6, 6, plain([.24 + i * .01, .38, .14]), { wide: .14, tall: .14 }); } };

// ---------------------------------------------------------------- the battery
/** a battery as heavy as a child, 0 is the middle of its foot: a grey box, two poles, a strap */
export const battery = (s: Shape): void => {
  s.box([-.2, 0, -.13], [.2, .27, .13], plain([.1, .105, .11], { wet: .3, grime: .5 }), { bevel: .012 }); s.box([-.205, .24, -.135], [.205, .29, .135], plain([.16, .165, .17], { wet: .3, grime: .4 }), { bevel: .01 }); for (const x of [-.13, .13]) s.tube([[x, .29, 0], [x, .325, 0]], .018, x > 0 ? plain([.4, .05, .03]) : BRASS, 12, true);
  for (let i = 0; i < 5; i++) s.tube([[-.1 + i * .05, .29, .08], [-.1 + i * .05, .3, .08]], .014, BLACK, 10, true); s.box([-.09, .08, .13], [.09, .18, .134], CHINA); s.at([0, .13, .1345], 0, () => { row(s, -.07, .01, .13, 5, .02); });
  cloth(s, (u, v) => [-.02 + v * .04, .29 + Math.sin(Math.PI * u) * .1, -.13 + u * .26], 10, 2, dyed([.2, .14, .08]), { wide: .3, tall: .04 });
};
