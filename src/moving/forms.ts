// The forms of what moves, built here out of triangles: the front is +z, metres. They are cut into pieces of 32 triangles, so that ./solid.ts can draw every kind of them at once.
// A point says which part of the thing it is on (PART); how that part turns, flaps, blows or blinks is the shader's work.
import { body } from '../look/things/cat-body';
import { CAR } from '../rides/train';

type V = readonly [number, number, number];
/** triangles in a piece */ export const PIECE = 32;
export const PART = { still: 0, rotor: 1, wing: 2, cloth: 3, rope: 4, load: 5, leg: 6, red: 7, blue: 8, tail: 9 } as const;
export type Part = keyof typeof PART;
/** `hue`: of light that comes back, 0 to 1; `dyed`: times the thing's own colour; `glow`: it shines by itself, so much */
export interface Paint { hue: V; rough?: number; glow?: number; dyed?: boolean; part?: Part }
/** which pieces: from, how many */ export interface Cut { from: number; many: number }

export class Forms {
  /** for each point: place and part, way out and glow, colour and roughness (below 0: dyed) */ readonly points: number[] = [];
  private begun = 0;
  tri(a: V, b: V, c: V, p: Paint, na?: V, nb?: V, nc?: V): void {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const, n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), r = Math.max(.05, p.rough ?? .7) * (p.dyed ? -1 : 1);
    for (const [q, m] of [[a, na ?? n], [b, nb ?? n], [c, nc ?? n]] as const) this.points.push(...q, PART[p.part ?? 'still'], ...m, p.glow ?? 0, ...p.hue, r);
  }
  quad(a: V, b: V, c: V, d: V, p: Paint): void { this.tri(a, b, c, p); this.tri(a, c, d, p); }
  /** a box about a middle, by its halves; `tip`: how much narrower (x, y) its front end is */
  box([x, y, z]: V, [a, b, c]: V, p: Paint, tip: readonly [number, number] = [1, 1], /** and its back end */ tail: readonly [number, number] = [1, 1]): void {
    const at = (i: number, j: number, k: number): V => { const [s, t] = k > 0 ? tip : tail; return [x + i * a * s, y + j * b * t, z + k * c]; };
    this.quad(at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1), p); this.quad(at(1, -1, -1), at(-1, -1, -1), at(-1, 1, -1), at(1, 1, -1), p); this.quad(at(1, -1, 1), at(1, -1, -1), at(1, 1, -1), at(1, 1, 1), p);
    this.quad(at(-1, -1, -1), at(-1, -1, 1), at(-1, 1, 1), at(-1, 1, -1), p); this.quad(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), p); this.quad(at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1), p);
  }
  /** round, along an axis: rings of (how far along, radius) */
  round([x, y, z]: V, axis: 'x' | 'y' | 'z', rings: readonly (readonly [number, number])[], n: number, p: Paint, /** how flat across its second side */ flat = 1): void {
    const at = (h: number, r: number, i: number): V => { const w = i / n * 2 * Math.PI, c = Math.cos(w) * r, s = Math.sin(w) * r * flat; return axis === 'y' ? [x + s, y + h, z + c] : axis === 'z' ? [x + c, y + s, z + h] : [x + h, y + c, z + s]; };
    for (let k = 0; k + 1 < rings.length; k++) {
      const [h0, r0] = rings[k]!, [h1, r1] = rings[k + 1]!, slope = (r0 - r1) / Math.max(1e-6, Math.abs(h1 - h0)) * Math.sign(h1 - h0 || 1), out = (i: number): V => { const w = i / n * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w); return unit(axis === 'y' ? [s, slope, c] : axis === 'z' ? [c, s, slope] : [slope, c, s]); };
      for (let i = 0; i < n; i++) { const a = at(h0, r0, i), b = at(h0, r0, i + 1), c = at(h1, r1, i + 1), d = at(h1, r1, i); if (r0 > 1e-4) this.tri(a, b, c, p, out(i), out(i + 1), out(i + 1)); if (r1 > 1e-4) this.tri(a, c, d, p, out(i), out(i + 1), out(i)); }
    }
  }
  /** lamps on the thing itself, for all that was built of it so far: they are laid on once, here, and light nothing else (place, power, m that they reach) */
  lamps(all: readonly (readonly [V, number, number])[]): void {
    const p = this.points; for (let i = this.begun; i < p.length; i += 12) { if (p[i + 7]! > .9) continue; let sum = 0; for (const [[x, y, z], power, reach] of all) { const X = x - p[i]!, Y = y - p[i + 1]!, Z = z - p[i + 2]!, d = Math.hypot(X, Y, Z) || 1e-3; if (d < reach) sum += power * Math.max(0, .15 + .85 * (X * p[i + 4]! + Y * p[i + 5]! + Z * p[i + 6]!) / d) / (.35 + d * d) * (1 - (d / reach) ** 2); } p[i + 7]! += Math.min(2.4, sum); }
  }
  /** what was built since the last one, as whole pieces */
  cut(): Cut { const each = PIECE * 3 * 12; while (this.points.length % each) this.points.push(0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1); const from = this.begun / each, many = (this.points.length - this.begun) / each; this.begun = this.points.length; return { from, many }; }
}
const unit = ([x, y, z]: V): V => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

