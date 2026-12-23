// The landing one arrives on, close to: slabs with mended places, two covers and a worn line that leads to the grating; the boxes that feed the street on
// the bare end wall behind it; and what hangs on the roof where one waits. After the picture painted for the arrival (22 December). In the street's own
// frame (where.ts), with the landing's floor at 0.
import * as THREE from 'three/webgpu';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { CHINA, painted } from '../../look/things/make';
import { BLACK, BRASS, INOX, IRON, RUBBER, can, p, plain, turned, wire, workLamp } from './made';
import { IN, LANDING } from './where';

const { from: S0, to: S1, near: Q0, far: Q1 } = LANDING;
const CHIP: Paint = p('concrete-stained', [.62, .58, .52], { grime: .9, wet: .4 }), JOINT: Paint = p('concrete-dark', [.2, .19, .17], { grime: 1, wet: .5 }), STONE: V3 = [1.95, 1.7, 1.42], PLATE: Paint = p('metal-flaking', [.34, .36, .37], { wet: .45, grime: .6 }), CAST: Paint = p('metal-flaking', [.2, .2, .2], { wet: .5, grime: .5 }), STUD: Paint = p('metal-flaking', [.62, .62, .6], { wet: .5, grime: .3 });
const TEAL: Paint = plain([.05, .125, .092], { grime: .95, wet: .35 }), OCHRE: Paint = plain([.33, .16, .032], { grime: .95, wet: .35 }), CREAM: Paint = plain([.62, .55, .42], { grime: .5, wet: .4 }), RED: Paint = plain([.5, .05, .03], { grime: .4, wet: .4 }), /* (enamel out in the open, which no lamp here looks at: it keeps a little of the evening for itself) */ BLUE: Paint = plain([.018, .1, .125], { grime: .6, wet: .7, glow: .035 }), WHITE: Paint = plain([.6, .53, .4], { grime: .5, wet: .5, glow: .06 }), WAY: Paint = plain([.6, .07, .035], { grime: .5, wet: .5, glow: .06 }), LINE: V3 = [1.35, .56, .05], HIDE: Paint = plain([.2, .085, .035], { grime: .5, wet: .35 }), HIDE_DARK: Paint = plain([.12, .05, .022], { grime: .4, wet: .4 }), SHEET: Paint = plain([.62, .56, .42], { grime: .3 }), INK: Paint = plain([.12, .11, .1]), RUST: Paint = p('metal-flaking', [.62, .24, .09], { grime: .5, wet: .25 });

/** a plate laid over a hole in the floor, with a bolt in each corner */
const patch = (s: Shape, x: number, z: number, l: number, w: number, turn: number): void => s.at([x, .008, z], turn, () => { s.box([-l / 2, 0, -w / 2], [l / 2, .009, w / 2], PLATE, { bevel: .004, skip: 'y' }); for (const i of [-1, 1]) for (const k of [-1, 1]) can(s, [i * (l / 2 - .06), .009, k * (w / 2 - .06)], .016, .008, INOX, 6); });

