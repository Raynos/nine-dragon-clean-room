// The one house door on The Well's ring that the city's file has as a bare sheet of light, 1.5 by 2.3 m, on an iron box: it burned there like a floodlight. In its place an entrance half a metre deep in the same iron
// box: a frame, plastered cheeks, a step, a lamp under the lintel, and at the back a shut door in worn green paint with a pane, behind which a room is lit. One bumps into the file's own two boxes, as ever.
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { p, plain } from '../../look/things/make';
import type { Box } from '../../zone/city/district';

/** the middle of the sheet's lower edge, and the turn that lets +z look out of it */
const AT = [-28.66, 120.15, 26.57] as const, TURN = 180 - 50.62;
/** the two boxes, and nothing else, lie wholly in it */
export const COVERS: readonly Box[] = [{ min: { x: -29.7, y: 119.95, z: 25.8 }, max: { x: -28, y: 122.65, z: 27.7 } }];

export function litDoor(): { shape: Shape; solids: [] } {
  const s = new Shape(), IRON: Paint = p('metal-flaking', [.42, .5, .44], { grime: .7 }), STONE: Paint = p('concrete-stained', [.8, .76, .7], { grime: .8 }), BRASS: Paint = plain([.8, .55, .22], { metal: .3, glow: .004 }), DARK: Paint = plain([.012, .012, .014]), ENAMEL: Paint = plain([.62, .62, .54], { glow: .008 }), INK: Paint = plain([.03, .06, .16]);
  // (its lamp isn't one of the city's few that throw light: so the wood and the plaster are light by their own picture, and from the middle up a little light of their own comes in, more towards the lamp. That light
  // has no grain and no steps finer than .004, so it never stands on a whole face, only runs from nothing at one edge to that at the other)
  const GREEN = (k: number, more: { grime?: number; glow?: number } = {}): Paint => p('plaster-teal', [1.2 * k, 1.6 * k, k], { grime: .35, ...more }), RUBBED: Paint = p('concrete-plain', [1.9, 1.7, 1.3], { grime: .3 }), CHEEK = (k: number, more: { grime?: number; glow?: number } = {}): Paint => p('concrete-cast', [1.75 * k, 1.6 * k, 1.35 * k], { grime: .45, ...more });
  /** a face from one paint at its lower edge to another at its upper one, without a seam */
  const runs = (a: V3, b: V3, c: V3, d: V3, n: V3, low: Paint, high: Paint): void => { const w = Math.hypot(b[0] - a[0], b[2] - a[2]), i = s.point(a, n, 0, a[1], low), j = s.point(b, n, w, b[1], low), k = s.point(c, n, w, c[1], high), l = s.point(d, n, 0, d[1], high); s.tri(i, j, k); s.tri(i, k, l); };
  const face = (x0: number, y0: number, x1: number, y1: number, z: number, low: Paint, high: Paint): void => { runs([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], low, high); };
  const PANE = plain([1, .6, .28], { glow: .1 }), LAMP = plain([1, .78, .5], { glow: .85 }), back = -.47;
  s.at([...AT], TURN, () => {
    // the iron box round it: two jambs, a lintel, its lid and its sides
    for (const k of [-1, 1]) s.box([k > 0 ? .75 : -.9, -.15, -.53], [k > 0 ? .9 : -.75, 2.45, .02], IRON, { bevel: .015, skip: 'y' }); s.box([-.9, 2.3, -.53], [.9, 2.45, .03], IRON, { bevel: .015 }); s.box([-.98, 2.45, -.53], [.98, 2.5, .16], IRON, { bevel: .01 });
    // its cheeks, plastered like the wall beside it: lighter towards the lamp, dirty at the foot
    for (const [y0, y1, low, high] of [[0, .45, CHEEK(.5, { grime: 1 }), CHEEK(.85)], [.45, 1.1, CHEEK(.85), CHEEK(1)], [1.1, 2.3, CHEEK(1), CHEEK(.75, { glow: .004 })]] as const) { runs([-.748, y0, 0], [-.748, y0, back], [-.748, y1, back], [-.748, y1, 0], [1, 0, 0], low, high); runs([.748, y0, back], [.748, y0, 0], [.748, y1, 0], [.748, y1, back], [-1, 0, 0], low, high); }
    s.box([-.75, -.15, -.5], [.75, 0, .04], STONE, { bevel: .02, skip: 'y' }); s.quad([-.75, 2.298, back], [.75, 2.298, back], [.75, 2.298, 0], [-.75, 2.298, 0], CHEEK(.75, { glow: .004 })); s.box([-.32, 2.2, -.3], [.32, 2.29, -.16], IRON, { skip: 'Y' }); s.box([-.29, 2.185, -.28], [.29, 2.2, -.18], LAMP, { skip: 'Y' });
    // the door: a frame, a leaf of four boards below and a pane with bars above, a fanlight. What hands and years have rubbed is pale
    const rises = (x0: number, x1: number, z: number, k: number): void => { for (const [y0, y1, low, high] of [[0, .35, GREEN(.55 * k, { grime: 1 }), GREEN(.95 * k)], [.35, 1.1, GREEN(.95 * k), GREEN(k)], [1.1, 2.3, GREEN(k), GREEN(.62 * k, { glow: .004 })]] as const) face(x0, y0, x1, y1, z, low, high); };
    rises(-.75, .75, back, 1); for (const e of [-1, 1]) { const x0 = e > 0 ? .5 : -.58; s.box([x0, 0, back], [x0 + .08, 2.3, back + .059], GREEN(.6), { skip: 'zyYZ' }); rises(x0, x0 + .08, back + .06, .85); } s.box([-.5, 1.98, back], [.5, 2.05, back + .06], GREEN(.55, { glow: .004 }), { bevel: .01, skip: 'zxX' });
    s.quad([-.48, 2.06, back + .012], [.48, 2.06, back + .012], [.48, 2.28, back + .012], [-.48, 2.28, back + .012], PANE); s.box([-.38, 1.05, back], [.38, 1.88, back + .034], GREEN(1.1), { skip: 'zZ' }); face(-.38, 1.05, .38, 1.88, back + .035, GREEN(1.15), GREEN(.55, { glow: .004 }));
    s.pane({ at: [-.32, 1.11, back + .038], wide: .64, tall: .71, room: 1, lit: .55, colour: [1, .66, .36] }); for (const x of [-.16, 0, .16]) s.box([x - .01, 1.08, back + .05], [x + .01, 1.85, back + .07], IRON, { skip: 'yYz' });
    for (const [i, k] of [.95, 1.15, 1, 1.2].entries()) s.box([-.38 + i * .19 + .004, .2, back], [-.38 + (i + 1) * .19 - .004, .9, back + .026 + (i % 2) * .005], GREEN(k), { skip: 'z' });
    for (const [x0, y0, x1, y1] of [[.486, .55, .499, 1.5], [-.38, .895, .38, .907], [-.38, 1.045, -.05, 1.056], [-.46, .02, .3, .034]] as const) s.quad([x0, y0, back + .036], [x1, y0, back + .036], [x1, y1, back + .036], [x0, y1, back + .036], RUBBED);
    // handle and lock on one plate, and the letter slot
    s.box([.4, 1.2, back], [.47, 1.46, back + .012], BRASS, { skip: 'z' }); s.tube([[.435, 1.4, back + .01], [.435, 1.4, back + .07], [.33, 1.4, back + .07]], .012, BRASS, 5, true); s.quad([.428, 1.25, back + .013], [.442, 1.25, back + .013], [.442, 1.29, back + .013], [.428, 1.29, back + .013], DARK);
    s.box([-.14, .945, back], [.14, 1.01, back + .034], BRASS, { skip: 'z' }); s.quad([-.11, .968, back + .035], [.11, .968, back + .035], [.11, .986, back + .035], [-.11, .986, back + .035], DARK);
    // its number, 17, in enamel on the jamb at the height of his eyes, and the bell under it
    s.box([.765, 1.52, .02], [.885, 1.62, .032], ENAMEL, { skip: 'z' }); for (const [x0, y0, x1, y1] of [[.795, 1.54, .807, 1.6], [.825, 1.588, .862, 1.6], [.848, 1.54, .86, 1.588]] as const) s.quad([x0, y0, .0335], [x1, y0, .0335], [x1, y1, .0335], [x0, y1, .0335], INK); s.box([.8, 1.28, .02], [.85, 1.36, .032], BRASS, { skip: 'z' }); s.box([.817, 1.31, .032], [.833, 1.33, .038], DARK, { skip: 'z' });
  });
  return { shape: s, solids: [] };
}