const IRON: Paint = { hue: [.055, .058, .064], rough: .45 }, STEEL: Paint = { hue: [.2, .2, .2], rough: .4 }, SHELL: Paint = { hue: [.62, .6, .55], rough: .42, dyed: true }, RUST: Paint = { hue: [.2, .085, .04], rough: .85 }, PAPER: Paint = { hue: [.42, .27, .14], rough: .9 }, WICKER: Paint = { hue: [.34, .2, .085], rough: .9 }, WOOD: Paint = { hue: [.17, .095, .05], rough: .85 }, WARM: Paint = { hue: [1, .62, .26], glow: 7 }, WHITE: Paint = { hue: [.85, .93, 1], glow: 9 };
const four = (f: (x: number, z: number) => void): void => { for (const x of [-1, 1]) for (const z of [-1, 1]) f(x, z); };
/** the lamps a drone has on itself: one over its load, one on its back */ const DRONES: readonly (readonly [V, number, number])[] = [[[0, -.12, .95], 1.3, 2.6], [[0, 1, -.3], 1.2, 2.6], [[.8, -.5, 0], .22, 2], [[-.8, -.5, 0], .22, 2]];
/** from the middle of a drone to the middle of a rotor, each way */ export const ROTOR = .74;

/** the pieces of each kind, near and far */
export interface Kit { near: Cut; far: Cut }
export function builds(): { points: Float32Array; kits: Record<Name, Kit> } {
  const f = new Forms(), kits = {} as Record<Name, Kit>, both = (name: Name, near: () => void, far?: () => void): void => { near(); const a = f.cut(); far?.(); kits[name] = { near: a, far: far ? f.cut() : a }; };
  both('drone', () => {
    f.box([0, .06, .02], [.27, .13, .52], SHELL, [.62, .6], [.8, .7]); f.box([0, -.1, 0], [.2, .07, .44], IRON); f.box([0, .2, -.12], [.1, .03, .2], IRON); f.box([0, -.02, .56], [.12, .06, .03], WHITE); f.box([0, .1, -.545], [.1, .025, .02], { hue: [1, .06, .03], glow: 8, part: 'red' });
    four((x, z) => { const X = x * ROTOR, Z = z * ROTOR; f.quad([x * .16, .1, z * .3], [X, .12, Z - .04], [X, .12, Z + .04], [x * .16, .1, z * .42], IRON); f.quad([x * .16, .05, z * .42], [X, .07, Z + .04], [X, .07, Z - .04], [x * .16, .05, z * .3], IRON); f.round([X, .04, Z], 'y', [[0, .05], [.16, .06], [.17, 0]], 6, STEEL);
      f.round([X, .06, Z], 'y', [[0, .5], [.09, .52]], 12, SHELL); f.round([X, .06, Z], 'y', [[.09, .49], [0, .48]], 12, IRON); f.quad([X - .45, .2, Z - .03], [X + .45, .17, Z - .03], [X + .45, .2, Z + .05], [X - .45, .17, Z + .05], { ...IRON, part: 'rotor' }); });
    for (const x of [-1, 1]) { f.box([x * .3, -.28, 0], [.015, .14, .3], IRON); f.box([x * .3, -.42, 0], [.02, .015, .36], IRON); f.box([x * .69, .03, .72], [.03, .03, .03], { hue: x < 0 ? [1, .05, .03] : [.08, 1, .45], glow: 6 }); }
    f.box([0, -.44, 0], [.32, .24, .4], { ...PAPER, part: 'load' }); f.box([0, -.44, 0], [.326, .246, .04], { hue: [.6, .12, .06], part: 'load' }); f.box([0, -.44, 0], [.04, .246, .406], { hue: [.6, .12, .06], part: 'load' }); f.round([0, .22, -.12], 'y', [[0, .07], [.1, .07], [.14, 0]], 6, { hue: [1, .95, .85], glow: 22, part: 'blue' });
    f.lamps(DRONES);
  }, () => { f.box([0, .04, 0], [.27, .17, .52], SHELL); f.box([0, .1, 0], [1.05, .03, .1], IRON); f.box([0, .1, .55], [.12, .07, .04], WHITE); f.quad([-.12, .02, -.56], [-.12, .16, -.56], [.12, .16, -.56], [.12, .02, -.56], { hue: [1, .06, .03], glow: 9, part: 'red' }); f.box([0, .1, .7], [.98, .03, .06], IRON); f.box([0, .1, -.7], [.98, .03, .06], IRON); f.box([0, -.44, 0], [.32, .24, .4], { ...PAPER, part: 'load' }); f.box([0, .27, -.12], [.08, .08, .08], { hue: [1, .95, .85], glow: 26, part: 'blue' }); f.box([-1, .05, .1], [.07, .07, .07], { hue: [1, .05, .03], glow: 9 }); f.box([1, .05, .1], [.07, .07, .07], { hue: [.08, 1, .45], glow: 9 }); f.lamps(DRONES); });
  // where a drone sets down: a plate with a ring of light, and what it brought
  both('pad', () => { f.round([0, 0, 0], 'y', [[0, 1.05], [.1, 1.02], [.1, .82]], 14, STEEL); f.round([0, 0, 0], 'y', [[.1, .82], [.115, .72]], 14, { hue: [.2, .9, .62], glow: 1.6 }); f.round([0, 0, 0], 'y', [[.1, .72], [.1, 0]], 14, IRON); f.box([0, .33, 0], [.25, .22, .3], { ...PAPER, part: 'load' }); f.box([0, .33, 0], [.256, .226, .03], { hue: [.6, .12, .06], part: 'load' }); f.box([1.25, .3, -.6], [.27, .3, .33], PAPER); f.box([1.3, .78, -.55], [.2, .18, .24], { hue: [.3, .34, .3], rough: .8 }); f.box([-1.02, .75, -.4], [.03, .75, .03], IRON); f.box([-1.02, 1.5, -.4], [.12, .06, .12], WARM); f.lamps([[[-.8, 1.4, -.3], 1.1, 4]]); });
  // a flying barge, 13 m long: a flat hull with rounded ends on four lift pods, boxes lashed on its deck, the bridge at the back
  const barge = (fine: boolean): void => {
    f.box([0, -.55, .3], [1.75, .55, 5.4], { ...SHELL, hue: [.34, .3, .26], rough: .6 }, [.62, .55], [.9, .8]); f.box([0, .03, .3], [1.85, .09, 5.5], RUST, [.66, 1]); f.box([0, -1.16, .2], [.9, .1, 4.2], IRON, [.6, 1]);
    f.box([0, .95, -4.1], [1.25, .9, 1.1], SHELL, [.94, .92]); f.box([0, 1.2, -2.985], [1.06, .42, .03], { hue: [1, .66, .32], glow: 3.4 }); /* (who steers stands before the lit glass) */ f.box([-.3, 1, -2.93], [.25, .22, .02], IRON); f.round([-.3, 1.36, -2.93], 'z', [[-.02, .13], [.03, .12], [.04, 0]], 8, IRON); for (const x of [-1, -.02, 1]) f.box([x * 1.03, 1.2, -2.94], [.03, .42, .02], IRON); for (const x of [-1, 1]) f.box([x * 1.24, 1.2, -4], [.03, .26, .7], { hue: [1, .72, .38], glow: 4 }); f.box([0, 1.93, -4.1], [1.4, .06, 1.35], IRON);
    const hues: V[] = [[.42, .09, .05], [.07, .24, .22], [.46, .28, .07], [.13, .17, .2], [.33, .31, .27]]; let k = 0; for (const [z, tall] of [[-1.7, 2], [.35, 1], [2.4, 2]] as const) for (const x of [-.8, .8]) for (let y = 0; y < tall; y++) { f.box([x, .68 + y * 1.12, z], [.74, .54, .95], { hue: hues[k++ % 5]!, rough: .7 }); if (fine) for (const q of [-.6, 0, .6]) f.box([x + Math.sign(x) * .75, .68 + y * 1.12, z + q], [.02, .5, .05], IRON); }
    four((x, z) => { const X = x * 2.25, Z = z * 3.4 + .2; f.box([x * 1.95, -.45, Z], [.35, .1, .3], IRON); f.round([X, -.95, Z], 'y', fine ? [[0, .5], [.35, .62], [.85, .56], [1, .3], [1, 0]] : [[0, .5], [.5, .62], [1, .1]], fine ? 12 : 6, { ...SHELL, hue: [.4, .36, .3] }); f.round([X, -.96, Z], 'y', [[.02, 0], [0, .46]], fine ? 12 : 6, { hue: [.35, .8, 1], glow: 5 }); });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) f.round([x * 2.25, -.66, z * 3.4 + .2], 'y', [[0, .635], [.09, .635]], fine ? 12 : 6, { hue: [.35, .8, 1], glow: 3.5 }); for (const z of [5.1, -3.1]) { f.box([-1.86, .3, z], [.13, .13, .2], { hue: [1, .05, .03], glow: 14 }); f.box([1.86, .3, z], [.13, .13, .2], { hue: [.06, 1, .4], glow: 12 }); } /* the working lamp at the bow: it looks back over the cargo, and one looks ahead */ f.box([0, 1.6, 5.3], [.05, 1.55, .05], IRON); f.box([0, 3.2, 5.24], [.42, .2, .1], { hue: [1, .86, .62], glow: 11 }); f.box([0, 3.2, 5.36], [.46, .24, .04], IRON); f.box([0, 2.6, -4.6], [.1, .1, .1], { hue: [1, .08, .04], glow: 14, part: 'red' }); f.box([0, 2.25, -4.6], [.025, .3, .025], IRON); f.box([0, -.5, 5.72], [.55, .1, .04], WHITE);
    if (fine) { for (const x of [-1, 1]) { for (let z = -2.6; z < 5; z += 1.5) f.box([x * 1.72, .38, z], [.02, .3, .02], IRON); f.box([x * 1.72, .68, 1], [.02, .02, 3.8], IRON); f.round([x * 1.82, -.4, .2], 'z', [[-.5, 0], [-.4, .24], [.4, .24], [.5, 0]], 8, { hue: [.03, .03, .03], rough: .95 }); } for (const z of [-1.7, .35, 2.4]) f.box([0, 1.25 + (z === .35 ? 0 : 1.12), z], [1.58, .02, .04], { hue: [.5, .36, .06], rough: .8 }); }
    // (a lamp at every corner of the deck, two on the bridge, and the pods' own light on the hull)
    for (const [x, z] of [[-1, 4.6], [1, 4.6], [-1, 1.4], [1, 1.4], [-1, -2.7], [1, -2.7]] as const) { f.box([x * 1.78, 1.55, z], [.03, .8, .03], IRON); f.box([x * 1.78, 2.4, z], [.13, .09, .13], WARM); }
    f.lamps([...[[-1, 4.6], [1, 4.6], [-1, 1.4], [1, 1.4], [-1, -2.7], [1, -2.7]].map(([x, z]): [V, number, number] => [[x! * 2, 2.35, z!], 2.6, 6]), [[0, 3.7, 4.9], 13, 12], [[0, 4.2, .4], 6, 9], [[0, 2.6, -2.4], 3, 5], ...[-1, 1].flatMap((x) => [-3.2, 3.6].map((z): [V, number, number] => [[x * 2.1, -1.5, z], 1.4, 4]))]);
  };
  both('barge', () => { barge(true); }, () => { barge(false); });
  both('patrol', () => {
    f.box([0, -.1, 0], [.98, .34, 2.5], { hue: [.08, .1, .13], rough: .3 }, [.72, .6], [.86, .8]); f.box([0, .42, -.35], [.74, .3, 1.15], { hue: [.02, .03, .04], rough: .12 }, [.8, .3], [.86, .5]); f.box([0, .02, .2], [1, .06, 2], SHELL, [.8, 1]);
    f.box([-.34, .78, -.4], [.26, .07, .13], { hue: [1, .05, .03], glow: 20, part: 'red' }); f.box([.34, .78, -.4], [.26, .07, .13], { hue: [.06, .2, 1], glow: 26, part: 'blue' }); for (const x of [-1, 1]) f.box([x * .5, -.06, 2.5], [.16, .06, .04], WHITE); f.box([0, 0, -2.5], [.7, .04, .03], { hue: [1, .05, .03], glow: 5 });
    four((x, z) => { f.round([x * 1.05, -.34, z * 1.55], 'y', [[0, .34], [.3, .38], [.36, .1]], 8, IRON); f.round([x * 1.05, -.35, z * 1.55], 'y', [[.02, 0], [0, .3]], 8, { hue: [.4, .75, 1], glow: 4 }); }); f.lamps([[[0, 1.3, -.4], .5, 3], [[0, -.8, 0], .5, 3]]);
  });
  // a pigeon, 32 triangles: grey, its wings paler below
  both('bird', () => { const g: Paint = { hue: [.3, .32, .36], rough: .8 }, w: Paint = { hue: [.52, .54, .57], rough: .8, part: 'wing' }; f.round([0, 0, 0], 'z', [[-.17, 0], [-.05, .065], [.08, .06], [.19, 0]], 4, g); f.tri([-.05, .01, -.12], [.05, .01, -.12], [0, .01, -.32], g); for (const x of [-1, 1]) { f.quad([x * .04, .02, .09], [x * .04, .02, -.09], [x * .24, .02, -.11], [x * .24, .02, .1], w); f.tri([x * .24, .02, .1], [x * .24, .02, -.11], [x * .5, .02, -.1], w); } });
  // a goods hoist: its arm on the wall, or a mast on the edge (they reach out to z 0, the wall is at -1.9), and what goes up and down at a rope: from its hook at 0 up, 1 m here, stretched by the shader
  both('boom', () => { f.box([0, .3, -.95], [.07, .09, 1], RUST); f.box([0, -.15, -1.45], [.04, .05, .5], IRON); f.box([0, .1, -1.86], [.16, .5, .05], IRON); f.round([-.06, .18, 0], 'x', [[0, 0], [0, .17], [.12, .17], [.12, 0]], 10, STEEL); f.box([0, .62, -1.55], [.2, .2, .26], SHELL); f.box([0, .52, -1.27], [.05, .05, .02], { hue: [.1, 1, .4], glow: 4 }); });
  both('mast', () => { f.box([0, -.2, -2.25], [.09, 1.25, .09], RUST); f.box([0, .82, -1.05], [.07, .08, 1.3], RUST); f.box([0, .45, -1.75], [.035, .55, .035], IRON); f.box([.24, -.95, -2.3], [.24, .3, .3], SHELL); f.round([.05, -.9, -1.95], 'x', [[0, 0], [0, .2], [.38, .2], [.38, 0]], 10, STEEL); f.round([-.06, .66, 0], 'x', [[0, 0], [0, .16], [.12, .16], [.12, 0]], 10, STEEL); f.box([0, .98, -2.25], [.06, .06, .06], WARM); f.lamps([[[.1, .95, -1.9], .5, 3]]); });
  both('basket', () => { f.round([0, -1.22, 0], 'y', [[0, .34], [.06, .42], [.5, .55], [.56, .57], [.56, .5]], 12, WICKER); f.round([0, -1.22, 0], 'y', [[.48, .5], [.52, 0]], 12, { hue: [.12, .26, .06], rough: .9, part: 'load' }); for (const [x, z, h] of [[-.18, .1, .1], [.2, .12, .12], [0, -.2, .14]] as const) f.round([x, -.84 + h, z], 'y', [[-.14, 0], [-.05, .15], [.07, .14], [.14, 0]], 6, { hue: [.5, .25, .05], rough: .7, part: 'load' }); four((x, z) => { f.quad([x * .36, -.67, z * .36], [x * .36 + .02, -.67, z * .36], [.02, 0, 0], [0, 0, 0], WICKER); }); f.round([0, 0, 0], 'y', [[0, .022], [1, .022]], 4, { hue: [.12, .11, .1], rough: .8, part: 'rope' }); f.box([0, .02, 0], [.05, .08, .03], STEEL); });
  // a coach of the city's train as seen from far, its floor at 0: green, a cream line, a row of lit windows, the bogies (rides/train-view.ts is the one to stand beside)
  const coach = (fine: boolean): void => { const { hx, hz, roof } = CAR, G: Paint = { hue: [.07, .17, .1], rough: .55 }, C: Paint = { hue: [.42, .35, .22], rough: .6 }; f.box([0, 1.4, 0], [hx, 1.45, hz], G); f.box([0, roof - .05, 0], [hx - .12, .09, hz - .05], IRON); f.box([0, -.4, 0], [hx - .5, .3, hz - 1.4], IRON);
    for (const s of [-1, 1]) { const at = (z0: number, z1: number, y0: number, y1: number, p: Paint): void => { const x = s * (hx + .02); if (s > 0) f.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], p); else f.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], p); }; at(-hz, hz, 1.17, 1.27, C); if (fine) for (let k = 0; k < 12; k++) { const z = -hz + (k + .5) * hz / 6; at(z - .52, z + .52, 1.3, 2.14, { hue: [1, .53, .2], glow: k % 5 === 3 ? 1.1 : 2.6 }); } else at(-hz + .3, hz - .3, 1.36, 2.08, { hue: [1, .53, .2], glow: 1.9 }); }
    if (fine) for (const z of [-6.2, 6.2]) for (const x of [-1, 1]) f.box([x * .85, -.75, z], [.1, .36, 1.5], IRON); f.box([0, 1.75, hz + .02], [.26, .34, .02], WARM); };
  both('coach', () => { coach(true); }, () => { coach(false); });
  // a grating in the paving that steam comes out of
  both('grate', () => { const d: Paint = { hue: [.09, .09, .095], rough: .5 }; f.box([0, .004, 0], [.52, .006, .3], { hue: [.01, .01, .01], rough: 1 }); for (const s of [-1, 1]) { f.box([s * .5, .012, 0], [.03, .012, .32], d); f.box([0, .012, s * .3], [.52, .012, .03], d); } for (let i = -4; i <= 4; i++) f.box([i * .1, .012, 0], [.014, .008, .3], d); });
  // a fan in a wall: the frame looks along z, the blades are a thing of their own (they turn as a whole)
  both('frame', () => { const d: Paint = { hue: [.13, .13, .13], rough: .6 }; for (const s of [-1, 1]) { f.box([s * .52, 0, .08], [.05, .57, .1], d); f.box([0, s * .52, .08], [.47, .05, .1], d); } f.quad([-.5, -.5, .0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], { hue: [.012, .012, .014], rough: 1, dyed: true, glow: 55 }); for (const s of [-.3, -.1, .1, .3]) f.box([0, s, .185], [.48, .008, .008], STEEL); f.box([0, 0, .185], [.008, .48, .008], STEEL); });
  both('blades', () => { f.round([0, 0, .06], 'z', [[0, .1], [.1, .1], [.12, 0]], 7, STEEL); for (let i = 0; i < 5; i++) { const w = i / 5 * 2 * Math.PI, at = (r: number, d: number, z: number): V => [Math.cos(w + d) * r, Math.sin(w + d) * r, z]; f.quad(at(.09, -.3, .14), at(.44, -.26, .16), at(.44, .3, .07), at(.09, .4, .08), { hue: [.3, .27, .2], rough: .5 }); } });
  // washing on a line: 1 m of line is `long` m here; the cloth hangs in pieces of its own
  for (const [name, long, many] of [['washing5', 5.5, 4], ['washing8', 8, 6], ['washing11', 11, 8]] as const) both(name, () => {
    const hues: V[] = [[.6, .56, .48], [.45, .06, .04], [.08, .2, .3], [.62, .5, .2], [.1, .3, .26], [.55, .3, .28], [.3, .3, .32]], sag = (x: number): number => -.045 * long * (1 - (2 * x / long) ** 2);
    for (let i = 0; i < 8; i++) { const a = (i / 8 - .5) * long, b = ((i + 1) / 8 - .5) * long; f.quad([a, sag(a) - .008, 0], [b, sag(b) - .008, 0], [b, sag(b) + .008, 0], [a, sag(a) + .008, 0], { ...IRON, part: 'cloth' }); }
    const step = (long - .8) / many; for (let i = 0; i < many; i++) { const x0 = -long / 2 + .4 + i * step + step * .06, w = step * (.6 + (i * 37 % 10) * .03), h = .75 + (i * 53 % 7) * .11, p: Paint = { ...(i % 2 ? { hue: hues[(i * 3 + many) % 7]! } : { hue: i % 4 ? [.7, .7, .7] : [1, 1, 1], dyed: true }), rough: .92, part: 'cloth' }, X = (q: number, v: number): number => x0 + w * (q + (i % 3 === 1 ? (q - .5) * (v < .3 ? .5 : 0) : 0)); for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) { const at = (q: number, v: number): V => [X(q, v), sag(X(q, 1)) - v * h, 0]; f.quad(at(a / 3, (b + 1) / 4), at((a + 1) / 3, (b + 1) / 4), at((a + 1) / 3, b / 4), at(a / 3, b / 4), p); } }
  });
  // a lamp on a cord: the cord goes up from 0, 1 m here, stretched by the shader
  both('lamp', () => { f.round([0, 0, 0], 'y', [[0, .012], [1, .012]], 4, { ...IRON, part: 'rope' }); f.round([0, 0, 0], 'y', [[-.02, .06], [-.06, .1], [-.2, .3], [-.22, .3]], 12, { hue: [.05, .2, .16], rough: .35 }); f.round([0, 0, 0], 'y', [[-.215, .29], [-.08, .08]], 12, { hue: [.8, .75, .62], rough: .6, glow: .7 }); f.round([0, -.2, 0], 'y', [[-.075, 0], [-.05, .055], [.02, .06], [.08, .03]], 8, WARM); });
  const rat = (): void => {
    const s = .42, p: Paint = { hue: [.12, .1, .085], rough: .95 }, L = .055, q = (x: number): number => x * s, y = L + q(.01), ring = (z: number, up: number, r: number): V[] => Array.from({ length: 8 }, (_, i): V => { const w = i / 8 * 2 * Math.PI; return [q(Math.cos(w) * r), up + q(Math.sin(w) * r), q(z)]; });
    const rings = [ring(-.25, L, .01), ring(-.2, L + .01, .08), ring(-.05, L + .018, .1), ring(.1, L + .01, .078), ring(.22, L, .056), ring(.33, L - .004, .028), ring(.38, L - .006, .004)];
    for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < 8; i++) { const a = rings[k]!, b = rings[k + 1]!, n = (r: V[], i: number): V => { const m = r.reduce((o, v) => [o[0] + v[0] / 8, o[1] + v[1] / 8, o[2] + v[2] / 8] as const, [0, 0, 0] as V), v = r[i % 8]!; return unit([v[0] - m[0], v[1] - m[1], 0]); }, at = (r: V[], i: number): V => r[i % 8]!; f.tri(at(a, i), at(a, i + 1), at(b, i + 1), p, n(a, i), n(a, i + 1), n(b, i + 1)); f.tri(at(a, i), at(b, i + 1), at(b, i), p, n(a, i), n(b, i + 1), n(b, i)); }
    for (const x of [-1, 1]) f.tri([q(x * .058), y + q(.02), q(.24)], [q(x * .014), y + q(.04), q(.24)], [q(x * .046), y + q(.085), q(.23)], p);
    four((x, z) => { const X = q(x * .05), Z = q(z > 0 ? .13 : -.17); f.box([X, L * .62, Z], [q(.017), L * .4, q(z > 0 ? .021 : .032)], { ...p, part: 'leg' }, [1, 1], [.7, 1]); f.box([X, L * .16, Z + q(.008)], [q(.011), L * .17, q(.017)], { ...p, part: 'leg' }); });
    // (its tail is raised by the shader, PART.tail)
    f.round([0, L + q(.03), q(-.22)], 'z', [[q(-.38), 0], [q(-.35), q(.014)], [q(-.18), q(.018)], [0, q(.024)]], 5, { ...p, part: 'tail' });
  };
  // (the good cats' own body, piece by piece in its colours: stripes and pale paws in the skin, the eyes with a light in them)
  const cat = (sits: boolean, less: number): void => { const { p, n, tone, moves, index } = body(sits, less), at = (l: number[], k: number): V => [l[k * 3]!, l[k * 3 + 1]!, l[k * 3 + 2]!]; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [index[i]!, index[i + 1]!, index[i + 2]!], mid = (l: number[], q: number): number => (l[a * 3 + q]! + l[b * 3 + q]! + l[c * 3 + q]!) / 3, pale = mid(tone, 0) > .5, eye = mid(tone, 2) > .5, leg = !sits && mid(moves, 1) > .02 && mid(p, 1) < .2 && mid(p, 2) > -.2, dark = mid(tone, 1) > .3 && Math.sin(mid(p, 2) * 78 + Math.sin(mid(p, 1) * 34) * 1.1) > .45;
    f.tri(at(p, a), at(p, b), at(p, c), { ...(eye ? { hue: [.5, .55, .12] as V, glow: .8 } : pale ? { hue: [.6, .56, .5] as V } : { hue: (dark ? [.17, .16, .15] : [.3, .29, .28]) as V, dyed: true }), rough: .85, ...(leg && { part: 'leg' as const }) }, at(n, a), at(n, b), at(n, c)); } };
  both('cat', () => { cat(false, 1); }, () => { cat(false, .5); }); both('sitting cat', () => { cat(true, 1); }, () => { cat(true, .5); }); both('rat', rat);
  return { points: new Float32Array(f.points), kits };
}
export type Name = 'drone' | 'pad' | 'barge' | 'patrol' | 'bird' | 'boom' | 'mast' | 'basket' | 'frame' | 'blades' | 'washing5' | 'washing8' | 'washing11' | 'lamp' | 'cat' | 'sitting cat' | 'rat' | 'coach' | 'grate';
/** how long the lines of washing are drawn (m) */ export const LINES = { washing5: 5.5, washing8: 8, washing11: 11 } as const;