export function floor(s: Shape, wet: Shape): void {
  const r = dice(911), long = (S1 - S0) / 6, deep = .82, gap = .014;
  wet.quad([S0, .001, Q1], [S1, .001, Q1], [S1, .001, Q0], [S0, .001, Q0], JOINT, { u0: S0, v0: Q0 });
  // (cast slabs, half of one further on in every second row; pale, worn, no two alike, and here and there a corner has gone. The plain concrete is cast against boards, whose grain made planks of them)
  for (let j = 0; Q0 + j * deep < Q1; j++) { const a = Q0 + j * deep + gap / 2, c = Math.min(Q1, Q0 + (j + 1) * deep - gap / 2); for (let q = S0 - (j % 2) * long / 2; q < S1; q += long) {
    const x = Math.max(S0, q + gap / 2), e = Math.min(S1, q + long - gap / 2), k = .84 + r() * .26, w = r(); if (e - x < .06) continue;
    if (r() < .16) { const l = .035 + r() * .07, m = .035 + r() * .07, right = r() < .5, u = right ? e : x, v = right ? e - l : x + l, y = .0086; if (r() < .5) wet.quad([Math.min(u, v), y, c], [Math.max(u, v), y, c], [u, y, c - m], [u, y, c - m], CHIP); else wet.quad([u, y, a + m], [u, y, a + m], [Math.max(u, v), y, a], [Math.min(u, v), y, a], CHIP); }
    wet.quad([x, .008, c], [e, .008, c], [e, .008, a], [x, .008, a], { ...p(w < .4 ? 'concrete-stained' : 'concrete-cast', [STONE[0] * k, STONE[1] * k, STONE[2] * k]), wet: .5 + r() * .4, grime: .15 + r() * .3 }, { u0: r() * 3, v0: r() * 3 });
  } }
  for (const [x, z, l, w, turn] of [[-5.1, 3.7, .8, .55, 4], [-6.9, 3.15, 1.05, .62, -3], [-7.5, 6.6, 1.1, .75, 2], [-6.35, 7.35, .7, .42, 90], [-8.9, 1.15, .9, .6, 3], [-5.7, 9, .85, .5, -2]] as const) patch(s, x, z, l, w, turn);
  // two covers: a square one with a chequered lid, a round one with rings and studs
  s.at([-6.75, .008, 1.55], 1, () => { s.box([-.5, 0, -.5], [.5, .01, .5], CAST, { bevel: .004, skip: 'y' }); s.box([-.44, .01, -.44], [.44, .014, .44], PLATE, { skip: 'y' }); for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) s.at([-.38 + i * .095, .014, -.38 + k * .095], (i + k) % 2 ? 45 : -45, () => s.box([-.034, 0, -.007], [.034, .006, .007], STUD, { skip: 'y' })); for (const k of [-1, 1]) s.box([k * .3 - .05, .013, -.012], [k * .3 + .05, .0205, .012], BLACK, { skip: 'y' }); });
  s.at([-6.2, .008, 5.7], 0, () => { turned(s, [0, 0, 0], [[.46, 0], [.46, .01], [.4, .012], [.395, .006], [.385, .006], [.38, .012], [0, .012]], CAST, 28); for (const [n, q] of [[8, .12], [16, .22], [24, .31]] as const) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; s.at([Math.cos(a) * q, .012, -Math.sin(a) * q], a * 180 / Math.PI, () => s.box([-.028, 0, -.009], [.028, .005, .009], STUD, { skip: 'y' })); } });
  // the line: feet have taken pieces out of it, most where he steps onto the grating
  for (let x = S0 + .35; x < S1 - .1; x += .115) { if (r() < .015 + .06 * Math.max(0, (x - S1 + 2.2) / 2.2)) continue; const k = .95 + r() * .35, e = IN.near + .14, l = r() * .02, w = r() * .02; wet.quad([x, .0095, e + .17 - w], [x + .1155, .0095, e + .17 - r() * .02], [x + .1155, .0095, e + l], [x, .0095, e + r() * .02], { ...p('concrete-plain', [LINE[0] * 2 * k, LINE[1] * 2 * k, LINE[2] * 2 * k]), wet: .35, grime: .2, glow: .012 }, { u0: x, v0: e }); }
}

/** a steel box on the wall: its leaf with slits, two hinges, a handle; `at` is its lower left corner */
function box(s: Shape, [x, y]: readonly [number, number], w: number, h: number, d: number, paint: Paint, slits: number): void {
  s.at([x, y, 0], 0, () => {
    s.box([0, 0, 0], [w, h, d], paint, { bevel: .014 }); s.box([.022, .022, d], [w - .022, h - .022, d + .006], BLACK, { skip: 'z' }); s.box([.034, .034, d], [w - .034, h - .034, d + .034], paint, { bevel: .01 }); for (const k of [.16, .8]) s.box([.012, h * k, d], [.05, h * k + .1, d + .05], IRON, { bevel: .004 });
    for (let i = 0; i < slits; i++) s.box([w * .24, h * .72 + i * .05, d + .034], [w * .76, h * .72 + i * .05 + .018, d + .044], BLACK, { skip: 'xXy' }); s.box([w - .13, h * .46, d + .034], [w - .095, h * .46 + .14, d + .06], INOX, { bevel: .004 }); s.box([-.02, h, -.0], [w + .02, h + .025, d + .05], paint, { bevel: .006 });
    // (rain has been at it: rust along the foot of the leaf, eaten in unevenly, and running down from the hinges and out of the slits)
    const r = dice(Math.round(w * 1000)), z = d + .0348, bit = (a: number, b: number, c: number, e: number, lean = 0): void => s.quad([a + lean, b, z], [c + lean, b, z], [c, e, z], [a, e, z], RUST);
    for (let q = .032; q < w - .05; ) { const l = .012 + r() * .04; if (r() < .9) bit(q, .034, Math.min(w - .034, q + l), .05 + r() * r() * .16); q += l; } for (let y = .06; y < h - .1; ) { const l = .02 + r() * .05; if (r() < .5) bit(w - .034 - .006 - r() * r() * .045, y, w - .034, y + l); y += l; }
    for (const k of [.16, .8]) for (let i = 0; i < 3; i++) { const q = .042 + i * .011; bit(q, h * k - .04 - r() * .12, q + .005 + r() * .006, h * k + .03, r() * .004); } for (let i = 0; i < slits; i++) { const q = w * (.26 + r() * .46); bit(q, h * .72 - .03 - r() * .14, q + .005 + r() * .008, h * .72); }
    for (let i = 0; i < 12; i++) { const q = w * (.12 + r() * .7), y = h * (.1 + r() * .84), l = .008 + r() * r() * .05; bit(q, y, q + l, y + l * (.5 + r()), r() * .01); }
  });
}
/** a china plate with round fuses screwed into it */
const fuses = (s: Shape, x: number, y: number, n: number): void => { const w = n * .19 + .08; s.box([x, y, 0], [x + w, y + .32, .045], CREAM, { bevel: .01 }); for (let i = 0; i < n; i++) s.at([x + .135 + i * .19, y + .18, .045], 0, () => s.at([0, 0, 0], 0, () => turned(s, [0, 0, 0], [[.07, 0], [.07, .02], [.045, .03], [.045, .06], [0, .066]], CHINA, 12), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2))); can(s, [x + w / 2, y + .05, .05], .012, .01, BRASS, 6); };

