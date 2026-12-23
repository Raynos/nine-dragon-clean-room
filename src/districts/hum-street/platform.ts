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
const JOINT: Paint = p('concrete-dark', [.2, .19, .17], { grime: 1, wet: .5 }), STONE: V3 = [.95, .9, .8], PLATE: Paint = p('metal-flaking', [.34, .36, .37], { wet: .45, grime: .6 }), CAST: Paint = p('metal-flaking', [.2, .2, .2], { wet: .5, grime: .5 }), STUD: Paint = p('metal-flaking', [.62, .62, .6], { wet: .5, grime: .3 });
const TEAL: Paint = painted([.05, .17, .15], { grime: .9 }), OCHRE: Paint = painted([.3, .2, .012], { grime: .9 }), CREAM: Paint = plain([.62, .55, .42], { grime: .5, wet: .4 }), RED: Paint = plain([.5, .05, .03], { grime: .4, wet: .4 }), /* (enamel out in the open, which no lamp here looks at: it keeps a little of the evening for itself) */ BLUE: Paint = plain([.018, .1, .125], { grime: .6, wet: .7, glow: .035 }), WHITE: Paint = plain([.6, .53, .4], { grime: .5, wet: .5, glow: .06 }), WAY: Paint = plain([.6, .07, .035], { grime: .5, wet: .5, glow: .06 }), LINE: V3 = [1.5, .86, .1];

/** a plate laid over a hole in the floor, with a bolt in each corner */
const patch = (s: Shape, x: number, z: number, l: number, w: number, turn: number): void => s.at([x, .008, z], turn, () => { s.box([-l / 2, 0, -w / 2], [l / 2, .009, w / 2], PLATE, { bevel: .004, skip: 'y' }); for (const i of [-1, 1]) for (const k of [-1, 1]) can(s, [i * (l / 2 - .06), .009, k * (w / 2 - .06)], .016, .008, INOX, 6); });

export function floor(s: Shape, wet: Shape): void {
  const r = dice(911), rows = 9, d = (S1 - S0) / rows, gap = .009;
  wet.quad([S0, .001, Q1], [S1, .001, Q1], [S1, .001, Q0], [S0, .001, Q0], JOINT, { u0: S0, v0: Q0 });
  // (the longer side lies across his way in, half a slab further on in every second row)
  for (let j = 0; j < rows; j++) { const x = S0 + j * d + gap / 2; for (let q = Q0 - (j % 2) * .6; q < Q1; q += 1.2) {
    const a = Math.max(Q0, q + gap / 2), c = Math.min(Q1, q + 1.2 - gap / 2), k = .74 + r() * .46, w = r(); if (c - a < .06) continue;
    wet.quad([x, .008, c], [x + d - gap, .008, c], [x + d - gap, .008, a], [x, .008, a], { ...p(w < .3 ? 'concrete-stained' : 'concrete-plain', [STONE[0] * k, STONE[1] * k, STONE[2] * k]), wet: .4 + r() * .45, grime: .55 + r() * .45 }, { u0: r() * 3, v0: r() * 3 });
  } }
  for (const [x, z, l, w, turn] of [[-5.1, 3.7, .8, .55, 4], [-6.9, 3.15, 1.05, .62, -3], [-7.5, 6.6, 1.1, .75, 2], [-6.35, 7.35, .7, .42, 90], [-8.9, 1.15, .9, .6, 3], [-5.7, 9, .85, .5, -2]] as const) patch(s, x, z, l, w, turn);
  // two covers: a square one with a chequered lid, a round one with rings and studs
  s.at([-6.75, .008, 1.55], 1, () => { s.box([-.5, 0, -.5], [.5, .01, .5], CAST, { bevel: .004, skip: 'y' }); s.box([-.44, .01, -.44], [.44, .014, .44], PLATE, { skip: 'y' }); for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) s.at([-.38 + i * .095, .014, -.38 + k * .095], (i + k) % 2 ? 45 : -45, () => s.box([-.034, 0, -.007], [.034, .006, .007], STUD, { skip: 'y' })); for (const k of [-1, 1]) s.box([k * .3 - .05, .013, -.012], [k * .3 + .05, .0205, .012], BLACK, { skip: 'y' }); });
  s.at([-6.2, .008, 5.7], 0, () => { turned(s, [0, 0, 0], [[.46, 0], [.46, .01], [.4, .012], [.395, .006], [.385, .006], [.38, .012], [0, .012]], CAST, 28); for (const [n, q] of [[8, .12], [16, .22], [24, .31]] as const) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; s.at([Math.cos(a) * q, .012, -Math.sin(a) * q], a * 180 / Math.PI, () => s.box([-.028, 0, -.009], [.028, .005, .009], STUD, { skip: 'y' })); } });
  // the line: feet have taken pieces out of it, most where he steps onto the grating
  for (let x = S0 + .35; x < S1 - .1; x += .115) { if (r() < .1 + .16 * Math.max(0, (x - S1 + 2.2) / 2.2)) continue; const k = .75 + r() * .45, e = IN.near + .14, l = r() * .02, w = r() * .02; wet.quad([x, .0095, e + .12 - w], [x + .1155, .0095, e + .12 - r() * .02], [x + .1155, .0095, e + l], [x, .0095, e + r() * .02], { ...p('concrete-plain', [LINE[0] * 2 * k, LINE[1] * 2 * k, LINE[2] * 2 * k]), wet: .35, grime: .6 }, { u0: x, v0: e }); }
}