/** What feeds the street, on the end wall beyond the rail. +x is out along the wall, +z towards him. Between it and the house the cliff is walled up, and a lamp hangs there */
export function feeds(s: Shape): void {
  const wall = p('concrete-stained', [.5, .5, .48], { grime: 1, wet: .5 }), r = dice(77); for (let y = -2.4; y < 7.4; y += 1.4) for (let x = -4.62; x < -.1; x += 1.51) { const k = .8 + r() * .35; s.box([x, y, -4], [x + 1.5, y + 1.39, -3.8], { ...wall, tint: [.5 * k, .5 * k, .47 * k] }, { bevel: .012, skip: 'z' }); }
  s.box([-.17, -2.4, -3.85], [-.01, 7.4, -3.25], wall, { bevel: .01 });
  for (const [x, q, paint] of [[-3.9, .06, IRON], [-3.72, .035, INOX], [-1.1, .045, RUBBER]] as const) { s.tube([[x, 7.2, -3.72], [x, -2.2, -3.72]], q, paint, 8); for (const y of [.6, 2.9, 5.2]) s.box([x - .1, y, -3.8], [x + .1, y + .05, -3.72 + q + .01], IRON, { bevel: .005 }); }
  /* (well out from the wall: close to it, it only left a yellow stain over the boxes) */ s.tube([[-.1, 3.42, -2.1], [-1, 3.56, -2.1], [-1.55, 3.46, -2.1]], .02, IRON, 6); workLamp(s, [-1.55, 3.48, -2.1], .22, { power: 18, reach: 4.5, q: .19 });
  s.at([-.06, 0, 0], -90, () => {
    box(s, [-3.12, 1.05], .8, 1.32, .26, TEAL, 6); box(s, [-2.14, .86], .6, 1.16, .22, OCHRE, 0); box(s, [-1.36, .72], .42, .62, .16, TEAL, 3); fuses(s, -1.36, 1.72, 2); fuses(s, -2.12, 2.24, 1);
    s.at([-1.84, 1.5, .24], 0, () => { for (const [a, c] of [[[-.1, 0], [.1, 0]], [[.1, 0], [0, .18]], [[0, .18], [-.1, 0]]] as const) s.tube([[a[0], a[1], 0], [c[0], c[1], 0]], .008, BLACK, 4); s.tube([[.012, .13, 0], [-.014, .078, 0], [.014, .076, 0], [-.006, .025, 0]], .006, BLACK, 4); });
    // the cables: from the trays over the street straight down into each box, side by side; and from box to box in loops underneath, none across another
    const down = (x: number, to: number): void => { s.tube([[x, 4.6, .06], [x, to, .06]], .0125, RUBBER, 6); }, runs = [[-2.94, 2.4], [-2.86, 2.4], [-2.78, 2.4], [-1.94, 2.6], [-1.86, 2.6], [-1.2, 2.06], [-1.12, 2.06], [-1.04, 2.06]] as const; for (const [x, to] of runs) down(x, to);
    for (const [a, c, y, low] of [[-2.72, -1.96, 1.05, .56], [-2.62, -1.88, 1.05, .49], [-1.72, -1.26, .86, .42], [-1.64, -1.18, .86, .35]] as const) { const to = c < -1.5 ? .86 : .72, q = .13; s.tube([[a, y, .08], [a, low + q, .08], [a + q * .3, low + q * .3, .08], [a + q, low, .08], [c - q, low, .08], [c - q * .3, low + q * .3, .08], [c, low + q, .08], [c, to, .08]], .0125, RUBBER, 6); }
    for (const x of [-1.2, -1.12]) s.tube([[x, 1.72, .06], [x, 1.34, .06]], .0125, RUBBER, 6);
    // (and over the boxes from one run to the next, each a little lower than the one before)
    for (const [a, c, y, low] of [[-2.7, -2.02, 3.1, 2.62], [-2.62, -1.78, 3.1, 2.52], [-1.72, -1.28, 3, 2.42], [-1.64, -.96, 3, 2.3], [-2.54, -1.7, 3.95, 3.36], [-2.46, -1.1, 3.95, 3.2]] as const) s.tube(Array.from({ length: 11 }, (_, i): V3 => { const t = i / 10; return [a + (c - a) * t, low + (y - low) * (2 * t - 1) ** 2, .085]; }), .014, RUBBER, 6);
    for (const [x0, x1, y] of [[-2.99, -2.73, 3.9], [-2.99, -2.73, 3], [-1.99, -1.81, 3.9], [-1.99, -1.81, 3.1], [-1.25, -.99, 3.9], [-1.25, -.99, 2.9]] as const) s.box([x0, y, 0], [x1, y + .035, .08], INOX, { bevel: .004 });
    // notices the sun has eaten
    for (const [x, y, w, h, turn] of [[-3.05, .42, .42, .5, 0], [-2.5, .28, .3, .4, 0], [-.62, 1.02, .22, .32, 0], [-.6, .62, .24, .3, 0]] as const) s.at([x, y, .02], turn, () => { s.box([0, 0, 0], [w, h, .003], plain([.36, .32, .24], { grime: .9 })); for (let i = 0; i < 5; i++) s.box([w * .14, h * (.2 + i * .14), .003], [w * (.86 - (i % 3) * .14), h * (.2 + i * .14) + .012, .004], plain([.14, .12, .1])); });
  });
}

/** The cliff's foot walled up behind her roof as well, from `s0` to the end wall: whoever swings up there looked into nothing. Two windows of whoever lives inside, a drain, and a lamp over the lookout */
export function over(s: Shape, s0: number, roof: number): void {
  const r = dice(78), z = -4.3, top = 15.8, holes = [[-9.4, 9.15], [-6.3, 10.55]] as const;
  for (let y = 6.4; y < top; y += 1.4) for (let x = s0; x < -.1; x += 1.51) { const k = .72 + r() * .4, w = Math.min(1.5, -.1 - x); s.box([x, y, z - .2], [x + w, y + 1.39, z + (y > 11.9 ? .1 : 0)], { ...p('concrete-stained', [.5 * k, .49 * k, .45 * k], { grime: 1, wet: .4 }) }, { bevel: .012, skip: 'z' }); }
  for (const x of [s0 + .1, -4.9, -.3]) s.box([x - .16, 6.4, z], [x + .16, top, z + .22], p('concrete-dark', [.6, .58, .54], { grime: .9 }), { bevel: .02 }); s.box([s0, 11.7, z], [-.1, 11.95, z + .3], p('concrete-dark', [.6, .58, .54], { grime: .9 }), { bevel: .02 });
  for (const [x, y] of holes) {
    s.box([x, y, z], [x + 1.3, y + 1.1, z + .02], plain([.8, .42, .15], { glow: .13 })); s.box([x + .1, y + .1, z + .02], [x + .52, y + 1.1, z + .03], plain([.4, .12, .06], { glow: .06 })); for (const q of [0, .43, .86, 1.26]) s.box([x + q, y, z + .02], [x + q + .04, y + 1.1, z + .07], IRON);
    s.box([x - .1, y - .1, z], [x + 1.4, y, z + .2], p('concrete-dark', [.62, .6, .56], { grime: .8 }), { bevel: .01 }); s.box([x - .15, y + 1.16, z], [x + 1.45, y + 1.2, z + .5], p('roof-tin', [.5, .6, .58], { grime: 1 }), { bevel: .008 }); for (let i = 0; i < 9; i++) s.box([x + .02 + i * .155, y + .02, z + .16], [x + .036 + i * .155, y + 1.08, z + .176], IRON);
  }
  s.tube([[-7.3, top, z + .1], [-7.3, roof + .1, z + .1]], .06, IRON, 8); s.tube([[-7.3, 11.2, z + .1], [-5.3, 11, z + .1], [-5.2, top, z + .1]], .035, INOX, 6); for (const y of [7.4, 9.9, 12.6]) s.box([-7.4, y, z], [-7.2, y + .05, z + .18], IRON, { bevel: .005 });
  s.tube([[-8, 9.1, z], [-8, 9.35, z + .4], [-8, 9.3, z + .85]], .025, IRON, 6); workLamp(s, [-8, 9.32, z + .85], .28, { power: 40, reach: 9, q: .24 });
}