/** a steel box on the wall: its leaf with slits, two hinges, a handle; `at` is its lower left corner */
function box(s: Shape, [x, y]: readonly [number, number], w: number, h: number, d: number, paint: Paint, slits: number): void {
  s.at([x, y, 0], 0, () => {
    s.box([0, 0, 0], [w, h, d], paint, { bevel: .014 }); s.box([.03, .03, d], [w - .03, h - .03, d + .014], paint, { bevel: .006 }); for (const k of [.16, .8]) s.box([.012, h * k, d], [.04, h * k + .09, d + .026], IRON, { bevel: .004 });
    for (let i = 0; i < slits; i++) s.box([w * .24, h * .72 + i * .05, d + .014], [w * .76, h * .72 + i * .05 + .018, d + .022], BLACK, { skip: 'xXy' }); s.box([w - .11, h * .46, d + .014], [w - .08, h * .46 + .12, d + .034], INOX, { bevel: .004 }); s.box([-.02, h, -.0], [w + .02, h + .025, d + .05], paint, { bevel: .006 });
  });
}
/** a china plate with round fuses screwed into it */
const fuses = (s: Shape, x: number, y: number, n: number): void => { const w = n * .19 + .08; s.box([x, y, 0], [x + w, y + .32, .045], CREAM, { bevel: .01 }); for (let i = 0; i < n; i++) s.at([x + .135 + i * .19, y + .18, .045], 0, () => s.at([0, 0, 0], 0, () => turned(s, [0, 0, 0], [[.07, 0], [.07, .02], [.045, .03], [.045, .06], [0, .066]], CHINA, 12), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2))); can(s, [x + w / 2, y + .05, .05], .012, .01, BRASS, 6); };