/** On the roof where one waits (its own frame, as in ends.ts): an enamel plate with the line's way drawn on it, and bands on the two front posts */
export function shelter(s: Shape): void {
  // (long and low, on the roof's front edge, which is the high one; the stops are rings)
  s.at([-1.16, 2.74, .1], -90, () => {
    const W = .75; s.box([-W, 0, 0], [W, .35, .025], BLUE, { bevel: .01 }); for (const y of [.01, .334]) s.box([-W + .012, y, .025], [W - .012, y + .008, .028], BRASS); for (const x of [-W + .012, W - .02]) s.box([x, .01, .025], [x + .008, .342, .028], BRASS); for (const x of [-.69, .69]) for (const y of [.05, .3]) can(s, [x, y - .006, .029], .012, .01, INOX, 6);
    // (the enamel has gone where it was knocked, at the edges most)
    const chips = dice(313); for (let i = 0; i < 26; i++) { const edge = chips() < .7, x = (chips() * 2 - 1) * (W - .05), y = edge ? (chips() < .5 ? .022 + chips() * .02 : .3 + chips() * .025) : .05 + chips() * .25, q = .004 + chips() * chips() * .02; s.box([x, y, .025], [x + q * 1.6, y + q, .0262], i % 3 ? RUST : BLACK, { skip: 'z' }); }
    const round = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), stop = ([x, y]: readonly [number, number], paint: Paint): void => { s.at([x, y, .025], 0, () => { can(s, [0, 0, 0], .034, .011, paint, 18); can(s, [0, .011, 0], .018, .003, BLUE, 14); }, round); };
    const way = (line: readonly (readonly [number, number])[], stops: readonly (readonly [number, number])[], paint: Paint): void => { s.tube(line.map(([x, y]): V3 => [x, y, .027]), .0075, paint, 5); for (const at of stops) stop(at, paint); };
    way([[-.58, .235], [.06, .235]], [[-.58, .235], [-.27, .235], [.06, .235]], WHITE); way([[-.34, .115], [.15, .115], [.27, .235], [.6, .235]], [[-.34, .115], [.6, .235]], WAY); for (const x of [-.6, .6]) s.box([x - .02, .02, -.09], [x + .02, .3, 0], IRON);
  });
  // beside whoever sits there: his satchel, and the paper he has read
  s.at([.3, .48, -.62], 14, () => { s.box([-.19, 0, -.075], [.19, .27, .075], HIDE, { bevel: .035 }); s.box([-.195, .11, .06], [.195, .285, .092], HIDE_DARK, { bevel: .018 }); for (const x of [-.1, .1]) { s.box([x - .014, .06, .088], [x + .014, .2, .098], HIDE); can(s, [x, .07, .094], .012, .008, BRASS, 6); } s.tube([[-.17, .25, 0], [-.19, .33, -.03], [0, .37, -.07], [.19, .33, -.03], [.17, .25, 0]], .011, HIDE_DARK, 5); });
  s.at([.33, .482, .98], -8, () => { s.box([-.14, 0, -.19], [.14, .008, .19], SHEET, { bevel: .002 }); s.box([-.13, .008, -.19], [.14, .013, .17], SHEET); for (let i = 0; i < 6; i++) s.box([-.1 + i * .036, .013, -.15 + (i % 2) * .02], [-.088 + i * .036, .0135, .13], INK); });
  for (const z of [-1.5, 1.5]) for (const [y, paint] of [[1.2, CREAM], [1.34, RED], [1.48, CREAM]] as const) s.box([-.6, y, z - .05], [-.5, y + .139, z + .05], paint);
}