/** What feeds the street, on the end wall beyond the rail. +x is out along the wall, +z towards him. Between it and the house the cliff is walled up, and a lamp hangs there */
export function feeds(s: Shape): void {
  const wall = p('concrete-stained', [.5, .5, .48], { grime: 1, wet: .5 }), r = dice(77); for (let y = -2.4; y < 7.4; y += 1.4) for (let x = -4.62; x < -.1; x += 1.51) { const k = .8 + r() * .35; s.box([x, y, -4], [x + 1.5, y + 1.39, -3.8], { ...wall, tint: [.5 * k, .5 * k, .47 * k] }, { bevel: .012, skip: 'z' }); }
  s.box([-.17, -2.4, -3.85], [-.01, 7.4, -3.25], wall, { bevel: .01 });
  for (const [x, q, paint] of [[-3.9, .06, IRON], [-3.72, .035, INOX], [-1.1, .045, RUBBER]] as const) { s.tube([[x, 7.2, -3.72], [x, -2.2, -3.72]], q, paint, 8); for (const y of [.6, 2.9, 5.2]) s.box([x - .1, y, -3.8], [x + .1, y + .05, -3.72 + q + .01], IRON, { bevel: .005 }); }
  s.tube([[-.1, 3.62, -2.3], [-.75, 3.72, -2.3], [-1.05, 3.66, -2.3]], .02, IRON, 6); workLamp(s, [-1.05, 3.68, -2.3], .22, { power: 30, reach: 6, q: .19 });
  s.at([-.06, 0, 0], -90, () => {
    box(s, [-3.12, 1.05], .8, 1.32, .26, TEAL, 6); box(s, [-2.14, .86], .6, 1.16, .22, OCHRE, 0); box(s, [-1.36, .72], .42, .62, .16, TEAL, 3); fuses(s, -1.36, 1.72, 2); fuses(s, -2.12, 2.24, 1);
    s.at([-1.84, 1.5, .24], 0, () => { for (const [a, c] of [[[-.1, 0], [.1, 0]], [[.1, 0], [0, .18]], [[0, .18], [-.1, 0]]] as const) s.tube([[a[0], a[1], 0], [c[0], c[1], 0]], .008, BLACK, 4); s.tube([[.012, .13, 0], [-.014, .078, 0], [.014, .076, 0], [-.006, .025, 0]], .006, BLACK, 4); });
    // the cables: down from the trays over the street, from box to box, and in loops underneath
    for (const [a, c, sag, q] of [[[-2.95, 4.6], [-2.9, 2.4], .0, .022], [[-2.75, 4.6], [-2.72, 2.4], .0, .022], [[-3.2, 3.3], [-2.02, 2.56], .3, .018], [[-3.2, 3.42], [-1.22, 2.04], .12, .018], [[-1.1, 4.6], [-1.12, 2.04], .0, .02], [[-2.75, 1.05], [-1.9, .86], .32, .02], [[-2.9, 1.05], [-1.7, .86], .42, .016], [[-1.16, 1.72], [-1.16, 1.34], .0, .018]] as const) wire(s, [a[0], a[1], .05], [c[0], c[1], .07], sag, q, RUBBER, 12);
    for (const [x, y] of [[-2.93, 3.6], [-2.74, 3.6], [-1.11, 3.4], [-1.11, 2.6], [-2.92, 2.9], [-2.73, 2.9]] as const) s.box([x - .05, y, 0], [x + .05, y + .035, .085], INOX, { bevel: .004 });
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
  s.at([-.86, 2.93, .15], -90, () => {
    s.box([-1.1, 0, 0], [1.1, .55, .03], BLUE, { bevel: .012 }); for (const y of [.02, .515]) s.box([-1.08, y, .03], [1.08, y + .015, .034], WHITE); for (const x of [-1.08, 1.065]) s.box([x, .02, .03], [x + .015, .53, .034], WHITE); for (const x of [-1, 1]) for (const y of [.08, .47]) can(s, [x, y - .008, .035], .018, .014, INOX, 6);
    const way = (line: readonly (readonly [number, number])[], paint: Paint): void => { s.tube(line.map(([x, y]): V3 => [x, y, .034]), .012, paint, 5); for (const [x, y] of [line[0]!, line.at(-1)!]) { s.box([x - .042, y - .042, .03], [x + .042, y + .042, .046], paint, { bevel: .018 }); s.box([x - .02, y - .02, .046], [x + .02, y + .02, .049], BLUE); } };
    way([[-.78, .37], [.12, .37]], WHITE); way([[-.4, .19], [.24, .19], [.42, .37], [.84, .37]], WAY); for (const x of [-.85, .85]) s.box([x - .025, .5, -.16], [x + .025, .54, .01], IRON); for (const x of [-.85, .85]) s.box([x - .025, -.09, -.05], [x + .025, .02, .0], IRON);
  });
  for (const z of [-1.5, 1.5]) for (const [y, paint] of [[1.2, CREAM], [1.34, RED], [1.48, CREAM]] as const) s.box([-.6, y, z - .05], [-.5, y + .139, z + .05], paint);
}
